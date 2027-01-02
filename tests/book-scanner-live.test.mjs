import test from "node:test";
import assert from "node:assert/strict";
import { parseScanResponse, recognizeBooks, SCAN_MODEL, MAX_SCAN_OUTPUT_TOKENS } from "../lib/books/scanner/openai-provider.ts";
import { validScanJpeg, readScanBody, MAX_LIVE_IMAGE_BYTES } from "../lib/books/scanner/scan-image.ts";

function completed(books) {
  return { status: "completed", output: [{ type: "message", role: "assistant", status: "completed", content: [{ type: "output_text", text: JSON.stringify({ books }) }] }] };
}
const book = { title: " Őszi könyv ", author: "Sütő András", needsReview: false };

test("validates structured results, preserves Hungarian text, allows empty and incomplete candidates", () => {
  assert.deepEqual(parseScanResponse(completed([book]), "single"), [{ id: "scan-1", title: "Őszi könyv", author: "Sütő András", needsReview: false }]);
  assert.equal(parseScanResponse(completed([{ ...book, author: null }]), "shelf")[0].needsReview, true);
  assert.deepEqual(parseScanResponse(completed([]), "shelf"), []);
});

test("rejects refusal, incomplete, malformed and oversized model responses", () => {
  assert.throws(() => parseScanResponse({ ...completed([book]), status: "incomplete" }, "single"));
  assert.throws(() => parseScanResponse({ status: "completed", output: [{ type: "message", role: "assistant", status: "completed", content: [{ type: "refusal", refusal: "no" }] }] }, "single"));
  assert.throws(() => parseScanResponse(completed([book, book]), "single"));
  assert.throws(() => parseScanResponse(completed(Array(25).fill(book)), "shelf"));
  assert.throws(() => parseScanResponse(completed([{ ...book, author: 42 }]), "single"));
  assert.throws(() => parseScanResponse(completed([{ ...book, title: null, author: null }]), "single"));
  assert.throws(() => parseScanResponse(completed([{ ...book, title: "a".repeat(251) }]), "single"));
});

test("provider sends exactly one constrained request with no tool or retention setting enabled", async () => {
  let calls = 0;
  const mockFetch = async (url, init) => {
    calls++;
    assert.equal(url, "https://api.openai.com/v1/responses");
    assert.equal(init.headers.Authorization, "Bearer fake-test-key");
    const payload = JSON.parse(init.body);
    assert.equal(payload.model, SCAN_MODEL);
    assert.equal(payload.store, false);
    assert.equal(payload.max_output_tokens, MAX_SCAN_OUTPUT_TOKENS);
    assert.equal(payload.text.format.strict, true);
    assert.equal(payload.input[0].content[1].image_url, "data:image/jpeg;base64,AQID");
    assert.equal(payload.input[0].content[1].detail, "high");
    assert.equal(payload.tools, undefined);
    return Response.json(completed([book]));
  };
  assert.equal((await recognizeBooks(Uint8Array.from([1, 2, 3]), "single", "fake-test-key", mockFetch)).length, 1);
  assert.equal(calls, 1);
});

test("provider failures are not retried", async () => {
  let calls = 0;
  await assert.rejects(recognizeBooks(Uint8Array.from([1]), "single", "fake-test-key", async () => {
    calls++;
    return Response.json({ error: "test" }, { status: 429 });
  }));
  assert.equal(calls, 1);
});

// Minimal JPEG-like header fixture for envelope/frame checks, not a decoded image.
function jpeg(width, height) {
  return Uint8Array.from([255,216,255,192,0,11,8,height>>8,height&255,width>>8,width&255,1,1,17,0,255,218,0,8,1,1,0,0,63,0,0,255,217]);
}

test("JPEG envelope and dimension limits", () => {
  assert.equal(validScanJpeg(jpeg(2048, 1024)), true);
  assert.equal(validScanJpeg(jpeg(2049, 1024)), false);
  assert.equal(validScanJpeg(jpeg(0, 100)), false);
  assert.equal(validScanJpeg(jpeg(100, 100).slice(0, -2)), false);
  assert.equal(validScanJpeg(new Uint8Array(MAX_LIVE_IMAGE_BYTES + 1)), false);
  assert.equal(validScanJpeg(Uint8Array.from([1, 2, 3])), false);
});

test("request size is bounded even without Content-Length", async () => {
  assert.equal(await readScanBody(new Request("http://localhost", { method:"POST", headers: { "content-length": String(MAX_LIVE_IMAGE_BYTES + 1) }, body: "x" })), null);
  const bytes = jpeg(100, 100);
  assert.deepEqual(await readScanBody(new Request("http://localhost", { method:"POST", body: bytes })), bytes);
  assert.equal(await readScanBody(new Request("http://localhost", { method:"POST", body: new Uint8Array(MAX_LIVE_IMAGE_BYTES + 1) })), null);
});

import { handleLiveScan } from "../lib/books/scanner/live-request.ts";

function scanRequest(overrides = {}) {
  return new Request("https://example.test/api/books/scan", {
    method: "POST",
    headers: { origin: "https://example.test", "x-scanner-consent": "yes", "x-scan-mode": "shelf", "content-type": "image/jpeg", ...overrides },
    body: jpeg(100, 100),
  });
}

test("all guards fail closed before any paid provider call", async () => {
  let paidCalls = 0;
  let quotaCalls = 0;
  const deps = {
    enabled: true,
    authenticate: async () => true,
    readValidImage: async () => jpeg(100, 100),
    reserve: async () => { quotaCalls++; return true; },
    recognize: async () => { paidCalls++; return []; },
  };
  assert.equal((await handleLiveScan(scanRequest(), { ...deps, enabled: false })).status, 503);
  assert.equal((await handleLiveScan(scanRequest({ origin: "https://other.test" }), deps)).status, 403);
  assert.equal((await handleLiveScan(scanRequest({ "x-scanner-consent": "no" }), deps)).status, 403);
  assert.equal((await handleLiveScan(scanRequest(), { ...deps, authenticate: async () => false })).status, 401);
  assert.equal((await handleLiveScan(scanRequest({ "x-scan-mode": "invalid" }), deps)).status, 400);
  assert.equal((await handleLiveScan(scanRequest(), { ...deps, readValidImage: async () => null })).status, 400);
  assert.equal(quotaCalls, 0);
  assert.equal((await handleLiveScan(scanRequest(), { ...deps, reserve: async () => false })).status, 429);
  assert.equal((await handleLiveScan(scanRequest(), { ...deps, reserve: async () => null })).status, 503);
  assert.equal((await handleLiveScan(scanRequest(), { ...deps, reserve: async () => { throw new Error("offline"); } })).status, 503);
  assert.equal(paidCalls, 0);
  assert.equal((await handleLiveScan(scanRequest(), deps)).status, 200);
  assert.equal(quotaCalls, 1);
  assert.equal(paidCalls, 1);
});

test("provider error after reservation does not trigger a retry", async () => {
  const order = [];
  const response = await handleLiveScan(scanRequest(), {
    enabled: true,
    authenticate: async () => { order.push("auth"); return true; },
    readValidImage: async () => { order.push("image"); return jpeg(100, 100); },
    reserve: async () => { order.push("quota"); return true; },
    recognize: async () => { order.push("provider"); throw new Error("down"); },
  });
  assert.equal(response.status, 502);
  assert.deepEqual(order, ["auth", "image", "quota", "provider"]);
});

import test from "node:test";
import assert from "node:assert/strict";
import { mockScanProvider, validateScanImage, isCompleteCandidate, MAX_SCAN_IMAGE_BYTES } from "../lib/books/scanner/mock-provider.ts";

const photo = new File(["example"], "books.jpg", { type: "image/jpeg" });

test("mock provider returns separate deterministic examples for single and shelf modes", async () => {
  const single = await mockScanProvider.scan(photo, "single");
  const shelf = await mockScanProvider.scan(photo, "shelf");
  assert.equal(single.length, 1);
  assert.equal(shelf.length, 3);
  assert.deepEqual(single, shelf.slice(0, 1));
  assert.equal(new Set(shelf.map(row => row.id)).size, shelf.length);
  assert.ok(shelf.some(row => row.needsReview && !isCompleteCandidate(row)));
  shelf[0].title = "Edited";
  assert.notEqual((await mockScanProvider.scan(photo, "shelf"))[0].title, "Edited");
});

test("validates permitted image types and file size", () => {
  assert.equal(validateScanImage(photo), null);
  assert.equal(validateScanImage({ type: "image/png", size: MAX_SCAN_IMAGE_BYTES }), null);
  assert.equal(validateScanImage({ type: "image/webp", size: MAX_SCAN_IMAGE_BYTES + 1 }), "invalidSize");
  assert.equal(validateScanImage({ type: "image/jpeg", size: 0 }), "invalidSize");
  assert.equal(validateScanImage({ type: "image/svg+xml", size: 20 }), "invalidType");
});

test("requires nonblank title and author before counting a candidate as complete", () => {
  const candidate = { id: "1", title: "Cím", author: "Szerző", needsReview: true };
  assert.equal(isCompleteCandidate(candidate), true);
  assert.equal(isCompleteCandidate({ ...candidate, author: " " }), false);
  assert.equal(isCompleteCandidate({ ...candidate, title: null }), false);
});

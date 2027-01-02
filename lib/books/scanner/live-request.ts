import type { ScanCandidate, ScanMode } from "./mock-provider";

type LiveScanDependencies = {
  enabled: boolean;
  authenticate: () => Promise<boolean>;
  readValidImage: (request: Request) => Promise<Uint8Array | null>;
  reserve: () => Promise<boolean | null>;
  recognize: (image: Uint8Array, mode: ScanMode) => Promise<ScanCandidate[]>;
};

function reply(error: string, status: number) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

// All guards must pass before any provider call. Errors fail closed.
export async function handleLiveScan(request: Request, deps: LiveScanDependencies) {
  if (!deps.enabled) return reply("liveUnavailable", 503);
  if (request.headers.get("origin") !== new URL(request.url).origin || request.headers.get("x-scanner-consent") !== "yes") {
    return reply("liveFailed", 403);
  }
  try {
    if (!await deps.authenticate()) return reply("sessionExpired", 401);
  } catch {
    return reply("sessionExpired", 401);
  }
  const mode = request.headers.get("x-scan-mode");
  if ((mode !== "single" && mode !== "shelf") || request.headers.get("content-type") !== "image/jpeg") {
    return reply("invalidLiveImage", 400);
  }
  let image: Uint8Array | null;
  try {
    image = await deps.readValidImage(request);
  } catch {
    return reply("invalidLiveImage", 400);
  }
  if (!image) return reply("invalidLiveImage", 400);

  // The quota is reserved atomically before a paid request. Failed or timed-out
  // requests may have been billed, so there is deliberately no refund or retry.
  try {
    const reserved = await deps.reserve();
    if (reserved !== true) return reply(reserved === false ? "quotaReached" : "quotaUnavailable", reserved === false ? 429 : 503);
  } catch {
    return reply("quotaUnavailable", 503);
  }

  try {
    const candidates = await deps.recognize(image, mode);
    return Response.json({ candidates }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const timeout = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    return reply(timeout ? "liveTimeout" : "liveFailed", timeout ? 504 : 502);
  }
}

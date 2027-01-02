import { MAX_LIVE_IMAGE_BYTES, MAX_LIVE_IMAGE_EDGE } from "./scan-image";
import type { ScanCandidate, ScanMode } from "./mock-provider";

const errorCodes = new Set(["liveUnavailable", "sessionExpired", "quotaReached", "quotaUnavailable", "invalidLiveImage", "liveFailed", "liveTimeout"]);

export class LiveScanError extends Error {
  constructor(public readonly code: string) { super(code); }
}

// Re-encode pixels instead of uploading the original file (removes EXIF metadata).
async function prepareImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, MAX_LIVE_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new LiveScanError("invalidLiveImage");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.9, 0.75, 0.55]) {
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob?.type === "image/jpeg" && blob.size > 0 && blob.size <= MAX_LIVE_IMAGE_BYTES) return blob;
    }
    throw new LiveScanError("invalidLiveImage");
  } finally {
    bitmap.close();
  }
}

export async function scanWithOpenAI(file: File, mode: ScanMode): Promise<ScanCandidate[]> {
  let image: Blob;
  try {
    image = await prepareImage(file);
  } catch {
    throw new LiveScanError("invalidLiveImage");
  }
  const response = await fetch("/api/books/scan", {
    method: "POST",
    headers: { "Content-Type": "image/jpeg", "X-Scan-Mode": mode, "X-Scanner-Consent": "yes" },
    body: image,
    credentials: "same-origin",
    cache: "no-store",
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(result?.candidates)) {
    throw new LiveScanError(errorCodes.has(result?.error) ? result.error : "liveFailed");
  }
  return result.candidates;
}

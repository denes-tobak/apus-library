export const MAX_LIVE_IMAGE_BYTES = 2 * 1024 * 1024;
export const MAX_LIVE_IMAGE_EDGE = 2048;

// Validate the JPEG envelope and frame dimensions before sending it upstream.
// Full pixel decoding is performed by the browser for the normal upload path.
export function validScanJpeg(bytes: Uint8Array): boolean {
  if (
    bytes.length < 12 || bytes.length > MAX_LIVE_IMAGE_BYTES ||
    bytes[0] !== 0xff || bytes[1] !== 0xd8 ||
    bytes[bytes.length - 2] !== 0xff || bytes[bytes.length - 1] !== 0xd9
  ) return false;
  let offset = 2;
  let hasFrame = false;
  while (offset + 3 < bytes.length) {
    if (bytes[offset++] !== 0xff) return false;
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === 0xda) {
      // Start of scan: header segments must have included a supported frame.
      const size = (bytes[offset] << 8) | bytes[offset + 1];
      return hasFrame && size >= 2 && offset + size < bytes.length - 2;
    }
    const size = (bytes[offset] << 8) | bytes[offset + 1];
    if (size < 2 || offset + size > bytes.length - 2) return false;
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      if (hasFrame || size < 8 || bytes[offset + 2] !== 8) return false;
      const height = (bytes[offset + 3] << 8) | bytes[offset + 4];
      const width = (bytes[offset + 5] << 8) | bytes[offset + 6];
      if (!width || !height || width > MAX_LIVE_IMAGE_EDGE || height > MAX_LIVE_IMAGE_EDGE) return false;
      hasFrame = true;
    }
    offset += size;
  }
  return false;
}

export async function readScanBody(request: Request): Promise<Uint8Array | null> {
  const size = request.headers.get("content-length");
  if (size !== null && (!/^\d+$/.test(size) || Number(size) > MAX_LIVE_IMAGE_BYTES)) return null;
  if (!request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_LIVE_IMAGE_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return bytes;
  } finally {
    reader.releaseLock();
  }
}

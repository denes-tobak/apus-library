export type ScanMode = "single" | "shelf";

export type ScanCandidate = {
  id: string;
  title: string | null;
  author: string | null;
  needsReview: boolean;
};

export type ScanProvider = {
  scan(image: File, mode: ScanMode): Promise<ScanCandidate[]>;
};

// Deliberately deterministic, independent of the image. No network or AI.
export const mockScanProvider: ScanProvider = {
  async scan(_image, mode) {
    const candidates: ScanCandidate[] = [
      { id: "demo-1", title: "Az arany ember", author: "Jókai Mór", needsReview: false },
      { id: "demo-2", title: "Egri csillagok", author: "Gárdonyi Géza", needsReview: false },
      { id: "demo-3", title: "A láthatatlan ember", author: null, needsReview: true },
    ];

    return mode === "single" ? candidates.slice(0, 1) : candidates;
  },
};

export const MAX_SCAN_IMAGE_BYTES = 15 * 1024 * 1024;
export const SCAN_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function validateScanImage(image: Pick<File, "type" | "size">) {
  if (!SCAN_IMAGE_TYPES.includes(image.type)) return "invalidType";
  if (image.size <= 0 || image.size > MAX_SCAN_IMAGE_BYTES) return "invalidSize";
  return null;
}

export function isCompleteCandidate(candidate: ScanCandidate) {
  return Boolean(candidate.title?.trim() && candidate.author?.trim());
}

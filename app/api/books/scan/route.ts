import "server-only";

import { createClient } from "@/lib/supabase/server";
import { recognizeBooks } from "@/lib/books/scanner/openai-provider";
import { readScanBody, validScanJpeg } from "@/lib/books/scanner/scan-image";
import { handleLiveScan } from "@/lib/books/scanner/live-request";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const key = process.env.OPENAI_API_KEY?.trim() ?? "";
  const enabled = process.env.BOOK_SCANNER_LIVE_ENABLED === "true" && process.env.VERCEL_ENV !== "production" && Boolean(key);
  let supabase: Awaited<ReturnType<typeof createClient>> | undefined;

  return handleLiveScan(request, {
    enabled,
    async authenticate() {
      supabase = await createClient();
      const { data: { user }, error } = await supabase.auth.getUser();
      return !error && Boolean(user);
    },
    async readValidImage(request) {
      const image = await readScanBody(request);
      return image && validScanJpeg(image) ? image : null;
    },
    async reserve() {
      if (!supabase) return null;
      const { data, error } = await supabase.rpc("reserve_book_scan");
      return !error && typeof data === "boolean" ? data : null;
    },
    recognize: (image, mode) => recognizeBooks(image, mode, key),
  });
}

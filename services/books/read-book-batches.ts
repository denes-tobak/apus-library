import type { createClient } from "@/lib/supabase/server";

export type LibraryClient = Awaited<ReturnType<typeof createClient>>;

export async function* readBookBatches<T extends { id: number }>(
  supabase: LibraryClient,
  columns: string,
): AsyncGenerator<T[]> {
  let lastId: number | undefined;
  // Read until empty rather than assuming Supabase returns the requested limit.
  while (true) {
    let query = supabase.from("books").select(columns).order("id", { ascending: true }).limit(1000);
    if (lastId !== undefined) query = query.gt("id", lastId);
    const { data, error } = await query;
    if (error || !data) throw new Error(error?.message ?? "Book scan returned no data");
    if (data.length === 0) return;
    const batch = data as unknown as T[];
    yield batch;
    lastId = batch[batch.length - 1].id;
  }
}

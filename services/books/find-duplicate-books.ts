import { sameBookIdentity, type DuplicateBook } from "@/lib/books/duplicate-books";
import type { createClient } from "@/lib/supabase/server";

export async function findDuplicateBooks(
  supabase: Awaited<ReturnType<typeof createClient>>,
  title: string,
  author: string,
): Promise<DuplicateBook[]> {
  const matches: DuplicateBook[] = [];
  let lastId: number | undefined;

  // Keyset pagination also works when Supabase caps the response below our limit.
  // Read only the fields needed for matching and the warning.
  while (true) {
    let query = supabase
      .from("books")
      .select("id,title,author,published_year")
      .order("id", { ascending: true })
      .limit(1000);

    if (lastId !== undefined) query = query.gt("id", lastId);

    const { data, error } = await query;
    if (error || !data) {
      throw new Error(error?.message ?? "Duplicate check returned no data");
    }
    if (data.length === 0) return matches;

    for (const book of data as DuplicateBook[]) {
      if (sameBookIdentity({ title, author }, book)) matches.push(book);
    }
    lastId = data[data.length - 1].id;
  }
}

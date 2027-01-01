import { groupDuplicateBooks, sameBookIdentity, type DuplicateBook } from "@/lib/books/duplicate-books";
import type { createClient } from "@/lib/supabase/server";

type LibraryClient = Awaited<ReturnType<typeof createClient>>;

async function* readBookIdentities(supabase: LibraryClient): AsyncGenerator<DuplicateBook[]> {
  let lastId: number | undefined;
  // Keyset pagination works even when Supabase caps the response below our limit.
  while (true) {
    let query = supabase
      .from("books")
      .select("id,title,author,published_year")
      .order("id", { ascending: true })
      .limit(1000);
    if (lastId !== undefined) query = query.gt("id", lastId);
    const { data, error } = await query;
    if (error || !data) throw new Error(error?.message ?? "Duplicate check returned no data");
    if (data.length === 0) return;
    yield data as DuplicateBook[];
    lastId = data[data.length - 1].id;
  }
}

export async function findDuplicateBooks(
  supabase: LibraryClient,
  title: string,
  author: string,
): Promise<DuplicateBook[]> {
  const matches: DuplicateBook[] = [];
  for await (const batch of readBookIdentities(supabase)) {
    for (const book of batch) {
      if (sameBookIdentity({ title, author }, book)) matches.push(book);
    }
  }
  return matches;
}

export async function getDuplicateGroups(supabase: LibraryClient) {
  const books: DuplicateBook[] = [];
  for await (const batch of readBookIdentities(supabase)) books.push(...batch);
  return groupDuplicateBooks(books);
}

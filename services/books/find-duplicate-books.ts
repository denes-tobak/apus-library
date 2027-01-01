import { sameBookIdentity, type DuplicateBook } from "@/lib/books/duplicate-books";
import { readBookBatches, type LibraryClient } from "./read-book-batches";

export async function findDuplicateBooks(
  supabase: LibraryClient,
  title: string,
  author: string,
): Promise<DuplicateBook[]> {
  const matches: DuplicateBook[] = [];
  for await (const batch of readBookBatches<DuplicateBook>(supabase, "id,title,author,published_year")) {
    for (const book of batch) {
      if (sameBookIdentity({ title, author }, book)) matches.push(book);
    }
  }
  return matches;
}

import { groupAuthorVariants } from "@/lib/books/author-variants";
import { groupDuplicateBooks } from "@/lib/books/duplicate-books";
import { classifyMissingBooks, type MaintenanceBook } from "@/lib/books/maintenance";
import { readBookBatches, type LibraryClient } from "./read-book-batches";

export async function getMaintenanceOverview(supabase: LibraryClient) {
  const books: MaintenanceBook[] = [];
  for await (const batch of readBookBatches<MaintenanceBook>(supabase, "id,title,author,published_year,cover_path,categories,series_number")) {
    books.push(...batch);
  }
  return { duplicateGroups: groupDuplicateBooks(books), authorGroups: groupAuthorVariants(books), ...classifyMissingBooks(books) };
}

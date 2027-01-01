import type { Book } from "@/types/book";

type BookIdentity = Pick<Book, "title" | "author">;

export type DuplicateBook = Pick<
  Book,
  "id" | "title" | "author" | "published_year"
>;

export function normalizeBookText(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/gu, " ");
}

export function sameBookIdentity(first: BookIdentity, second: BookIdentity) {
  return (
    normalizeBookText(first.title) === normalizeBookText(second.title) &&
    normalizeBookText(first.author) === normalizeBookText(second.author)
  );
}

export function canConfirmDuplicate(
  submitted: BookIdentity,
  previous: BookIdentity,
  matches: DuplicateBook[],
  previousMatches: DuplicateBook[] | undefined,
) {
  if (!previousMatches?.length || !sameBookIdentity(submitted, previous)) {
    return false;
  }

  const reviewedIds = new Set(previousMatches.map((book) => book.id));
  return matches.every((book) => reviewedIds.has(book.id));
}

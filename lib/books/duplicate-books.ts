import type { Book } from "@/types/book";

type BookIdentity = Pick<Book, "title" | "author">;

export type DuplicateBook = Pick<
  Book,
  "id" | "title" | "author" | "published_year"
>;

export function normalizeBookText(value: string | null | undefined) {
  return (value ?? "")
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

export type DuplicateGroup = {
  key: string;
  books: DuplicateBook[];
};

export function groupDuplicateBooks(books: Iterable<DuplicateBook>): DuplicateGroup[] {
  const groups = new Map<string, DuplicateBook[]>();
  const seen = new Set<number>();
  for (const book of books) {
    if (seen.has(book.id)) continue;
    seen.add(book.id);
    const title = normalizeBookText(book.title);
    const author = normalizeBookText(book.author);
    if (!title || !author) continue;
    const key = JSON.stringify([title, author]);
    const group = groups.get(key);
    if (group) group.push(book);
    else groups.set(key, [book]);
  }
  return Array.from(groups, ([key, books]) => ({ key, books }))
    .filter((group) => group.books.length > 1);
}

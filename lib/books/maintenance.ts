import type { Book } from "@/types/book";

export const MAINTENANCE_VIEWS = ["duplicates", "covers", "years", "categories", "details", "authors"] as const;
export type MaintenanceView = (typeof MAINTENANCE_VIEWS)[number];
export type MissingView = Exclude<MaintenanceView, "duplicates" | "authors">;
export type MaintenanceBook = Pick<Book, "id" | "title" | "author" | "published_year" | "cover_path" | "categories" | "series_number">;

export function parseMaintenanceView(value: unknown): MaintenanceView {
  return typeof value === "string" && MAINTENANCE_VIEWS.includes(value as MaintenanceView)
    ? value as MaintenanceView : "duplicates";
}

export function basicBookIssues(book: MaintenanceBook) {
  const issues: ("title" | "author" | "series")[] = [];
  if (!book.title?.trim()) issues.push("title");
  if (!book.author?.trim()) issues.push("author");
  if (book.series_number != null && (!Number.isInteger(book.series_number) || book.series_number < 1)) issues.push("series");
  return issues;
}

export function classifyMissingBooks(books: Iterable<MaintenanceBook>) {
  const missing: Record<MissingView, MaintenanceBook[]> = { covers: [], years: [], categories: [], details: [] };
  const incompleteIds = new Set<number>();
  for (const book of books) {
    if (basicBookIssues(book).length) {
      missing.details.push(book);
      incompleteIds.add(book.id);
    }
    if (!book.cover_path?.trim()) {
      missing.covers.push(book);
      incompleteIds.add(book.id);
    }
    if (book.published_year === null || !Number.isInteger(book.published_year) || book.published_year < 1 || book.published_year > 9999) {
      missing.years.push(book);
      incompleteIds.add(book.id);
    }
    if (!Array.isArray(book.categories) || !book.categories.some(category => typeof category === "string" && category.trim().length > 0)) {
      missing.categories.push(book);
      incompleteIds.add(book.id);
    }
  }
  return { missing, incompleteCount: incompleteIds.size };
}

export function maintenanceHref(view: MaintenanceView, page = 1) {
  return `/books/maintenance?view=${view}&page=${page}`;
}

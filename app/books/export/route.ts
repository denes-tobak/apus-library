import { NextRequest, NextResponse } from "next/server";
import { getLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { isBookSortOption } from "@/lib/books/book-query";
import { getBooks } from "@/services/books/get-books";
import type { Book } from "@/types/book";

function cell(value: string | number | null) {
  let text = String(value ?? "");
  if (typeof value === "string" && /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return new NextResponse("Unauthorized", { status: 401 });
  const params = request.nextUrl.searchParams;
  const sort = params.get("sort") ?? undefined;
  const options = {
    searchTerm: params.get("search") ?? "",
    selectedCategories: [...new Set(params.getAll("category").map(x => x.trim()).filter(Boolean))],
    sortOption: isBookSortOption(sort) ? sort : "title-asc" as const,
    pageSize: 500,
  };
  const books: Book[] = [];
  let page = 1;
  let expected: number | undefined;
  do {
    const result = await getBooks({ ...options, page });
    expected ??= result.totalCount;
    if (result.error || result.totalCount !== expected || result.page !== page ||
        result.books.length !== Math.min(options.pageSize, Math.max(0, expected - books.length))) {
      return new NextResponse("Export failed. Please retry.", { status: 503 });
    }
    books.push(...result.books);
    page++;
  } while (books.length < expected);
  if (new Set(books.map(b => b.id)).size !== books.length)
    return new NextResponse("Export failed. Please retry.", { status: 503 });
  const hu = (await getLocale()) === "hu";
  const header = hu ? ["Cím", "Szerző", "Kiadási év", "Kategóriák", "Sorozatszám"] : ["Title", "Author", "Publication year", "Categories", "Series number"];
  const rows = books.map(b => [b.title, b.author, b.published_year, b.categories.join(", "), b.series_number].map(cell).join(";"));
  return new NextResponse("\uFEFF" + [header.map(cell).join(";"), ...rows].join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="apus-library.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}

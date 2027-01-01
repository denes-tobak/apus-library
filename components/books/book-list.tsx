"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Hash,
  LibraryBig,
  LayoutGrid,
  List,
  Loader2,
  SlidersHorizontal,
  Tags,
  X,
} from "lucide-react";
import {
  useLocale,
  useTranslations,
} from "next-intl";
import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";

import { BookPagination } from "@/components/books/book-pagination";
import { BookSearch } from "@/components/books/book-search";
import { CategoryFilter } from "@/components/books/category-filter";
import { Button } from "@/components/ui/button";
import { createLibraryCountFormatter } from "@/lib/books/format-library-count";
import { InfoHint } from "@/components/ui/info-hint";
import {
  UNCATEGORIZED_FILTER,
  type BookSortOption,
} from "@/lib/books/book-query";
import type { Book } from "@/types/book";
import { BookCover } from "@/components/books/book-cover";
type CategoryOption = {
  name: string;
  bookCount: number;
};

type BookListProps = {
  books: Book[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  searchTerm: string;
  sortOption: BookSortOption;
  selectedCategories: string[];
  categories: CategoryOption[];
  uncategorizedCount: number;
};

type NavigationMode = "push" | "replace";
type LibraryView = "grid" | "list";

const VIEW_KEY = "apus-library:view";
const VIEW_EVENT = "apus-library:view-change";
let fallbackView: LibraryView = "grid";

function subscribeView(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(VIEW_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(VIEW_EVENT, callback);
  };
}

function getView(): LibraryView {
  try {
    const value = window.localStorage.getItem(VIEW_KEY);
    return value === "list" ? "list" : value === "grid" ? "grid" : fallbackView;
  } catch {
    return fallbackView;
  }
}

function getServerView(): LibraryView {
  return "grid";
}

function changeView(view: LibraryView) {
  fallbackView = view;
  try {
    window.localStorage.setItem(VIEW_KEY, view);
  } catch {
    // Keep the preference for this session when storage is unavailable.
  }
  window.dispatchEvent(new Event(VIEW_EVENT));
}

export function BookList({
  books,
  totalCount,
  page,
  pageSize,
  totalPages,
  searchTerm,
  sortOption,
  selectedCategories,
  categories,
  uncategorizedCount,
}: BookListProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const locale = useLocale();
  const t = useTranslations("Books");
  const categoryT = useTranslations("Categories");
  const countFormatter = createLibraryCountFormatter(locale);
  const view = useSyncExternalStore(subscribeView, getView, getServerView);

  const query = searchParams.toString();
  const libraryHref = query ? `${pathname}?${query}` : pathname;

  function rememberPosition() {
    try {
      sessionStorage.setItem("apus-library:return-position", JSON.stringify({
        href: libraryHref,
        y: window.scrollY,
      }));
    } catch {
      // Navigation still works when browser storage is unavailable.
    }
  }

  useEffect(() => {
    let y: number;
    try {
      const raw = sessionStorage.getItem("apus-library:return-position");
      if (!raw) return;
      sessionStorage.removeItem("apus-library:return-position");
      const saved = JSON.parse(raw);
      if (saved.href !== libraryHref || typeof saved.y !== "number" ||
          !Number.isFinite(saved.y) || saved.y < 0) return;
      y = saved.y;
    } catch {
      return;
    }

    // Wait for the selected layout to render before restoring its position.
    let secondFrame = 0;
    const frame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => {
        window.scrollTo({ top: y, behavior: "instant" });
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(secondFrame);
    };
  }, [libraryHref]);

  const [searchValue, setSearchValue] =
    useState(searchTerm);

  const searchTimeout = useRef<number | null>(null);
  const [isPending, startTransition] =
    useTransition();

  const categoryCollator = useMemo(
    () =>
      new Intl.Collator(locale, {
        sensitivity: "base",
      }),
    [locale],
  );

  const getCategoryLabel = useCallback(
    (category: string) =>
      categoryT.has(category)
        ? categoryT(category)
        : category,
    [categoryT],
  );

  const sortedCategories = useMemo(
    () =>
      [...categories].sort(
        (firstCategory, secondCategory) =>
          categoryCollator.compare(
            getCategoryLabel(
              firstCategory.name,
            ),
            getCategoryLabel(
              secondCategory.name,
            ),
          ),
      ),
    [
      categories,
      categoryCollator,
      getCategoryLabel,
    ],
  );

  const navigate = useCallback(
    (
      params: URLSearchParams,
      mode: NavigationMode,
    ) => {
      const queryString = params.toString();

      const href = queryString
        ? `${pathname}?${queryString}`
        : pathname;

      startTransition(() => {
        if (mode === "replace") {
          router.replace(href, {
            scroll: false,
          });

          return;
        }

        router.push(href, {
          scroll: false,
        });
      });
    },
    [pathname, router],
  );

  useEffect(() => {
    setSearchValue(searchTerm);
  }, [searchTerm]);

  useEffect(() => {
    const normalizedSearch =
      searchValue.trim();

    if (normalizedSearch === searchTerm) {
      return;
    }

    const timeout = window.setTimeout(() => {
      searchTimeout.current = null;
      const params = new URLSearchParams(
        searchParams.toString(),
      );

      if (normalizedSearch) {
        params.set(
          "search",
          normalizedSearch,
        );
      } else {
        params.delete("search");
      }

      params.delete("page");

      navigate(params, "replace");
    }, 350);

    searchTimeout.current = timeout;
    return () => {
      window.clearTimeout(timeout);
      if (searchTimeout.current === timeout) searchTimeout.current = null;
    };
  }, [
    navigate,
    searchParams,
    searchTerm,
    searchValue,
  ]);

  const hasActiveFilters =
    searchTerm.length > 0 ||
    selectedCategories.length > 0;

  const firstVisibleBook =
    totalCount === 0
      ? 0
      : (page - 1) * pageSize + 1;

  const lastVisibleBook = Math.min(
    page * pageSize,
    totalCount,
  );

  function handleSortChange(
    nextSortOption: BookSortOption,
  ) {
    const params = new URLSearchParams(
      searchParams.toString(),
    );

    if (nextSortOption === "title-asc") {
      params.delete("sort");
    } else {
      params.set("sort", nextSortOption);
    }

    params.delete("page");

    navigate(params, "push");
  }

  function changeCategories(nextCategories: string[]) {
    // Apply the current search together with the selected categories in one URL update.
    if (searchTimeout.current !== null) {
      window.clearTimeout(searchTimeout.current);
      searchTimeout.current = null;
    }
    const params = new URLSearchParams(searchParams.toString());
    const normalizedSearch = searchValue.trim();
    if (normalizedSearch) params.set("search", normalizedSearch);
    else params.delete("search");

    params.delete("category");
    nextCategories.forEach((category) => params.append("category", category));
    params.delete("page");

    navigate(params, "push");
  }

  function clearFilters() {
    setSearchValue("");

    const params = new URLSearchParams(
      searchParams.toString(),
    );

    params.delete("search");
    params.delete("category");
    params.delete("page");

    navigate(params, "push");
  }

  return (
    <div
      aria-busy={isPending}
      className="space-y-6"
    >
      <section className="overflow-hidden rounded-3xl border border-amber-950/10 bg-white shadow-[0_22px_65px_-40px_rgba(41,37,36,0.55)]">
        <div className="border-b border-stone-200 bg-stone-50/70 px-5 py-3.5 sm:px-6">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#17231f] text-amber-100">
              <SlidersHorizontal className="size-5" />
            </div>

            <div>
              <div className="flex items-center gap-1">
                <h2 className="font-serif text-xl font-semibold text-stone-950">{t("filtersTitle")}</h2>
                <InfoHint label={t("filtersTitle")} description={t("filtersDescription")} />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="flex-1">
              <BookSearch
                value={searchValue}
                onChange={setSearchValue}
              />
            </div>

            <select
              value={sortOption}
              onChange={(event) =>
                handleSortChange(
                  event.target
                    .value as BookSortOption,
                )
              }
              aria-label={t("sortAriaLabel")}
              className="h-12 rounded-xl border border-stone-300 bg-white px-4 text-sm text-stone-900 outline-none transition hover:border-stone-400 focus:border-amber-700 focus:ring-4 focus:ring-amber-100 lg:w-64"
            >
              <option value="title-asc">
                {t("sortTitleAsc")}
              </option>

              <option value="title-desc">
                {t("sortTitleDesc")}
              </option>

              <option value="author-asc">
                {t("sortAuthorAsc")}
              </option>

              <option value="author-desc">
                {t("sortAuthorDesc")}
              </option>

              <option value="year-desc">
                {t("sortYearDesc")}
              </option>

              <option value="year-asc">
                {t("sortYearAsc")}
              </option>
            </select>
          </div>

          {(categories.length > 0 ||
            uncategorizedCount > 0 ||
            selectedCategories.length > 0) && (
            <div className="space-y-3 border-t border-stone-200 pt-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-1">
                  <p className="font-medium text-stone-900">{t("categoryFilter")}</p>
                  <InfoHint label={t("categoryFilter")} description={t("categoryFilterDescription")} />
                </div>

                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={clearFilters}
                    className="w-fit text-stone-600 hover:bg-amber-100 hover:text-amber-950"
                  >
                    <X className="size-4" />
                    {t("clearFilters")}
                  </Button>
                )}
              </div>

              <CategoryFilter
                options={[
                  ...sortedCategories.map((category) => ({
                    value: category.name,
                    label: getCategoryLabel(category.name),
                    count: category.bookCount,
                  })),
                  ...(uncategorizedCount > 0
                    ? [{ value: UNCATEGORIZED_FILTER, label: t("uncategorized"), count: uncategorizedCount }]
                    : []),
                ]}
                selected={selectedCategories}
                getLabel={(value) => value === UNCATEGORIZED_FILTER ? t("uncategorized") : getCategoryLabel(value)}
                onChange={changeCategories}
                disabled={isPending}
              />
            </div>
          )}
        </div>
      </section>

      <div className="flex min-h-6 flex-col gap-2 text-sm text-stone-500 sm:flex-row sm:items-center sm:justify-between">
        <p>
          {totalCount === 0
            ? t("resultsZero")
            : t("resultsRange", {
                first: countFormatter.format(
                  firstVisibleBook,
                ),
                last: countFormatter.format(
                  lastVisibleBook,
                ),
                total: countFormatter.format(
                  totalCount,
                ),
              })}
        </p>

        <div role="group" aria-label={t("viewMode")} className="inline-flex w-fit gap-1 rounded-xl border border-stone-300 bg-white p-1">
          {(["grid", "list"] as const).map((mode) => {
            const Icon = mode === "grid" ? LayoutGrid : List;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={view === mode}
                onClick={() => changeView(mode)}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700 ${view === mode ? "bg-[#17231f] text-amber-50" : "text-stone-600 hover:bg-amber-50"}`}
              >
                <Icon className="size-4" aria-hidden="true" />
                {t(mode === "grid" ? "gridView" : "listView")}
              </button>
            );
          })}
        </div>

        <div
          aria-live="polite"
          className="min-h-5"
        >
          {isPending && (
            <p className="flex items-center gap-2 font-medium text-amber-900">
              <Loader2 className="size-4 animate-spin" />
              {t("updatingResults")}
            </p>
          )}
        </div>
      </div>

      <div
        className={
          isPending
            ? "opacity-55 transition-opacity"
            : "transition-opacity"
        }
      >
        {books.length === 0 ? (
          <div className="rounded-3xl border border-amber-950/10 bg-white px-6 py-16 text-center shadow-[0_20px_60px_-38px_rgba(41,37,36,0.5)]">
            <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-stone-100 text-stone-400">
              <LibraryBig className="size-8" />
            </div>

            <h2 className="mt-5 font-serif text-2xl font-semibold text-stone-950">
              {hasActiveFilters
                ? t("noMatches")
                : t("noBooks")}
            </h2>
          </div>
        ) : (
          <div className={view === "grid" ? "grid gap-5 md:grid-cols-2 xl:grid-cols-3" : "grid gap-2"}>
            {books.map((book) => {
              const bookCategories =
                Array.isArray(book.categories)
                  ? [...book.categories].sort(
                      (
                        firstCategory,
                        secondCategory,
                      ) =>
                        categoryCollator.compare(
                          getCategoryLabel(
                            firstCategory,
                          ),
                          getCategoryLabel(
                            secondCategory,
                          ),
                        ),
                    )
                  : [];

              const visibleCategories =
                bookCategories.slice(0, 3);

              const remainingCategories =
                Math.max(
                  bookCategories.length - 3,
                  0,
                );

              if (view === "list") {
                return (
                  <Link
                    key={book.id}
                    href={`/books/${book.id}?${new URLSearchParams({ from: libraryHref })}`}
                    onNavigate={rememberPosition}
                    aria-label={t("viewDetails", { title: book.title })}
                    className="group flex items-center gap-3 rounded-xl border border-amber-950/10 bg-white p-3 transition hover:border-amber-300 hover:bg-amber-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700 sm:gap-4"
                  >
                    <BookCover title={book.title} author={book.author} coverPath={book.cover_path} variant="card" />
                    <div className="min-w-0 flex-1">
                      <h2 className="break-words font-serif text-lg font-semibold text-stone-950">{book.title}</h2>
                      <p className="break-words text-sm text-stone-600">{book.author}</p>
                      <p className="mt-1 text-xs text-stone-500">
                        {t("year")}: {book.published_year ?? t("unknown")}
                        {book.series_number !== null && book.series_number > 0 && (
                          <> · {t("series")}: #{book.series_number}</>
                        )}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {visibleCategories.length ? visibleCategories.map((category) => (
                          <span key={category} className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-950">{getCategoryLabel(category)}</span>
                        )) : (
                          <span className="text-xs text-stone-500">{t("uncategorized")}</span>
                        )}
                        {remainingCategories > 0 && <span className="text-xs text-stone-500">{t("moreCategories", { count: remainingCategories })}</span>}
                      </div>
                    </div>
                    <ArrowUpRight className="size-5 shrink-0 text-stone-400 group-hover:text-amber-800" aria-hidden="true" />
                  </Link>
                );
              }

              return (
                <Link
                  key={book.id}
                  href={`/books/${book.id}?${new URLSearchParams({ from: libraryHref })}`}
                    onNavigate={rememberPosition}
                  aria-label={t("viewDetails", {
                    title: book.title,
                  })}
                  className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700 focus-visible:ring-offset-2"
                >
                  <article className="relative flex h-full min-h-72 flex-col overflow-hidden rounded-2xl border border-amber-950/10 bg-white p-5 shadow-[0_18px_50px_-34px_rgba(41,37,36,0.45)] transition duration-300 group-hover:-translate-y-1 group-hover:border-amber-300 group-hover:shadow-[0_26px_65px_-34px_rgba(41,37,36,0.6)]">
                    <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-700 via-amber-300 to-transparent opacity-60" />

                    <div className="flex items-start gap-4">
                     <BookCover
  title={book.title}
  author={book.author}
  coverPath={book.cover_path}
  variant="card"
/>

                      <div className="min-w-0 flex-1">
                        <h2 className="line-clamp-2 font-serif text-xl font-semibold leading-snug text-stone-950">
                          {book.title}
                        </h2>

                        <p className="mt-1 line-clamp-1 text-sm text-stone-500">
                          {book.author}
                        </p>
                      </div>

                      <ArrowUpRight className="size-5 shrink-0 text-stone-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-amber-800" />
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-stone-50 px-3 py-3">
                        <div className="flex items-center gap-1.5 text-xs text-stone-400">
                          <CalendarDays className="size-3.5" />
                          {t("year")}
                        </div>

                        <p className="mt-1 text-sm font-medium text-stone-900">
                          {book.published_year ??
                            t("unknown")}
                        </p>
                      </div>

                      <div className="rounded-xl bg-stone-50 px-3 py-3">
                        <div className="flex items-center gap-1.5 text-xs text-stone-400">
                          <Hash className="size-3.5" />
                          {t("series")}
                        </div>

                        <p className="mt-1 text-sm font-medium text-stone-900">
                          {book.series_number !==
                            null &&
                          book.series_number > 0
                            ? `#${book.series_number}`
                            : "—"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 flex-1">
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] text-stone-400">
                        <Tags className="size-3.5" />
                        {t("categories")}
                      </div>

                      {visibleCategories.length >
                      0 ? (
                        <div className="flex flex-wrap gap-2">
                          {visibleCategories.map(
                            (category) => (
                              <span
                                key={category}
                                className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-950"
                              >
                                {getCategoryLabel(
                                  category,
                                )}
                              </span>
                            ),
                          )}

                          {remainingCategories > 0 && (
                            <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-500">
                              {t("moreCategories", {
                                count:
                                  remainingCategories,
                              })}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-500">
                          {t("uncategorized")}
                        </span>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-stone-200 pt-4 text-sm">
                      <span className="flex items-center gap-2 font-medium text-stone-700">
                        <BookOpen className="size-4 text-amber-800" />
                        {t("viewBook")}
                      </span>

                      <ArrowUpRight className="size-4 text-stone-300 group-hover:text-amber-800" />
                    </div>
                  </article>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <BookPagination
        page={page}
        totalPages={totalPages}
      />
    </div>
  );
}
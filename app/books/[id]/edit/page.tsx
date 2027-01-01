import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Hash,
  PencilLine,
  Tags,
} from "lucide-react";

import { BookCoverForm } from "@/components/books/book-cover-form";
import { BookForm } from "@/components/books/book-form";
import { Button } from "@/components/ui/button";
import { InfoHint } from "@/components/ui/info-hint";
import { getBookCoverUrl } from "@/lib/books/get-book-cover-url";
import { createClient } from "@/lib/supabase/server";

import { updateBook } from "./actions";
import {
  removeBookCover,
  uploadBookCover,
} from "./cover-actions";

type EditBookPageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{ source?: string | string[] }>;
};

export default async function EditBookPage({
  params,
  searchParams,
}: EditBookPageProps) {
  const [{ id }, { source }] = await Promise.all([params, searchParams]);
  const bookId = Number(id);

  if (!Number.isInteger(bookId) || bookId < 1) {
    notFound();
  }

  const [supabase, t] = await Promise.all([
    createClient(),
    getTranslations("EditBook"),
  ]);

  const { data: book, error } = await supabase
    .from("books")
    .select(
      `
      id,
      title,
      author,
      published_year,
      categories,
      series_number,
      cover_path,
      created_at,
      updated_at
      `,
    )
    .eq("id", bookId)
    .maybeSingle();

  if (error) {
    throw new Error(
      `Failed to load book: ${error.message}`,
    );
  }

  if (!book) {
    notFound();
  }

  const updateBookWithId = updateBook.bind(
    null,
    book.id,
  );

  const uploadBookCoverWithId =
    uploadBookCover.bind(null, book.id);

  const removeBookCoverWithId =
    removeBookCover.bind(null, book.id);

  const coverUrl = getBookCoverUrl(
    book.cover_path,
  );

  const categories: string[] = Array.isArray(
    book.categories,
  )
    ? book.categories
    : [];

  const publicationYear =
    book.published_year ?? t("unknown");

  const seriesNumber =
    book.series_number !== null &&
    book.series_number > 0
      ? `#${book.series_number}`
      : t("notPartOfSeries");

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 pb-12 sm:px-6 sm:py-8 lg:px-8">
      <div className="rounded-2xl border border-amber-950/10 bg-white/90 p-3 shadow-[0_16px_45px_-32px_rgba(41,37,36,0.65)] backdrop-blur">
        <Button
          asChild
          variant="outline"
          className="h-11 w-fit rounded-xl border-stone-200 bg-white px-4 text-stone-700 shadow-sm hover:border-amber-300 hover:bg-amber-50 hover:text-amber-950"
        >
          <Link href={`/books/${book.id}`}>
            <ArrowLeft className="size-4" />
            {t("backToBook")}
          </Link>
        </Button>
      </div>

      <section className="relative overflow-hidden rounded-[2rem] border border-amber-950/10 bg-[#17231f] text-white shadow-[0_28px_80px_-42px_rgba(28,25,23,0.9)]">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -right-28 -top-32 size-96 rounded-full border border-white/10" />
          <div className="absolute -right-8 -top-16 size-72 rounded-full border border-white/10" />

          <div className="absolute bottom-0 left-1/3 h-px w-96 bg-gradient-to-r from-transparent via-amber-200/40 to-transparent" />

          <PencilLine className="absolute -bottom-16 right-10 size-72 rotate-6 text-white/[0.035]" />
        </div>

        <div className="relative p-6 sm:p-8">
          <div className="max-w-3xl">
            <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              {t("title")}
            </h1>

            <p className="mt-3 break-words text-base text-stone-300 sm:text-lg">
              {book.title} · {book.author}
            </p>
          </div>


        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="h-fit overflow-hidden rounded-3xl border border-amber-950/10 bg-[#fffdf8] shadow-[0_20px_60px_-38px_rgba(41,37,36,0.55)]">
          <div className="border-b border-stone-200 px-5 py-4">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-900">
              <BookOpen className="size-5" />
            </div>

            <h2 className="mt-3 font-serif text-xl font-semibold leading-tight text-stone-950">
              {book.title}
            </h2>

            <p className="mt-2 text-sm text-stone-500">
              {book.author}
            </p>
          </div>

          <dl className="divide-y divide-stone-200">
            <div className="flex items-center gap-3 px-6 py-4">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-600">
                <CalendarDays className="size-4" />
              </div>

              <div className="min-w-0">
                <dt className="text-xs text-stone-400">
                  {t("publicationYear")}
                </dt>

                <dd className="mt-0.5 font-medium text-stone-900">
                  {publicationYear}
                </dd>
              </div>
            </div>

            <div className="flex items-center gap-3 px-6 py-4">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-600">
                <Tags className="size-4" />
              </div>

              <div className="min-w-0">
                <dt className="text-xs text-stone-400">
                  {t("categories")}
                </dt>

                <dd className="mt-0.5 font-medium text-stone-900">
                  {categories.length}
                </dd>
              </div>
            </div>

            <div className="flex items-center gap-3 px-6 py-4">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-600">
                <Hash className="size-4" />
              </div>

              <div className="min-w-0">
                <dt className="text-xs text-stone-400">
                  {t("seriesNumber")}
                </dt>

                <dd className="mt-0.5 font-medium text-stone-900">
                  {seriesNumber}
                </dd>
              </div>
            </div>
          </dl>
        </aside>

        <div className="space-y-6">
          <div id="book-cover" className="scroll-mt-32">
            <BookCoverForm
              bookTitle={book.title ?? ""}
              coverUrl={coverUrl}
              uploadAction={uploadBookCoverWithId}
              removeAction={removeBookCoverWithId}
            />
          </div>

          <div className="overflow-hidden rounded-3xl border border-amber-950/10 bg-white shadow-[0_24px_70px_-40px_rgba(41,37,36,0.6)]">
            <div className="border-b border-stone-200 bg-stone-50/70 px-5 py-4 sm:px-8">
              <div className="flex items-start gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#17231f] text-amber-100">
                  <PencilLine className="size-5" />
                </div>

                <div>
                  <div className="flex items-center gap-1">
                    <h2 className="font-serif text-2xl font-semibold text-stone-950">{t("formTitle")}</h2>
                    <InfoHint label={t("formTitle")} description={t("formDescription")} />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-8">
              <BookForm
                action={updateBookWithId}
                autoFocusTitle={source !== "maintenance"}
                submitLabel={t("saveChanges")}
                cancelHref={`/books/${book.id}`}
                initialValues={{
                  title: book.title ?? "",
                  author: book.author ?? "",
                  published_year:
                    book.published_year?.toString() ??
                    "",
                  categories,
                  series_number:
                    book.series_number?.toString() ??
                    "",
                }}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

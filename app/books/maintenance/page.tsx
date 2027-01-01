import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Copy, ExternalLink, Wrench } from "lucide-react";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { MaintenanceRefreshButton } from "@/components/books/maintenance-refresh-button";
import { DeleteBookButton } from "@/components/books/delete-book-button";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { getDuplicateGroups } from "@/services/books/find-duplicate-books";
import { deleteDuplicateBook } from "./actions";

const PAGE_SIZE = 20;

export default async function MaintenancePage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const [supabase, t, format, locale, params] = await Promise.all([
    createClient(), getTranslations("Maintenance"), getFormatter(), getLocale(), searchParams,
  ]);
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const groups = await getDuplicateGroups(supabase).catch((error) => {
    console.error("Unable to load duplicate groups:", error);
    return null;
  });
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  groups?.sort((a, b) => collator.compare(a.books[0].title, b.books[0].title)
    || collator.compare(a.books[0].author, b.books[0].author) || a.books[0].id - b.books[0].id);
  const totalPages = Math.max(1, Math.ceil((groups?.length ?? 0) / PAGE_SIZE));
  const requested = typeof params.page === "string" ? Number(params.page) : 1;
  const page = Math.min(totalPages, Number.isSafeInteger(requested) && requested > 0 ? requested : 1);
  const visible = groups?.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) ?? [];
  const totalBooks = groups?.reduce((sum, group) => sum + group.books.length, 0) ?? 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 pb-16 sm:px-6 lg:px-8">
      <Button asChild variant="outline" className="h-11 rounded-xl bg-white">
        <Link href="/dashboard"><ArrowLeft className="size-4" />{t("back")}</Link>
      </Button>
      <header className="rounded-3xl bg-[#17231f] p-6 text-white shadow-lg sm:p-10">
        <Wrench className="mb-4 size-8 text-amber-100" />
        <h1 className="font-serif text-3xl font-semibold sm:text-5xl">{t("title")}</h1>
        <p className="mt-3 max-w-2xl text-stone-300">{t("description")}</p>
      </header>
      <section className="space-y-5" aria-labelledby="duplicates-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="duplicates-heading" className="flex items-center gap-3 font-serif text-2xl font-semibold"><Copy className="size-6 text-amber-800" />{t("duplicates")}</h2>
          <MaintenanceRefreshButton label={t("refresh")} />
        </div>
        {groups === null ? (
          <p role="alert" className="rounded-xl border-2 border-red-300 bg-red-50 p-4 font-medium text-red-900">{t("scanFailed")}</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-amber-200 bg-white p-5"><p className="text-sm text-stone-600">{t("groups")}</p><p className="mt-2 font-serif text-4xl font-semibold">{format.number(groups.length)}</p></div>
              <div className="rounded-2xl border border-amber-200 bg-white p-5"><p className="text-sm text-stone-600">{t("booksInGroups")}</p><p className="mt-2 font-serif text-4xl font-semibold">{format.number(totalBooks)}</p></div>
            </div>
            {groups.length === 0 ? (
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900"><CheckCircle2 className="size-6 shrink-0" />{t("empty")}</div>
            ) : (
              <>
                <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">{t("warning")}</p>
                {visible.map((group) => (
                  <article key={group.key} className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-5 py-4">
                      <div className="min-w-0"><h3 className="break-words font-serif text-xl font-semibold">{group.books[0].title}</h3><p className="break-words text-sm text-stone-600">{group.books[0].author}</p></div>
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-950">{t("copies", { count: group.books.length })}</span>
                    </div>
                    <ul className="divide-y divide-stone-200">
                      {group.books.map((book) => {
                        const year = book.published_year ?? t("unknownYear");
                        return <li key={book.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0"><p className="break-words font-semibold">{book.title}</p><p className="break-words text-sm text-stone-600">{book.author} · {year} · #{book.id}</p></div>
                          <div className="flex flex-wrap gap-2">
                            <Button asChild variant="outline" className="h-11 rounded-xl"><Link href={`/books/${book.id}`} target="_blank" rel="noopener noreferrer"><ExternalLink className="size-4" />{t("open")}</Link></Button>
                            <DeleteBookButton bookId={book.id} bookTitle={`${book.title} — ${book.author} (${year}, #${book.id})`} deleteAction={deleteDuplicateBook.bind(null, book, page)} />
                          </div>
                        </li>;
                      })}
                    </ul>
                  </article>
                ))}
                {totalPages > 1 && <nav aria-label={t("pagination")} className="flex items-center justify-between gap-3">
                  {page > 1 ? <Button asChild variant="outline"><Link href={`/books/maintenance?page=${page - 1}`}><ArrowLeft className="size-4" />{t("previous")}</Link></Button> : <span />}
                  <span className="text-sm text-stone-600">{t("pageOf", { page, totalPages })}</span>
                  {page < totalPages ? <Button asChild variant="outline"><Link href={`/books/maintenance?page=${page + 1}`}>{t("next")}<ArrowRight className="size-4" /></Link></Button> : <span />}
                </nav>}
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}

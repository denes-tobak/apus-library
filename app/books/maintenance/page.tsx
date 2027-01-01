import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, ClipboardList, Copy, ExternalLink, ImageOff, Tags, UsersRound, Wrench } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { AuthorVariantCard } from "@/components/books/author-variant-card";
import { MaintenanceRefreshButton } from "@/components/books/maintenance-refresh-button";
import { DeleteBookButton } from "@/components/books/delete-book-button";
import { Button } from "@/components/ui/button";
import { createLibraryCountFormatter } from "@/lib/books/format-library-count";
import { createClient } from "@/lib/supabase/server";
import { basicBookIssues, MAINTENANCE_VIEWS, maintenanceHref, parseMaintenanceView } from "@/lib/books/maintenance";
import { getMaintenanceOverview } from "@/services/books/get-maintenance-overview";
import { deleteDuplicateBook } from "./actions";

const PAGE_SIZE = 20;
const icons = { duplicates: Copy, covers: ImageOff, years: CalendarDays, categories: Tags, details: ClipboardList, authors: UsersRound };
const editAnchors = { covers: "book-cover", years: "published_year", categories: "book-categories", details: "title" };

export default async function MaintenancePage({ searchParams }: { searchParams: Promise<{ page?: string | string[]; view?: string | string[] }> }) {
  const [supabase, t, locale, params] = await Promise.all([
    createClient(), getTranslations("Maintenance"), getLocale(), searchParams,
  ]);
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const overview = await getMaintenanceOverview(supabase).catch((error) => {
    console.error("Unable to load maintenance overview:", error);
    return null;
  });
  const view = parseMaintenanceView(params.view);
  const groups = overview?.duplicateGroups ?? [];
  const authorGroups = overview?.authorGroups ?? [];
  const records = view === "duplicates" || view === "authors" ? [] : overview?.missing[view] ?? [];
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  const compare = (a: { title: string; author: string; id: number }, b: { title: string; author: string; id: number }) =>
    collator.compare(a.title ?? "", b.title ?? "") || collator.compare(a.author ?? "", b.author ?? "") || a.id - b.id;
  groups.sort((a, b) => compare(a.books[0], b.books[0]));
  records.sort(compare);
  authorGroups.sort((a,b) => collator.compare(a.variants[0].name,b.variants[0].name));
  const total = view === "duplicates" ? groups.length : view === "authors" ? authorGroups.length : records.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const requested = typeof params.page === "string" ? Number(params.page) : 1;
  const page = Math.min(totalPages, Number.isSafeInteger(requested) && requested > 0 ? requested : 1);
  const offset = (page - 1) * PAGE_SIZE;
  const visibleGroups = groups.slice(offset, offset + PAGE_SIZE);
  const visibleRecords = records.slice(offset, offset + PAGE_SIZE);
  const visibleAuthors = authorGroups.slice(offset, offset + PAGE_SIZE);
  const totalBooks = groups.reduce((sum, group) => sum + group.books.length, 0);
  const ActiveIcon = icons[view];
  const countFormatter = createLibraryCountFormatter(locale);

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 pb-16 sm:px-6 lg:px-8">
      <Button asChild variant="outline" className="h-11 rounded-xl bg-white">
        <Link href="/dashboard"><ArrowLeft className="size-4" />{t("back")}</Link>
      </Button>
      <header className="rounded-3xl bg-[#17231f] p-6 text-white shadow-lg sm:p-8">
        <div className="flex items-center gap-3">
          <Wrench className="size-7 shrink-0 text-amber-100" aria-hidden="true" />
          <h1 className="font-serif text-3xl font-semibold sm:text-4xl">{t("title")}</h1>
        </div>
      </header>
      <nav aria-label={t("viewsLabel")} className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {MAINTENANCE_VIEWS.map((item) => {
          const Icon = icons[item];
          const count = item === "duplicates" ? overview?.duplicateGroups.length : item === "authors" ? overview?.authorGroups.length : overview?.missing[item].length;
          return <Link key={item} href={maintenanceHref(item)} prefetch={false} aria-current={view === item ? "page" : undefined}
            className={`rounded-2xl border-2 p-3.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 sm:p-4 ${view === item ? "border-amber-600 bg-amber-100 shadow-sm text-amber-950" : "border-stone-200 bg-white hover:border-amber-300"}`}>
            <Icon className="mb-2 size-5 text-amber-800" />
            <p className="text-sm font-semibold">{t(`views.${item}`)}</p>
            <p className="mt-1 font-serif text-3xl font-semibold tabular-nums">{count === undefined ? "—" : countFormatter.format(count)}</p>
          </Link>;
        })}
      </nav>
      <section className="space-y-5" aria-labelledby="maintenance-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="maintenance-heading" className="flex items-center gap-3 font-serif text-2xl font-semibold"><ActiveIcon className="size-6 text-amber-800" />{view === "duplicates" ? t("duplicates") : t(`views.${view}`)}</h2>
          <MaintenanceRefreshButton label={t("refresh")} />
        </div>
        {!overview ? (
          <p role="alert" className="rounded-xl border-2 border-red-300 bg-red-50 p-4 font-medium text-red-900">{t("overviewFailed")}</p>
        ) : total === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900"><CheckCircle2 className="size-6 shrink-0" />{view === "duplicates" ? t("empty") : view === "authors" ? t("authors.empty") : t(`missingEmpty.${view}`)}</div>
        ) : (
          <>
            {view === "duplicates" ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-amber-200 bg-white p-5"><p className="text-sm text-stone-600">{t("groups")}</p><p className="mt-2 font-serif text-4xl font-semibold">{countFormatter.format(groups.length)}</p></div>
                  <div className="rounded-2xl border border-amber-200 bg-white p-5"><p className="text-sm text-stone-600">{t("booksInGroups")}</p><p className="mt-2 font-serif text-4xl font-semibold">{countFormatter.format(totalBooks)}</p></div>
                </div>
                <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">{t("warning")}</p>
                {visibleGroups.map((group) => (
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
              </>
            ) : view === "authors" ? (
              <>
                <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">{t("authors.warning")}</p>
                {visibleAuthors.map(group => <AuthorVariantCard key={JSON.stringify([group.key, group.variants])} group={group} page={page} />)}
              </>
            ) : (
              <>
                <p className="rounded-xl border border-stone-200 bg-white p-4 text-sm leading-6 text-stone-700">{t("editHint")}</p>
                <ul className="divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
                  {visibleRecords.map((book) => <li key={book.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="min-w-0"><p className="break-words font-semibold text-stone-950">{book.title?.trim() || t("unknownTitle")}</p><p className="mt-1 break-words text-sm text-stone-600">{book.author?.trim() || t("unknownAuthor")} · {book.published_year && book.published_year > 0 && book.published_year <= 9999 ? book.published_year : t("unknownYear")}</p>
                      {view === "details" && <div className="mt-2 flex flex-wrap gap-2">{basicBookIssues(book).map(issue => <span key={issue} className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-900">{t(`issues.${issue}`)}</span>)}</div>}
                    </div>
                    <Button asChild variant="outline" className="h-11 w-fit rounded-xl border-amber-300 bg-amber-50 text-amber-950"><Link href={`/books/${book.id}/edit?source=maintenance#${editAnchors[view]}`} target="_blank" rel="noopener noreferrer"><ExternalLink className="size-4" />{t(`fix.${view}`)}</Link></Button>
                  </li>)}
                </ul>
              </>
            )}
            <p className="text-sm text-stone-600">{t("showingRange", { first: countFormatter.format(offset + 1), last: countFormatter.format(Math.min(offset + PAGE_SIZE, total)), total: countFormatter.format(total) })}</p>
            {totalPages > 1 && <nav aria-label={t("paginationGeneral")} className="flex items-center justify-between gap-3">
              {page > 1 ? <Button asChild variant="outline"><Link href={maintenanceHref(view, page - 1)} prefetch={false}><ArrowLeft className="size-4" />{t("previous")}</Link></Button> : <span />}
              <span className="text-sm text-stone-600">{t("pageOf", { page, totalPages })}</span>
              {page < totalPages ? <Button asChild variant="outline"><Link href={maintenanceHref(view, page + 1)} prefetch={false}>{t("next")}<ArrowRight className="size-4" /></Link></Button> : <span />}
            </nav>}
          </>
        )}
      </section>
    </div>
  );
}

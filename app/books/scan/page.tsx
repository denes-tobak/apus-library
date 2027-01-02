import Link from "next/link";
import { ArrowLeft, ScanLine } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { BookScanner } from "@/components/books/scanner/book-scanner";
import { Button } from "@/components/ui/button";

export default async function ScanBooksPage() {
  const t = await getTranslations("BookScanner");

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 pb-12 sm:px-6 sm:py-8 lg:px-8">
      <Button asChild variant="outline" className="h-11 bg-white px-4">
        <Link href="/books">
          <ArrowLeft className="size-4" />
          {t("back")}
        </Link>
      </Button>
      <section className="relative overflow-hidden rounded-[2rem] bg-[#17231f] px-6 py-7 text-white sm:px-8 sm:py-9">
        <ScanLine aria-hidden="true" className="pointer-events-none absolute -right-4 -top-8 size-52 text-white/5" />
        <h1 className="relative font-serif text-4xl font-semibold sm:text-5xl">{t("title")}</h1>
        <p className="relative mt-3 max-w-2xl text-stone-200">{t("description")}</p>
      </section>
      <BookScanner liveEnabled={process.env.BOOK_SCANNER_LIVE_ENABLED === "true" && process.env.VERCEL_ENV !== "production" && Boolean(process.env.OPENAI_API_KEY?.trim())} />
    </div>
  );
}

import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  ArrowLeft,
  BookPlus,
} from "lucide-react";

import { BookForm } from "@/components/books/book-form";
import { Button } from "@/components/ui/button";
import { InfoHint } from "@/components/ui/info-hint";

import { addBook } from "./actions";

export default async function NewBookPage() {
  const t = await getTranslations("AddBook");

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 pb-12 sm:px-6 sm:py-8 lg:px-8">
     <div className="rounded-2xl border border-amber-950/10 bg-white/90 p-3 shadow-[0_16px_45px_-32px_rgba(41,37,36,0.65)] backdrop-blur">
  <Button
    asChild
    variant="outline"
    className="h-11 w-fit rounded-xl border-stone-200 bg-white px-4 text-stone-700 shadow-sm hover:border-amber-300 hover:bg-amber-50 hover:text-amber-950"
  >
    <Link href="/books">
      <ArrowLeft className="size-4" />
      {t("backToBooks")}
    </Link>
  </Button>
</div>

      <section className="relative overflow-hidden rounded-[2rem] border border-amber-950/10 bg-[#17231f] text-white shadow-[0_28px_80px_-42px_rgba(28,25,23,0.9)]">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -right-28 -top-32 size-96 rounded-full border border-white/10" />
          <div className="absolute -right-8 -top-16 size-72 rounded-full border border-white/10" />

          <div className="absolute bottom-0 left-1/3 h-px w-96 bg-gradient-to-r from-transparent via-amber-200/40 to-transparent" />

          <BookPlus className="absolute -bottom-16 right-10 size-72 rotate-6 text-white/[0.035]" />
        </div>

        <div className="relative px-6 py-6 sm:px-8 sm:py-8">
          <h1 className="max-w-3xl font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            {t("heroTitle")}
          </h1>

        </div>
      </section>

      <section className="mx-auto w-full max-w-4xl">
        <div className="overflow-hidden rounded-3xl border border-amber-950/10 bg-white shadow-[0_24px_70px_-40px_rgba(41,37,36,0.6)]">
          <div className="border-b border-stone-200 bg-stone-50/70 px-5 py-4 sm:px-8">
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#17231f] text-amber-100">
                <BookPlus className="size-5" />
              </div>

              <div>
                <div className="flex items-center gap-1">
                  <h2 className="font-serif text-2xl font-semibold text-stone-950">{t("formTitle")}</h2>
                  <InfoHint label={t("tipsTitle")} description={[t("tipOne"), t("tipTwo"), t("tipThree")].join("\n")} />
                </div>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-8">
            <BookForm
              action={addBook}
              submitLabel={t("submit")}
              cancelHref="/books"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
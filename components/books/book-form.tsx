"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import {
  useLocale,
  useTranslations,
} from "next-intl";
import {
  AlertCircle,
  BookOpenText,
  CalendarDays,
  Hash,
  Loader2,
  Save,
  Tags,
  UserRound,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { InfoHint } from "@/components/ui/info-hint";
import { BOOK_CATEGORIES } from "@/lib/books/book-categories";
import type {
  BookFormState,
  BookFormValues,
} from "@/types/book-form";

type BookFormAction = (
  state: BookFormState,
  formData: FormData,
) => Promise<BookFormState>;

type BookFormProps = {
  action: BookFormAction;
  submitLabel: string;
  initialValues?: BookFormValues;
  cancelHref?: string;
  autoFocusTitle?: boolean;
};

const emptyValues: BookFormValues = {
  title: "",
  author: "",
  published_year: "",
  categories: [],
  series_number: "",
};

const inputClassName =
  "h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-sm text-stone-950 outline-none transition placeholder:text-stone-400 hover:border-stone-400 focus:border-amber-700 focus:ring-4 focus:ring-amber-100 disabled:cursor-not-allowed disabled:bg-stone-100";

export function BookForm({
  action,
  submitLabel,
  initialValues = emptyValues,
  cancelHref,
  autoFocusTitle = true,
}: BookFormProps) {
  const locale = useLocale();
  const t = useTranslations("BookForm");
  const categoryT = useTranslations("Categories");

  const [state, formAction, isPending] =
    useActionState(action, {
      values: initialValues,
      errors: {},
    });

  const formRef = useRef<HTMLFormElement>(null);
  const [editedState, setEditedState] = useState<BookFormState | null>(null);
  const [confirmedState, setConfirmedState] = useState<BookFormState | null>(null);
  const showDuplicates = Boolean(state.duplicates?.length) && editedState !== state;
  const confirmedDuplicate = showDuplicates && confirmedState === state;

  // Each server response is a new review, even when the same matches are returned.
  useEffect(() => {
    formRef.current
      ?.querySelector('[data-form-feedback], [aria-invalid="true"]')
      ?.scrollIntoView({ block: "center", behavior: "auto" });
  }, [state]);

  const getCategoryLabel = (category: string) =>
    categoryT.has(category)
      ? categoryT(category)
      : category;

  const categoryCollator = new Intl.Collator(
    locale,
    {
      sensitivity: "base",
    },
  );

  const categoryOptions = Array.from(
    new Set([
      ...BOOK_CATEGORIES,
      ...state.values.categories,
    ]),
  ).sort((firstCategory, secondCategory) =>
    categoryCollator.compare(
      getCategoryLabel(firstCategory),
      getCategoryLabel(secondCategory),
    ),
  );

  const getInputClassName = (
    hasError: boolean,
  ) =>
    `${inputClassName} ${
      hasError
        ? "border-red-400 focus:border-red-600 focus:ring-red-100"
        : ""
    }`;

  return (
    <form
      ref={formRef}
      action={formAction}
      onChange={(event) => {
        if (
          event.target instanceof HTMLInputElement &&
          event.target.name === "confirmDuplicate"
        ) {
          return;
        }

        if (showDuplicates) {
          setEditedState(state);
          setConfirmedState(null);
        }
      }}
      className="space-y-8"
    >
      {state.errors.form && (
        <div
          role="alert"
          data-form-feedback
          className="flex items-start gap-3 rounded-2xl border-2 border-red-400 bg-red-50 px-4 py-4 text-base font-semibold text-red-900 shadow-sm"
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0" />

          <p className="leading-6">
            {state.errors.form}
          </p>
        </div>
      )}

      <section className="space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-900">
            <BookOpenText className="size-5" />
          </div>

          <div>
            <div className="flex items-center gap-1">
              <h3 className="font-serif text-xl font-semibold text-stone-950">{t("basicInformation")}</h3>
              <InfoHint label={t("basicInformation")} description={t("basicInformationDescription")} />
            </div>
          </div>
        </div>

        <div className="grid gap-5">
          <div className="space-y-2">
            <label
              htmlFor="title"
              className="flex items-center gap-2 text-sm font-medium text-stone-800"
            >
              <BookOpenText className="size-4 text-stone-400" />
              {t("title")}
              <span className="text-xs font-normal text-stone-500">({t("required")})</span>
            </label>

            <input
              id="title"
              name="title"
              type="text"
              defaultValue={state.values.title}
              required
              autoFocus={autoFocusTitle}
              disabled={isPending}
              placeholder={t("titlePlaceholder")}
              aria-invalid={Boolean(
                state.errors.title,
              )}
              aria-describedby={
                state.errors.title
                  ? "title-error"
                  : undefined
              }
              className={getInputClassName(
                Boolean(state.errors.title),
              )}
            />

            {state.errors.title && (
              <p
                id="title-error"
                className="flex items-center gap-1.5 text-sm font-semibold text-red-700"
              >
                <AlertCircle className="size-4" />
                {state.errors.title}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="author"
              className="flex items-center gap-2 text-sm font-medium text-stone-800"
            >
              <UserRound className="size-4 text-stone-400" />
              {t("author")}
              <span className="text-xs font-normal text-stone-500">({t("required")})</span>
            </label>

            <input
              id="author"
              name="author"
              type="text"
              defaultValue={state.values.author}
              required
              disabled={isPending}
              placeholder={t("authorPlaceholder")}
              aria-invalid={Boolean(
                state.errors.author,
              )}
              aria-describedby={
                state.errors.author
                  ? "author-error"
                  : undefined
              }
              className={getInputClassName(
                Boolean(state.errors.author),
              )}
            />

            {state.errors.author && (
              <p
                id="author-error"
                className="flex items-center gap-1.5 text-sm font-semibold text-red-700"
              >
                <AlertCircle className="size-4" />
                {state.errors.author}
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="h-px bg-stone-200" />

      <section className="space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
            <CalendarDays className="size-5" />
          </div>

          <div>
            <div className="flex items-center gap-1">
              <h3 className="font-serif text-xl font-semibold text-stone-950">{t("publicationDetails")}</h3>
              <InfoHint label={t("publicationDetails")} description={t("publicationDetailsDescription")} />
            </div>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="published_year"
              className="flex items-center gap-2 text-sm font-medium text-stone-800"
            >
              <CalendarDays className="size-4 text-stone-400" />
              {t("publicationYear")}
            </label>

            <input
              id="published_year"
              name="published_year"
              type="number"
              min="1"
              max="9999"
              step="1"
              inputMode="numeric"
              defaultValue={
                state.values.published_year
              }
              disabled={isPending}
              placeholder={t(
                "publicationYearPlaceholder",
              )}
              aria-invalid={Boolean(
                state.errors.published_year,
              )}
              aria-describedby={
                state.errors.published_year
                  ? "published-year-error"
                  : undefined
              }
              className={`${getInputClassName(Boolean(state.errors.published_year))} scroll-mt-32`}
            />

            {state.errors.published_year && (
              <p
                id="published-year-error"
                className="flex items-center gap-1.5 text-sm font-semibold text-red-700"
              >
                <AlertCircle className="size-4" />
                {state.errors.published_year}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="series_number"
              className="flex items-center gap-2 text-sm font-medium text-stone-800"
            >
              <Hash className="size-4 text-stone-400" />
              {t("seriesNumber")}
            </label>

            <input
              id="series_number"
              name="series_number"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              defaultValue={
                state.values.series_number
              }
              disabled={isPending}
              placeholder={t(
                "seriesNumberPlaceholder",
              )}
              aria-invalid={Boolean(
                state.errors.series_number,
              )}
              aria-describedby={
                state.errors.series_number
                  ? "series-number-error"
                  : undefined
              }
              className={getInputClassName(
                Boolean(
                  state.errors.series_number,
                ),
              )}
            />

            {state.errors.series_number && (
              <p
                id="series-number-error"
                className="flex items-center gap-1.5 text-sm font-semibold text-red-700"
              >
                <AlertCircle className="size-4" />
                {state.errors.series_number}
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="h-px bg-stone-200" />

      <fieldset id="book-categories" className="scroll-mt-32 space-y-5">
        <legend className="sr-only">
          {t("categories")}
        </legend>

        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
            <Tags className="size-5" />
          </div>

          <div>
            <div className="flex items-center gap-1">
              <h3 className="font-serif text-xl font-semibold text-stone-950">{t("categories")}</h3>
              <InfoHint label={t("categories")} description={t("categoriesDescription")} />
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {categoryOptions.map((category) => {
            const categoryLabel =
              getCategoryLabel(category);

            return (
              <label
                key={category}
                className="group flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-stone-200 bg-white px-3.5 py-3 text-sm text-stone-700 transition hover:border-amber-300 hover:bg-amber-50/60 has-[:checked]:border-amber-500 has-[:checked]:bg-amber-50 has-[:checked]:font-medium has-[:checked]:text-amber-950"
              >
                <input
                  type="checkbox"
                  name="categories"
                  value={category}
                  defaultChecked={state.values.categories.includes(
                    category,
                  )}
                  disabled={isPending}
                  className="size-4 shrink-0 cursor-pointer accent-amber-800 disabled:cursor-not-allowed"
                />

                <span>{categoryLabel}</span>
              </label>
            );
          })}
        </div>

        {state.errors.categories && (
          <p data-form-feedback role="alert" className="flex items-center gap-1.5 text-sm font-semibold text-red-700">
            <AlertCircle className="size-4" />
            {state.errors.categories}
          </p>
        )}
      </fieldset>

      {showDuplicates && (
        <section
          data-form-feedback
          aria-labelledby="duplicate-warning-title"
          className="overflow-hidden rounded-2xl border-2 border-amber-600 bg-amber-50 text-amber-950 shadow-md"
        >
          <div role="alert" className="flex items-start gap-3 bg-amber-200 px-4 py-4 sm:px-5">
            <AlertCircle className="mt-0.5 size-7 shrink-0 text-amber-900" />
            <div>
              <h3 id="duplicate-warning-title" className="text-lg font-bold">{t("duplicates.title")}</h3>
              <p className="mt-1 text-sm font-medium leading-6">{t("duplicates.description")}</p>
            </div>
          </div>
          <div className="space-y-4 p-4 sm:p-5">
            <ul className="max-h-64 space-y-2 overflow-y-auto">
              {state.duplicates?.map((book) => (
                <li key={book.id} className="rounded-xl border border-amber-200 bg-white px-3 py-2">
                  <Link
                    href={`/books/${book.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-words font-medium underline underline-offset-2"
                  >
                    {book.title}
                  </Link>
                  <p className="mt-1 break-words text-sm text-stone-600">
                    {book.author} · {book.published_year ?? t("duplicates.unknownYear")}
                  </p>
                </li>
              ))}
            </ul>
            <p className="text-sm leading-6">{t("duplicates.hint")}</p>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-500 bg-white p-3 font-semibold">
              <input
                type="checkbox"
                name="confirmDuplicate"
                value="yes"
                checked={confirmedDuplicate}
                disabled={isPending}
                onChange={(event) => setConfirmedState(event.target.checked ? state : null)}
                className="mt-0.5 size-5 shrink-0 accent-amber-800"
              />
              <span>{t("duplicates.confirm")}</span>
            </label>
          </div>
        </section>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-stone-200 pt-6 sm:flex-row sm:justify-end">
        {cancelHref && (
          <Button
            asChild
            type="button"
            variant="outline"
            className="border-stone-300 bg-white"
          >
            <Link href={cancelHref}>
              <X className="size-4" />
              {t("cancel")}
            </Link>
          </Button>
        )}

        <Button
          type="submit"
          disabled={isPending || (showDuplicates && !confirmedDuplicate)}
          className="bg-[#17231f] text-amber-50 shadow-md shadow-stone-950/10 hover:bg-[#22312b]"
        >
          {isPending ? (
            <>
              <Loader2
                aria-hidden="true"
                className="size-4 animate-spin"
              />
              {t("saving")}
            </>
          ) : (
            <>
              <Save className="size-4" />
              {confirmedDuplicate ? t("duplicates.saveAnyway") : submitLabel}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

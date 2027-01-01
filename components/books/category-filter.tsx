"use client";

import { ChevronDown, Search, Tags, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Popover } from "radix-ui";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { createLibraryCountFormatter } from "@/lib/books/format-library-count";

type CategoryChoice = { value: string; label: string; count?: number };

type CategoryFilterProps = {
  options: CategoryChoice[];
  selected: string[];
  getLabel: (value: string) => string;
  onChange: (values: string[]) => void;
  disabled?: boolean;
};

const visibleChipLimit = 3;

function normalizeSearch(value: string, locale: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase(locale).trim();
}

export function CategoryFilter({
  options,
  selected,
  getLabel,
  onChange,
  disabled = false,
}: CategoryFilterProps) {
  const t = useTranslations("Books");
  const locale = useLocale();
  const format = createLibraryCountFormatter(locale);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  // Keep obsolete URL-selected filters removable even when their category is no longer returned.
  const availableValues = new Set(options.map((option) => option.value));
  const allOptions: CategoryChoice[] = [
    ...options,
    ...selected.filter((value) => !availableValues.has(value)).map((value) => ({ value, label: getLabel(value) })),
  ];
  const query = normalizeSearch(search, locale);
  const visibleOptions = allOptions.filter((option) => normalizeSearch(option.label, locale).includes(query));

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      if (disabled) return;
      setDraft([...selected]);
      setSearch("");
    }
    setOpen(nextOpen);
  }

  function toggle(value: string) {
    setDraft((current) => current.includes(value)
      ? current.filter((entry) => entry !== value)
      : [...current, value]);
  }

  function apply() {
    if (disabled) return;
    if (draft.length !== selected.length || draft.some((value) => !selected.includes(value))) {
      onChange(draft);
    }
    setOpen(false);
  }

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <Popover.Root open={open} onOpenChange={handleOpenChange}>
        <Popover.Trigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            className="h-11 max-w-full justify-between gap-3 rounded-xl border-stone-300 bg-white px-3 text-stone-800 hover:border-amber-400 hover:bg-amber-50 sm:min-w-56"
          >
            <Tags className="size-4 shrink-0 text-amber-800" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-left">
              {selected.length ? t("categorySelected", { count: format.format(selected.length) }) : t("chooseCategories")}
            </span>
            <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
          </Button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={6}
            collisionPadding={12}
            aria-label={t("chooseCategories")}
            className="z-[60] flex max-h-[var(--radix-popover-content-available-height)] w-[min(24rem,calc(100vw_-_1.5rem))] flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white text-stone-950 shadow-xl"
          >
            <div className="shrink-0 border-b border-stone-200 p-3">
              <div className="flex items-center gap-2 rounded-xl border border-stone-300 px-3 focus-within:ring-2 focus-within:ring-amber-700">
                <Search className="size-4 shrink-0 text-stone-500" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label={t("searchCategories")}
                  placeholder={t("searchCategories")}
                  className="h-11 w-full min-w-0 bg-transparent text-base outline-none"
                />
              </div>
            </div>
            <div className="min-h-0 max-h-64 flex-1 overflow-y-auto overscroll-contain p-2" role="group" aria-label={t("categoryFilter")}>
              {visibleOptions.length === 0 ? (
                <p className="p-3 text-sm text-stone-600">{t("noCategoryMatches")}</p>
              ) : visibleOptions.map((option) => (
                <label key={option.value} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 hover:bg-amber-50 has-[:checked]:bg-amber-100/70">
                  <input
                    type="checkbox"
                    checked={draft.includes(option.value)}
                    onChange={() => toggle(option.value)}
                    className="size-4 shrink-0 accent-[#17231f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
                  />
                  <span className="min-w-0 flex-1 break-words text-sm">{option.label}</span>
                  {option.count !== undefined && <span className="shrink-0 text-xs tabular-nums text-stone-600">{format.format(option.count)}</span>}
                </label>
              ))}
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-stone-200 p-3">
              <Button type="button" variant="ghost" size="sm" disabled={draft.length === 0} onClick={() => setDraft([])}>
                {t("clearCategories")}
              </Button>
              <Button type="button" size="sm" disabled={disabled} onClick={apply} className="bg-[#17231f] text-amber-50 hover:bg-[#22312b]">
                {t("applyCategories")} ({format.format(draft.length)})
              </Button>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      {selected.slice(0, visibleChipLimit).map((value) => (
        <button
          key={value}
          type="button"
          disabled={disabled}
          aria-label={t("removeCategory", { category: getLabel(value) })}
          onClick={() => onChange(selected.filter((entry) => entry !== value))}
          className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-sm text-amber-950 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 disabled:opacity-50"
        >
          <span className="truncate">{getLabel(value)}</span>
          <X className="size-3.5 shrink-0" aria-hidden="true" />
        </button>
      ))}
      {selected.length > visibleChipLimit && (
        <span className="text-sm text-stone-600">{t("moreCategories", { count: format.format(selected.length - visibleChipLimit) })}</span>
      )}
    </div>
  );
}

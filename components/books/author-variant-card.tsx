"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ExternalLink, Loader2, UsersRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { standardizeAuthorGroup, type AuthorStandardizationState } from "@/app/books/maintenance/author-actions";
import type { AuthorVariantGroup } from "@/lib/books/author-variants";

export function AuthorVariantCard({ group, page }: { group: AuthorVariantGroup; page: number }) {
  const t = useTranslations("Maintenance.authors");
  const [target, setTarget] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [state, action, pending] = useActionState(standardizeAuthorGroup.bind(null, group, page), { error: null } as AuthorStandardizationState);
  const selected = group.variants.find(item => item.name === target);
  const affected = selected ? group.bookCount - selected.bookIds.length : 0;
  return <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 p-5">
      <h3 className="flex min-w-0 items-center gap-2 break-words font-serif text-xl font-semibold"><UsersRound className="size-5 shrink-0 text-amber-800" />{group.variants[0].name}</h3>
      <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-950">{t("variants", { count: group.variants.length })}</span>
    </header>
    <ul className="divide-y divide-stone-200">
      {group.variants.map(item => <li key={item.name} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
        <div className="min-w-0"><p className="whitespace-pre-wrap break-words font-medium">“{item.name}”</p><p className="text-sm text-stone-600">{t("bookCount", { count: item.bookIds.length })}</p></div>
        <Button asChild size="sm" variant="outline"><Link href={`/books/${item.bookIds[0]}`} target="_blank" rel="noopener noreferrer"><ExternalLink className="size-4" />{t("sample")}</Link></Button>
      </li>)}
    </ul>
    <form action={action} className="space-y-4 border-t border-stone-200 bg-stone-50 p-5">
      <label className="block space-y-2 text-sm font-semibold">
        <span>{t("choose")}</span>
        <select name="target" value={target} required disabled={pending} onChange={event => { setTarget(event.target.value); setConfirmed(false); }} className="block h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm text-stone-950 sm:max-w-md">
          <option value="">{t("placeholder")}</option>
          {group.variants.map(item => <option key={item.name} value={item.name}>“{item.name}”</option>)}
        </select>
      </label>
      {selected && <>
        <p className="text-sm text-stone-700">{t("affected", { count: affected, name: selected.name })}</p>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-400 bg-amber-50 p-3 text-sm font-medium text-amber-950">
          <input type="checkbox" name="confirmed" value="yes" checked={confirmed} disabled={pending} onChange={event => setConfirmed(event.target.checked)} className="mt-0.5 size-5 shrink-0 accent-amber-800" />
          <span>{t("confirm")}</span>
        </label>
      </>}
      {state.error && <p role="alert" className="rounded-xl border-2 border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-900">{state.error}</p>}
      <Button type="submit" disabled={pending || !selected || !confirmed || affected === 0} className="h-11 bg-[#17231f] text-amber-50 hover:bg-[#22312b]">
        {pending ? <><Loader2 className="size-4 animate-spin" />{t("saving")}</> : t("apply")}
      </Button>
    </form>
  </article>;
}

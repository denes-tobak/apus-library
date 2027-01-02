"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useTranslations } from "next-intl";
import { Camera, ImagePlus, ScanLine, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { LiveScanError, scanWithOpenAI } from "@/lib/books/scanner/browser-provider";
import {
  isCompleteCandidate,
  mockScanProvider,
  SCAN_IMAGE_TYPES,
  validateScanImage,
  type ScanCandidate,
  type ScanMode,
} from "@/lib/books/scanner/mock-provider";

type CandidateDraft = ScanCandidate & { selected: boolean };
type ChosenImage = { file: File; url: string };

export function BookScanner({ liveEnabled }: { liveEnabled: boolean }) {
  const t = useTranslations("BookScanner");
  const [mode, setMode] = useState<ScanMode>("shelf");
  const [image, setImage] = useState<ChosenImage | null>(null);
  const [decoded, setDecoded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<CandidateDraft[] | null>(null);
  const [scanning, setScanning] = useState(false);
  const [live, setLive] = useState(false);
  const [consent, setConsent] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const request = useRef(0);

  useEffect(() => {
    return () => {
      if (image) URL.revokeObjectURL(image.url);
    };
  }, [image]);

  function clearResults() {
    request.current++;
    setCandidates(null);
    setScanning(false);
    setError(null);
  }

  function clearImage() {
    clearResults();
    setImage(null);
    setDecoded(false);
    setConsent(false);
  }

  function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    const issue = validateScanImage(file);
    if (issue) {
      setError(issue);
      return;
    }
    clearResults();
    setDecoded(false);
    setConsent(false);
    setImage({ file, url: URL.createObjectURL(file) });
  }

  function changeMode(next: ScanMode) {
    if (next === mode) return;
    clearResults();
    setMode(next);
  }

  async function scan() {
    if (!image || !decoded || scanning || (live && (!liveEnabled || !consent))) return;
    const currentRequest = ++request.current;
    setError(null);
    setCandidates(null);
    setScanning(true);
    try {
      const results = live ? await scanWithOpenAI(image.file, mode) : await mockScanProvider.scan(image.file, mode);
      if (currentRequest !== request.current) return;
      setCandidates(results.map(row => ({ ...row, selected: isCompleteCandidate(row) && !row.needsReview })));
    } catch (error) {
      if (currentRequest === request.current) setError(error instanceof LiveScanError ? error.code : live ? "liveFailed" : "scanFailed");
    } finally {
      if (currentRequest === request.current) { setScanning(false); if (live) setConsent(false); }
    }
  }

  function updateCandidate(id: string, patch: Partial<Pick<CandidateDraft, "title" | "author" | "selected">>) {
    setCandidates(rows => rows?.map(row => row.id === id ? { ...row, ...patch } : row) ?? null);
  }

  const selected = candidates?.filter(row => row.selected) ?? [];
  const readyCount = selected.filter(isCompleteCandidate).length;
  const panel = "rounded-3xl border border-amber-950/10 bg-white p-5 shadow-sm sm:p-7";
  const inputStyle = "mt-1 h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-stone-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600";

  return (
    <div className="space-y-5">
      {liveEnabled && (
        <fieldset className={panel} disabled={scanning}>
          <legend className="sr-only">{t("providerTitle")}</legend>
          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2 rounded-xl border border-stone-200 p-3">
              <input type="radio" name="scan-provider" checked={!live} onChange={() => { clearResults(); setConsent(false); setLive(false); }} />
              {t("demoTitle")}
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-stone-200 p-3">
              <input type="radio" name="scan-provider" checked={live} onChange={() => { clearResults(); setConsent(false); setLive(true); }} />
              {t("liveTitle")}
            </label>
          </div>
        </fieldset>
      )}
      <div role="note" className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-amber-950">
        <p className="font-semibold">{t(live ? "liveTitle" : "demoTitle")}</p>
        <p className="mt-1 text-sm">{t(live ? "liveDescription" : "demoDescription")}</p>
      </div>
      <div className={panel}>
        <fieldset disabled={scanning}>
          <legend className="font-serif text-2xl font-semibold">{t("modeTitle")}</legend>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {(["single", "shelf"] as const).map(value => (
              <label key={value} className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm sm:text-base ${mode === value ? "border-[#17231f] bg-[#17231f] text-white" : "border-stone-200 bg-stone-50 text-stone-800"}`}>
                <input type="radio" name="scan-mode" checked={mode === value} onChange={() => changeMode(value)} className="size-4 shrink-0 accent-amber-500" />
                {t(value)}
              </label>
            ))}
          </div>
        </fieldset>
        <input ref={camera} type="file" accept={SCAN_IMAGE_TYPES.join(",")} capture="environment" onChange={chooseImage} hidden />
        <input ref={gallery} type="file" accept={SCAN_IMAGE_TYPES.join(",")} onChange={chooseImage} hidden />
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <Button type="button" className="h-12" disabled={scanning} onClick={() => camera.current?.click()}><Camera />{t("camera")}</Button>
          <Button type="button" variant="outline" className="h-12" disabled={scanning} onClick={() => gallery.current?.click()}><ImagePlus />{t("gallery")}</Button>
        </div>
        <p className="mt-2 text-sm text-stone-600">{t("fileHint")}</p>
        {image && (
          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-sm font-medium">{image.file.name}</p>
              <Button type="button" variant="outline" disabled={scanning} onClick={clearImage} className="h-10"><X />{t("removeImage")}</Button>
            </div>
            {/* Local object URL only; Next image optimization must not upload it. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={image.url} src={image.url} alt={t("preview")} className="max-h-[420px] w-full rounded-xl bg-stone-100 object-contain"
              onLoad={() => setDecoded(true)}
              onError={() => { clearImage(); setError("invalidImage"); }} />
            {live && candidates === null && (
              <label className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm">
                <input type="checkbox" checked={consent} disabled={scanning} onChange={event => setConsent(event.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#17231f]" />
                {t("consent")}
              </label>
            )}
            {candidates === null && <Button type="button" disabled={!decoded || scanning || (live && (!consent || !liveEnabled))} onClick={scan} className="h-12 w-full sm:w-auto"><ScanLine />{scanning ? t(live ? "liveScanning" : "scanning") : t(live ? "liveScan" : "scan")}</Button>}
          </div>
        )}
        {error && <p role="alert" className="mt-4 rounded-xl border border-red-300 bg-red-50 p-4 font-medium text-red-900">{t(error)}</p>}
      </div>

      {candidates !== null && (
        <section className={panel} aria-labelledby="scan-results-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="scan-results-heading" className="font-serif text-2xl font-semibold">{t(live ? "liveResults" : "results", { count: candidates.length })}</h2>
            <Button type="button" variant="outline" className="h-10" onClick={() => { clearResults(); setConsent(false); }}>{t("clearResults")}</Button>
          </div>
          <div className="mt-4 space-y-3">
            {candidates.length === 0 && <p className="text-sm text-stone-600">{t("noResults")}</p>}
            {candidates.map((row, index) => (
              <div key={row.id} className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 font-medium">
                    <input type="checkbox" checked={row.selected} onChange={e => updateCandidate(row.id, { selected: e.target.checked })} className="size-5 accent-[#17231f]" />
                    {t("selectBook", { number: index + 1 })}
                  </label>
                  <Button type="button" variant="ghost" className="size-10" aria-label={t("removeBook", { number: index + 1 })} onClick={() => setCandidates(rows => rows?.filter(item => item.id !== row.id) ?? null)}><Trash2 className="text-red-700" /></Button>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-medium">{t("bookTitle")}
                    <input className={inputStyle} value={row.title ?? ""} onChange={e => updateCandidate(row.id, { title: e.target.value })} />
                  </label>
                  <label className="text-sm font-medium">{t("author")}
                    <input className={inputStyle} value={row.author ?? ""} onChange={e => updateCandidate(row.id, { author: e.target.value })} />
                  </label>
                </div>
                {!isCompleteCandidate(row) ? <p className="mt-3 text-sm font-medium text-amber-800">{t("missingFields")}</p> : row.needsReview ? <p className="mt-3 text-sm text-stone-600">{t("reviewFields")}</p> : null}
              </div>
            ))}
          </div>
          <div role="status" className="mt-5 rounded-xl bg-stone-100 p-4">
            <p className="font-semibold">{t("selectedCount", { count: selected.length })} · {t("readyCount", { count: readyCount })}</p>
            <p className="mt-1 text-sm text-stone-600">{t(live ? "liveNoSave" : "noSave")}</p>
          </div>
        </section>
      )}
    </div>
  );
}

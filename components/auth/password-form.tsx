"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";

export function PasswordForm({ recovery, expired = false }: { recovery: boolean; expired?: boolean }) {
  const t = useTranslations("Password");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (password.length < 8) { setMessage(t("short")); return; }
    if (password !== form.get("confirm")) { setMessage(t("mismatch")); return; }
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) { setMessage(t("expired")); return; }
      if (!recovery) {
        const { error } = await supabase.auth.signInWithPassword({
          email: user.email ?? "", password: String(form.get("current") ?? ""),
        });
        if (error) { setMessage(t("invalidCurrent")); return; }
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) { setMessage(t("failed")); return; }
      setSaved(true);
      setMessage(t("saved"));
      await supabase.auth.signOut();
    } catch { setMessage(t("failed")); }
    finally { setBusy(false); }
  }
  return <main className="min-h-screen bg-[#f3efe7] px-4 py-20">
    <section className="mx-auto max-w-md space-y-5 rounded-3xl bg-white p-8 shadow-xl">
      <h1 className="font-serif text-3xl font-semibold">{t(recovery ? "requestTitle" : "change")}</h1>
      {expired ? <p role="alert">{t("expired")}</p> : !saved && <form onSubmit={submit} className="space-y-4">
        {!recovery && <div><label htmlFor="current">{t("current")}</label><input id="current" name="current" type="password" autoComplete="current-password" required className="w-full rounded-xl border p-3" /></div>}
        <div><label htmlFor="password">{t("newPassword")}</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="w-full rounded-xl border p-3" /></div>
        <div><label htmlFor="confirm">{t("confirm")}</label><input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required className="w-full rounded-xl border p-3" /></div>
        <button disabled={busy} className="w-full rounded-xl bg-[#17231f] p-3 text-white disabled:opacity-50">{t("save")}</button>
      </form>}
      {message && <p role="status">{message}</p>}
      {expired && <Link href="/forgot-password" className="block underline">{t("forgot")}</Link>}
      <Link href={recovery || saved ? "/login" : "/dashboard"} className="underline">{recovery || saved ? t("back") : "Apus Library"}</Link>
    </section>
  </main>;
}

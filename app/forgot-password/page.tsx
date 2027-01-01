"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const t = useTranslations("Password");
  const login = useTranslations("Login");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [cooldown, setCooldown] = useState(false);
  useEffect(() => {
    if (!cooldown) return;
    const timeout = window.setTimeout(() => setCooldown(false), 60000);
    return () => window.clearTimeout(timeout);
  }, [cooldown]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || cooldown) return;
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setBusy(true);
    setMessage("");
    try {
      const { error } = await createClient().auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + "/auth/recovery",
      });
      if (error?.status === 429 || error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
        setMessage(t("rateLimited"));
        setCooldown(true);
      } else {
        setMessage(error ? t("failed") : t("sent"));
        if (!error) setCooldown(true);
      }
    } catch { setMessage(t("failed")); }
    finally { setBusy(false); }
  }
  return <main className="min-h-screen bg-[#f3efe7] px-4 py-20">
    <section className="mx-auto max-w-md space-y-5 rounded-3xl bg-white p-8 shadow-xl">
      <h1 className="font-serif text-3xl font-semibold">{t("requestTitle")}</h1>
      <p>{t("requestDescription")}</p>
      <form onSubmit={submit} className="space-y-4">
        <label htmlFor="email">{login("email")}</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="w-full rounded-xl border p-3" />
        <button disabled={busy || cooldown} className="w-full rounded-xl bg-[#17231f] p-3 text-white disabled:opacity-50">{t("send")}</button>
      </form>
      {message && <p role="status">{message}</p>}
      <Link href="/login" className="underline">{t("back")}</Link>
    </section>
  </main>;
}

"use server";

import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { recoveryCookieName } from "@/lib/auth/recovery-grant";
import { hasRecoveryGrant } from "@/lib/auth/recovery-session";

export async function savePassword(mode: "recovery" | "change", form: FormData) {
  if (mode !== "recovery" && mode !== "change") return "failed";
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return "short";
  if (password !== form.get("confirm")) return "mismatch";

  try {
    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return "expired";

    if (mode === "recovery") {
      if (!(await hasRecoveryGrant(supabase))) return "expired";
    } else {
      const current = form.get("current");
      if (typeof current !== "string" || !current || !user.email) return "invalidCurrent";
      const { data, error } = await supabase.auth.signInWithPassword({ email: user.email, password: current });
      if (error || data.user?.id !== user.id) return "invalidCurrent";
    }

    const { error } = await supabase.auth.updateUser({ password });
    if (error) return "failed";

    (await cookies()).delete(recoveryCookieName);
    await supabase.auth.signOut();
    return "saved";
  } catch {
    return "failed";
  }
}

import { PasswordForm } from "@/components/auth/password-form";
import { createClient } from "@/lib/supabase/server";
import { recoverySecret } from "@/lib/auth/recovery-grant";
import { hasRecoveryGrant } from "@/lib/auth/recovery-session";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const configurationMissing = !recoverySecret() || error === "configuration";
  const expired = !!error || configurationMissing || !(await hasRecoveryGrant(supabase));
  return <PasswordForm recovery expired={expired} configurationMissing={configurationMissing} />;
}

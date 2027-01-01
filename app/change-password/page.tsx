import { redirect } from "next/navigation";
import { PasswordForm } from "@/components/auth/password-form";
import { createClient } from "@/lib/supabase/server";

export default async function ChangePasswordPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return <PasswordForm recovery={false} />;
}

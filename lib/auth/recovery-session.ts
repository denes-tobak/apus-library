import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { recoveryCookieName, recoverySecret, verifyRecoveryGrant, type RecoverySession } from "./recovery-grant";

type Client = Awaited<ReturnType<typeof createClient>>;

export async function getRecoverySession(supabase: Client, accessToken?: string): Promise<RecoverySession | null> {
  const { data: { user }, error: userError } = await supabase.auth.getUser(accessToken);
  if (userError || !user) return null;
  const { data, error } = await supabase.auth.getClaims(accessToken);
  const claims = data?.claims;
  if (error || claims?.sub !== user.id || typeof claims.session_id !== "string" || !claims.session_id) return null;
  return { userId: user.id, sessionId: claims.session_id };
}

export async function hasRecoveryGrant(supabase: Client): Promise<boolean> {
  const secret = recoverySecret();
  const grant = (await cookies()).get(recoveryCookieName)?.value;
  if (!secret || !grant) return false;
  const session = await getRecoverySession(supabase);
  return !!session && verifyRecoveryGrant(grant, session, secret);
}

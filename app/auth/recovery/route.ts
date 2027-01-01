import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createRecoveryGrant, recoveryCookieName, recoveryLifetimeSeconds, recoverySecret } from "@/lib/auth/recovery-grant";
import { getRecoverySession } from "@/lib/auth/recovery-session";

export async function GET(request: NextRequest) {
  function redirectToReset(error?: string) {
    const url = new URL("/reset-password", request.url);
    if (error) url.searchParams.set("error", error);
    const response = NextResponse.redirect(url);
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  const secret = recoverySecret();
  if (!secret) return redirectToReset("configuration");

  const code = request.nextUrl.searchParams.get("code");
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const supabase = await createClient();
  const expired = () => {
    const response = redirectToReset("expired");
    response.cookies.delete(recoveryCookieName);
    return response;
  };

  if ((!code && !tokenHash) || (code && tokenHash)) return expired();

  // Token hashes are verified explicitly as recovery. PKCE exposes the recovery
  // redirect type recorded by Supabase's recovery request.
  try {
    let accessToken: string | undefined;
    if (tokenHash) {
      const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
      if (!error) accessToken = data.session?.access_token;
    } else if (code) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error && "redirectType" in data && data.redirectType === "recovery") {
        accessToken = data.session?.access_token;
      }
    }
    if (!accessToken) return expired();
    const session = await getRecoverySession(supabase, accessToken);
    if (!session) return expired();
    const response = redirectToReset();
    response.cookies.set(recoveryCookieName, createRecoveryGrant(session, secret), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: recoveryLifetimeSeconds,
    });
    return response;
  } catch {
    return expired();
  }
}

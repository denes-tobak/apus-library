import { createHmac, timingSafeEqual } from "node:crypto";

export const recoveryLifetimeSeconds = 15 * 60;
export const recoveryCookieName = "apus-password-recovery";

export type RecoverySession = { userId: string; sessionId: string };

export function recoverySecret(): string | null {
  const secret = process.env.PASSWORD_RECOVERY_SECRET;
  return secret && secret.length >= 32 ? secret : null;
}

function signature(session: RecoverySession, expires: number, secret: string): string {
  return createHmac("sha256", secret)
    .update(JSON.stringify(["apus-recovery-v1", session.userId, session.sessionId, expires]))
    .digest("hex");
}

export function createRecoveryGrant(session: RecoverySession, secret: string, now = Date.now()): string {
  const expires = now + recoveryLifetimeSeconds * 1000;
  return `${expires}.${signature(session, expires, secret)}`;
}

export function verifyRecoveryGrant(grant: string | undefined, session: RecoverySession, secret: string, now = Date.now()): boolean {
  if (!grant || !/^\d{13}\.[a-f0-9]{64}$/.test(grant)) return false;
  const [rawExpires, rawSignature] = grant.split(".");
  const expires = Number(rawExpires);
  if (!Number.isSafeInteger(expires) || expires <= now || expires > now + recoveryLifetimeSeconds * 1000) return false;
  return timingSafeEqual(Buffer.from(rawSignature, "hex"), Buffer.from(signature(session, expires, secret), "hex"));
}

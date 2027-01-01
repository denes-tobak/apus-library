import test from "node:test";
import assert from "node:assert/strict";
import { createRecoveryGrant, verifyRecoveryGrant, recoveryLifetimeSeconds } from "../lib/auth/recovery-grant.ts";

const secret = "test-only-random-secret-at-least-32-characters";
const session = {userId:"user-1",sessionId:"session-1"};
const now = 1800000000000;
const grant = createRecoveryGrant(session,secret,now);

test("valid recovery grant is accepted until expiry",()=>{
  assert.equal(verifyRecoveryGrant(grant,session,secret,now),true);
  assert.equal(verifyRecoveryGrant(grant,session,secret,now+recoveryLifetimeSeconds*1000),false);
});
test("missing and malformed grants fail closed",()=>{
  for(const invalid of [undefined,"","garbage",grant+".x"]) assert.equal(verifyRecoveryGrant(invalid,session,secret,now),false);
});
test("normal or different session and different user cannot reuse grant",()=>{
  assert.equal(verifyRecoveryGrant(grant,{...session,sessionId:"normal-login"},secret,now),false);
  assert.equal(verifyRecoveryGrant(grant,{...session,userId:"user-2"},secret,now),false);
});
test("tampering with expiry or signature and using a different signing secret fails",()=>{
  const [expiry, sig] = grant.split(".");
  assert.equal(verifyRecoveryGrant(`${Number(expiry)-1}.${sig}`,session,secret,now),false);
  assert.equal(verifyRecoveryGrant(`${expiry}.${sig[0]==="a"?"b":"a"}${sig.slice(1)}`,session,secret,now),false);
  assert.equal(verifyRecoveryGrant(grant,session,secret+"different",now),false);
});

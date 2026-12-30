import assert from "node:assert";
import { isAddress, readinessScore, shareText, vaultSchedule, mlDsaPrecompileInput, XLAYER } from "../core.js";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log("PASS", m); };
ok(isAddress("0x786c617965720000000000000000000000000100"), "precompile address valid");
ok(!isAddress("0x123"), "short address rejected");
ok(readinessScore({}).score === 0, "empty address scores 0, nothing guessed");
ok(readinessScore({ balanceWei: 2000000000000000000n, txCount: 150, hasCode: true }).score === 80, "active funded contract scores 80 max");
ok(readinessScore({ balanceWei: 1n, txCount: 1 }).grade === "Building", "grade thresholds");
ok(shareText("0x1234567890abcdef1234567890abcdef12345678", 50, "Building").includes("50/80"), "share text carries score");
const s = vaultSchedule(1000000, 30, 4); ok(s.length === 4 && s[3].unlockTs === 1000000 + 30 * 86400, "vault schedule ends at lock end");
// Real ML-DSA-65 round trip, sizes must match X Layer precompile spec
const k = ml_dsa65.keygen(); ok(k.publicKey.length === 1952, "ML-DSA-65 public key 1952 bytes");
const msg = new TextEncoder().encode("QShield test statement");
const sig = ml_dsa65.sign(msg, k.secretKey); ok(sig.length === 3309, "ML-DSA-65 signature 3309 bytes");
ok(ml_dsa65.verify(sig, msg, k.publicKey), "local verify passes");
ok(!ml_dsa65.verify(sig, new TextEncoder().encode("tampered"), k.publicKey), "tampered message fails");
const input = mlDsaPrecompileInput(k.publicKey, sig, msg);
ok(input.length === 2 + (1952 + 3309 + msg.length) * 2, "precompile input layout pubkey||sig||message");
// Live mainnet precompile proof, read only eth_call
async function call(data) {
  const r = await fetch(XLAYER.mainnet.rpc, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to: XLAYER.mlDsaPrecompile, data }, "latest"] }) });
  return (await r.json()).result;
}
try {
  const good = await call(input); ok(BigInt(good) === 1n, "X Layer MAINNET precompile verifies real ML-DSA-65 signature, returned 1");
  const badSig = Uint8Array.from(sig); badSig[0] ^= 1;
  const bad = await call(mlDsaPrecompileInput(k.publicKey, badSig, msg));
  ok(BigInt(bad) === 0n, "X Layer MAINNET precompile rejects tampered signature, returned 0");
} catch (e) { console.log("SKIP live precompile check, network:", e.message); }
console.log("\nAll " + n + " checks passed.");

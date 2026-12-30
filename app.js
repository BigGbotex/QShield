import { XLAYER, isAddress, readinessScore, shareText, vaultSchedule, bytesToHex, mlDsaPrecompileInput } from "./core.js";
const $ = (id) => document.getElementById(id);
async function rpc(method, params) {
  const r = await fetch(XLAYER.mainnet.rpc, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
  const j = await r.json(); if (j.error) throw new Error(j.error.message || "RPC error"); return j.result;
}
rpc("eth_blockNumber", []).then((b) => { $("blockNum").textContent = parseInt(b, 16).toLocaleString(); })
  .catch(() => { $("blockNum").textContent = "RPC busy"; });

let lastShare = "";
async function check(addr) {
  $("scoreErr").textContent = ""; $("scoreOut").hidden = true;
  if (!isAddress(addr)) { $("scoreErr").textContent = "Enter a valid 0x address, 42 characters."; return; }
  $("checkBtn").textContent = "Reading X Layer…";
  try {
    const [bal, nonce, code] = await Promise.all([
      rpc("eth_getBalance", [addr, "latest"]), rpc("eth_getTransactionCount", [addr, "latest"]), rpc("eth_getCode", [addr, "latest"]),
    ]);
    const res = readinessScore({ balanceWei: BigInt(bal), txCount: parseInt(nonce, 16), hasCode: code !== "0x" });
    $("scoreNum").textContent = res.score; $("grade").textContent = res.grade.toUpperCase();
    $("reasons").innerHTML = res.reasons.map((r) => "<li>" + r + "</li>").join("");
    lastShare = shareText(addr, res.score, res.grade); $("scoreOut").hidden = false;
  } catch (e) { $("scoreErr").textContent = "Live RPC read failed: " + e.message + ". Try again, no score was guessed."; }
  $("checkBtn").textContent = "Check score";
}
$("checkBtn").onclick = () => check($("addr").value.trim());
document.querySelectorAll("[data-addr]").forEach((b) => b.onclick = () => { $("addr").value = b.dataset.addr; check(b.dataset.addr); });
$("shareBtn").onclick = async () => { await navigator.clipboard.writeText(lastShare); $("shareMsg").textContent = "Copied. Post it on X."; };

// Real ML-DSA-65 via @noble/post-quantum, loaded as a module. Secret stays in memory only.
let keys = null, statement = "", signature = null;
$("keyBtn").onclick = async () => {
  $("pqErr").textContent = ""; $("keyBtn").textContent = "Generating…";
  try {
    const { ml_dsa65 } = await import("https://esm.sh/@noble/post-quantum@0.8.1/ml-dsa.js");
    window.__ml = ml_dsa65; keys = ml_dsa65.keygen();
    const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", keys.publicKey))].map((x) => x.toString(16).padStart(2, "0")).join("");
    $("pqOut").hidden = false;
    $("pqOut").innerHTML = "Public key: 1,952 bytes<br>SHA-256 of public key: " + hash + "<br>Secret key: 4,032 bytes, held in this page only, never sent anywhere.";
    $("signBtn").disabled = false; $("keyBtn").textContent = "Keypair ready";
  } catch (e) { $("pqErr").textContent = "PQ library failed to load: " + e.message; $("keyBtn").textContent = "Generate keypair"; }
};
$("signBtn").onclick = () => {
  const handle = $("handle").value.trim() || "@creator", token = $("tokenName").value.trim() || "my launch";
  statement = "QShield launch statement. I am " + handle + ", creator of " + token + " on X Layer. My dev allocation locks in QShieldVault and unlocks only on the public schedule. Signed with ML-DSA-65 at " + new Date().toISOString();
  signature = window.__ml.sign(new TextEncoder().encode(statement), keys.secretKey);
  $("pqOut").innerHTML += "<br><br>Statement: " + statement + "<br>Signature: 3,309 bytes, starts " + bytesToHex(signature.slice(0, 16)) + "…";
  $("verifyBtn").disabled = false; $("badge").hidden = false;
  $("badgeSub").textContent = handle + " · " + token + " · ML-DSA-65 identity";
};
$("verifyBtn").onclick = async () => {
  $("verifyBtn").textContent = "Verifying…";
  try {
    const input = mlDsaPrecompileInput(keys.publicKey, signature, new TextEncoder().encode(statement));
    const out = await rpc("eth_call", [{ to: XLAYER.mlDsaPrecompile, data: input }, "latest"]);
    const ok = BigInt(out) === 1n;
    $("pqOut").innerHTML += "<br><br>X Layer mainnet precompile " + XLAYER.mlDsaPrecompile + " returned " + out + " = " + (ok ? "VALID. The chain itself verified your post-quantum signature." : "INVALID.");
    $("badgeState").textContent = ok ? "CHAIN VERIFIED" : "INVALID";
  } catch (e) { $("pqErr").textContent = "Mainnet verification call failed: " + e.message; }
  $("verifyBtn").textContent = "Verify on mainnet";
};
$("schedBtn").onclick = () => {
  const s = vaultSchedule(Math.floor(Date.now() / 1000), Number($("lockDays").value), Number($("tranches").value));
  $("schedOut").innerHTML = s.map((t) => "<li>Tranche " + t.tranche + ": " + t.percent + "% unlocks " + new Date(t.unlockTs * 1000).toUTCString() + " (demo schedule)</li>").join("");
};
$("schedBtn").click();

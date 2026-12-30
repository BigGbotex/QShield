// QShield core: transparent scoring, shared by browser and tests. No fake data.
export const XLAYER = {
  mainnet: { chainId: 196, rpc: "https://rpc.xlayer.tech", name: "X Layer Mainnet" },
  testnet: { chainId: 1952, rpc: "https://testrpc.xlayer.tech", name: "X Layer Testnet" },
  mlDsaPrecompile: "0x786c617965720000000000000000000000000100",
  slhDsaPrecompile: "0x786c617965720000000000000000000000000101",
};
export const isAddress = (s) => /^0x[0-9a-fA-F]{40}$/.test(String(s || "").trim());
// Score from real RPC facts only. Max 100. Every point is explained in reasons.
export function readinessScore({ balanceWei = 0n, txCount = 0, isContract = false, hasCode = false } = {}) {
  let score = 0; const reasons = [];
  const bal = Number(balanceWei) / 1e18;
  if (txCount > 0) { score += 20; reasons.push("+20 active on X Layer, " + txCount + " transactions sent"); }
  else reasons.push("+0 no transactions sent yet, new or dormant address");
  if (txCount >= 10) { score += 15; reasons.push("+15 established activity, 10 or more transactions"); }
  if (txCount >= 100) { score += 10; reasons.push("+10 power user activity, 100 or more transactions"); }
  if (bal > 0) { score += 15; reasons.push("+15 holds OKB for gas, " + bal.toFixed(4) + " OKB"); }
  else reasons.push("+0 zero OKB balance, cannot pay gas or lock tokens today");
  if (bal >= 1) { score += 10; reasons.push("+10 healthy gas reserve, 1 OKB or more"); }
  if (isContract || hasCode) { score += 10; reasons.push("+10 contract code deployed at this address"); }
  reasons.push("PQ identity, vault lock and SBT points are earned in the creator flow below, not guessed here");
  return { score: Math.min(score, 80), maxFromChainFacts: 80, reasons, grade: score >= 60 ? "Strong" : score >= 35 ? "Building" : "Exposed" };
}
export function shareText(address, score, grade) {
  return "My X Layer Quantum Readiness Score: " + score + "/80 chain points (" + grade + "). Address " + address.slice(0, 6) + "..." + address.slice(-4) + ". Check yours with QShield, quantum-secured launches on X Layer. Rugs cannot sign.";
}
export function vaultSchedule(startTs, totalDays, tranches) {
  const out = []; const step = Math.floor((totalDays * 86400) / tranches);
  for (let i = 1; i <= tranches; i++) out.push({ tranche: i, unlockTs: startTs + step * i, percent: Math.round(100 / tranches) });
  return out;
}
export const bytesToHex = (b) => "0x" + [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
export function mlDsaPrecompileInput(publicKey, signature, messageBytes) {
  const all = new Uint8Array(publicKey.length + signature.length + messageBytes.length);
  all.set(publicKey, 0); all.set(signature, publicKey.length); all.set(messageBytes, publicKey.length + signature.length);
  return bytesToHex(all);
}

# QShield

Quantum-secured launches. Rugs cannot sign.

QShield is the post-quantum trust layer for Pump.fun launches on X Layer. Creators lock dev allocation in a timelocked vault and prove intent with ML-DSA-65 signatures verified by X Layer mainnet itself. Traders check a Quantum Readiness Score before they ape. Agents check creator identity through an MCP ready API design.

Built fresh for X Layer x Pump.fun Post-Quantum Season, deadline Jan 6 2027 23:59 UTC. Independent project, not affiliated with or endorsed by OKX or Pump.fun. Visual language follows premium exchange terminal conventions, QShield identity is its own.

## Verified post-quantum facts, checked Dec 30 2026

- ML-DSA-65 precompile: `0x786c617965720000000000000000000000000100`. Input is public key 1952 bytes, signature 3309 bytes, then message. Returns 32 byte word, 1 valid, 0 invalid.
- SLH-DSA-SHA2-128s precompile: `0x786c617965720000000000000000000000000101`. Input is public key 32, message 32, signature 7856.
- X Layer mainnet chain 196, RPC https://rpc.xlayer.tech. Testnet chain 1952, RPC https://testrpc.xlayer.tech.
- We generated a real ML-DSA-65 keypair with @noble/post-quantum 0.8.1, signed a statement, and called the mainnet precompile read only. It returned 1 for the valid signature and 0 for a tampered signature. Run `npm test` to reproduce.
- Sources: OKX learn post-quantum page (testnet launch Dec 12), xlayer-reth v0.0.8.2 activation mainnet block 79,227,000, OKX mainnet announcement Dec 24 2026 reported by exchange.news, ashlar.live precompile docs with independent mainnet calls Dec 26, okx/xlayer-sdk repository. Note the SDK README originally said testnet only and gas not final. Our live mainnet call is the proof we rely on, addresses and gas could still change.
- Account transaction signatures on X Layer remain ECDSA. QShield adds PQ creator intent at contract level. It does not claim PQ accounts.

## What works today

- Quantum Readiness Score from live X Layer RPC facts only: balance, transaction count, deployed code. Transparent reasons, share text. Max 80 chain points, remaining trust points come from PQ identity and vault lock, never guessed.
- Creator PQ identity: browser ML-DSA-65 keygen and signing, secret never leaves the page, live verification through the mainnet precompile, Quantum Secured badge.
- Vault schedule preview, labelled demo of contract logic.
- Contracts: `contracts/QShieldVault.sol` timelock plus PQ gated release, `contracts/QShieldSBT.sol` soulbound identity mint gated by PQ precompile.

## Honest limits

- Contracts not yet deployed. Deployment needs owner approval, a funded X Layer wallet and gas. No live lock or SBT mint is claimed.
- MCP/API is a design section in the MVP, server is next step.
- Score is chain activity readiness, not a rug prediction or financial advice.
- PQ library and precompile gas are new. Treat as hackathon grade until audited.

## Business model

Free scores for growth. Creators pay a flat USDT fee per secured launch and vault. Premium unlock alerts and agent API calls paid per use. Revenue share path with launchpads.

## Run

Static site, open index.html through any static server. Tests: `npm install && npm test`.

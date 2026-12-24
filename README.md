# Kosha

A tokenized yield vault demo for BNB Smart Chain testnet, built on ERC-4626.

A user claims free demo tokens (dUSD), deposits them and receives vault shares.
When yield is added, each share is worth more. The user redeems shares for more
dUSD than they deposited, minus a small withdrawal fee.

> **Testnet demo.** Tokens have no value. Yield is simulated: the owner funds it.
> Nothing here is an offer or a promise of returns.

## Status

Phase 0 of 7 is complete: repository setup and the visual project map. There are
no contracts, no web app and no deployment yet.

## Visual map

Open `docs/learn/index.html` in a browser. It needs no server and no internet.
The explanations are in Hinglish. To check the map data and the playground maths:

```sh
node docs/learn/check.js
```

## Layout

| Path | Contents |
| --- | --- |
| `contracts/` | Foundry project: Solidity source, tests, deploy scripts |
| `web/` | Next.js app, API routes, indexer, database schema |
| `docs/learn/` | Visual project map |
| `docs/notes/` | Learning notes, one per phase |
| `docs/AUDIT.md` | Security self-review, written in Phase 3 |

## Secrets

Real `.env` files are ignored by git, and `.env.example` lists the variable
names. The deployer key is never stored in this project: it lives in an
encrypted Foundry keystore.

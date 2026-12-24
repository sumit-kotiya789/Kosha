# Kosha

**Live demo: [kosha-pearl.vercel.app](https://kosha-pearl.vercel.app)**

A tokenized yield vault demo for BNB Smart Chain, built on ERC-4626.

A user claims free demo tokens (dUSDT), deposits them and receives vault shares.
When yield is added, each share is worth more. The user redeems shares for more
dUSDT than they deposited, minus a small withdrawal fee.

> **Demo project.** dUSDT is a demo token. It is not Tether USDT and is not
> affiliated with Tether. Yield is simulated: the owner funds it. Nothing here is
> an offer or a promise of returns.

## Status

The demo token and the vault are live on BSC mainnet. The web app, its indexer and
its API run on Vercel, with a Neon Postgres database.

| Contract | BSC mainnet |
| --- | --- |
| DemoUSDT | [`0x95E39e3bB456F49078855C3d6Dee02563Ea286B0`](https://bscscan.com/address/0x95E39e3bB456F49078855C3d6Dee02563Ea286B0) |
| YieldVault | [`0xE88a4606cefB0d8EadE96E902D3f00D890283572`](https://bscscan.com/address/0xE88a4606cefB0d8EadE96E902D3f00D890283572) |

Both have an exact source match on [Sourcify](https://sourcify.dev).

## How it fits together

```mermaid
flowchart LR
  user([User]) --> ui[Next.js UI]
  ui -- asks to sign --> wallet[Wallet]
  wallet -- signed transactions --> rpc[BSC RPC]
  ui -- balances and price --> rpc
  rpc --> vault[YieldVault]
  rpc --> token[dUSDT]
  vault -- moves tokens --> token
  ui -- sync, history, stats --> api[API routes]
  api --> indexer[Indexer]
  indexer -- eth_getLogs --> rpc
  indexer -- events and last block --> db[(Neon Postgres)]
  api -- history --> db
```

The [Architecture page](https://kosha-pearl.vercel.app/architecture) is an interactive
version of this diagram. It explains every part and plays five flows step by step.

## Contracts

`DemoUSDT` is an ERC-20 with a faucet. Each wallet can claim 1,000 dUSDT every 24
hours. The owner can mint, and the total supply can never pass 1 billion. One
person can claim from many wallets, which is acceptable for a token with no value.

`YieldVault` is an ERC-4626 vault for dUSDT:

- Yield unlocks linearly over 24 hours, so nobody can deposit just before it and
  leave with it.
- The withdrawal fee is 0.10% by default and can never be set above 1%.
- Pausing stops deposits only. Withdrawals always work.
- No function lets an admin take user funds. The contract is not upgradeable.

```sh
cd contracts
npm install
forge test
```

Set `BSC_RPC_URL` to also run the fork tests against the deployed contracts.

## Web app

Needs Node.js 22.18 or newer.

Create `web/.env.local` with `DATABASE_URL`, the connection string of a PostgreSQL
database such as a free one on Neon. Then:

```sh
cd web
npm install
npm run db:migrate
npm run dev
```

Open `http://localhost:3000` in a browser with a wallet extension. The app has
four pages:

- **Vault:** claim dUSDT, deposit, redeem, and see the share price, the value of
  your shares and the fee before you sign.
- **History:** the events of one wallet or of the whole vault.
- **Admin:** add yield, pause deposits, change the fee and its recipient. Only
  shown to wallets that hold the role, and the contract checks it again.
- **Architecture:** an interactive map of the project, with the source files of each part.

Balances and prices are always read from the chain. Every approval is for the
exact amount. Deposits and redemptions are cancelled if the result is more than
0.5% below the quote. To use another public RPC, set `NEXT_PUBLIC_BSC_RPC_URL` in
`web/.env.local`.

```sh
npm run lint
npm test
npm run build
```

The tests need no database: they run the real migration on an in-memory PostgreSQL.

## Indexer and API

There is no server that runs all the time. The History page asks for a sync, and
one sync does this:

1. Takes a lock in the database, so only one sync runs at a time.
2. Reads the vault events in block ranges, starting at the deployment block or
   where the last sync stopped, and ending 20 blocks behind the newest block.
3. Saves the events of each range together with the block number in one database
   transaction. A crash loses nothing and repeats nothing.
4. Stops after 20 ranges. The page calls again until no blocks are left.

The key of an event is chain ID, transaction hash and log index, so the same event
can never be saved twice. Every sync also reads the last 500 blocks again, because
some public nodes return an empty list for a block they do not have yet.

| Route | Returns |
| --- | --- |
| `POST /api/sync` | Last block read and blocks left |
| `GET /api/history?wallet=0x…&before=…` | 50 entries, newest first. Both parameters are optional |
| `GET /api/stats` | Share price and totals from the chain, event totals from the database |
| `GET /api/health` | 200 when the database and the RPC answer, otherwise 503 |

Most public BSC endpoints refuse `eth_getLogs`. The default, Pocket Network, needs no
key and is read 500 blocks at a time. BSC produces about 190,000 blocks a day, so for
regular use set `BSC_RPC_URL` and `BSC_LOG_RANGE` to a provider with larger ranges. The
free plan of NodeReal served 50,000 blocks per call when it was measured.

## Security

The vault has unit, fuzz and invariant tests, plus tests that run an inflation
attack, a yield sandwich and a reentrancy attack against a deliberately weak
vault and then against this one. Roles, trust assumptions, Slither findings and
known limits are in [`docs/AUDIT.md`](docs/AUDIT.md). It is a self-review, not an
independent audit.

## Test results

| Check | Result |
| --- | --- |
| Contract tests | 75 pass: 53 unit, 8 fuzz with 1,000 runs each, 5 invariants with 25,600 random calls each, 7 attack, 2 mainnet fork |
| Coverage of `YieldVault.sol` | 100% of lines and branches |
| Slither 0.11.6 | No vulnerability found, every finding explained in the review |
| Web tests | 25 pass, 11 of them for the indexer |

GitHub Actions runs the contract tests, the web tests and Slither on every push. The fork
tests need an RPC and run locally.

## Known limits

- The vault is not upgradeable. A bug would need a new vault and a migration.
- One admin wallet holds all four roles. A production vault would split them and use
  a multisig.
- Yield is simulated. It stops when the owner stops paying it in.
- One person can claim dUSDT from many wallets.
- History appears up to a minute after a transaction, because the indexer waits for
  20 blocks and syncs at most every 30 seconds.
- This is a self-review, not an independent audit.

## Layout

| Path | Contents |
| --- | --- |
| `contracts/` | Foundry project: Solidity source, tests, deploy scripts |
| `web/` | Next.js app, API routes, indexer, database schema |
| `docs/learn/` | Data for the Architecture page, and an offline version in Hinglish |
| `docs/notes/` | Learning notes in Hinglish, one per phase |
| `docs/AUDIT.md` | Security self-review |

## Secrets

Real `.env` files are ignored by git, and `.env.example` lists the variable names. No
private key was ever part of this project: the contracts were deployed from a browser
wallet.

# Kosha

A tokenized yield vault demo for BNB Smart Chain, built on ERC-4626.

A user claims free demo tokens (dUSDT), deposits them and receives vault shares.
When yield is added, each share is worth more. The user redeems shares for more
dUSDT than they deposited, minus a small withdrawal fee.

> **Demo project.** dUSDT is a demo token. It is not Tether USDT and is not
> affiliated with Tether. Yield is simulated: the owner funds it. Nothing here is
> an offer or a promise of returns.

## Status

The demo token and the vault are live on BSC mainnet. The web app is still to
come.

| Contract | BSC mainnet |
| --- | --- |
| DemoUSDT | [`0x95E39e3bB456F49078855C3d6Dee02563Ea286B0`](https://bscscan.com/address/0x95E39e3bB456F49078855C3d6Dee02563Ea286B0) |
| YieldVault | [`0xE88a4606cefB0d8EadE96E902D3f00D890283572`](https://bscscan.com/address/0xE88a4606cefB0d8EadE96E902D3f00D890283572) |

Both have an exact source match on [Sourcify](https://sourcify.dev).

## Visual map

Open `docs/learn/index.html` in a browser. It needs no server and no internet.
The explanations are in Hinglish. To check the map data and the playground maths:

```sh
node docs/learn/check.js
```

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

## Security

The vault has unit, fuzz and invariant tests, plus tests that run an inflation
attack, a yield sandwich and a reentrancy attack against a deliberately weak
vault and then against this one. Roles, trust assumptions, Slither findings and
known limits are in [`docs/AUDIT.md`](docs/AUDIT.md). It is a self-review, not an
independent audit.

## Layout

| Path | Contents |
| --- | --- |
| `contracts/` | Foundry project: Solidity source, tests, deploy scripts |
| `web/` | Next.js app, API routes, indexer, database schema |
| `docs/learn/` | Visual project map |
| `docs/notes/` | Learning notes, one per phase |
| `docs/AUDIT.md` | Security self-review |

## Secrets

Real `.env` files are ignored by git, and `.env.example` lists the variable
names. The deployer key is never stored in this project: it lives in an
encrypted Foundry keystore.

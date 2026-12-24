# Security self-review

This is a self-review by the author. It is not an independent audit.

## Scope

| Contract | File | State |
| --- | --- | --- |
| DemoUSDT | `contracts/src/DemoUSDT.sol` | BSC mainnet, `0x95E39e3bB456F49078855C3d6Dee02563Ea286B0` |
| YieldVault | `contracts/src/YieldVault.sol` | BSC mainnet, `0xE88a4606cefB0d8EadE96E902D3f00D890283572` |

Solidity 0.8.24, optimizer off, EVM version cancun, OpenZeppelin Contracts
5.6.1. The tests use the same settings as the deployed contracts. OpenZeppelin's own code is
treated as trusted. The web app and the indexer are out of scope.

## Roles

| Role | Can do | Cannot do |
| --- | --- | --- |
| Token owner | mint dUSDT up to the 1 billion cap | pass the cap, touch balances |
| DEFAULT_ADMIN_ROLE | grant and revoke vault roles | move user funds |
| PAUSER_ROLE | stop and restart deposits and mints | stop withdrawals |
| FEE_ROLE | set the fee up to 1%, change the fee recipient | set a fee above 1% |
| YIELD_ROLE | add yield from its own balance | remove yield |

The vault constructor gives all four vault roles to one admin address. They can
be split between wallets later.

## Trust assumptions

- The admin key is safe. A stolen key could raise the fee to 1%, redirect fees
  and stop new deposits. It could not take deposits or block withdrawals.
- The asset is dUSDT. A token that takes a transfer fee or changes balances on
  its own would break the accounting.
- dUSDT has no value. The owner can mint more of it.

## How it was checked

| Method | Coverage |
| --- | --- |
| Unit tests | success paths, revert paths, events, roles |
| Fuzz tests | 8 properties, 1,000 random inputs each |
| Invariant tests | 5 rules, 4 users, 10 actions in random order, no reverts allowed |
| Attack tests | inflation, yield sandwich, reentrancy |
| Fork tests | full flow against the deployed dUSDT and the deployed vault |
| Slither 0.11.6 | all detectors, dependencies included |
| Deliberate bugs | 5 bugs added to the vault one at a time, all caught by the Phase 3 tests |

Invariants:

1. The vault balance covers `totalAssets()` plus locked yield, and every token in
   or out is accounted for.
2. Users together can never get more than deposits, yield and direct transfers.
3. The fee never passes 1%.
4. The share price never falls.
5. Everyone can withdraw everything while the vault is paused.

## Attack results

Each attack was first run against `contracts/test/attacks/VulnerableVault.sol`.

| Attack | Vulnerable vault | YieldVault |
| --- | --- | --- |
| Inflation, victim deposits 10,000 | victim loses all, attacker gains 10,000 | victim loses under 0.01, attacker loses about 5,000 |
| Yield sandwich, 10,000 deposit around 10 yield | attacker gains over 9.9 | attacker loses about 10 to the fee, and gains nothing with a zero fee |
| Reentrancy, 100 deposited | attacker takes 175 | reverts for redeem, withdraw, deposit and mint |

The reentrancy guard is needed, not only a precaution. The fee leaves the vault
after the payout, so the share price is slightly high in between. With the guard
removed, an attacker holding 100 of 400 took out 99.907 instead of 99.900. dUSDT
has no transfer callback, so this needs a different asset as well.

## Slither findings

69 results in total, 6 of them in this project's own files. None is a vulnerability.

| Finding | Where | Decision |
| --- | --- | --- |
| timestamp | `DemoUSDT.claim`, `YieldVault.lockedYield` | Accepted. A few seconds do not matter against 24 hours. |
| timestamp | `YieldVault.depositWithMinShares` | False positive. It compares shares, not time. |
| dead-code (2) | `Context` inside `DemoUSDT.sol` | Accepted. Standard OpenZeppelin code, kept because the file matches the deployed source. |
| pragma | OpenZeppelin files | Accepted. The build uses one compiler version, 0.8.24. |

## Design review findings

| # | Finding | Severity | Decision |
| --- | --- | --- | --- |
| 1 | FEE_ROLE can raise the fee to 1% with no delay | Low | Accepted. `redeemWithMinAssets` protects a user from a surprise increase. |
| 2 | YIELD_ROLE can delay locked yield by adding small amounts, because each call restarts the 24 hours | Low | Accepted. The role is trusted and unlocked yield is never affected. |
| 3 | If every user leaves while yield is locked, that yield stays behind and virtual shares then take part of later yield. With 5 dUSDT left and a next deposit of 100, about 5% | Low | Operational fix: the operator keeps a small permanent deposit so the supply never reaches zero. |
| 4 | dUSDT sent straight to the vault raises the share price at once and can be sandwiched | Low | Operational fix: add yield only through `distributeYield`. |

## Known limits

- The vault is not upgradeable. A bug found after deployment needs a new vault
  and a migration.
- Yield is simulated and depends on the operator funding it.
- One person can claim dUSDT from many wallets.

## Test coverage

| File | Lines | Branches |
| --- | --- | --- |
| `YieldVault.sol` | 100% | 100% |
| `DemoUSDT.sol` | 90.00% | 76.19% |

`DemoUSDT.sol` is below the 95% target because it is a single file that contains
OpenZeppelin's code. What remains untested there cannot be reached through the
deployed token: the internal `_burn`, two unused `Context` helpers and checks for
zero addresses or a zero cap that this constructor never passes.

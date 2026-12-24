# Phase 1: Token

## Kya bana

- `DemoUSDT.sol`: naam Demo USDT, symbol dUSDT, 18 decimals.
- `claim()`: har wallet ko 24 ghante mein ek baar 1,000 dUSDT.
- Owner mint kar sakta hai. Kul supply 1 billion se upar kabhi nahi jaati.
- Deploy karne wale ko 100 million dUSDT milte hain, purane TEST USDT jaisa.
- 10 unit tests: claim, cooldown, cap, access control, transfer.

## Purane TEST USDT se kya badla

| Purana | Naya | Kyun |
| --- | --- | --- |
| SafeMath | hataya | Solidity 0.8 overflow khud check karta hai |
| Haath se likha BEP20 | OpenZeppelin ERC20 | hazaron projects mein chala hua code |
| `claim()` nahi tha | joda | naye user ko demo tokens chahiye |
| Supply fixed, mint nahi | owner mint, 1 billion cap | yield fund karne ke liye |
| `withdrawCoin`, `burn` | hataye | vault ko inki zaroorat nahi |

## Foundry zero se

Foundry teen tools ka set hai:

- **forge**: build aur test. Hardhat ke `compile` aur `test` jaisa.
- **cast**: terminal se chain padhna aur call karna.
- **anvil**: local blockchain. Hardhat node jaisa.

| | Hardhat | Foundry |
| --- | --- | --- |
| Test ki bhasha | JavaScript ya TypeScript | Solidity |
| User badalna | `connect(asha)` | `vm.prank(asha)` |
| Time aage | `time.increase` | `vm.warp(timestamp)` |
| Revert check | `revertedWithCustomError` | `vm.expectRevert` |
| Event check | `.to.emit` | `vm.expectEmit` |
| Fuzz testing | alag tool | built-in |

Har `test_` function alag test hai. `setUp()` har test se pehle naya chalta hai,
isliye ek test ka asar doosre par nahi padta.

**Cheatcode** ek special call hai jo sirf test mein chalta hai, `vm.` se shuru.

- `makeAddr("asha")`: naam wala test address.
- `vm.prank(asha)`: sirf agli call Asha ki taraf se.
- `vm.startPrank(asha)`: uske baad ki saari calls Asha ki taraf se.
- `vm.warp(t)`: block ka time `t` kar do.
- `vm.expectRevert(...)`: agli call isi error se fail honi chahiye.
- `vm.expectEmit(...)`: agla event bilkul aisa hona chahiye.

**Common galti:** `vm.prank` agli external call par lagta hai, chahe woh sirf read ho.
`vm.prank(asha)` ke baad `token.nextClaimAt(asha)` padha, to prank wahin kharch ho
gaya. Isliye tests mein `availableAt` pehle padhkar rakha hai.

## Flow: Asha ka claim

1. Asha `claim()` call karti hai. `nextClaimAt[asha]` 0 hai, to ijazat hai.
2. Pehle `nextClaimAt[asha]` = abhi + 24 ghante save hota hai.
3. Phir 1,000 dUSDT mint hote hain. Supply: 100,000,000 se 100,001,000.
4. `Claimed` event nikalta hai.
5. 23:59:59 par dobara claim: `ClaimTooEarly` revert. 24:00:00 par: chalega.
6. Claim cap ke upar jaye to poori transaction revert hoti hai, cooldown bhi nahi lagta.

## Map

```text
 User --> Next.js UI --> API routes --> Indexer --> Neon Postgres
             |               |             |
           Wallet            |             |
             |               |             |
             +----------> BSC RPC <--------+
                             |
                  +----------+----------+
                  v                     v
          dUSDT token [NEW] <------ Yield vault

 done:    dUSDT token
 pending: baaki sab
```

## Technology

| Kya | Kahan | Kyun |
| --- | --- | --- |
| Solidity 0.8.24 | `contracts/src/` | OpenZeppelin ke ERC4626 ko 0.8.24 ya upar chahiye |
| OpenZeppelin 5.6.1 | token ka base | npm par latest yahi hai |
| Foundry 1.5.1 | build aur test | Solidity mein tests, tez |
| forge-std 1.18.0 | `contracts/test/` | assert functions aur cheatcodes |

## Proof

- `forge test`: 10 passed, 0 failed
- `forge coverage` (single file banne se pehle): lines 11/11, branches 1/1
- BSC mainnet par deployed: `0x95E39e3bB456F49078855C3d6Dee02563Ea286B0`, block 141165270.
- Chain ka bytecode repo ki file se match karta hai (metadata hash chhodkar), optimizer off
  ke saath. BscScan verify karte waqt Optimization: No.
- `DemoUSDT.sol` wahi single file hai jo deploy hui. OpenZeppelin ka code isi ke andar hai.

## Padhne wali files

1. `contracts/src/DemoUSDT.sol`
2. `contracts/test/DemoUSDT.t.sol`
3. `contracts/foundry.toml`

## Check

1. `claim()` mein `nextClaimAt` ko mint se pehle kyun likha hai?
2. Supply 999,999,500 hai. Asha claim kare to kya hoga, aur uska cooldown lagega?
3. `vm.prank` aur `vm.startPrank` mein kya fark hai?

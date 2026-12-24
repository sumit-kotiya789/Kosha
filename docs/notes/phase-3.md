# Phase 3: Security

## Kya bana

- 8 fuzz tests: deposit, mint, withdraw, redeem, fee aur yield ka time.
- 5 invariant tests: 4 users random order mein vault use karte hain.
- 3 attacks: inflation, yield sandwich, reentrancy. Pehle kamzor vault par, phir hamare par.
- Slither run aur `docs/AUDIT.md`.

## Teen tarah ke tests

**Unit test:** ek example, ek jawab. "100 deposit karo, 100 shares milne chahiye."
Sirf wahi pakadta hai jo tumne socha.

**Fuzz test:** function ko input do, Foundry 1,000 random values daalta hai. Yahan jawab nahi,
**rule** likhte hain. "Koi bhi amount ho, deposit karke turant nikaalne par fayda nahi hona chahiye."

    function testFuzz_SetFeeNeverPassesMaximum(uint256 bps)

`bound(x, 0, 100)` random number ko kaam ki range mein laata hai.

**Invariant test:** Foundry random functions random order mein chalata hai. Har step ke baad
rule check hota hai. Fuzz ek call todta hai, invariant calls ka **sequence** todta hai.

## Handler kya hai

Seedha vault par random calls karo to zyadatar fail hongi: allowance nahi, balance nahi. Handler
beech ka contract hai jo random number ko sahi call mein badalta hai: kaunsa user, kitna amount.

Handler hisaab bhi rakhta hai: kul kitna aaya, kitna gaya. Isi se check hota hai ki vault ne kisi
ko zyada to nahi diya. `fail_on_revert = true` hai, matlab handler ki koi call fail ho to test fail.

## 5 invariants

1. Vault ka balance = unlocked + locked, aur har token ka hisaab milta hai.
2. Sab users milkar bhi utne se zyada nahi le sakte jitna andar aaya.
3. Fee 1% se upar kabhi nahi.
4. Share price kabhi nahi girta.
5. Pause mein bhi sab log poora nikaal sakte hain.

## Counterexample kaise padhein

Maine jaan-boojhkar bug daala: `previewWithdraw` se fee hata di. Foundry ne ye diya:

    [FAIL: assertion failed]
      [Sequence] (original: 51, shrunk: 2)
        calldata=mint(uint256,uint256) args=[...]
        calldata=withdraw(uint256,uint256) args=[...]
     invariant_SharePriceNeverFalls() (runs: 6, calls: 360, reverts: 0)

Neeche se upar padho:

1. **Kaunsa rule toota:** `invariant_SharePriceNeverFalls`. Share price gir gaya.
2. **Sequence:** pehle mint, phir withdraw. Bas do kadam.
3. **shrunk: 2:** Foundry ko 51 calls mein bug mila, phir usne bekaar calls hata kar 2 chhodi.
4. **Matlab:** user ne nikaala, fee gayi, par shares fee ke liye nahi kate. Fee baaki users ne bhari.

## Attacks ke asli numbers

| Attack | Kamzor vault | Hamara vault |
| --- | --- | --- |
| Inflation | Asha 10,000 haari, attacker ko 10,000 fayda | Asha ka nuksaan 0.01 se kam, attacker 5,000 haara |
| Yield sandwich | attacker ko 9.9 se zyada fayda | attacker lagbhag 10 fee mein haara |
| Reentrancy | 100 daale, 175 nikaale | poori transaction revert |

**Reentrancy kya hai:** kamzor vault pehle token bhejta hai, phir shares ghatata hai. Token milte
hi attacker ka contract dobara `redeem` call karta hai. Vault ko lagta hai shares abhi bhi hain.
Hamare vault mein do taale hain: shares pehle jalte hain aur token baad mein jaata hai, aur upar se
`nonReentrant`.

Pehla taala akela kaafi nahi. Fee payout ke baad nikalti hai, to beech mein share price thoda upar
hota hai. Guard hatakar chalaya to attacker ko 99.900 ki jagah 99.907 mile. Guard ke saath: revert.

## Slither

Slither code ko chalata nahi, padhta hai aur jaane-maane bugs ke pattern dhoondhta hai. Hamare
code par 6 results aaye, koi asli bug nahi. Har ek ka kaaran `docs/AUDIT.md` mein hai.

Slither design ki galti nahi pakadta. Jaise "fee role bina delay ke fee badha sakta hai" maine
khud review mein likha, Slither ne nahi.

## Flow: ek sandwich attack numbers ke saath

1. Asha ke 100 dUSDT vault mein hain. Attacker 10,000 daalta hai.
2. Admin 10 yield deta hai. Vault mein locked: 10. Share price wahi.
3. 1 second baad attacker nikalta hai. Khula yield: 10 / 86,400 = 0.0001.
4. Fee: 10,000 ka 0.10% = 10. Attacker 9,990 lekar jaata hai.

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
            dUSDT token <------ Yield vault
            (mainnet live)      (deploy nahi hua)
                                    ^
                                    |
                  fuzz, invariant, attack tests, Slither [NEW]
```

## Technology

| Kya | Kahan | Kyun |
| --- | --- | --- |
| Foundry fuzzing | `YieldVaultFuzz.t.sol` | wo inputs jo hum nahi sochte |
| Foundry invariants | `YieldVaultInvariant.t.sol`, `VaultHandler.sol` | wo sequence jo hum nahi sochte |
| Slither 0.11.6 | `contracts/src/` | jaane-maane bugs ke pattern |

## Proof

- `forge test`: 73 passed, 0 failed, 1 skipped (fork test, RPC URL ke bina).
- Lamba invariant run: har rule par 76,800 random calls, 0 reverts.
- 5 jaan-boojhkar daale bugs: Phase 3 ke tests ne paanchon pakde.
- Coverage: `YieldVault.sol` 100% lines aur branches. `DemoUSDT.sol` 90% lines, 76.19% branches.
  Baaki OpenZeppelin ka woh code hai jo is token se call ho hi nahi sakta.

## Deploy ke time yaad rakhna

- Khud thoda sa dUSDT deposit karke chhod dena, taaki shares kabhi zero na hon.
- Yield sirf `distributeYield` se dena, seedha transfer se nahi.

## Padhne wali files

1. `contracts/test/attacks/Attacks.t.sol`
2. `contracts/test/VaultHandler.sol`
3. `docs/AUDIT.md`

## Check

1. Fuzz test aur invariant test mein kya fark hai?
2. Hamara vault shares pehle jalata hai, token baad mein bhejta hai. Phir bhi `nonReentrant` kyun chahiye?
3. Test pass hue aur Slither saaf hai. Phir bhi "100% safe" kyun nahi keh sakte?

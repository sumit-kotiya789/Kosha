# Phase 2: Vault

## Kya bana

- `YieldVault.sol`: ERC-4626 vault, dUSDT leta hai aur KVS shares deta hai.
- Fee 0.10%, maximum 1%. Fee preview mein bhi dikhti hai.
- Yield 24 ghante mein dheere khulta hai.
- Pause sirf deposit rokta hai. Withdraw hamesha chalta hai.
- 38 unit tests, aur mainnet ke asli dUSDT ke saath ek fork test.

## Shares aur assets

**Assets** matlab dUSDT. **Shares** matlab vault mein tumhara hissa.

    share price = totalAssets / totalShares

Vault kisi user ka profit alag se store nahi karta. Yield aata hai to totalAssets badhta
hai aur sabke shares ek saath mehnge ho jaate hain. Isliye users par loop nahi chahiye.

ERC-4626 ek standard hai jo `deposit`, `mint`, `withdraw`, `redeem` aur unke `preview`
functions ka naam aur behaviour fix karta hai.

- `deposit(100 dUSDT)`: assets batao, shares milenge.
- `mint(100 shares)`: shares batao, assets katenge.
- `withdraw(100 dUSDT)`: haath mein kitna chahiye batao, shares jalenge.
- `redeem(100 shares)`: shares batao, dUSDT milega.

## Rounding

Solidity mein decimal nahi hota, isliye har division mein thoda bachta hai. Woh hamesha
vault ko milta hai, user ko nahi.

| Function | Rounding | Matlab |
| --- | --- | --- |
| deposit, redeem | neeche | user ko thoda kam |
| mint, withdraw | upar | user se thoda zyada |
| fee | upar | user se thoda zyada |

Ulta hota to koi chhoti amounts baar-baar karke vault khaali kar sakta tha.

## Fee ki maths

Fee poore payout (gross) par lagti hai.

- `redeem`: gross pata hai. Fee = gross x 0.10%. 110 par 0.11, haath mein 109.89.
- `withdraw`: net pata hai, gross nikaalna hai. Fee = net x 10 / 9990.
  99.9 chahiye to fee 0.1 aur gross 100.

## Inflation attack, asli numbers

Bina protection wala vault (shares = assets x totalShares / totalAssets):

1. Attacker 1 wei deposit karta hai. Use 1 share milta hai.
2. Attacker 10,000 dUSDT seedha vault address par transfer karta hai. Ab 1 share = 10,000 dUSDT.
3. Asha 10,000 dUSDT deposit karti hai. Shares = 0.99..., neeche round hokar **0**.
4. Attacker 1 share redeem karke **20,000 dUSDT** le jaata hai.

Hamara vault `_decimalsOffset = 6` use karta hai. Matlab har 1 wei par 1,000,000 shares, aur
utne hi virtual shares hisaab mein hamesha maujood hain. Wahi attack:

| | Asha ko wapas | Attacker ko wapas |
| --- | --- | --- |
| Bina protection | 0 | 20,000 |
| Hamara vault | 9,999.9975 | 5,000.00 (10,000 lagaye the) |

Attacker aadha paisa kho deta hai. Ye hisaab abhi formula se hai. Attack test Phase 3 mein.

**6 kyun?** 0 par bhi attack mehnga hai, par Asha ka nuksaan bada ho sakta hai. 6 par nuksaan
0.0025 dUSDT hai. Isse bada offset sirf share ke numbers lambe karta hai.

**UI par asar:** shares ke decimals 18 + 6 = **24** hain. UI ko 24 se divide karna hai, 18 se nahi.

## Yield dheere kyun khulta hai

Yield turant count hota to ye chaal chalti:

1. Vault mein Asha ke 100 dUSDT hain. Admin 10 dUSDT yield bhejne wala hai.
2. Attacker usse theek pehle 10,000 dUSDT deposit karta hai.
3. Yield aata hai. Attacker ke paas 99% shares hain, to 9.90 dUSDT uska.
4. Attacker turant nikal jaata hai. Asha ko 0.10 mila.

Ab yield 24 ghante mein khulta hai. Turant nikalne wale ko lagbhag 0 milta hai aur 10,000 par
10 dUSDT fee lagti hai.

`totalAssets()` = vault ka balance - locked yield. Time ke saath locked apne aap ghatta hai,
koi transaction nahi chahiye.

**Purana khulne se pehle naya yield aaye:** bacha hua locked + naya, sab par naye 24 ghante.
Example: 10 aaya, 12 ghante baad 5 khul chuka. Tab 20 aaya. Locked = 5 + 20 = 25.
Nuksaan: purana wala 5 thoda der se khulega. Sirf YIELD_ROLE hi ye kar sakta hai.

**Khaali vault mein yield:** revert (`NoShares`), warna woh virtual shares mein phans jaata.

## Upgradeable kyun nahi

- Fayda: code kabhi nahi badlega. Admin naya code daalkar paisa nahi nikaal sakta.
- Nuksaan: bug mila to theek nahi hoga. Naya vault deploy karke users ko move karna padega.

Isiliye mainnet deploy se pehle Phase 3 zaroori hai.

## Flow: Asha aur Ravi

1. Asha 100 dUSDT deposit karti hai, 100 shares milte hain.
2. Admin 10 dUSDT yield deta hai. Turant: totalAssets 100. 12 ghante: 105. 24 ghante: 110.
3. Ravi 110 dUSDT deposit karta hai, 1.10 ke price par 100 shares milte hain.
4. Asha 100 shares redeem karti hai: gross 110, fee 0.11, haath mein 109.89.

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
            dUSDT token <------ Yield vault [NEW]
            (mainnet live)      (deploy nahi hua)

 done:    dUSDT token, Yield vault
 pending: baaki sab
```

## Technology

| Kya | Kahan | Kyun |
| --- | --- | --- |
| ERC4626 | vault ka base | standard share maths |
| AccessControl | roles | pause, fee aur yield alag wallets ko de sakte hain |
| Pausable | deposit rokna | emergency switch |
| ReentrancyGuard | deposit, withdraw, yield | callback se dobara ghusna band |
| Fork test | `YieldVaultFork.t.sol` | mainnet ke asli token ke saath test, bina gas |

## Proof

- Tests pehle likhe: contract ke bina `src/YieldVault.sol not found` se fail hue.
- `forge test`: 48 passed, 0 failed, 1 skipped (fork test, RPC URL ke bina).
- Fork test `BSC_RPC_URL` ke saath: 1 passed.
- Coverage: `YieldVault.sol` lines 60/60, branches 9/9.
- Coverage: `DemoUSDT.sol` lines 77.5%, branches 38%. Isme OpenZeppelin ka code bhi hai, jiske
  `burn` aur error raaste hum use nahi karte.
- Mutation check: contract ko 5 jagah toda. 4 tests ne pakde. Paanchva locked yield ki rounding
  tha, uske liye `test_LockedYieldRoundsUp` joda.

## Abhi ki limits

- FEE_ROLE bina delay ke fee 1% tak kar sakta hai. `redeemWithMinAssets` user ko bachata hai.
- Sab log yield khulne se pehle nikal jaayein to bacha yield virtual shares mein phans sakta hai.
- Fuzz, invariant, attack tests aur Slither abhi baaki hain. Vault mainnet par abhi deploy na karo.

## Padhne wali files

1. `contracts/src/YieldVault.sol`
2. `contracts/test/YieldVault.t.sol`
3. `contracts/test/YieldVaultFork.t.sol`

## Check

1. Vault mein 105 dUSDT unlocked aur 100 shares hain. Ravi 210 dUSDT deposit kare to kitne shares?
2. `previewRedeem` neeche round karta hai aur `previewWithdraw` upar. Dono vault ke haq mein kaise?
3. Attacker yield se 1 second pehle deposit karke 1 second baad nikle to use kya milega?

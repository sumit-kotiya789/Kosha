# Phase 0: Setup

## Kya bana

- Git repo aur folder layout: contracts, web, docs, workflows.
- `.gitignore` aur `.env.example`, pehle hi commit mein, taaki secret kabhi history mein na jaye.
- Visual map: 11 boxes, 17 arrows, 5 flows, playground aur timeline.
- Check script, jo map ka data aur playground ki maths test karta hai.

## Poora system kaise judta hai

System ke teen hisse hain, aur teeno ka kaam alag hai.

**1. Chain (sach yahan hai).** dUSDT token aur vault BSC par rehte hain. Kiska kitna
paisa hai, ye sirf contract jaanta hai. Website band ho jaye tab bhi user explorer
se withdraw kar sakta hai.

**2. Browser (faisla yahan hota hai).** UI request banata hai, wallet sign karta hai.
Private key wallet se bahar nahi aati. Hamara server kabhi key nahi dekhta.

**3. Server aur database (suvidha ke liye).** Chain se purani history nikaalna slow
hai. Indexer events padhkar Postgres mein rakhta hai aur API wahan se history deta
hai. Ye sirf copy hai. Database delete ho jaye to chain se dobara ban jayega.

Yaad rakhne wali line: **chain sach hai, database copy hai, UI sirf suvidha hai.**

Do raaste alag rakho:

- Likhna (paisa hilta hai): UI, wallet, RPC, contract. Server beech mein nahi aata.
- Padhna: balance aur price seedha chain se. History API aur database se.

## Map

```text
 BROWSER          SERVER (Vercel)               DATABASE

 User
  |
  v
 Next.js UI ----> API routes ----> Indexer ----> Neon Postgres
  |                   |               |
  v                   |               |
 Wallet               |               |
  |                   |               |
  v                   v               v
 +------------------ BSC RPC ------------------+
                        |
             +----------+----------+
             v                     v
        dUSDT token <--------- Yield vault <--tests-- GitHub Actions

 Upar ke saare boxes abhi pending hain.
 API history padhne ke liye Neon se seedha bhi baat karta hai.

 [NEW] repo layout, .gitignore, .env.example
 [NEW] docs/learn: visual map, playground, check script
```

## Technology

| Kya | Kahan | Kyun |
| --- | --- | --- |
| Git | poora repo | chhote commits, saaf history |
| HTML, CSS, JavaScript | `docs/learn/` | double click se khulta hai, koi build nahi |
| BigInt | `docs/learn/vault-model.js` | token maths mein decimal ki galti nahi hoti |
| Node.js `assert` | `docs/learn/check.js` | test ke liye koi package install nahi karna pada |

## Flow: ek example

Playground mein deposit 100, yield 10, fee 0.10%:

1. Khaali vault mein 100 dUSDT se 100 shares bante hain.
2. 10 yield aaya. Ab 110 dUSDT / 100 shares = 1.10 dUSDT per share.
3. Fee = 110 x 0.10% = 0.11 dUSDT. Fee upar ki taraf round hoti hai, vault ke haq mein.
4. Payout = 110 - 0.11 = 109.89 dUSDT.

`docs/learn/check.js` yahi numbers assert karta hai. Solidity se comparison Phase 2
mein hoga, kyunki vault abhi bana nahi hai.

## Machine aur docs se kya pata chala (24 December 2026)

- Windows 10 Pro. Git, Node 22 aur Python 3.14 hain. WSL Ubuntu 24.04 bhi hai.
- Foundry 1.5.1 (December 2025) pada hai, PATH mein nahi. Latest 1.11.0 hai.
  Official docs PowerShell, Git Bash aur WSL, teeno ka install batate hain.
- Slither install nahi hai. Latest 0.11.6 hai.
- Solidity 0.9.0 aa chuka hai, par OpenZeppelin 5.7.0 ke `ERC4626.sol` mein
  `^0.8.24` likha hai. Matlab hume 0.8.x hi use karna hai.
- `eth_getLogs` BSC mainnet par: BNB ke official RPC ne 10 blocks par bhi
  `limit exceeded` diya. PublicNode ne 1,000 blocks par jawab diya, par lagbhag
  20 second lage. Phase 5 mein behtar RPC chunna hoga.

## Padhne wali files

1. `docs/learn/index.html`: browser mein kholo, saare flows chalao.
2. `docs/learn/architecture.js`: map ka saara data.
3. `docs/learn/vault-model.js`: share price ki maths.

## Check

1. Neon database poora delete ho jaye, to user ka paisa kahan hai aur history kaise wapas aayegi?
2. Asha ke paas 100 shares hain aur vault mein 110 dUSDT hai. Ravi 55 dUSDT deposit kare to use kitne shares milenge, aur kyun?
3. Admin page ka button chhupa dena security kyun nahi hai?

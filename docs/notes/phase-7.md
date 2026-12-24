# Phase 7: Ship

Status: site live hai: <https://kosha-pearl.vercel.app>. Naye wallet ka live test baaki.

## Kya badla

- **`web/vercel.json`:** server code Singapore (`sin1`) mein chalega, kyunki Neon bhi wahin hai. Default
  Washington hai: har database query duniya ka chakkar lagati.
- **`attachDatabasePool`:** Vercel request ke baad function ko sula deta hai. Khula database connection tab
  latka reh jaata. Ye helper sone se pehle use band karata hai.
- **Sync ka gap 30 second:** `/api/sync` public hai. NodeReal ka free plan mahine ke 1 crore unit deta hai. Koi
  lagataar bulaye tab bhi lagbhag 53 lakh hi lagenge. Pehle 10 second tha, usme 1.6 crore tak ja sakta tha.
- **`s-maxage=10`:** stats aur health ka jawab Vercel 10 second yaad rakhta hai. Hazaar log saath aayein to bhi
  RPC par ek hi call.
- **`frame-ancestors 'none'`:** koi doosri site Kosha ko apne page ke andar chhupa kar user se click nahi karwa
  sakti (clickjacking).

## UI ki safai

- **Architecture page English mein:** Hinglish aur English dono `docs/learn/architecture.js` mein saath rehte hain.
  `check.js` dekhta hai ki koi English text chhoota na ho.
- **Yield unlock bar:** kitna yield khul chuka aur kitna time baaki, ye pehli screen par dikhta hai.
- **Band button:** halka laal text padha nahi jaata tha. Ab slate rang hai.
- **Footer:** source code, security review aur dono contracts ke links.

## Vercel ki settings

| Kya | Value | Type |
| --- | --- | --- |
| Root Directory | `web` | |
| `DATABASE_URL` | Neon ka connection string | Secret |
| `BSC_RPC_URL` | NodeReal ka URL | Secret |
| `BSC_LOG_RANGE` | `50000` | Config |

`NEXT_PUBLIC_` wala koi naam key ke liye kabhi nahi. Woh value browser mein sabko dikhti hai.

## Ek request ka raasta, live site par

1. User ka browser Vercel se page leta hai. Page pehle se bana hua hai, isliye turant aata hai.
2. Page wallet aur chain se seedha baat karta hai. Hamara server beech mein nahi hai.
3. History khule to browser `/api/sync` bulata hai. Function Singapore mein chalta hai.
4. Function NodeReal se events padhta hai aur Neon mein save karta hai. Dono ke secret sirf server par hain.

## Proof

| Kya chalaya | Result |
| --- | --- |
| Contract tests | 75 pass: 73 local, 2 deployed vault par |
| Coverage, `YieldVault.sol` | 100% lines aur branches |
| Web tests, lint, build | 25 pass, 0 error |
| NodeReal ki range, BSC mainnet | 50,000 block chala, 50,001 par error |
| Sync, 50,000 ki range ke saath | 1.2 second |
| Secrets browser files mein | 0 |
| Secrets git history mein | 0 |

## Live test

| Step | Kya hona chahiye | Hua? |
| --- | --- | --- |
| `/api/health` | `ok: true` | haan |
| Vault, History, Admin, Architecture | 200, console mein 0 error | haan |
| `/api/history` | chain ke 2 asli events | haan |
| Naya wallet, claim | 1,000 dUSDT | baaki |
| Approve aur deposit 100 | price ke hisaab se shares | baaki |
| Admin se yield 5 | Yield still locked badhe | baaki |
| Kuch ghante baad redeem | 100 se thoda alag, fee 0.10% | baaki |
| History | deposit, redeem, fee dikhe | baaki |

## Files to read

1. `web/vercel.json`
2. `web/server/db.ts`
3. `README.md`

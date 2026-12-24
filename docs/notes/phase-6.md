# Phase 6: Frontend

Status: poora. History page Phase 5 ke saath juda, uski details [phase-5.md](phase-5.md) mein.

UI ko Phase 5 se pehle banaya, taaki pehla deposit apni website se ho, Remix se nahi.

## Kya bana

- **Vault page:** claim, approve, deposit, redeem, live share price, position ki value aur fee.
- **History page:** ek wallet ya poore vault ke events.
- **Admin page:** yield dena, fee, fee recipient, pause. Sirf role wale wallet ko dikhta hai.
- **Architecture page:** wahi map jo `docs/learn` mein hai. Content ek hi file se aata hai.
- **CI job `web`:** har push par lint, unit tests aur build.

## Map update

```
User [NEW] --> Next.js UI [NEW] --> Wallet [NEW] --> BSC RPC --> dUSDT, YieldVault
                    |                                   ^
                    +------ balance, price padhna ------+
```

## Technology

| Naam | Kya hai | Kyun chuna | Kya nahi chuna |
| --- | --- | --- | --- |
| Next.js App Router | React framework | Phase 5 ki API bhi isi project mein aayegi | Vite: API ke liye alag server |
| Ethers v6 | Chain se baat karne ki library | Amounts seedha BigInt mein | wagmi: hooks bante hain, par flow chhup jaata hai |
| EIP-6963 | Wallets khud apna naam batate hain | TokenPocket aur MetaMask saath hon to user chun sakta hai | Sirf `window.ethereum`: do wallets aapas mein ladte hain |
| Tailwind CSS 4 | CSS classes | Alag CSS files nahi | Component library: bhaari, sabki site jaisi |

## Ek deposit ka poora raasta

Asha 90 dUSDT deposit karti hai.

1. **Input:** `"90"` text hai. `parseAmount` use `90000000000000000000` BigInt banata hai. JavaScript ka
   Number yahan galat ho jaata, kyunki woh 9007199254740991 ke upar exact nahi rehta.
2. **Quote:** UI contract se `previewDeposit` poochta hai: 90 KVS.
3. **Approve:** Allowance 0 hai, isliye pehle sirf 90 dUSDT ka `approve`. Unlimited nahi. Vault mein kal
   bug mile to bhi woh 90 se zyada nahi le sakta.
4. **Check:** Wallet khulne se pehle UI `estimateGas` chalata hai. Contract mana kare to error yahin
   dikh jaata hai, gas kharch nahi hoti.
5. **Sign:** Request mein chain ID 56 jaata hai. Wallet private key se sign karta hai. Website key nahi
   dekhti.
6. **Send:** Wallet transaction bhejta hai aur hash milta hai. Ye confirm hona nahi hai.
7. **Receipt:** UI har 2 second mein receipt poochta hai. `status` 1 matlab safal, 0 matlab revert.
8. **Refresh:** UI tabhi naya balance dikhata hai jab node us block tak pahunch gaya ho. Public RPC ke
   peeche kai nodes hote hain, aur koi ek thoda peeche ho sakta hai.

`depositWithMinShares` mein minimum 89.55 KVS jaata hai (quote se 0.5% kam). Isse kam mile to poora
deposit cancel.

## States

| State | User ko kya dikhta hai |
| --- | --- |
| Wallet nahi hai | Install karne ka tareeka |
| Galat network | Switch button. Chain wallet mein na ho to add bhi hoti hai |
| Signature baaki | "Waiting for your signature" |
| Pending | BscScan link |
| Safal | "Confirmed" aur link |
| Reject | "Nothing was sent" |
| Revert | Contract ke error ka saaf matlab |
| RPC band | Purane numbers ki warning aur Try again |

## Proof

Anvil se mainnet ki local copy banayi. Us par production build chalaya. Headless Chrome ne test wallet se
buttons click kiye. Asli chain par koi transaction nahi gayi.

| Kya chalaya | Result |
| --- | --- |
| `npm run lint` | 0 error |
| `npm test` | 10 pass, 0 fail |
| `npm run build` | pass |
| Browser flow | 19 checks pass, 0 console error |
| Redeem, pause ke dauraan | Asha ko 98.901 dUSDT, fee wallet ko 0.099 |
| 320 se 1440 px | sideways scroll nahi |
| Light aur dark contrast | har text 4.5:1 ya zyada |

"Mined but reverted" ke liye receipt ka status test mein badla gaya tha, kyunki asli revert UI pehle hi
rok deta hai.

### Asli mainnet par pehla deposit

24 December 2026 ko admin wallet ne TokenPocket se, isi UI par, 100 dUSDT deposit kiye.

| Kya | Value |
| --- | --- |
| Transaction | [`0x8cb92c60…793e`](https://bscscan.com/tx/0x8cb92c600234ef107846cd849ef7d6c4e64c05e3d48368a65f04a6624548793e) |
| Block | 141186705 |
| Gas | 117,919, yaani lagbhag 0.0000084 BNB |
| Vault mein | 100 dUSDT |
| Mile shares | 100 KVS |
| Bacha hua approval | 0 |

TokenPocket `<html>` tag par apna attribute lagata hai, isliye React hydration warning deta tha.
`web/app/layout.tsx` mein `suppressHydrationWarning` se warning band hui. Ye sirf usi ek tag par lagta
hai, andar ki asli galtiyan ab bhi dikhengi.

## Files to read

1. `web/lib/transaction.ts`
2. `web/components/DepositForm.tsx`
3. `web/lib/wallet.tsx`

## Check

1. Transaction hash mil gaya. Kya deposit ho gaya?
2. Unlimited approval kyun nahi maangte?
3. Admin page chhupa hai. Phir bhi contract mein role check kyun zaroori hai?

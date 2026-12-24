# Phase 4: CI aur mainnet deploy

Status: poora. Vault deploy ho gaya aur pehla CI run green hai.

- Vault: `0xE88a4606cefB0d8EadE96E902D3f00D890283572`, block 141172162
- Sourcify: `exact_match`

## Kya bana

- `.github/workflows/ci.yml`: har push par format, build, tests, gas snapshot, map check aur Slither.
- `contracts/script/DeployVault.s.sol`: Foundry deploy script.
- `contracts/.gas-snapshot`: har unit test ki gas. Gas badle to CI fail hoga.
- `deployments.json`: addresses aur deployment block, sab ek jagah.

## Source code se verified contract tak

1. **Source code:** `YieldVault.sol`, jo insaan padhta hai.
2. **Compiler** isse do cheezein banata hai:
   - **Bytecode:** jo EVM chalata hai. Yahi chain par jaata hai.
   - **ABI:** functions aur events ki list. Website isi se jaanti hai ki `deposit` ko kaise call karna hai.
     ABI chain par nahi jaati.
3. **Deployment:** ek transaction jisme `to` khaali hota hai aur data mein bytecode + constructor ke
   arguments hote hain. Constructor ek baar chalta hai, phir contract ko address milta hai.
4. **Verification:** explorer hamara source usi compiler aur settings se dobara compile karta hai aur
   chain ke bytecode se milata hai. Match hua to source sabko dikhta hai.

Isiliye settings same honi chahiye. Optimizer on aur off ka bytecode alag hota hai.

**Asli example:** vault ka tested build 7,679 bytes ka tha, par chain par 13,354 bytes mile. Remix mein
optimizer off reh gaya tha. Optimizer off se compile kiya to bytecode poora match hua. Code ka kaam same
hai, bas gas thodi zyada lagti hai. Isliye repo ki setting bhi optimizer off kar di, taaki tests usi
build par chalein jo chain par hai.

| Setting | Deploy gas (mainnet estimate) |
| --- | --- |
| Optimizer on, 200 runs | 1,964,457 |
| Optimizer off (yahi deploy hua) | 3,211,349 |

## Constructor arguments

| Naam | Matlab |
| --- | --- |
| `asset_` | dUSDT ka address, kabhi nahi badlega |
| `admin` | charon roles isi ko milte hain |
| `feeRecipient_` | withdrawal fee yahan jaati hai |

## Fork par kya test hua

Deploy se pehle anvil ne mainnet ki local copy banayi. Asli dUSDT, admin aur fee address ke saath:

1. Admin 10 dUSDT deposit karta hai.
2. Asha 90 deposit karti hai. Vault mein 100.
3. Admin 10 yield deta hai, 24 ghante guzarte hain. Vault mein 110.
4. Asha ka hissa 90% hai: 99. Fee 0.099. Haath mein 98.901.
5. Fee wallet mein 0.099 aaya. Vault mein 11 bacha, jo admin ka hai.

## CI kyun

Laptop par test pass hona kaafi nahi, kyunki koi test chalana bhool sakta hai. CI har push par khali
machine par sab kuch zero se chalata hai.

## Map update

```
GitHub push --> GitHub Actions [NEW] --> contracts ke tests + Slither
deployments.json [NEW] --> tests, deploy script, website
BSC RPC [NEW] --> dUSDT, YieldVault [LIVE]
```

## Technology

| Naam | Kya hai | Kyun chuna | Kya nahi chuna |
| --- | --- | --- | --- |
| GitHub Actions | Push par chalne wali machine | Repo mein built-in | Jenkins: apna server chahiye |
| Foundry script | Solidity mein likha deploy | Wahi bhasha aur tool jo tests mein hai | Alag JavaScript deploy script |
| Sourcify | Source verification | Free, bina API key | Sirf BscScan par bharosa |
| Gas snapshot | Har test ki gas ki list | Gas badle to turant dikhta hai | Haath se naapna |

## Proof

| Kya chalaya | Result |
| --- | --- |
| CI run 51532252919, job `tests` | green |
| CI run 51532252919, job `slither` | green |
| `forge test` | 73 pass, 0 fail, 1 skip (fork test, RPC URL ke bina) |
| Fork tests RPC URL ke saath | 2 pass, live vault ke saath |
| Sourcify | token aur vault dono `exact_match` |

## Files to read

1. `.github/workflows/ci.yml`
2. `contracts/script/DeployVault.s.sol`
3. `deployments.json`

## Check

1. ABI aur bytecode mein kya fark hai? Chain par kaunsa jaata hai?
2. Verification ke liye compiler settings same kyun honi chahiye?
3. CI green hai, phir bhi contract mein bug ho sakta hai. Kaise?

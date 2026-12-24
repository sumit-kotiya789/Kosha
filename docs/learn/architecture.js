// Single source of truth for the project map.
// Used by docs/learn/index.html and later by the Next.js Architecture page.
// Validate every change with: node docs/learn/check.js
//
// Rules:
// - status is "pending", "building" or "done". Use "done" only when code exists and tests pass.
// - files lists real paths from the repo root. Leave it empty until the file exists.
// - x and y are the box centre on a 1000 x 600 canvas.
globalThis.KOSHA_MAP = {
  notice: "Testnet demo. Tokens have no value. Yield is simulated.",

  zones: [
    { name: "Browser", x: 222, y: 158, w: 196, h: 284 },
    { name: "Server", x: 502, y: 158, w: 478, h: 126 },
    { name: "BSC testnet", x: 502, y: 308, w: 478, h: 276 },
  ],

  nodes: [
    {
      id: "user", name: "User", x: 95, y: 220, status: "pending", phase: 6,
      kya: "Woh insaan jo demo dUSD claim karke vault mein rakhta hai. Admin bhi ek user hai, bas uske wallet ke paas roles hain.",
      kyun: "Har transaction user ke click aur signature se shuru hoti hai. User ke bina vault ek khaali contract hai.",
      tech: {
        used: "Browser aur testnet wallet",
        why: "Login ya password nahi chahiye. Wallet address hi pehchaan hai.",
        rejected: "Email aur password login: hume password sambhalne padte, aur contract ko unse koi matlab nahi.",
      },
      files: [],
      q: "Is vault mein user ko kis par bharosa karna padta hai?",
      a: "Contract ke code par aur role rakhne wale admin par. Admin fee ko 1% tak badha sakta hai aur naye deposit rok sakta hai. Woh withdraw band nahi kar sakta aur user ke funds nahi nikaal sakta.",
    },
    {
      id: "wallet", name: "Wallet", x: 320, y: 370, status: "pending", phase: 6,
      kya: "MetaMask jaisa browser extension. Private key iske andar rehti hai aur transaction yahin sign hoti hai.",
      kyun: "Iske bina koi transaction sign nahi hogi. Key website ke paas hoti, to website hack hote hi funds chale jaate.",
      tech: {
        used: "Browser wallet aur Ethers.js v6",
        why: "User apni key khud rakhta hai. Ethers v6 amounts ko native BigInt mein deta hai.",
        rejected: "Custodial wallet: user ki key hamare server par hoti.",
      },
      files: [],
      q: "Kya website wallet se private key padh sakti hai?",
      a: "Nahi. Website sirf request bhejti hai. Wallet woh request user ko dikhata hai, aur user approve kare tabhi sign karta hai. Key wallet se bahar nahi aati.",
    },
    {
      id: "ui", name: "Next.js UI", x: 320, y: 220, status: "pending", phase: 6,
      kya: "Woh website jo user dekhta hai: Vault, History, Admin aur Architecture pages.",
      kyun: "Iske bina user ko explorer par haath se functions call karne padenge, bina fee preview aur bina saaf error message ke.",
      tech: {
        used: "Next.js App Router, TypeScript, Tailwind CSS",
        why: "UI aur API ek hi project mein rehte hain aur saath deploy hote hain.",
        rejected: "Vite React SPA: API ke liye alag server chahiye hota.",
      },
      files: [],
      q: "Admin button chhupa diya. Kya admin function safe ho gaya?",
      a: "Nahi. Button chhupana sirf UX hai. Koi bhi contract ko seedha call kar sakta hai. Asli rok contract ka role check hai.",
    },
    {
      id: "api", name: "API routes", x: 600, y: 220, status: "pending", phase: 5,
      kya: "Next.js ke server routes: vault stats, wallet ki history aur health check. Har input yahan validate hota hai.",
      kyun: "Database ka password browser mein nahi ja sakta. API browser aur database ke beech ki deewar hai.",
      tech: {
        used: "Next.js Route Handlers",
        why: "UI ke saath ek hi codebase aur ek hi deploy.",
        rejected: "Alag Express server: hamesha chalne wali hosting chahiye hoti.",
      },
      files: [],
      q: "Balance database se kyun nahi dete?",
      a: "Database chain ki copy hai aur peeche chal sakti hai. Sach chain par hai, isliye balance aur share price seedha contract se padhte hain. Database sirf history ke liye hai.",
    },
    {
      id: "indexer", name: "Indexer", x: 890, y: 220, status: "pending", phase: 5,
      kya: "Server code jo chain se vault ke events padhkar database mein save karta hai. Request aane par chalta hai.",
      kyun: "Iske bina har History page ko shuru se saare blocks ke logs padhne padenge. Woh slow hai aur RPC ki limit cross karta hai.",
      tech: {
        used: "TypeScript aur Ethers.js v6, on-demand sync",
        why: "Hamare paas hamesha chalne wala server nahi hai. Chhota sync har request par kaafi hai.",
        rejected: "The Graph: achha tool hai, par reorg aur idempotency khud sambhalna seekhne ko nahi milta.",
      },
      files: [],
      q: "Ek event do baar save na ho, ye kaise pakka karte ho?",
      a: "Unique key se: chain ID, transaction hash aur log index. Dobara insert ko database khud rok deta hai. Events aur naya block number ek hi database transaction mein save hote hain, isliye crash hone par dono saath wapas hote hain.",
    },
    {
      id: "neon", name: "Neon Postgres", x: 890, y: 70, status: "pending", phase: 5,
      kya: "Cloud PostgreSQL database. Isme vault ke events aur last synced block number rehte hain.",
      kyun: "Iske bina indexer ko yaad nahi rahega ki kahan tak padha tha, aur history har baar shuru se banani padegi.",
      tech: {
        used: "PostgreSQL on Neon, Drizzle ORM",
        why: "Free plan hai. Drizzle SQL ke kareeb rehta hai aur TypeScript types deta hai.",
        rejected: "MongoDB: events ka shape fixed hai, aur unique key ke saath transaction Postgres mein seedha milta hai.",
      },
      files: [],
      q: "Database delete ho jaye to kya user ka paisa gaya?",
      a: "Nahi. Paisa contract mein hai. Indexer deployment block se dobara padhkar poori history wapas bana lega.",
    },
    {
      id: "rpc", name: "BSC RPC", x: 600, y: 370, status: "pending", phase: 4,
      kya: "BSC node ka HTTP darwaza. Isse hum chain padhte hain aur signed transaction bhejte hain.",
      kyun: "Iske bina website, wallet aur indexer, teeno chain se baat nahi kar sakte.",
      tech: {
        used: "JSON-RPC, URL environment variable se",
        why: "Provider badalna ho to code nahi, sirf config badlegi.",
        rejected: "Apna BSC node: bada disk aur server kharcha, demo ke liye zaroori nahi.",
      },
      files: [],
      q: "RPC jhooth bole to kya ho sakta hai?",
      a: "Woh galat balance ya preview dikha sakta hai, ya transaction aage na bheje. Lekin user ki signature ke bina transaction nahi bana sakta.",
    },
    {
      id: "dusd", name: "dUSD token", x: 890, y: 370, status: "pending", phase: 1,
      kya: "Demo ERC-20 token, 18 decimals. Har wallet claim() se 24 ghante mein ek baar 1,000 dUSD le sakta hai.",
      kyun: "Vault ko ek asset chahiye. Asli stablecoin hota to demo try karne ke liye paise lagte.",
      tech: {
        used: "Solidity, OpenZeppelin ERC20",
        why: "Jaana-maana base code. Hum sirf faucet aur supply cap likhte hain.",
        rejected: "Testnet ka koi aur token: uski supply aur faucet hamare control mein nahi hote.",
      },
      files: [],
      q: "Ek insaan 100 wallets se claim kare to?",
      a: "Kar sakta hai. Contract address dekhta hai, insaan nahi. Token ki koi value nahi, isliye ye manzoor hai. Maximum supply kul minting ko rokti hai.",
    },
    {
      id: "vault", name: "Yield vault", x: 890, y: 520, status: "pending", phase: 2,
      kya: "ERC-4626 contract. dUSD leta hai aur badle mein shares deta hai. Yield aane par har share ki keemat badhti hai.",
      kyun: "Ye project ka dil hai. Iske bina ye hisaab nahi rehta ki pool mein kiska kitna hissa hai.",
      tech: {
        used: "Solidity, OpenZeppelin ERC4626 aur AccessControl",
        why: "Standard interface hai. Yield baantne ke liye users par loop nahi chalana padta.",
        rejected: "Har user ka yield alag se update karna: gas users ke saath badhti hai aur ek din block limit cross karti hai.",
      },
      files: [],
      q: "Naya depositor purane depositor ka yield kyun nahi kha jata?",
      a: "Use shares current price par milte hain. Vault mein 110 dUSD aur 100 shares hon, to price 1.10 hai. Ravi 110 dUSD deta hai aur 100 shares leta hai. Asha ke 100 shares ab bhi 110 dUSD ke hain.",
    },
    {
      id: "gha", name: "GitHub Actions", x: 320, y: 520, status: "pending", phase: 4,
      kya: "Har push par GitHub ke server par format check, build, tests aur Slither chalate hain.",
      kyun: "Iske bina toota hua code bina kisi ke dekhe main branch mein aa sakta hai.",
      tech: {
        used: "GitHub Actions",
        why: "Repo ke saath built-in hai. Alag service nahi chahiye.",
        rejected: "Jenkins: apna server sambhalna padta.",
      },
      files: [],
      q: "CI green hai. Kya contract safe hai?",
      a: "Zaroori nahi. CI sirf wahi pakadta hai jo tests aur Slither check karte hain. Design ki galti ke liye review chahiye.",
    },
    {
      id: "vercel", name: "Vercel", x: 320, y: 70, status: "pending", phase: 7,
      kya: "Next.js app ki free hosting. UI aur API routes dono yahin chalte hain.",
      kyun: "Iske bina site sirf mere laptop par khulegi aur recruiter ko live link nahi milega.",
      tech: {
        used: "Vercel Hobby",
        why: "Next.js ke liye alag server setup nahi karna padta.",
        rejected: "VPS: har mahine ka kharcha aur server ki dekhbhaal.",
      },
      files: [],
      q: "Indexer ko background mein hamesha kyun nahi chalaya?",
      a: "Serverless function request ke baad ruk jata hai. Isliye sync request aane par chalta hai, aur ek request mein kaam ki limit hoti hai.",
    },
  ],

  edges: [
    { id: "user-ui", from: "user", to: "ui", label: "clicks" },
    { id: "user-wallet", from: "user", to: "wallet", label: "approves" },
    { id: "ui-wallet", from: "ui", to: "wallet", label: "asks to sign" },
    { id: "ui-api", from: "ui", to: "api", label: "history, stats" },
    { id: "ui-rpc", from: "ui", to: "rpc", label: "reads balance, price" },
    { id: "wallet-rpc", from: "wallet", to: "rpc", label: "signed tx" },
    { id: "api-indexer", from: "api", to: "indexer", label: "sync now" },
    { id: "api-neon", from: "api", to: "neon", label: "reads history" },
    { id: "api-rpc", from: "api", to: "rpc", label: "reads stats" },
    { id: "indexer-neon", from: "indexer", to: "neon", label: "saves events" },
    { id: "indexer-rpc", from: "indexer", to: "rpc", label: "eth_getLogs" },
    { id: "rpc-dusd", from: "rpc", to: "dusd", label: "calls token" },
    { id: "rpc-vault", from: "rpc", to: "vault", label: "calls vault" },
    { id: "vault-dusd", from: "vault", to: "dusd", label: "moves dUSD" },
    { id: "gha-vault", from: "gha", to: "vault", label: "tests contracts" },
    { id: "vercel-ui", from: "vercel", to: "ui", label: "hosts" },
    { id: "vercel-api", from: "vercel", to: "api", label: "hosts" },
  ],

  // Numbers follow one story: Asha deposits 100, yield is 10, Ravi deposits 110.
  // They ignore tiny rounding.
  flows: [
    {
      id: "claim", name: "Claim", phase: 1,
      steps: [
        { nodes: ["user", "ui"], edges: ["user-ui"], call: "Claim button", text: "Asha website par Claim dabati hai.", state: ["Chain par abhi kuch nahi badla"] },
        { nodes: ["ui", "wallet"], edges: ["ui-wallet"], call: "claim()", text: "UI wallet se signature maangta hai. Wallet popup kholta hai.", state: ["Chain par abhi kuch nahi badla"] },
        { nodes: ["wallet", "rpc"], edges: ["wallet-rpc"], call: "eth_sendRawTransaction", text: "Asha approve karti hai. Wallet signed transaction RPC ko bhejta hai.", state: ["Transaction pending hai"] },
        { nodes: ["rpc", "dusd"], edges: ["rpc-dusd"], call: "claim()", text: "Token contract do cheezein check karta hai: 24 ghante ho gaye, aur maximum supply bachi hai.", state: ["Asha ka balance: 0 se 1,000 dUSD", "Total supply 1,000 badhi", "Asha ka 24 ghante ka cooldown shuru"] },
        { nodes: ["ui", "rpc"], edges: ["ui-rpc"], call: "balanceOf(asha)", text: "UI naya balance chain se padhkar dikhata hai.", state: ["Sirf read, kuch nahi badla"] },
      ],
    },
    {
      id: "deposit", name: "Deposit", phase: 2,
      steps: [
        { nodes: ["ui", "rpc"], edges: ["ui-rpc"], call: "previewDeposit(100 dUSD)", text: "Asha 100 likhti hai. UI contract se poochta hai ki kitne shares milenge.", state: ["Sirf read, kuch nahi badla"] },
        { nodes: ["wallet", "rpc", "dusd"], edges: ["wallet-rpc", "rpc-dusd"], call: "approve(vault, 100 dUSD)", text: "Asha vault ko sirf 100 dUSD lene ki ijazat deti hai. Unlimited nahi.", state: ["Vault ka allowance: 0 se 100 dUSD"] },
        { nodes: ["wallet", "rpc", "vault"], edges: ["wallet-rpc", "rpc-vault"], call: "depositWithMinShares(...)", text: "Doosri transaction. Shares minimum se kam banein to vault poori transaction revert karta hai.", state: ["Vault pause hota to yahin revert hota"] },
        { nodes: ["vault", "dusd"], edges: ["vault-dusd"], call: "transferFrom(asha, vault, 100 dUSD)", text: "Vault ijazat use karke Asha se dUSD leta hai.", state: ["Asha: 100 dUSD kam", "Vault: 0 se 100 dUSD", "Allowance: 100 se 0"] },
        { nodes: ["vault"], edges: [], call: "_mint(asha, 100 shares)", text: "dUSD aane ke baad vault shares banata hai aur Deposit event nikalta hai.", state: ["Asha ke shares: 0 se 100", "Share price: 1.00 dUSD"] },
      ],
    },
    {
      id: "yield", name: "Yield unlock", phase: 2,
      steps: [
        { nodes: ["user", "wallet", "rpc", "vault"], edges: ["user-wallet", "wallet-rpc", "rpc-vault"], call: "distributeYield(10 dUSD)", text: "Admin yield bhejta hai. Vault dekhta hai ki caller ke paas YIELD_ROLE hai. Ye yield simulated hai, admin apne dUSD deta hai.", state: ["Role na ho to revert"] },
        { nodes: ["vault", "dusd"], edges: ["vault-dusd"], call: "transferFrom(admin, vault, 10 dUSD)", text: "10 dUSD vault mein aa gaye, par abhi locked hain.", state: ["Vault balance: 100 se 110 dUSD", "Locked yield: 10 dUSD", "totalAssets(): 100, wahi ka wahi"] },
        { nodes: ["vault"], edges: [], call: "totalAssets()", text: "12 ghante baad aadha yield khul gaya. Koi transaction nahi lagi, hisaab block ke time se hota hai.", state: ["Locked yield: 5 dUSD", "totalAssets(): 105 dUSD", "Share price: 1.05 dUSD"] },
        { nodes: ["vault"], edges: [], call: "totalAssets()", text: "24 ghante baad poora yield khul gaya.", state: ["Locked yield: 0", "totalAssets(): 110 dUSD", "Share price: 1.10 dUSD"] },
        { nodes: ["vault", "dusd"], edges: ["vault-dusd"], call: "deposit(110 dUSD, ravi)", text: "Ab Ravi 110 dUSD deta hai. Use 1.10 ke bhaav par 100 shares milte hain. Asha ka profit waisa hi hai.", state: ["Vault: 220 dUSD, 200 shares", "Share price: 1.10 dUSD"] },
      ],
    },
    {
      id: "redeem", name: "Redeem", phase: 2,
      steps: [
        { nodes: ["ui", "rpc"], edges: ["ui-rpc"], call: "previewRedeem(100 shares)", text: "UI Asha ko sign karne se pehle fee dikhata hai. 110 dUSD par 0.10% fee 0.11 dUSD hai.", state: ["Sirf read: 109.89 dUSD milenge"] },
        { nodes: ["wallet", "rpc", "vault"], edges: ["wallet-rpc", "rpc-vault"], call: "redeemWithMinAssets(...)", text: "Asha sign karti hai. Vault pause ho tab bhi ye chalta hai.", state: ["Payout minimum se kam ho to revert"] },
        { nodes: ["vault"], edges: [], call: "_burn(asha, 100 shares)", text: "Vault pehle shares jalata hai, dUSD baad mein bhejta hai. Ye order reentrancy se bachata hai.", state: ["Asha ke shares: 100 se 0"] },
        { nodes: ["vault", "dusd"], edges: ["vault-dusd"], call: "transfer(...)", text: "Vault do transfer karta hai: payout Asha ko, fee uske recipient ko.", state: ["Asha: 109.89 dUSD aaye", "Fee recipient: 0.11 dUSD aaye", "Withdraw event nikla"] },
      ],
    },
    {
      id: "sync", name: "Event sync", phase: 5,
      steps: [
        { nodes: ["user", "ui", "api"], edges: ["user-ui", "ui-api"], call: "History request", text: "Asha History page kholti hai. UI API se uski history maangta hai.", state: ["API wallet address validate karta hai"] },
        { nodes: ["api", "indexer", "neon"], edges: ["api-indexer", "indexer-neon"], call: "last synced block", text: "Indexer lock leta hai aur padhta hai ki pichhli baar kahan ruka tha.", state: ["Lock laga: doosra sync saath nahi chalega"] },
        { nodes: ["indexer", "rpc"], edges: ["indexer-rpc"], call: "eth_getLogs(from, to)", text: "Indexer chhoti block range ke logs leta hai. Latest block se thoda peeche rukta hai, kyunki naye blocks badal sakte hain.", state: ["Database mein abhi kuch nahi badla"] },
        { nodes: ["indexer", "neon"], edges: ["indexer-neon"], call: "one database transaction", text: "Events aur naya block number saath save hote hain. Dono honge ya koi nahi.", state: ["Naye events jude", "Last synced block aage badha", "Purana event dobara aaya to ignore"] },
        { nodes: ["ui", "api", "neon"], edges: ["api-neon", "ui-api"], call: "history response", text: "API database se history padhkar UI ko deta hai.", state: ["Sirf read, kuch nahi badla"] },
      ],
    },
  ],

  phases: [
    { n: 0, title: "Setup", status: "done", built: ["Repo layout, .gitignore aur .env.example", "Ye visual map, playground aur uska check script"], tech: ["Git", "HTML, CSS, JavaScript", "Node.js (check script)"] },
    { n: 1, title: "Token", status: "pending", built: ["DemoUSD contract aur unit tests"], tech: ["Solidity", "Foundry", "OpenZeppelin"] },
    { n: 2, title: "Vault", status: "pending", built: ["YieldVault contract, tests pehle"], tech: ["ERC-4626", "AccessControl"] },
    { n: 3, title: "Security", status: "pending", built: ["Fuzz, invariant aur attack tests", "Self-review document"], tech: ["Foundry invariant testing", "Slither"] },
    { n: 4, title: "CI aur testnet deploy", status: "pending", built: ["CI pipeline aur deploy script", "Verified contracts"], tech: ["GitHub Actions", "BSC testnet"] },
    { n: 5, title: "Indexer aur API", status: "pending", built: ["Event sync, history aur stats API"], tech: ["Next.js", "Ethers.js v6", "Neon Postgres", "Drizzle ORM"] },
    { n: 6, title: "Frontend", status: "pending", built: ["Vault, History, Admin aur Architecture pages"], tech: ["React", "Tailwind CSS"] },
    { n: 7, title: "Ship", status: "pending", built: ["Live site, poora README, interview prep"], tech: ["Vercel"] },
  ],
};

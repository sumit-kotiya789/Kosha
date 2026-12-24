# Phase 5: Indexer aur API

Status: poora. History page bhi isi ke saath bana.

## Kya bana

- **Indexer:** vault ke events chain se padhkar Neon mein save karta hai.
- **API:** sync, history, stats, health.
- **History page:** ek wallet ya poore vault ke events, aur shuru se ab tak ke totals.
- **11 indexer tests:** asli Postgres engine par, asli migration ke saath. CI mein bhi chalte hain.

## Map update

```
User --> Next.js UI --> Wallet --> BSC RPC --> dUSDT, YieldVault
              |                       ^
              v                       | eth_getLogs
        API routes [NEW] --> Indexer [NEW]
              |                       |
              +---> Neon Postgres [NEW] <---+
```

## Technology

| Naam | Kahan | Kyun chuna | Kya nahi chuna |
| --- | --- | --- | --- |
| Drizzle ORM | `web/server/schema.ts` | SQL ke kareeb, types saath | Prisma: alag schema language aur code generate karne ka step |
| `pg` | `web/server/db.ts` | Transactions chahiye, aur Neon normal Postgres hai | Neon HTTP driver: ek transaction ke beech mein code nahi chala sakte |
| Neon | Cloud | Free Postgres | Apna server: dekhbhaal karni padti |
| PGlite | Sirf tests | Postgres test ke andar hi chalta hai, Docker nahi | Mock database: unique key aur rollback ka asli test nahi hota |

## Indexer kyun chahiye

Chain se "Asha ki poori history do" nahi pooch sakte. Sirf itna pooch sakte hain: "in blocks ke beech is
contract ke events do". BSC par din mein lagbhag 1,92,000 block bante hain. Har page load par shuru se
padhna namumkin hai. Indexer ek baar padhta hai, database mein rakhta hai, agli baar wahin se aage.

**Balance aur share price database se kabhi nahi aate.** Database peeche ho sakta hai, chain sach hai.

## Ek sync ka raasta, asli numbers ke saath

Vault block 141172162 par deploy hua. Pehla poora sync block 141190720 tak gaya.

1. **Lock:** `locked_until` ko 60 second aage karo, sirf agar purana lock khatam ho chuka ho. Ek hi SQL
   `update` hai, isliye do request saath aayein to ek hi jeetti hai.
2. **Kahan se:** `last_block` + 1. Pehli baar deployment block.
3. **Kahan tak:** newest block minus 20.
4. **Padho:** 500 block ki range, `eth_getLogs`.
5. **Save:** events aur naya `last_block` ek database transaction mein.
6. **Repeat:** 20 range tak. Phir jawab: `{"lastBlock":141182161,"blocksLeft":8537}`.
7. Page dobara bulata hai: `{"lastBlock":141190720,"blocksLeft":0}`. Kaam poora, phir 30 second tak naya sync nahi.

Do request, kul lagbhag 21 second, 18,559 blocks. Mile 2 events: 100 dUSDT deposit aur 10 dUSDT yield.

## Chaar shabd jo interview mein aayenge

**Reorg:** kabhi do validators alag block bana dete hain aur chain ek ko chhod deti hai. Chhode gaye block
ki transaction gayab ho sakti hai. Agar humne use turant save kiya hota to history jhooth bolti.

**Confirmations:** kisi block ke upar kitne block ban chuke hain. Hum 20 peeche rehte hain, yaani lagbhag
9 second. BSC par block aam taur par 2 block mein final ho jata hai (naapa: `finalized` latest se 2 peeche).

**Idempotency:** wahi kaam do baar karo, result ek hi baar wala. Event ki pehchaan chain ID, transaction
hash aur log index hai. Yahi primary key hai. `on conflict do nothing` dobara aaye event ko chhod deta hai.

**Atomic:** events aur `last_block` saath save hote hain. Alag hote aur beech mein crash hota to event
hamesha ke liye chhoot jata: block number aage badh gaya, event save nahi hua.

## RPC ki asli limits (24 December 2026 ko naapi)

| RPC, bina API key | Purane events | Limit |
| --- | --- | --- |
| Pocket Network (default) | Haan | 500 block har baar chala. 5,000 kabhi chala, kabhi fail. Tez calls par 429 |
| thirdweb | Haan | 1,000 block, par saath mein kuch calls par hi rate limit |
| Tatum | Haan | 100 block |
| BNB Chain ka official | Nahi | `limit exceeded` |
| PublicNode, 48 Club | Nahi | Sirf naye blocks |
| dRPC, OnFinality, Blast API, BlockPI, ZAN | Nahi | Rate limit ya API key |

**Khatarnak baat:** Pocket Network se aage ke blocks maange, jo abhi bane hi nahi. Error nahi aaya, khaali
list aayi. Yaani peeche chal raha node "koi event nahi" bol sakta hai, aur hum event kho dete. Bachav do hain:
20 confirmations, aur har sync pichhle 500 block dobara padhta hai. Dobara padhna safe hai, kyunki insert
idempotent hai.

**Lamba gap:** 500 ki range se ek din ka gap 384 calls hai. NodeReal ki free key se 50,000 block ek call mein
mile (50,001 par error), yaani din bhar ka gap 4 calls. Isliye `BSC_RPC_URL` mein NodeReal ka URL aur
`BSC_LOG_RANGE=50000`. Khaali list wali aadat NodeReal mein bhi hai, isliye bachav wahi rahega.

## Lock chhin jaye to?

Sync 60 second se lamba chala aur doosre ne lock le liya. Pehla ab bhi save karne ki koshish karega.
Save ki `update` sirf tab chalti hai jab `locked_until` wahi ho jo humne lagaya tha. Nahi mila to
transaction rollback. Iska test hai: "saves events and the block number together or not at all".

## Proof

| Kya chalaya | Result |
| --- | --- |
| `npm test` | 25 pass, 0 fail (11 indexer ke) |
| `npm run lint`, `npm run build` | pass |
| `npm ci`, lint, tests ek saaf copy mein | pass, 0 vulnerabilities |
| `npm run db:migrate` asli Neon par | 2 tables bani |
| 3 sync ek saath, asli Neon par | ek chala, do ne turant jawab diya |
| Galat wallet ya cursor | 400 |
| History page, Chrome mein | 11 checks pass, 0 console error |
| Deposit, redeem, admin ka purana flow | 19 checks pass, mainnet ki local copy par |

**Kya tests sach mein pakadte hain?** Code ko 4 jagah jaan-boojhkar toda: lock hataya, `on conflict` hataya,
500 block ka dobara padhna hataya, database transaction hataya. Pehle round mein ek test apni hi constant par
tika tha aur galti nahi pakad paya. Use theek kiya. Ab chaaron pakde jaate hain.

## Files to read

1. `web/server/indexer.ts`
2. `web/server/schema.ts`
3. `web/test/indexer.test.ts`

## Check

1. Events save ho gaye, par `last_block` save hone se pehle server crash hua. Agli baar kya hoga?
2. Indexer newest block tak kyun nahi padhta?
3. History database se aati hai. Balance bhi wahin se kyun nahi dikhate?

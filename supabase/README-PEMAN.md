# Peman tout bon ak Tranzak (MonCash / NatCash)

Lorens School sèvi ak **menm kont Tranzak** ak Topsy Top Up, men ak **pwòp sèvè Supabase pa l**.
Kòmand Lorens School yo kòmanse ak **LS-**. Konsa, yo pa janm mele ak kòmand Topsy yo (TS-).

## Kijan li mache
1. Etidyan an chwazi fòmasyon an, epi li peze **Peye**.
2. Sèvè a (`lekol-pay-create`) pran pri a nan baz done a, kreye kòmand nan, epi mande Tranzak yon lyen peman.
3. Paj Tranzak la louvri nan yon lòt onglè. Etidyan an peye ak MonCash oswa NatCash.
4. Sit la tcheke chak 4 segonn (`lekol-pay-status`). Sèvè a mande **Tranzak menm** si montan an te peye vre, epi li make kòmand nan **Peye**.

🔒 Kle Tranzak la rete **sèlman** sou Supabase. Li pa janm nan sit la ni sou GitHub.

## Etap 1 · Kreye pwojè Supabase la (5 minit)
1. Ale sou https://supabase.com, epi konekte (ou ka itilize menm kont ak Topsy a).
2. Peze **New project**. Non: `lekol-anliy`. Rejyon: **East US** (pi pre Ayiti).
3. Ale nan **SQL Editor**, kole tout fichye [`schema.sql`](schema.sql), epi peze **Run**.

## Etap 2 · Mete sèvè a an liy (chwazi youn)

### A. Otomatik ak GitHub (rekòmande)
Nan depo GitHub la: **Settings → Secrets and variables → Actions → New repository secret**. Ajoute 3 sekrè sa yo:

| Non | Ki kote pou w jwenn li |
|---|---|
| `SUPABASE_ACCESS_TOKEN` | supabase.com → avata w → **Account → Access Tokens → Generate new token** |
| `SUPABASE_PROJECT_REF` | Kòd pwojè a nan adrès li: `https://supabase.com/dashboard/project/`**`xxxxxxxx`** |
| `TRANZAK_API_KEY` | Menm kle ak Topsy a: **Supabase Topsy → Edge Functions → Secrets** (oswa tablo Tranzak la) |

Apre sa: **Actions → "Mete sèvè Supabase an liy" → Run workflow**. Si tout bagay vèt ✅, sèvè a an liy.

### B. Ak men w sou sit Supabase la
1. **Edge Functions → Secrets**: ajoute `TRANZAK_API_KEY` ak menm kle ak Topsy a.
2. **Edge Functions → Deploy a new function → Via Editor**, non `lekol-pay-create`:
   kole kontni `functions/_shared/tranzak.ts` nan yon fichye `_shared/tranzak.ts`, epi `functions/lekol-pay-create/index.ts` nan `index.ts`.
   Dezaktive **Verify JWT**. Peze **Deploy**.
3. Fè menm bagay la pou `lekol-pay-status`.

## Etap 3 · Konekte sit la
Nan Supabase: **Project Settings → API**. Kopye:
- **Project URL** (egzanp `https://xxxxxxxx.supabase.co`)
- Kle **anon public** la (se yon kle ki fèt pou l piblik, li pa danjere)

Voye de bagay sa yo bay Claude, oswa mete yo ou menm nan `index.html`:
```js
const LIVE={url:"https://xxxxxxxx.supabase.co",anon:"eyJ..."};
```
⚠️ PA JANM mete kle **service_role** la oswa kle Tranzak la nan `index.html`.

## Etap 4 · Teste
Fè yon peman 20 HTG ak yon pwomo oswa yon ti fòmasyon tès, epi gade l nan **Table Editor → orders**: estati a dwe pase **Peye**.

## (Opsyonèl) Konfime peman menm si etidyan an fèmen paj la
Kole [`cron.sql`](cron.sql) nan SQL Editor apre w fin ranplase `PROJECT_REF` ak `ANON_KEY`.

## Pou wè peman yo
**Table Editor → orders**, oswa nan SQL Editor:
```sql
select id, name, whatsapp, course_id, plan, amount, total, status, created_at from orders order by created_at desc;
```

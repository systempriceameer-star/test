# ProBrush – Printing Price Calculator & Quotation System

Internal web app for **ProBrush (مطابع برو براش)**: employees calculate printing prices, create quotations and print the
official quotation template; management controls every product, size, price, add-on and rule **without touching code**.

**Stack:** React 18 · Vite · TypeScript · Tailwind CSS 3 · Supabase (PostgreSQL, Auth, RLS) · React Router · Lucide icons · html2canvas + jsPDF.
Arabic (RTL) and English (LTR) with a language switcher. Deployable to Netlify.

## Sections
| Route | Section | Who |
|---|---|---|
| `/` | **Price Calculator** – product → size → quantity → add-ons → instant price, many items per quotation, tax, *Generate quotation* | employee, admin |
| `/print-quotation` | **طباعة عرض سعر** – native rebuild of the supplied HTML tool (official template, 148 mm PDF, print) | employee, admin |
| `/history` | **Quotation History** – both workflows, search, filter | employee, admin |
| `/quotations/:id` | Calculator quotation (print / PDF / switch language) | employee, admin |
| `/admin/*` | **Admin Dashboard** – overview, products, sizes, quantity pricing, add-ons, pricing rules, quotations (void/trash/restore), settings & user roles | admin only |

The two quotation workflows are separate: calculator quotations live in `quotations` (+ items + add-ons, immutable price snapshot),
Print-Quotation documents in `print_quotations`. The `quotation_directory` view unions them (a `source` column tells them apart).

## 1. Run locally
```bash
npm install
cp .env.example .env.local      # fill in the two Supabase values (step 2)
npm run dev                     # http://localhost:5173
npm run build                   # type-check + production build into dist/
npm test                        # pricing-engine unit tests
```

## 2. Connect Supabase
1. Create a project at <https://supabase.com>.
2. **SQL Editor** → run, in this order, the contents of
   `supabase/migrations/001_schema.sql`, `002_rls.sql`, `003_functions.sql`.
   (Or with the Supabase CLI: `supabase link` then `supabase db push`.)
3. *(Optional, to try the app)* run `supabase/seed.sql`. **It is demo data with made-up prices**, every row tagged “[DEMO]”.
   Remove it any time with `supabase/clear_demo.sql`. Real prices are entered in the Admin Dashboard.
4. **Project Settings → API**: copy the *Project URL* and the **anon public** key into `.env.local`
   (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). **Never** put the `service_role` key in the frontend.
5. **Authentication → Providers → Email**: turn **off** “Allow new users to sign up” (accounts are created by you).
   Even if signups were on, new accounts get role `pending` and cannot read or write anything (RLS).

## 3. Create the first admin
1. **Authentication → Users → Add user** (tick *Auto-confirm*), e.g. `admin@yourcompany.com` + a strong password.
2. In the SQL Editor promote it:
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'admin@yourcompany.com');
   ```
3. Sign in at `/login`. From **Admin → Settings → Users & access** you can promote/demote others.

**Employee access (shared account):** create a user such as `staff@yourcompany.com`, then in *Admin → Settings → Users* set its role to **Employee**
(or run the same `update` with `'employee'`). Employees can calculate, create quotations and read history; they cannot change prices or settings.

## 4. Deploy to Netlify
1. Push the repo to GitHub/GitLab and **Add new site → Import from Git**.
2. Build settings are read from `netlify.toml` (`npm run build`, publish `dist`, SPA redirect included).
3. **Site settings → Environment variables**: add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. In Supabase **Authentication → URL Configuration** set *Site URL* to your Netlify URL.

## Security model
* All access is enforced by **Row Level Security** (`002_rls.sql`), not by hiding buttons. Roles: `pending` (no access) · `employee` · `admin`.
* Catalog/settings: staff read, **admin-only write**. Quotations: staff create + read; only admins void/delete. Issued calculator quotations cannot be edited by employees.
* Role escalation is blocked by a trigger; `document_counters` is reachable only through `SECURITY DEFINER` functions.
* Quotations are **snapshots**: product/size/add-on names and every price are copied at creation, so later price edits never change history.

## Pricing engine (`src/services/pricing/engine.ts`)
* **Method A – fixed quantity tiers:** only exact quantities defined by management can be ordered; otherwise a clear error (never a guess).
* **Method B – per-unit:** `unit price × quantity` with an optional minimum quantity.
* **Add-ons:** fixed per order · per unit · by quantity bracket; each has min/max quantity visibility, product-specific price, active flag, and optional *exclusive group* (e.g. lamination types can't be combined).
* **Pricing rules:** percentage discount/surcharge, fixed surcharge, minimum line total – per product or global, quantity-scoped, ordered by priority.
* Money is integer arithmetic (1/10 000 JOD), each line rounded to whole fils, so printed lines always add up to the printed total. Currency JOD (3 decimals).

## Project structure
```
src/
  components/{ui,layout,calculator,quotations,print-quotation,admin}/
  pages/{employee,print-quotation,admin}/
  services/{supabase,pricing,quotations}/   hooks/  contexts/  types/  utils/  i18n/  styles/
supabase/{migrations/001-003, seed.sql (DEMO), clear_demo.sql}
docs/ORIGINAL_HTML_ANALYSIS.md, docs/reference/probrush-quotation-original.html
public/assets/{logo.png, logo-template.png}
```

## Testing checklist
Automated (`npm test`): money rounding · fixed-tier exact match / missing tier error · per-unit & minimum quantity · add-on visibility by quantity ·
add-on pricing types & exclusive groups · rule priority/scope · minimum total · tax on/off totals.

Manual (after connecting Supabase):
- [ ] Sign in as admin / employee; `/admin` is refused for employee; a `pending` user sees the approval notice
- [ ] Create product → size (both methods) → quantity prices → add-on with min/max quantity → rule
- [ ] Calculator: add 3 items (each its own size/qty/add-ons), edit and remove, toggle tax, check totals
- [ ] Unlisted quantity on a fixed-tier size shows the “no price” error; add-ons appear/disappear with quantity
- [ ] Generate quotation → number `Q-YYYY-NNNN`, saved; change a price in admin → open the old quotation: unchanged
- [ ] Quotation view: Print (only the document prints, A4), Download PDF, language toggle AR↔EN
- [ ] Print Quotation: fill customer + items (incl. final-price line, long description, 20+ items), tax on/off, Download PDF (148 mm), Print, New quotation; reopen from History
- [ ] Switch language: Arabic RTL layout / English LTR layout, nav collapses on mobile
- [ ] Admin: duplicate / archive / delete product (usage warning), void and trash/restore a quotation, edit company settings and tax default
- [ ] Dark mode (OS setting) readable; printed output always light

## Known limitations
* The PDF of a calculator quotation is image-based (html2canvas) so Arabic is rendered by the browser; for selectable text and perfect page breaks use **Print → Save as PDF**.
* Quotation totals are computed in the browser and validated by the database only for presence/format; employees are trusted staff.
* The Print-Quotation template keeps the original Cairo font loaded from Google Fonts (as in the original file); offline it falls back to a system font.

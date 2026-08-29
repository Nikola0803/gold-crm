# Zlatarnica CRM

CRM za zlataru i proizvodnju nakita — proizvodi, materijali, radni nalozi,
računovodstvo, kupci, newsletter i affiliate, povezano s WooCommerce.

## Stack

- **Next.js 14** (App Router) + React — frontend i API rute u jednom
- **Turso (libSQL/SQLite)** — baza podataka, besplatan plan, bez Neon/Supabase
- **Drizzle ORM** — tipizirani upiti i migracije
- **exceljs** — izvoz za knjigovodstvo, isti raspored kao postojeća tablica
- **WordPress connector plugin** (`/wp-plugin`) — webhookovi + REST za WooCommerce

## Pokretanje

```bash
npm install
cp .env.example .env.local   # popuni Turso, WP i gold price podatke
npm run db:push              # kreira tablice u Turso bazi
npm run dev
```

### 1. Turso baza (besplatno)

```bash
brew install tursodatabase/tap/turso     # ili vidi turso.tech/docs
turso auth login
turso db create zlatarnica-crm
turso db show zlatarnica-crm --url       # → TURSO_DATABASE_URL
turso db tokens create zlatarnica-crm    # → TURSO_AUTH_TOKEN
```

### 2. Gold price API

Besplatno na [goldprice.dev](https://goldprice.dev) — radi i bez ključa,
ili se registruj za ključ (1000 poziva/mjesečno besplatno) i stavi ga u
`GOLDPRICE_API_KEY`. Vercel Cron (`vercel.json`) osvježava cijenu jednom
dnevno (Hobby plan dozvoljava samo dnevne cron jobove) u
`cijena_zlata_povijest` tablicu — dashboard čita iz baze, ne zove API
uživo.

### 3. WordPress plugin

Kopiraj `/wp-plugin/jewelry-crm-connector.php` u
`wp-content/plugins/jewelry-crm-connector/` na WP sajtu, aktiviraj ga, i u
**Settings → Jewelry CRM** unesi CRM URL i isti API ključ koji je u
`WP_CRM_API_KEY` u `.env.local`.

### 4. Deploy na Vercel

```bash
vercel
```

Dodaj environment varijable iz `.env.local` u Vercel project settings, i
Vercel Cron će automatski pokupiti `vercel.json`.

## Status modula

| Modul | Status |
|---|---|
| Početna (dashboard) | Radi — prodaja, cijena zlata, sirovine na stanju |
| Materijali | Radi — sirovine/kamenje/potrošni materijal, status "u dolasku" |
| Računovodstvo | Radi — izvoz u istom formatu kao originalna tablica |
| Proizvodi | Radi — uvoz i cijene se šalju nazad preko WooCommerce REST API-ja |
| Radni nalozi | Radi — auto-generisanje iz narudžbi kad materijal nedostaje |
| Kupci | Radi — puni se iz WC REST API uvoza i webhooka |
| Newsletter | Skica — treba Brevo integracija |
| Affiliate | Skica — treba forma partnera i obračun provizije |

Svaka "skica" stranica u appu navodi tačno šta treba spojiti sljedeće.

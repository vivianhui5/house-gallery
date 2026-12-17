# 2507 Northfield: house photo gallery

A simple site for sharing photos of the house with buyers, at `www.atqhunter.com/2507` (the atqhunter.com project forwards `/2507` here; see Deploy).

- **Visitors:** browse rooms, open photos full screen, zoom in to the full-quality original, read captions, contact the seller.
- **Admin (`/admin`):** sign in, edit property details, add and reorder folders, upload photos, write captions, choose covers.
- **Passwords:** lock a whole folder, or a single photo (inside a locked folder a photo can have an extra password on top). Visitors stay unlocked on their device for 30 days. Changing a password locks everyone out again.

## How it fits together

| Piece | What it does |
| --- | --- |
| **Vercel** | Runs the Next.js site. Stores nothing. |
| **Cloudflare R2** (one *private* bucket) | Holds every photo (original + resized copies) and `gallery.json` (folders, captions, settings). |
| **Environment variables** | Hold every secret. Never committed. |

Images are never public R2 links. Every image goes through `/media/<photo>/<size>`, which checks the
visitor's access and then hands out a short-lived signed R2 link. So a protected photo can't be
opened by guessing or sharing its address.

### Security

- Admin password: only a one-way **scrypt hash** is stored (`ADMIN_PASSWORD_HASH`).
- Folder and photo passwords: **encrypted with AES-256-GCM** (`DATA_ENCRYPTION_KEY`) before they're saved in R2. The admin can still see and copy them.
- Cookies are signed (`SESSION_SECRET`), `httpOnly`, `secure` and `sameSite=lax`. Wrong passwords are slowed down.
- `.env*` files (except `.env.example`) and `/.data` are git-ignored. **Never put real values in `.env.example` or anywhere in the repo.**

## Setup

### 1. Cloudflare R2

1. Cloudflare dashboard → **R2** → **Create bucket**, e.g. `house-gallery`. Leave **public access off**.
2. Bucket → **Settings → CORS policy** → add (replace the origin with yours; keep localhost only while testing):
   ```json
   [
     {
       "AllowedOrigins": ["https://www.atqhunter.com", "http://localhost:3000"],
       "AllowedMethods": ["PUT", "GET"],
       "AllowedHeaders": ["content-type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```
3. R2 → **Manage R2 API tokens** → **Create API token** → permission *Object Read & Write*, limited to this bucket. Note the **Access Key ID**, **Secret Access Key**, and your **Account ID**.

### 2. Secrets

```bash
npm run hash-password
```

```bash
openssl rand -base64 48
```

Run the `openssl` command twice: once for `SESSION_SECRET`, once for `DATA_ENCRYPTION_KEY`. Keep `DATA_ENCRYPTION_KEY` safe: if it's lost or changed, saved folder/photo passwords can't be read and you'd set them again.

### Contact form email (Resend)

"Contact seller" opens a message form. Messages are emailed to the contact email in **Admin → Property details**,
with the visitor copied (CC) and set as the reply-to address, through [Resend](https://resend.com).

1. Create a Resend account → **Domains → Add domain** → `atqhunter.com`.
2. Add the DNS records Resend shows (TXT/MX) wherever `atqhunter.com`'s DNS is managed (Hostinger), then **Verify**.
3. **API Keys → Create API key** with *Sending access* only.
4. Set `RESEND_API_KEY` and `CONTACT_FROM` (e.g. `2507 Northfield Rd <contact@atqhunter.com>`) in Vercel.

Without a key, local development prints messages to the terminal; production shows an error asking visitors to email directly.
The form has a hidden bot trap, a minimum fill time and a per-visitor hourly limit.

### 3. Vercel

1. Import the GitHub repo in Vercel (framework: Next.js, defaults are fine).
2. **Settings → Environment Variables**: add every name from `.env.example` with your values.
3. The site is served at `www.atqhunter.com/2507` (`basePath` in `next.config.ts`). The atqhunter.com project forwards every `/2507` request to this project's production address (`house-gallery-lake.vercel.app`), so no domain needs adding here. The old address, `2507northfield.atqhunter.com`, stays on this project only to redirect to the new one.
4. Deploy, then sign in at `https://www.atqhunter.com/2507/admin`.

## Local development

```bash
npm install
```

```bash
cp .env.example .env.local
```

Fill in `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` and `DATA_ENCRYPTION_KEY`. Leave the `R2_` values empty to store
everything in `./.data` instead (local only: production refuses to run without R2).

```bash
npm run dev
```

## Routes

| Path | Page |
| --- | --- |
| `/` | Overview: cover, details, contact, rooms |
| `/<room>` | A folder, e.g. `/kitchen` |
| `/<room>/<n>` | Photo *n* full screen, e.g. `/kitchen/3` |
| `/admin` | Admin (sign in at `/admin/login`) |

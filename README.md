# 2507 Northfield Rd

A photo gallery for selling the house at 2507 Northfield Rd, Charlottesville, VA.

**Live site:** https://www.atqhunter.com/2507

- Buyers browse the photos room by room and contact the seller.
- Rooms and photos can be password protected.
- The seller adds, orders and captions photos in the admin at `/2507/admin`.

## Built with

- [Next.js](https://nextjs.org), hosted on [Vercel](https://vercel.com)
- [Cloudflare R2](https://www.cloudflare.com/developer-platform/r2/) for photo storage
- [Resend](https://resend.com) for contact form email

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in the values; see the comments in the file
npm run dev                  # http://localhost:3000/2507
```

With no R2 or Resend settings, photos are stored in `./.data` and emails are printed to the terminal.

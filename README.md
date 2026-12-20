# Aurea · Elena Repka

Coaching and pilgrimage site in four languages (`/en`, `/de`, `/sk`, `/it`), built with Next.js 16
and exported as static files, hosted on Cloudflare at https://elarepka.com.

```bash
npm run dev      # http://localhost:3000
npm run build    # static site in /out
```

## Pages

| Page | File |
|---|---|
| Landing | `src/app/[locale]/page.tsx` |
| My journey | `src/app/[locale]/journey/page.tsx` |
| La Via del Cuore (pilgrimage) | `src/app/[locale]/pilgrimage/page.tsx` |
| `/` (redirects to the visitor's language) | `src/app/(root)/page.tsx` |

## Where things live

| What | File |
|---|---|
| All text, per language | `src/i18n/dictionaries/{en,de,sk,it}.json`. Wrap a word in `*stars*` for the italic accent, `\n` for a line break. English is the fallback for anything missing. |
| Colours, spacing, animations | `src/app/globals.css` (tokens at the top) |
| Fonts (Cormorant Garamond + Inter) | `src/app/[locale]/layout.tsx` |
| Sections | `src/components/` |
| Photos | `public/images/` (each component lists its photos at the top) |

## Deployment

```bash
npm run deploy   # next build, then wrangler uploads out/ (config: wrangler.toml)
```

Served as static assets on Cloudflare Workers (the successor to Cloudflare Pages, free for static
sites) on `elarepka.com`. The first `wrangler` run asks you to log in.

- `cloudflare/site-worker.js` runs only for `/` and redirects to the visitor's language.
- `cloudflare/www-redirect.*` is a second tiny Worker: `www.elarepka.com/*` → `elarepka.com/*` (301).
- `.github/workflows/deploy.yml` rebuilds and deploys on every push to `main` (so Elena's saves in
  `/admin/` go live by themselves). It needs the repository secrets `CLOUDFLARE_API_TOKEN` and
  `CLOUDFLARE_ACCOUNT_ID`.

### Admin sign-in (Sveltia CMS)

`/admin/` signs in through [Sveltia CMS Additions](https://github.com/sveltia/sveltia-cms-additions),
a Worker in `cms-additions/` served at `https://cms.elarepka.com`. Elena signs in with a username and
password that an admin creates under **Administration > Users**; she needs no GitHub account. Her
saves are committed to GitHub by the Additions GitHub App (installed only on this repository), and
the deploy workflow publishes them.

- Deploy or update: `cd cms-additions && npm install && npx wrangler deploy`.
- `ADMIN_SECRET` (a Worker secret) unlocks the setup wizard ("Use Admin Secret" on the sign-in page),
  which also resets a forgotten admin password. Keep it in a password manager.
- The Sveltia version in `public/admin/index.html` is pinned; update it when the Administration page
  says a new Additions release needs it.

### Bookings page (Elena's overview)

`/bookings/` lists everything Elena has been booked for, in one tab per kind of product (each with its photo):
individual sessions from Cal.com (upcoming, unconfirmed, past and cancelled, laid out like Cal.com's own bookings
screen), retreats and workshops (places taken, money received, balances still due and when they are due),
the masterclass, past events, and a spreadsheet download. The page is `src/app/(admin)/bookings/` with `src/components/admin/BookingsBoard.tsx`;
its data comes from `/api/bookings` (`cloudflare/bookings-overview.js`).

It is private through a secret link: `https://elarepka.com/bookings/#key=<BOOKINGS_KEY>`. The page keeps the
key on Elena's device (afterwards the plain address works, and she can bookmark it), removes it from the address bar,
and sends it with every request; `/api/bookings` answers only that exact key (403 otherwise, and to everyone when no
key is set). Visitors without it see one line, "This page opens only from a private link", and no prompt. The part
after `#` is never sent to a server, so the key stays out of logs.

- Make a key and set it on the live site (once; a new key makes the old link stop working):
  `node -e 'console.log(require("crypto").randomBytes(32).toString("base64url"))'`, then
  `npx wrangler secret put BOOKINGS_KEY` and paste it. Send Elena the link with that key.
- Sessions list: `npx wrangler secret put CAL_API_KEY` (a Cal.com API key from Elena's account).
- Payment links for the rest of a deposit booking: `npx wrangler secret put LINK_SECRET` (made like the key above).
  Each deposit booking then gets "Copy payment link" and "Email it" (an email in the guest's language, opened in
  Elena's own mail app). The guest pays on `/<lang>/book/balance/?b=…&t=…`; the amount is always worked out by
  the worker, a link only works for its own booking, and each payment is recorded once (`payments` table,
  `cloudflare/migrations/0002_payments.sql`: `npx wrangler d1 migrations apply elarepka-bookings --remote`).
- Locally, `.dev.vars` has its own `BOOKINGS_KEY`; open http://localhost:8787/bookings/#key=<that key> after
  `npm run preview:booking`.

**Online payment on or off.** `payments.open` in `src/content/shop.json` (admin: Sessions & masterclass > Online payment).
Off: no Stripe form appears anywhere and the worker refuses payments; the pages show Elena's phone number
(`src/lib/contact.ts`) and a link to the contact form with the retreat already filled in. The preview and the demo always
have it on. Before switching it on, replace the Stripe test keys with live ones.

**Cancellations.** Elena refunds the guest in the Stripe dashboard ("Cancel or refund in Stripe" beside each booking opens
the guest's payments). Stripe reports it to `/api/stripe-webhook`. A partial refund is only noted; once everything the guest
paid is back (deposit and rest are two payments, so refund both), the booking is marked cancelled, its place is free again,
the payment link stops working, and Elena gets an email. The Stripe webhook endpoint, in test and in live mode, needs two
events: `checkout.session.completed` and `charge.refunded`.

### SEO

- `src/lib/seo.ts`: site URL, list of pages, and `pageMetadata()` (title, description, canonical,
  hreflang for all four languages + x-default, Open Graph / Twitter card). Add new pages to `pages`.
- `src/app/sitemap.ts` → `/sitemap.xml`, `src/app/robots.ts` → `/robots.txt`.
- `public/og.jpg`: the 1200×630 image shown when a link is shared.
- Structured data (schema.org Person + ProfessionalService) on the home page.

### Contact form

The form posts to `/api/contact` (`cloudflare/site-worker.js`), which emails the message from
`website@elarepka.com` to `erepka.er@gmail.com` through Cloudflare Email Routing (`send_email` binding
in `wrangler.toml`). Reply-To is the visitor, so answering in Gmail replies to them directly.

Email Routing also forwards `hello@elarepka.com` (the public address) to the same Gmail inbox.
The Worker can only send to a *verified* destination address, so if the inbox changes, add and verify
the new address first (`npx wrangler email routing addresses create <email>`).

Under `next dev` there is no Worker: the form opens the visitor's email app instead.

### Legal pages (Austria / Germany)

`/<locale>/imprint/` (Impressum) and `/<locale>/privacy/` (Datenschutzerklärung): German on `/de/`,
English elsewhere, the German text being binding. All facts live in `src/legal/owner.ts`: fill in the
postal address, and the trade licence / VAT / chamber fields once the business is registered (they
appear automatically). If the site starts using cookies, analytics or third-party embeds, update
`src/legal/Privacy.tsx` first.

## Client review mode

The client can comment directly on the site: open any page with `?review=<key>`
(e.g. `https://elarepka.com/en/?review=<key>`). The key is remembered in that
browser; `?review=off` turns it off. Regular visitors never load the review code.

- **＋ Comment** (or the C key): hover highlights an element, click opens a popup to comment on it.
  Highlighting text inside the element first quotes that text in the comment.
- **Comments**: list of all comments, filterable by language and page, with Show / Resolve / Delete.
  Each comment records the language the page was shown in (EN/DE/SK/IT), the page, the element and
  its text at the time. Pins mark commented elements (purple = written in another language).

Without a backend (local `npm run dev`, any key), comments stay in that browser's localStorage.
To share them, deploy the small Cloudflare Worker in `review-worker/` (free plan is enough):

```bash
cd review-worker
npx wrangler kv namespace create REVIEW   # paste the id into wrangler.toml
npx wrangler secret put REVIEW_KEY        # a long random string: the key in the review link
npx wrangler deploy                       # prints https://aurea-review.<you>.workers.dev
```

That URL goes in `.env.production` as `NEXT_PUBLIC_REVIEW_ENDPOINT` (already set), so every
production build uses it. Send the client `https://elarepka.com/en/?review=<REVIEW_KEY>`.

To read the comments locally, put `REVIEW_ENDPOINT` and `REVIEW_KEY` in `.env.local` and run
`npm run comments`. It writes `feedback/comments.json` and prints the open comments by page and language.

## Before launch

- Testimonials are switched off (`testimonials: false` in `src/lib/features.ts`). Put real quotes in
  `testimonials` in each dictionary, then set it to `true`.
- Add Elena's postal address in `src/legal/owner.ts` (required for the Impressum).
- Have native speakers review DE, SK and IT.

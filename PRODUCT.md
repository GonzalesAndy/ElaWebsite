# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Women, often at midlife, who have already achieved a great deal (career, family, responsibility) and are in a time of life change. They feel they carry more than is theirs and want to decide consciously what their time, energy and attention go to next. They arrive in German, Slovak, English or Italian, mostly from Austria, Germany, Slovakia and Italy, and often on a phone.

Their job on the site: understand who Elena is and how she works, judge whether it fits them, and take a first step (write to her, book a session, join a retreat or the masterclass).

## Product Purpose

Aurea is the coaching and retreat practice of Elena (Ela) Repka, based in Vienna. The site presents her way of working, the Ecology of Clarity and its Four Clearings (space, time, relationships, inner life), and leads to four offers:

1. Individual sessions (one-to-one, online or in person).
2. The Four Clearings masterclass (4 weeks, guided).
3. Workshops and group sessions (Bharatanatyam, Hatha Yoga, art therapy, meditation).
4. Retreats and walks in Umbria: "La Via del Cuore", 3 to 5 days in Spoleto with a pilgrimage walk to Assisi (Spello to Assisi about 11 km, or Spoleto to Assisi about 65 km through Campello, Trevi, Foligno and Spello). A retreat in Orvieto is planned for March 2027.

Success: a visitor who fits writes to Elena or books, and one who doesn't fit can tell quickly.

## Positioning

A practice built on one woman's lived route rather than a method sold at scale: philosophy and aesthetics in Slovakia, the Minangkabau of West Sumatra (where house, land and lineage pass through women), Bharatanatyam and Vedānta in Tamil Nadu, the Char Dham Yatra in the Himalaya, the way of Mary Magdalene in Provence with her daughters, the footsteps of St Francis in Assisi, Vienna today. Coaching is joined to walking pilgrimage in real Umbrian towns. The central question: "Of all you carry today, what is still truly yours?"

## Operating Context

- Static site (Next.js 16, `output: "export"`) on Cloudflare; four languages kept in sync in `src/i18n/dictionaries/{en,de,sk,it}.json` (English is the source).
- Pages: home, pilgrimage, journey, masterclass, research, privacy, imprint, plus booking pages under `/book/` (preview only).
- Contact form posts to a Cloudflare worker that emails Elena.
- Booking (retreats, workshops, Cal.com sessions, masterclass through Stripe) is behind `NEXT_PUBLIC_BOOKING=on`; all prices, terms and the example workshop are sample values until Elena decides.

## Capabilities and Constraints

- This is a redesign of the look, not a new website: keep the flow (same pages, sections, content, booking workflow and four languages).
- **Elena wrote the text herself: keep every word as she wrote it**, in all four languages. No rewriting, shortening or new copy; design changes only (user, 19 Dec 2026).
- Slovak needs full Latin Extended glyphs (ľ, ť, ď, ň, ŕ, ĺ, ô, ä); German strings run long.
- Headings use `*word*` markup, which `src/components/Rich.tsx` renders as an accent.
- Impressum details are still missing (`src/legal/owner.ts`).
- Undecided: real prices, booking terms, the Cal.com setup; whether testimonials will exist.

## Brand Commitments

- Brand name: **Aurea** (with Elena Repka). The user chose "Aurea" as the name set large on the opening frame (19 Dec 2026).
- Monogram "ER" traced from Elena's own logo (`public/images/logo-er.svg`).
- Voice: first person, calm, direct, unhurried; questions rather than promises; no hype.
- Binding references chosen by the user for the redesign: casamomo.at, white-desert.com, aro-ha.com. The user also asked to see alternative directions next to them.

## Evidence on Hand

- `public/video/hero.mp4`: 33 s single shot of leaf shadows moving on an ochre wall (1920×1080, 22 MB).
- Photos of Elena herself: `images/portrait.jpg` (studio, 800×800), `images/journey/03-tamil-nadu.webp` (dancing Bharatanatyam on stage), `04-himalaya-meditation.webp`, `06-assisi.webp`, `08-vienna.webp` (confirmed by the user, 19 Dec 2026).
- Places: `images/pilgrimage/` (Spoleto, Campello, Trevi, Foligno, Spello, Assisi, a Spoleto street, a St Francis statue), `images/journey/` (Slovakia, West Sumatra, Provence, Sampor), `images/spoleto-room.webp`.
- Stock-like programme photos: `images/programs/` (journal and coffee, olive grove, woman walking in a field, three women talking).
- Absent, do not fabricate: footage of groups walking or practising; testimonials (the three in the dictionaries are placeholders and switched off in `src/lib/features.ts`); press; client numbers.

## Product Principles

1. The person and the places are the proof: show Elena and the real route, not generic wellness.
2. Ask, don't sell: the copy works through questions and space; nothing should feel like pressure.
3. One clear first step: a conversation with Elena is always within reach.
4. Four languages are equal: nothing may only work in English.

## Accessibility & Inclusion

WCAG 2.1 AA: text contrast on photos, visible keyboard focus, reduced motion respected (the hero video pauses), working forms with clear errors.

# Redesign handoff: Elena's site (Aurea)

Written 19 December 2026 to continue the redesign in a new chat. Read this first, then `AGENTS.md`.

## The task

Redesign the **look** of the whole site (elarepka.com). Keep the **flow**: the same pages, sections, content, booking workflow and four languages. The current design reads as AI-made, and the user wants it to stop.

## What the user picked

The user browsed the **whole** sites, not just the opening screens, and wants the general idea of these three, combined:

1. **Casa Momo**: https://www.casamomo.at (Awwwards Site of the Day, 2 Dec 2026). Warm, grainy photography that looks like a film still; the name set huge, split across corners of a full-screen photo; small, quiet interface text around it.
2. **White Desert**: https://white-desert.com (Awwwards Site of the Day, 11 Sep 2026). Cinematic: enormous condensed place names over film or photography, a dark, confident, expedition-like feel.
3. **Aro Ha**: https://www.aro-ha.com (Wellness Retreat of the Year 2026). Real people practising, walking and eating, shown full-screen in video and photos; the content does the work and the design steps back.

The reference board (13 sites with notes) is at https://claude.ai/artifact/3vgBopU1HbSRCEZJzLdU33.

### What the three have in common (the direction to write up as DESIGN.md)

- **Photography and film lead.** Full-bleed images, warm and grainy like film, of real people and real places. Type sits on the image, not in boxes.
- **Type is the second picture:** very large, used rarely. The name (or a place name such as UMBRIA, ASSISI, ORVIETO) set huge at the edges of the frame, and everything else small and calm. This replaces the current "serif heading with one italic word".
- **Few elements, lots of confidence:** no cards in cards, no decorative dividers, no eyebrow labels.
- **Pace:** whole-screen moments (one image, one line) alternate with calm reading sections, like a film with breaks.
- **Practical caveat:** all three depend on good photography and video. See "Images available" below. The redesign must look good with what exists, and say clearly where better photos of Elena would lift it.

Before building, write `DESIGN.md` at the project root with: 4–6 colours with roles, the faces with a reason each, the type scale, the layout idea, the image treatment (for example a warm grade and grain), and **one signature detail**. Check every choice with "would I have done this for any similar site?" Then build one sample page, the home page, in the preview and show it to the user before changing the rest.

## What makes the current site read as AI (avoid all of these)

The current look is cream background + terracotta accent + Cormorant serif + one italic accent word per heading + small-caps eyebrow labels with a line + pill buttons + rounded cards + an olive-branch divider + big empty gaps. Impeccable's README describes almost exactly this as the default AI look ("cream page, thin serif, italic accent, pill buttons"). avoid-ai-design calls "cream + terracotta" "the Claude look" and also flags "one accented headline word" and "tracked all-caps eyebrows".

The user's research findings:

- Banning one default makes the model jump to the next one (for example from cream and serif to near-black and acid green). The fix is a **concrete brief from the subject**, not a list of bans.
- Real references (the three picks), real photos and specific copy beat adjectives.
- Work in a loop: generate, screenshot, critique, then fix one section at a time.

### Tools found (not installed yet; each needs the user's permission)

- **Impeccable** (`npx impeccable install`, Apache-2.0, about 128k stars): 24 commands for refining an existing site (critique, audit, typeset, quieter, bolder, polish…). Its `npx impeccable detect <dir or url>` scanner checks 63 rules without any AI. Don't accept its design hook without asking: it changes the Claude Code settings.
- **avoid-ai-design** (github.com/funboy322/avoid-ai-design, MIT): the only tool that names this exact pattern. Its `detect` mode only audits; it also includes a Node scanner.
- **frontend-design** (Anthropic) is already installed; tests found it the most consistent for new pages. Some sources say it's where the cream and terracotta habit comes from, so the brief must override it.

## Images available (public/)

- `video/hero.mp4`: the current home-page hero video.
- `images/portrait.jpg`: Elena's portrait (the only photo of her).
- `images/pilgrimage/`: the six towns of the route (Spoleto, Campello, Trevi, Foligno, Spello, Assisi), plus st-francis and spoleto-street.
- `images/journey/`: eight places from her life (Slovakia, West Sumatra, Tamil Nadu, Himalaya, Provence, Assisi, Sampor, Vienna).
- `images/programs/`: four programme images. `images/spoleto-room.webp`.
- There is no footage of groups walking or practising yet, which Aro Ha relies on. Flag this to the user (it's a request for Elena), and design so stock or town photos still work in the meantime.

## State of the project (don't lose this)

- **Nothing from 16–19 Dec is committed to git.** That covers the Italian translation re-enabled, the whole booking system, and earlier copy changes. Ask before committing. Never commit `.dev.vars`, which holds the Stripe test keys and Cal.com key; it's git-ignored.
- **The live site** was last deployed on 16 Dec, with Italian. Don't deploy without asking.
- **The booking system** (retreats, workshops, Cal.com sessions, masterclass through Stripe) is preview-only, behind `NEXT_PUBLIC_BOOKING=on` (`src/lib/features.ts`). All prices, terms and the example workshop are **sample values**; see the memory file `booking-preview-sample-state`. Its pages and components must be restyled too: `src/components/booking/*`, `src/app/[locale]/book/*`, and the booking CSS block in `src/app/globals.css`.
- **Content files:** `src/i18n/dictionaries/{en,de,sk,it}.json` (English is the source; Italian was fully updated on 16 Dec), `src/content/events.json` (retreats and workshops), `src/content/shop.json` (Cal.com link `ela-repka-aurea`, masterclass price), `src/legal/owner.ts` (Impressum details still missing).
- **Markup to watch:** headings use `*word*` markup, rendered as an italic accent by `src/components/Rich.tsx`. That's the tell to retire. Either change `Rich` to render the accent differently or remove the asterisks from the dictionaries, but keep the four languages in sync.
- **Next.js 16** with static export (`output: "export"`). Read `node_modules/next/dist/docs/` before changing framework-level code (see AGENTS.md). The build may stop once with a "SecurityFatalError" upgrade notice; running it again continues. The Next.js upgrade itself is still to do.

## How to run and check

- **Preview with booking:** `npm run preview:booking` builds with booking on, applies the local D1 migration and starts `wrangler dev` on http://localhost:8787. After every rebuild, **restart wrangler dev**: it doesn't pick up new assets, and the page loses its CSS.
- **Screenshots:** `firefox --headless --no-remote --profile <new temp dir> --window-size=1440,900 --screenshot <out.png> <url>`. To capture something that appears after load (an intro animation, a Cal.com or Stripe embed), serve the page through a small local proxy that appends `<img src="/slow">`, where `/slow` replies after 12–15 seconds, so the load event and the screenshot wait. `sharp` from the project's node_modules is handy for cropping and contact sheets.
- **Stripe test card:** 4242 4242 4242 4242, any future date, any CVC.

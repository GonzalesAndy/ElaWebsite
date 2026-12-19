---
version: alpha
name: Aurea
description: The site of Elena Repka's coaching and pilgrimage practice for women in a time of life change; calm, warm, unhurried, with the person and the places doing the work.
colors:
  paper: "#F8F7F3"   # page ground
  stone: "#ECEBE4"   # alternate section ground (the way, contact)
  ink: "#26302A"     # body text and headings
  muted: "#56605A"   # secondary text
  olive: "#4D5F3A"   # actions: links, primary button, focus, active state
  terracotta: "#A9483A" # accent words in headings (the *word* markup)
  sage: "#A3B18A"    # decorative only (never text)
typography:
  display:
    fontFamily: Cormorant Garamond
    fontSize: clamp(2.6rem, 5.2vw, 4.4rem)
    fontWeight: 400
    letterSpacing: -0.01em
  body:
    fontFamily: Hanken Grotesk
    fontSize: 1.0625rem
    lineHeight: 1.65
rounded:
  photo: 0.75rem      # photos and the text panel
  section: 1.25rem    # the contact section panel
  field: 0.5rem
  arch: 999px 999px 0.75rem 0.75rem
spacing:
  sm: 1rem
  md: 2rem
  lg: clamp(5rem, 11vw, 9rem)
components:
  button-primary:
    backgroundColor: "{colors.olive}"
    textColor: "{colors.paper}"
    rounded: 999px
    padding: 0.9rem 1.9rem
---

## Overview

Aurea is the practice of Elena (Ela) Repka in Vienna: one-to-one coaching, the Four Clearings masterclass, workshops, and retreats with a pilgrimage walk from Spoleto to Assisi. Visitors are women, often at midlife, who have achieved a lot and want to decide what is still theirs to carry.

**Decisions taken with the user on 19 December 2026**

1. **The landing stays exactly as it is**: the leaf-shadow film on the ochre wall, the question in Cormorant with its accent, the glass pills, the morphing menu and language switch, the opening animation. Nothing in `Hero.tsx`, the header or their CSS changes in this redesign.
2. **Below the landing: "the usual", done properly.** Out of two rounds of directions (a dance stage, film stills, trail signs, a fresco wall) the user chose the conventional coaching-site layout: a photo beside a heading and text, a list of the Four Clearings, the four offers, a contact form. Conventions are embraced, not dressed up.
3. **The bar for finish is Aro Ha, Casa Momo and White Desert together**: photography leads, type is calm, few elements, generous but deliberate space, whole-screen image moments between reading sections.
4. **Elena's text is kept word for word** in all four languages. Design changes only.
5. **User corrections after the first sample (19 Dec 2026):** no section labels above or beside headings (removed completely); the italic accent words come back in terracotta, next to the green; the olive-branch divider comes back between sections; moderate rounding, between the old site and the first sample (not everything rounded); photos always cropped, never stretched; better stock photos for the four offers.

## Colors

- **Paper (#F8F7F3):** a light, nearly neutral ground so the photographs carry the warmth. It replaces the yellow cream (#F5EEE1).
- **Stone (#ECEBE4):** a second ground for the Four Clearings and contact sections, so the page has a rhythm without dividers.
- **Ink (#26302A):** a deep green-black taken from the leaf shadows in the hero film. 12.7:1 on paper, 11.4:1 on stone.
- **Muted (#56605A):** secondary text. 6.1:1 on paper, 5.5:1 on stone.
- **Olive (#4D5F3A):** what you can act on (links, the primary button, focus rings, the active Clearing). 6.5:1 on paper; paper text on it 6.5:1.
- **Terracotta (#A9483A):** the accent words in headings, set italic (the `*word*` markup). 5.3:1 on paper, 4.8:1 on stone. Over photos the accent uses the hero's apricot (#F4C79B) instead.
- **Sage (#A3B18A):** decorative only (text selection, a hairline). 2.1:1, never text.
- Green and terracotta work together: green for actions, terracotta for words.

## Typography

- **Cormorant Garamond** (display, kept from the landing so the page reads as one site): section headings and the names of Clearings and offers, roman, weight 400. The `*word*` accents are set italic in terracotta, as on Elena's original site (the user's choice).
- **Hanken Grotesk** (body and interface, replacing Inter Light): a plain grotesk, slightly narrower and warmer than Inter, set at 400 instead of 300 so long paragraphs in German and Slovak stay readable. It covers the full Latin Extended range.
- Scale (perfect fourth): body 17px / 1.65; lead 21px / 1.55; Clearing and offer names 30px; section headings 42–70px (×1.14 for Cormorant's small x-height); whole-screen lines 56–104px. Interface text 14–15px, sentence case, never tracked capitals.
- Measure: reading text stays within 34rem (about 70 characters).

## Layout

- Container 1200px, left aligned. Headings, text and photos share one left edge.
- **Pace:** the page alternates whole-screen image moments with calm reading sections, like a film with pauses. On the home page: landing (film) → Ecology of Clarity (reading, photo beside text) → a whole-screen photograph carrying the heading of The Way → the Four Clearings (reading, on stone) → the four offers (image-led) → contact (on stone) → footer.
- Section spacing is one rhythm (`spacing.lg`), with more space above a heading than below it. No dividers between sections: the change of ground or a photograph does that job.
- **Smaller screens:**
  - From 561 to 960px (tablets, small laptops), layouts that sit side by side stay side by side: photo beside text, list beside photo, heading beside text, booking summary beside the form. The type and gaps get smaller instead.
  - Only phones (560px and narrower) stack them.
  - Rows of four become two by two below 760px.
- **Inner pages** (`pages.css`): the older page components keep their markup. On redesigned pages they take this system's tokens: paper, stone, ink, olive buttons, terracotta accent words, 0.75rem rounding, hairline lists instead of dots, and no fade-in.
  - The page title has no label above it. It can carry a wide photo below it, set in from the edges.
  - Each page closes with the invitation as one rounded stone panel.

## Image treatment (the signature detail)

**Photos are always cropped to their frame, never stretched** (`object-fit: cover`, built into `Photo.tsx`); choose the focus point (`focus`) instead of distorting. (User rule, 19 Dec 2026.)

Every photograph below the landing gets the same light grade as the hero film: slightly warmed, a touch less saturated, and a fine film grain laid over it (an SVG noise layer at low opacity). The grade gives the stock pictures and Elena's own snapshots one look, and links every image back to the film at the top. It is the one recurring detail; nothing else decorates.

Stock photos come from Pixabay (free commercial use, no credit needed), downloaded into `public/images/stock/`; every source is listed in `src/content/image-sources.md`. **Better photos would lift the design most** (see "What would lift it" below).

## Elevation & Depth

Flat. No drop shadows under photos or panels; depth comes from photographs and the change of ground. The landing keeps its own frosted pills over the film.

## Shapes

- Moderate rounding, not on everything: photos and the text panel 0.75rem; the arch for the Ecology of Clarity photo; the contact section as one rounded panel (1.25rem) set in from the edges like the hero card; fields 0.5rem. Full-width sections (The Way) stay square.
- Buttons stay pills (999px) to match the landing's button.

## Components

- **Header and landing:** unchanged over the film. Once the header turns solid it uses paper and an olive button.
- **Olive-branch divider** (`Divider.tsx`): a hairline with a small olive sprig between sections, as on the original site.
- **No section labels** above or beside headings.
- **Primary button:** olive pill, paper text; hover darkens, no jump.
- **Text link:** olive, underlined with a 1px line 0.2em below the text; the underline thickens on hover. No arrow after the words.
- **Four Clearings:** a list separated by hairlines; the active Clearing turns ink and shows its photo on the right. Questions in muted roman, not italic.
- **Offer:** photo (4:5) on top, name, Elena's two paragraphs, link. No box around it.
- **Form:** labels above fields, paper fields with a 1px border (#858A83, 3.3:1), olive focus ring, olive pill to send. Success and error print as a line of text in the page's voice.
- **Footer:** logo and tagline, links, languages, small print, on paper with one hairline above.
- **Redesigned pages:** `PageShell redesigned` puts `a-main` on `<main>`, which gives the page the paper ground, the paper header and the footer colours. The landing always has it.
- **Booking page** (`/book/`, `book.css`): the four ways as four wide photo tiles (2×2, all in view under the header), the name over each in white Cormorant on a soft shade from below. Each tile leads to that way's page.
- **Product page** (`/book/<product>/`): order is photo first, words last.
  1. A rounded photo set in from the edges, with the name over it.
  2. Straight away, what can be booked: the session calendar, the masterclass ticket (stone panel with the facts and the olive button) or the date cards. A date card has a 3:2 photo, then dates, place, the first paragraph of the description, price, places left and the olive button.
  3. A wordless photo mosaic: one large photo and the rest around it.
  4. The details in text: heading on the left, Elena's text on the right.
  5. The olive divider, then the other three ways as small tiles.
- Each event's photo comes from `image` in `events.json`, which Elena can set in the admin.

## Motion

The landing's opening sequence is the one authored moment. Below it, nothing fades up section by section. Photos in the Four Clearings crossfade when a Clearing is chosen (an answer to the visitor's action). Reduced motion removes all of it.

## Do's and Don'ts

- Do reuse these tokens, the header, the footer, the buttons and the form on every page, booking pages included.
- Do add a token here before a page uses it; never a one-off inside a page.
- Don't change: the landing (hero, header, menus), Elena's text in any language, the brand name Aurea and the ER monogram.
- Don't use: a cream ground; section labels or tracked all-caps eyebrows (removed at the user's request); arrows welded to links; speech-bubble cards and soft drop shadows; the same fade-up on every section; glass blur outside the landing; stretched photos.

## What would lift it

The design now carries stock photos and holiday snapshots. In order of impact, ask Elena for:

1. A few calm, natural photos of her at work: in conversation with a client, walking, teaching (landscape, at least 2000px wide).
2. Real footage or photos of a group walking or practising on a retreat (the reason Aro Ha works).
3. A recent portrait outdoors in warm light, to replace the studio portrait.

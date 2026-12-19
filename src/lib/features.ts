/** On/off switches for parts of the site. Change a value, then redeploy (npm run deploy). */
export const features = {
  /** "What women say" quotes on the home page (src/i18n/dictionaries → testimonials). */
  testimonials: false,
  /**
   * Booking: the "Book your place" menu link, the booking page with the four ways to work with Elena, prices,
   * places and "Book" buttons. What can actually be booked is switched on one by one in the admin: each
   * retreat or workshop ("Open for booking"), the session calendar and the masterclass (Sessions & masterclass).
   */
  booking: true,
  /**
   * Preview and demo (`npm run preview:booking`, `npm run deploy:demo`): everything bookable, sample events
   * included, so the whole booking system can be tried. Never on the live site.
   */
  preview: process.env.NEXT_PUBLIC_BOOKING === "on",
};

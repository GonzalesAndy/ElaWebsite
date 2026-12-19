/** On/off switches for parts of the site. Change a value, then redeploy (npm run deploy). */
export const features = {
  /** "What women say" quotes on the home page (src/i18n/dictionaries → testimonials). */
  testimonials: false,
  /**
   * Booking: prices, places and "Book" buttons for retreats and workshops, the session calendar and the
   * masterclass checkout. Off on the live site until payments are set up; `npm run preview:booking` turns it on.
   */
  booking: process.env.NEXT_PUBLIC_BOOKING === "on",
};

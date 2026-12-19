/**
 * Where Elena's device keeps the key from her private bookings link (/bookings/#key=…). The bookings page saves it;
 * the site menu shows a "Bookings" link on devices that have it.
 */
export const BOOKINGS_KEY_STORE = "aurea-bookings-key";

export function hasBookingsKey() {
  try {
    return !!localStorage.getItem(BOOKINGS_KEY_STORE);
  } catch {
    return false;
  }
}

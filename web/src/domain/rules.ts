// The limits behind every headline number and warning (spec 06). The "How prices
// are calculated" panel reads them too, so its text cannot drift from the code.
// They are first values chosen from one day of data; tune them here.

/** A price is the median of up to this many traded hours… */
export const PRICE_HOURS = 3;
/** …taken from this many hours ending at the league's newest hour. */
export const PRICE_WINDOW_HOURS = 6;
/** The 24h baseline may sit up to this many hours from 24 hours earlier. */
export const CHANGE_TOLERANCE_HOURS = 3;
/** Hourly prices behind one price disagree when the highest is more than this times the lowest. */
export const DISAGREE_RATIO = 2;
/** A row shows its age once its newest hour is more than this old. */
export const OLD_AFTER_HOURS = 3;
/** A league with no market in this many hours is listed as ended or inactive. */
export const INACTIVE_AFTER_HOURS = 24;
/** The site is late once its newest hour ended more than this many hours ago. */
export const DELAYED_AFTER_HOURS = 3;

// What to farm (spec 09).
/** A mechanic is ranked only when its loot traded at least this many Divine in 24 hours. */
export const FARM_MIN_DIVINE = 100;
/** Each ranked mechanic names this many items, the ones with the most traded value. */
export const FARM_TOP_ITEMS = 3;

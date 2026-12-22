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

// What moved in 24h (spec 14).
/** A currency is listed only when it traded at least this many Divine in 24 hours… */
export const MOVER_MIN_DIVINE = 100;
/** …and its price moved at least this much, in percent. */
export const MOVER_MIN_CHANGE = 5;
/** Rises and falls listed, each. */
export const MOVERS_SHOWN = 3;

// Plays (spec 11).

/** A spread is hidden when it is narrower than this, after the gold fee. */
export const MIN_MARGIN = 0.05;
/** A market needs at least this much traded per hour, in Divine (median of the play hours). */
export const MIN_VOLUME_DIV = 5;
/** Hours a market is judged on, ending at the newest published hour; it must have traded in all of them. */
export const PLAY_HOURS = 3;
/**
 * A typical low under the average divided by this, or a high over it times this, is set by stray
 * trades or whole-number steps (1 and 3 Chaos around an average of 2). 2 let those through on real data.
 */
export const STRAY_RATIO = 1.15;
/** A market whose hourly average moved more than this over the play hours is left out. */
export const MAX_DRIFT = 0.1;
/** An order is sized to at most this share of the market's median hourly volume. */
export const SIZE_CAP_SHARE = 0.1;

// Drops (spec 12).

/** Default minimum value of a drop worth picking up, in Exalted. */
export const DEFAULT_MIN_DROP_EX = 1;
/** A drop must rest on at least this many traded hours. */
export const MIN_DROP_HOURS = 2;
/** …and sell at least this many units per traded hour. */
export const MIN_DROP_UNITS_PER_HOUR = 10;

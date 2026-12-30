/** KREYA'27 takes the main Home spot until this moment (India time, end of 9 Jan 2027).
 *  While it is on, the Printing tile is hidden; after it, Home goes back to normal by itself. */
export const FEST_PROMO_UNTIL = Date.parse('2027-01-09T23:59:59+05:30');
export const isFestPromoOn = (now = Date.now()) => now <= FEST_PROMO_UNTIL;
export const FEST_PROMO_END_LABEL = '9 Jan';

/** The referral prize, in one place so every screen says the same thing. */
export const REFERRAL_PRIZE_SHORT = 'Top 3 referrers win FREE KREYA\u201927 food tokens';

// KREYA'27 opens to students on 29 Dec 2026, 12:00 AM IST.
export const KREYA_UNLOCK_AT = Date.parse('2026-12-28T18:30:00Z');
export const KREYA_UNLOCK_LABEL = '29 December';
export const isKreyaUnlocked = (now: number = Date.now()) => now >= KREYA_UNLOCK_AT;

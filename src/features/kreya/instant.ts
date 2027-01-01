/** Fest stalls that sell only drinks and juices: there is nothing to cook, so an order there is "Ready" straight away. */
export const isInstantStall = (vendorName?: string | null) => /juice|cool\s*drink/i.test(String(vendorName || ''));

export const uxEvents = ['landing', 'items', 'review', 'quote', 'protocol', 'copy', 'pending', 'empty_search', 'whatsapp_open', 'contact_valid', 'delivery_lookup', 'pickup', 'submit_attempt', 'submit_failed', 'manual_copy'] as const;
export type UXEvent = typeof uxEvents[number];

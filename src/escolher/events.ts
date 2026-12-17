export const uxEvents = ['landing', 'items', 'review', 'quote', 'protocol', 'copy', 'pending', 'empty_search', 'whatsapp_open'] as const;
export type UXEvent = typeof uxEvents[number];

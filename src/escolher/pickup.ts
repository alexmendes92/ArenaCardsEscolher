export const PICKUP_ID = 'retirada';
export const PICKUP_SERVICE = 'BALCAO';
export const PICKUP_NAME = 'Retirada presencial em São Paulo/SP';
export const PICKUP_LABEL = PICKUP_NAME + ' · A combinar';

export function isPickup(option?: { id: string; service: string; deliveryDays: number }): boolean {
  return option?.id === PICKUP_ID && option.service === PICKUP_SERVICE && option.deliveryDays === 0;
}

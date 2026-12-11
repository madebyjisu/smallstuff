// SMALLSTUFF_FEEDBACK_20261211
export type DefaultDelivery = { postcode: string; address: string; detailAddress: string };
export const emptyDelivery = (): DefaultDelivery => ({ postcode: '', address: '', detailAddress: '' });
export function cleanDelivery(value: DefaultDelivery): DefaultDelivery {
    return { postcode: value.postcode.trim(), address: value.address.trim(), detailAddress: value.detailAddress.trim() };
}
export function readDelivery(value: unknown): DefaultDelivery {
    if (!value || typeof value !== 'object') return emptyDelivery();
    const v = value as Partial<DefaultDelivery>;
    return { postcode: typeof v.postcode === 'string' ? v.postcode : '', address: typeof v.address === 'string' ? v.address : '', detailAddress: typeof v.detailAddress === 'string' ? v.detailAddress : '' };
}
export const validDelivery = (v: DefaultDelivery) => /^\d{5}$/.test(v.postcode) && !!v.address && !!v.detailAddress && v.address.length <= 300 && v.detailAddress.length <= 300;

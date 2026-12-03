import type { CartOption } from './cart';

// 주문 유형
export type CheckoutMode = 'normal' | 'gift';

// 결제할 상품 정보
export interface CheckoutItem extends CartOption {
    quantity: number;

    // 장바구니에서 주문한 경우에만 저장
    cartId?: string;
}

// 결제 정보
export interface CheckoutDraft {
    uid: string;
    mode: CheckoutMode;
    items: CheckoutItem[];
}

// 주문자 정보
export interface BuyerInfo {
    name: string;
    phone: string;
    email: string;
}

// 배송지 정보
export interface ShippingInfo {
    recipient: string;
    phone: string;
    postcode: string;
    address: string;
    detailAddress: string;
    memo: string;
}

// 결제수단
export type PaymentMethod =
    | 'card'
    | 'bank'
    | 'naverPay';

// 저장할 배송지 정보
export interface AddressInfo {
    recipient: string;
    phone: string;
    postcode: string;
    address: string;
    detailAddress: string;
}

// 저장된 배송지 정보
export interface SavedAddress extends AddressInfo {
    id: string;
}
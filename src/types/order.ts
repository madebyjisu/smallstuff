import type { Timestamp } from 'firebase/firestore';
import type { BuyerInfo, ShippingInfo, PaymentMethod, CheckoutMode } from './checkout';

// 주문 당시 상품 정보를 보관하는 타입
export interface OrderItem {
    productId: string;
    variantId: string;
    sizeOptionId: string | null;
    shippingOptionId: string | null;
    productName: string;
    variantName: string;
    optionLabel: string;
    imageUrl: string | null;
    quantity: number;
    unitPrice: number;
    regularPrice: number;
    lineTotal: number;
}

// 선물 배송지 입력 방식 및 메시지
export type GiftDeliveryMethod = 'recipient' | 'direct';
export interface GiftInfo {
    deliveryMethod: GiftDeliveryMethod;
    message: string;
    token: string | null;
}

// 주문내역과 주문 상세 페이지에서도 재사용
export interface OrderRecord {
    id: string;
    uid: string;
    mode: CheckoutMode;
    buyer: BuyerInfo;
    shipping: ShippingInfo;
    gift?: GiftInfo; // 기존 일반 주문과 호환
    items: OrderItem[];
    originalTotal: number;
    totalDiscount: number;
    totalPrice: number;
    shippingFee: number;
    finalTotal: number;
    paymentMethod: PaymentMethod;
    isSimulation: true;
    status: 'paid';
    createdAt: Timestamp | null;
}

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
    card: '신용카드',
    bank: '무통장입금',
    naverPay: 'Npay',
};

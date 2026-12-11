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
    gift?: GiftInfo;
    items: OrderItem[];

    // 주문 금액
    originalTotal: number;
    totalDiscount: number;
    totalPrice: number;
    shippingFee: number;

    // 쿠폰 및 적립금 사용 정보
    benefits?: OrderBenefits;

    finalTotal: number;

    paymentMethod: PaymentMethod;
    isSimulation: true;
    status: 'paid';
    createdAt: Timestamp | null;
}

// 주문 시 사용한 회원 혜택 정보
export interface OrderBenefits {
    couponCode: string | null;
    couponDiscount: number;
    usedPoints: number;
    earnedPoints: number;
    // 선물 쿠폰의 미사용 잔액 (기존 주문에는 없음)
    couponRemainderPoints?: number;
}

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
    card: '신용카드',
    bank: '무통장입금',
    naverPay: 'Npay',
};

// SMALLSTUFF_FEEDBACK_V3_20261211

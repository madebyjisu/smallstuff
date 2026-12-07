import type { Timestamp } from 'firebase/firestore';

import type { OrderItem } from './order';
import type { ShippingInfo } from './checkout';

// 선물 수령인에게 표시할 상품 정보
export type GiftItem = Pick<
    OrderItem,
    | 'productId'
    | 'variantId'
    | 'productName'
    | 'optionLabel'
    | 'imageUrl'
    | 'quantity'
>;

// 결제 정보가 제외된 선물 정보
export interface GiftSummary {
    items: GiftItem[];
    message: string;
}

// 받은 선물 내역
export interface ReceivedGift {
    id: string;
    shipping: ShippingInfo;
    summary: GiftSummary | null;
    summaryError: boolean;
    createdAt: Timestamp | null;
}
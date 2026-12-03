import type { Timestamp } from 'firebase/firestore';

// 신청 유형
export type RequestType = 'exchange' | 'return';

// 신청 처리 상태
export type RequestStatus =
    | 'received'
    | 'pickup'
    | 'checking'
    | 'completed';

// 수거지 정보
export interface PickupInfo {
    name: string;
    phone: string;
    address: string;
}

// 교환할 상품 옵션
export interface ExchangeOption {
    variantId: string;
    sizeOptionId: string | null;
    shippingOptionId: string | null;
    optionLabel: string;
}

// 교환 및 반품 신청 정보
export interface RequestRecord {
    id: string;

    uid: string;
    orderId: string;
    itemIndex: number;

    requestType: RequestType;
    quantity: number;

    reason: string;
    description: string;

    photoData: string | null;

    exchangeOption: ExchangeOption | null;

    refundAmount: number | null;

    pickup: PickupInfo;

    status: RequestStatus;

    createdAt: Timestamp | null;
}

// 신청 유형 표시
export const REQUEST_LABELS = {
    exchange: '교환',
    return: '반품',
} as const;

// 처리 상태 표시
export const REQUEST_STATUS_LABELS = {
    received: '접수 완료',
    pickup: '수거 예정',
    checking: '상품 확인',
    completed: '처리 완료',
} as const;
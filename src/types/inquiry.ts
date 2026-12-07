import type { Timestamp } from 'firebase/firestore';

// 문의 유형
export const INQUIRY_LABELS = {
    product: '상품 문의',
    size: '사이즈 문의',
    shipping: '배송 문의',
    order: '주문·결제 문의',
    return: '교환·반품 문의',
    other: '기타 문의',
} as const;

export type InquiryCategory = keyof typeof INQUIRY_LABELS;

// 문의 처리 상태
export type InquiryStatus = 'pending' | 'answered';

// 문의 작성 데이터
export interface InquiryInput {
    category: InquiryCategory;
    title: string;
    content: string;
}

// 저장된 문의 데이터
export interface InquiryRecord extends InquiryInput {
    id: string;
    status: InquiryStatus;
    reply: string | null;
    createdAt: Timestamp | null;
}

// 문의 유형 검증
export const isInquiryCategory = (
    value: string
): value is InquiryCategory => {

    return Object.prototype.hasOwnProperty.call(
        INQUIRY_LABELS,
        value
    );

};
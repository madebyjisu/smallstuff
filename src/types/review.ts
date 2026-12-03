import type { Timestamp } from 'firebase/firestore';

// 상품 상세 페이지에 공개되는 구매평
export interface PublicReview {
    id: string;

    productId: string;
    optionLabel: string;

    rating: number;
    content: string;

    createdAt: Timestamp | null;
    updatedAt: Timestamp | null;
}

// 작성한 회원만 확인할 수 있는 구매평
export interface ReviewRecord extends PublicReview {
    orderId: string;
    itemIndex: number;
}

// 구매평 작성 정보
export interface ReviewInput {
    orderId: string;
    itemIndex: number;
    rating: number;
    content: string;
}
import type {
    OrderRecord,
    OrderItem,
} from '../types/order';


// ========================================
// 반품 환불 검토 금액 계산
// ========================================

export const calculateRefundAmount = (
    order: OrderRecord,
    item: OrderItem,
    quantity: number
): number => {

    // 신청 수량 확인
    if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > item.quantity ||
        order.totalPrice <= 0
    ) {
        return 0;
    }

    // 반품 신청 상품 금액
    const itemAmount =
        item.unitPrice * quantity;

    // 주문 당시 쿠폰 할인
    const couponDiscount =
        order.benefits?.couponDiscount ?? 0;

    // 주문 당시 사용 적립금
    const usedPoints =
        order.benefits?.usedPoints ?? 0;

    // 할인 후 상품 결제금액
    // 배송비는 계산에서 제외
    const merchandiseTotal = Math.max(
        0,
        order.totalPrice -
        couponDiscount -
        usedPoints
    );

    // 할인 없이 구매한 기존 주문
    if (
        couponDiscount === 0 &&
        usedPoints === 0
    ) {
        return itemAmount;
    }

    // 상품 금액 비율에 따라 환불금액 계산
    const refundAmount = Math.floor(
        itemAmount *
        merchandiseTotal /
        order.totalPrice
    );

    return Math.max(0, refundAmount);

};
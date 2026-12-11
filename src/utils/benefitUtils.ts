import type {
    CouponCode,
    MemberBenefits,
    BenefitSelection,
} from '../types/benefit';


// 쿠폰 코드 및 할인 금액
export const WELCOME_COUPON_CODE = 'WELCOME2000';
export const WELCOME_COUPON_AMOUNT = 2000;

export const EVENT_COUPON_CODE = 'THANKYOU1000';
export const EVENT_COUPON_AMOUNT = 30000;

// 기본등급 적립률
export const POINT_EARN_RATE = 0.01;


// 쿠폰 공통 정보
export const COUPONS = [
    {
        code: WELCOME_COUPON_CODE,
        name: '신규 회원 할인 쿠폰',
        amount: WELCOME_COUPON_AMOUNT,
        description: '회원당 1회 사용 가능',
    },
    {
        code: EVENT_COUPON_CODE,
        name: '선물 할인 쿠폰 (시연용)',
        amount: EVENT_COUPON_AMOUNT,
        description: '회원당 1회 사용 · 남은 금액은 결제 후 적립금으로 지급',
    },
] as const;


// 초기 회원 혜택
export const DEFAULT_BENEFITS: MemberBenefits = {
    points: 0,
    welcomeCouponUsed: false,
    eventCouponRegistered: false,
    eventCouponUsed: false,
};


// 회원별 보유 쿠폰 조회
export const getMemberCoupons = (
    benefits: MemberBenefits
) => {

    return COUPONS
        .filter((coupon) =>
            coupon.code === WELCOME_COUPON_CODE ||
            benefits.eventCouponRegistered
        )
        .map((coupon) => ({
            ...coupon,

            used:
                coupon.code === WELCOME_COUPON_CODE
                    ? benefits.welcomeCouponUsed
                    : benefits.eventCouponUsed,
        }));

};


// 선물 쿠폰만 상품금액 미만 주문에도 사용 가능 (배송비 제외).
export const canUseCoupon = (coupon: { code: CouponCode; amount: number }, totalPrice: number) =>
    coupon.code === EVENT_COUPON_CODE ? totalPrice > 0 : totalPrice >= coupon.amount;

// 쿠폰 및 적립금 계산
export const calculateBenefits = (
    totalPrice: number,
    shippingFee: number,
    benefits: MemberBenefits,
    selection: BenefitSelection
) => {

    // 선택한 쿠폰
    const selectedCode: CouponCode | null =
        selection.couponCode !== undefined
            ? selection.couponCode
            : selection.useWelcomeCoupon
                ? WELCOME_COUPON_CODE
                : null;

    // 실제 사용 가능한 쿠폰인지 확인
    const selectedCoupon = getMemberCoupons(
        benefits
    ).find((coupon) =>
        coupon.code === selectedCode &&
        !coupon.used &&
        canUseCoupon(coupon, totalPrice)
    );

    const couponDiscount = selectedCoupon ? Math.min(totalPrice, selectedCoupon.amount) : 0;
    const couponRemainderPoints = selectedCoupon?.code === EVENT_COUPON_CODE
        ? selectedCoupon.amount - couponDiscount : 0;

    // 쿠폰 할인 후 상품 금액
    const discountedPrice =
        totalPrice - couponDiscount;

    // 최대 사용 가능 적립금
    const maxUsablePoints = Math.max(
        0,
        Math.min(
            benefits.points,
            discountedPrice
        )
    );

    // 실제 사용할 적립금
    const usedPoints =
        Number.isFinite(selection.usedPoints)
            ? Math.min(
                maxUsablePoints,
                Math.max(
                    0,
                    Math.floor(selection.usedPoints)
                )
            )
            : 0;

    // 할인 후 상품 결제금액
    const merchandiseTotal =
        discountedPrice - usedPoints;

    // 결제 후 신규 적립금
    const earnedPoints = Math.floor(
        merchandiseTotal / 100
    );

    // 최종 결제금액
    const finalTotal =
        merchandiseTotal + shippingFee;

    return {
        couponCode: selectedCoupon?.code ?? null,
        couponDiscount,
        couponRemainderPoints,
        maxUsablePoints,
        usedPoints,
        merchandiseTotal,
        earnedPoints,
        finalTotal,
    };

};
// SMALLSTUFF_FEEDBACK_V2_20261211

// SMALLSTUFF_FEEDBACK_V3_20261211

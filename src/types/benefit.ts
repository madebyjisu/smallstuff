// 사용 가능한 쿠폰 코드
export type CouponCode =
    | 'WELCOME2000'
    | 'THANKYOU1000';

// 회원별 쿠폰 및 적립금 정보
export interface MemberBenefits {
    points: number;

    // 신규 회원 쿠폰
    welcomeCouponUsed: boolean;

    // 추가 할인 쿠폰
    eventCouponRegistered: boolean;
    eventCouponUsed: boolean;
}

// 결제 시 사용할 회원 혜택
export interface BenefitSelection {
    couponCode?: CouponCode | null;

    // 기존 결제 페이지와의 임시 호환
    useWelcomeCoupon?: boolean;

    usedPoints: number;
}
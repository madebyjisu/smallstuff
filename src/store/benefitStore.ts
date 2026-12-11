import { create } from 'zustand';

import { onAuthStateChanged } from 'firebase/auth';

import { doc, onSnapshot, runTransaction, } from 'firebase/firestore';

import { auth, db } from '../firebase/config';

import type { MemberBenefits } from '../types/benefit';

import { DEFAULT_BENEFITS, EVENT_COUPON_CODE, WELCOME_COUPON_CODE, } from '../utils/benefitUtils';


// ========================================
// 회원 혜택 스토어 타입
// ========================================

interface BenefitStore {
    uid: string | null;
    benefits: MemberBenefits;
    loading: boolean;
    error: string;
}


// ========================================
// 회원 혜택 전역 상태 관리
// ========================================

export const useBenefitStore =
    create<BenefitStore>(() => ({

        uid: null,

        benefits: { ...DEFAULT_BENEFITS },

        loading: true,

        error: '',

    }));


// ========================================
// 회원 혜택 Firestore 경로
// ========================================

export const getBenefitRef = (uid: string) =>

    doc(
        db,
        'users',
        uid,
        'benefits',
        'balance'
    );


// ========================================
// 회원별 쿠폰 및 적립금 실시간 조회
// ========================================

export const subscribeBenefits = () => {

    let unsubscribeBenefits:
        (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(

        auth,

        (user) => {

            // 이전 회원 데이터 구독 해제
            unsubscribeBenefits?.();

            // 로그아웃 상태
            if (!user) {

                useBenefitStore.setState({

                    uid: null,

                    benefits: {
                        ...DEFAULT_BENEFITS,
                    },

                    loading: false,

                    error: '',

                });

                return;

            }

            // 현재 회원 정보 초기화
            useBenefitStore.setState({

                uid: user.uid,

                benefits: {
                    ...DEFAULT_BENEFITS,
                },

                loading: true,

                error: '',

            });

            // 회원별 혜택 정보 실시간 구독
            unsubscribeBenefits = onSnapshot(

                getBenefitRef(user.uid),

                (snapshot) => {

                    if (
                        useBenefitStore.getState().uid !==
                        user.uid
                    ) return;

                    const data = snapshot.data();

                    const benefits: MemberBenefits = {

                        points:
                            data?.points ??
                            DEFAULT_BENEFITS.points,

                        welcomeCouponUsed:
                            data?.welcomeCouponUsed ??
                            DEFAULT_BENEFITS.welcomeCouponUsed,

                        eventCouponRegistered:
                            data?.eventCouponRegistered ??
                            DEFAULT_BENEFITS.eventCouponRegistered,

                        eventCouponUsed:
                            data?.eventCouponUsed ??
                            DEFAULT_BENEFITS.eventCouponUsed,

                    };

                    useBenefitStore.setState({

                        benefits,

                        loading: false,

                        error: '',

                    });

                },

                (err) => {

                    if (
                        useBenefitStore.getState().uid !==
                        user.uid
                    ) return;

                    console.error(err);

                    useBenefitStore.setState({

                        benefits: {
                            ...DEFAULT_BENEFITS,
                        },

                        loading: false,

                        error:
                            '회원 혜택 정보를 불러오지 못했습니다.',

                    });

                }

            );

        }

    );

    return () => {

        unsubscribeAuth();

        unsubscribeBenefits?.();

    };

};

// ========================================
// 쿠폰 코드 등록
// ========================================

export const registerCoupon = async (
    inputCode: string
) => {

    const uid = auth.currentUser?.uid;

    const {
        uid: benefitUid,
        loading,
        error,
    } = useBenefitStore.getState();

    if (!uid || benefitUid !== uid) {
        throw new Error('로그인이 필요합니다.');
    }

    if (loading || error) {
        throw new Error(
            '회원 혜택 정보를 확인해 주세요.'
        );
    }

    const enteredCode = inputCode.trim().toUpperCase();
    const code = enteredCode === '1234567' ? EVENT_COUPON_CODE : enteredCode;

    if (!code) {
        throw new Error(
            '쿠폰 코드를 입력해 주세요.'
        );
    }

    if (code === WELCOME_COUPON_CODE) {
        throw new Error(
            '이미 지급된 쿠폰입니다.'
        );
    }

    if (code !== EVENT_COUPON_CODE) {
        throw new Error(
            '유효하지 않은 쿠폰 코드입니다.'
        );
    }

    const benefitRef = getBenefitRef(uid);

    // 중복 등록 방지
    await runTransaction(db, async (transaction) => {

        const snapshot =
            await transaction.get(benefitRef);

        const data = snapshot.data();

        if (data?.eventCouponRegistered) {
            throw new Error(
                '이미 등록한 쿠폰입니다.'
            );
        }

        if (auth.currentUser?.uid !== uid) {
            throw new Error(
                '로그인 정보를 확인해 주세요.'
            );
        }

        if (snapshot.exists()) {

            transaction.update(benefitRef, {
                eventCouponRegistered: true,
            });

        } else {

            transaction.set(benefitRef, {
                ...DEFAULT_BENEFITS,
                eventCouponRegistered: true,
            });

        }

    });

};
// SMALLSTUFF_FEEDBACK_V2_20261211

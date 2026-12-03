import { create } from 'zustand';

import { onAuthStateChanged } from 'firebase/auth';

import { auth } from '../firebase/config';

import { getCartDetails } from '../utils/cartUtils';

import type {
    CheckoutMode,
    CheckoutItem,
    CheckoutDraft,
} from '../types/checkout';

// 결제 스토어 타입
interface CheckoutStore {
    draft: CheckoutDraft | null;

    startCheckout: (
        mode: CheckoutMode,
        items: CheckoutItem[]
    ) => void;

    clearCheckout: () => void;
}

// 결제 정보 전역 상태 관리
export const useCheckoutStore =
    create<CheckoutStore>((set) => ({

        draft: null,

        // 결제할 상품 저장
        startCheckout: (mode, items) => {

            const user = auth.currentUser;

            if (!user) {
                throw new Error(
                    '로그인이 필요합니다.'
                );
            }

            if (items.length === 0) {
                throw new Error(
                    '주문할 상품을 선택해 주세요.'
                );
            }

            // 구매 가능한 상품인지 확인
            const isValid = items.every((item) => {

                const details = getCartDetails(item);

                return details?.canPurchase &&
                    Number.isInteger(item.quantity) &&
                    item.quantity > 0 &&
                    item.quantity <= 99;

            });

            if (!isValid) {
                throw new Error(
                    '구매 가능한 상품과 옵션을 확인해 주세요.'
                );
            }

            // 결제할 상품 정보 저장
            set({
                draft: {
                    uid: user.uid,
                    mode,
                    items: items.map((item) => ({
                        ...item,
                    })),
                },
            });

        },

        // 결제 정보 초기화
        clearCheckout: () => {

            set({
                draft: null,
            });

        },

    }));

// 로그아웃 또는 회원 변경 시 결제 정보 초기화
export const subscribeCheckout = () => {

    return onAuthStateChanged(auth, (user) => {

        const { draft, clearCheckout } =
            useCheckoutStore.getState();

        if (draft && draft.uid !== user?.uid) {
            clearCheckout();
        }

    });
};
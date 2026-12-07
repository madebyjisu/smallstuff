import {
    collection,
    doc,
    deleteDoc,
    onSnapshot,
    runTransaction,
    serverTimestamp,
} from 'firebase/firestore';

import type { Timestamp } from 'firebase/firestore';

import { auth, db } from '../firebase/config';

import {
    getCartId,
    getCartDetails,
} from '../utils/cartUtils';

import type { CartOption } from '../types/cart';


// 알림 신청 유형
export type RestockKind = 'restock' | 'open';

// 알림 신청 데이터
export interface RestockRecord extends CartOption {
    id: string;
    kind: RestockKind;
    createdAt: Timestamp | null;
}


// 재입고 및 오픈 알림 신청
export const createRestock = async (
    option: CartOption
) => {
    const uid = auth.currentUser?.uid;

    if (!uid) {
        throw new Error('로그인이 필요합니다.');
    }

    const details = getCartDetails(option);

    if (!details || !details.isOptionSelected) {
        throw new Error('상품 옵션을 선택해 주세요.');
    }

    const isScheduled =
        details.variant.saleStatus === 'scheduled';

    if (!details.isSoldOut && !isScheduled) {
        throw new Error('현재 구매 가능한 상품입니다.');
    }

    const id = getCartId(option);

    const restockRef = doc(
        db, 'users', uid, 'restockAlerts', id
    );

    // 동일 상품 및 옵션 중복 신청 방지
    return runTransaction(db, async (transaction) => {
        const snapshot =
            await transaction.get(restockRef);

        if (auth.currentUser?.uid !== uid) {
            throw new Error('로그인 정보를 확인해 주세요.');
        }

        if (snapshot.exists()) return false;

        transaction.set(restockRef, {
            productId: option.productId,
            variantId: option.variantId,
            sizeOptionId: option.sizeOptionId,
            shippingOptionId: option.shippingOptionId,
            kind: isScheduled ? 'open' : 'restock',
            createdAt: serverTimestamp(),
        });

        return true;
    });
};


// 알림 신청 취소
export const removeRestock = async (
    uid: string,
    id: string
) => {
    if (auth.currentUser?.uid !== uid) {
        throw new Error('로그인이 필요합니다.');
    }

    await deleteDoc(
        doc(db, 'users', uid, 'restockAlerts', id)
    );
};


// 회원별 알림 신청 내역 조회
export const subscribeRestocks = (
    uid: string,
    onChange: (data: RestockRecord[]) => void,
    onError: () => void
) => {
    return onSnapshot(
        collection(db, 'users', uid, 'restockAlerts'),

        (snapshot) => {
            if (auth.currentUser?.uid !== uid) return;

            const items = snapshot.docs.map((item) => ({
                ...item.data(),
                id: item.id,
            }) as RestockRecord);

            items.sort((a, b) =>
                (b.createdAt?.toMillis() ?? 0) -
                (a.createdAt?.toMillis() ?? 0)
            );

            onChange(items);
        },

        (error) => {
            console.error(error);

            if (auth.currentUser?.uid === uid) {
                onError();
            }
        }
    );
};
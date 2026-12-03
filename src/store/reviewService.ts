import {
    collection,
    doc,
    query,
    where,
    onSnapshot,
    runTransaction,
    serverTimestamp,
} from 'firebase/firestore';

import { auth, db } from '../firebase/config';

import type { OrderRecord } from '../types/order';

import type {
    PublicReview,
    ReviewRecord,
    ReviewInput,
} from '../types/review';


// 현재 로그인 회원 확인
const getUid = () => {

    const uid = auth.currentUser?.uid;

    if (!uid) {
        throw new Error('로그인이 필요합니다.');
    }

    return uid;

};


// 주문 상품별 고유 키
export const getReviewKey = (
    orderId: string,
    itemIndex: number
) => `${orderId}_${itemIndex}`;


// 별점 및 구매평 유효성 검사
const validateReview = (
    rating: number,
    content: string
) => {

    if (
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5
    ) {
        throw new Error('별점을 선택해 주세요.');
    }

    const cleanContent = content.trim();

    if (
        !cleanContent ||
        cleanContent.length > 1000
    ) {
        throw new Error(
            '구매평을 1~1000자로 작성해 주세요.'
        );
    }

    return cleanContent;

};


// 구매평 등록
export const createReview = async ({
    orderId,
    itemIndex,
    rating,
    content,
}: ReviewInput) => {

    const uid = getUid();

    const cleanContent =
        validateReview(rating, content);

    if (
        !orderId ||
        orderId.includes('/') ||
        !Number.isInteger(itemIndex) ||
        itemIndex < 0
    ) {
        throw new Error('주문 정보를 확인해 주세요.');
    }

    const key = getReviewKey(orderId, itemIndex);

    // 공개 구매평에는 임의의 고유 ID 사용
    const publicRef = doc(
        collection(db, 'productReviews')
    );

    const privateRef = doc(
        db, 'users', uid, 'reviews', publicRef.id
    );

    const keyRef = doc(
        db, 'users', uid, 'reviewKeys', key
    );

    const orderRef = doc(
        db, 'users', uid, 'orders', orderId
    );

    const requestRef = doc(
        db, 'users', uid, 'requests', key
    );

    await runTransaction(db, async (transaction) => {

        const orderSnapshot =
            await transaction.get(orderRef);

        const keySnapshot =
            await transaction.get(keyRef);

        const requestSnapshot =
            await transaction.get(requestRef);

        if (!orderSnapshot.exists()) {
            throw new Error(
                '구매 내역을 찾을 수 없습니다.'
            );
        }

        if (keySnapshot.exists()) {
            throw new Error(
                '이미 구매평을 작성한 상품입니다.'
            );
        }

        if (requestSnapshot.exists()) {
            throw new Error(
                '교환·반품 신청 상품은 구매평을 작성할 수 없습니다.'
            );
        }

        const order =
            orderSnapshot.data() as OrderRecord;

        const item = order.items[itemIndex];

        if (
            order.uid !== uid ||
            order.status !== 'paid' ||
            order.mode !== 'normal' ||
            !item
        ) {
            throw new Error(
                '구매평 작성이 가능한 상품이 아닙니다.'
            );
        }

        if (auth.currentUser?.uid !== uid) {
            throw new Error('로그인 정보가 변경되었습니다.');
        }

        // 공개 가능한 정보만 저장
        const publicData = {

            productId: item.productId,
            optionLabel: item.optionLabel,

            rating,
            content: cleanContent,

            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),

        };

        // 상품 상세 페이지용
        transaction.set(publicRef, publicData);

        // 마이페이지 관리용
        transaction.set(privateRef, {

            ...publicData,

            orderId,
            itemIndex,

        });

        // 주문 상품별 중복 작성 방지
        transaction.set(keyRef, {
            reviewId: publicRef.id,
        });

    });

};


// 구매평 수정
export const updateReview = async (
    reviewId: string,
    rating: number,
    content: string
) => {

    const uid = getUid();

    const cleanContent =
        validateReview(rating, content);

    const privateRef = doc(
        db, 'users', uid, 'reviews', reviewId
    );

    const publicRef = doc(
        db, 'productReviews', reviewId
    );

    await runTransaction(db, async (transaction) => {

        const snapshot =
            await transaction.get(privateRef);

        if (!snapshot.exists()) {
            throw new Error(
                '수정할 구매평을 찾을 수 없습니다.'
            );
        }

        if (auth.currentUser?.uid !== uid) {
            throw new Error('로그인 정보가 변경되었습니다.');
        }

        const data = {

            rating,
            content: cleanContent,
            updatedAt: serverTimestamp(),

        };

        // 개인용 및 공개용 구매평 동시 수정
        transaction.update(privateRef, data);
        transaction.update(publicRef, data);

    });

};


// 구매평 삭제
export const removeReview = async (
    reviewId: string
) => {

    const uid = getUid();

    const privateRef = doc(
        db, 'users', uid, 'reviews', reviewId
    );

    const publicRef = doc(
        db, 'productReviews', reviewId
    );

    await runTransaction(db, async (transaction) => {

        const snapshot =
            await transaction.get(privateRef);

        if (!snapshot.exists()) {
            throw new Error(
                '삭제할 구매평을 찾을 수 없습니다.'
            );
        }

        const review =
            snapshot.data() as ReviewRecord;

        const keyRef = doc(
            db,
            'users',
            uid,
            'reviewKeys',
            getReviewKey(
                review.orderId,
                review.itemIndex
            )
        );

        if (auth.currentUser?.uid !== uid) {
            throw new Error('로그인 정보가 변경되었습니다.');
        }

        transaction.delete(privateRef);
        transaction.delete(publicRef);
        transaction.delete(keyRef);

    });

};


// 내가 작성한 구매평 실시간 조회
export const subscribeMyReviews = (
    uid: string,
    onChange: (reviews: ReviewRecord[]) => void,
    onError: () => void
) => {

    const reviewsRef = collection(
        db, 'users', uid, 'reviews'
    );

    return onSnapshot(

        reviewsRef,

        (snapshot) => {

            if (auth.currentUser?.uid !== uid) return;

            const reviews = snapshot.docs.map(
                (item) => ({

                    ...item.data(),
                    id: item.id,

                }) as ReviewRecord
            );

            reviews.sort((a, b) =>
                (b.createdAt?.toMillis() ?? 0) -
                (a.createdAt?.toMillis() ?? 0)
            );

            onChange(reviews);

        },

        onError

    );

};


// 상품별 공개 구매평 실시간 조회
export const subscribeProductReviews = (
    productId: string,
    onChange: (reviews: PublicReview[]) => void,
    onError: () => void
) => {

    const reviewsQuery = query(

        collection(db, 'productReviews'),

        where('productId', '==', productId)

    );

    return onSnapshot(

        reviewsQuery,

        (snapshot) => {

            const reviews = snapshot.docs.map(
                (item) => ({

                    ...item.data(),
                    id: item.id,

                }) as PublicReview
            );

            reviews.sort((a, b) =>
                (b.createdAt?.toMillis() ?? 0) -
                (a.createdAt?.toMillis() ?? 0)
            );

            onChange(reviews);

        },

        onError

    );

};
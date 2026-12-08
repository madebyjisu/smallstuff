import { create } from 'zustand';

import { onAuthStateChanged } from 'firebase/auth';

import {
    collection,
    doc,
    onSnapshot,
    runTransaction,
    serverTimestamp,
} from 'firebase/firestore';

import { auth, db } from '../firebase/config';

import { getCartDetails } from '../utils/cartUtils';

import {
    calculateRefundAmount,
} from '../utils/refundUtils';

import type { OrderRecord } from '../types/order';

import type {
    RequestRecord,
    RequestType,
    PickupInfo,
    ExchangeOption,
} from '../types/request';

interface RequestStore {
    uid: string | null;
    requests: RequestRecord[];
    loading: boolean;
    error: string;
}

export const useRequestStore =
    create<RequestStore>(() => ({

        uid: null,
        requests: [],
        loading: true,
        error: '',

    }));

// 주문 상품별 고유 신청 ID
export const getRequestId = (
    orderId: string,
    itemIndex: number
) => `${orderId}_${itemIndex}`;


// 신청에 필요한 정보
interface CreateRequestInput {
    orderId: string;
    itemIndex: number;

    requestType: RequestType;
    quantity: number;

    reason: string;
    description: string;

    photoData: string | null;

    exchangeOption: ExchangeOption | null;

    pickup: PickupInfo;
}


// 교환 및 반품 신청 저장
export const createRequest = async ({
    orderId,
    itemIndex,
    requestType,
    quantity,
    reason,
    description,
    photoData,
    exchangeOption,
    pickup,
}: CreateRequestInput) => {

    const uid = auth.currentUser?.uid;

    if (!uid) {
        throw new Error('로그인이 필요합니다.');
    }

    if (
        !orderId ||
        orderId.includes('/') ||
        !Number.isInteger(itemIndex) ||
        itemIndex < 0
    ) {
        throw new Error(
            '신청 상품 정보를 확인해 주세요.'
        );
    }

    if (
        !['exchange', 'return'].includes(requestType) ||
        !reason.trim() ||
        reason.length > 100 ||
        description.length > 1000
    ) {
        throw new Error(
            '신청 내용을 확인해 주세요.'
        );
    }

    // 수거지 정보 정리
    const cleanPickup: PickupInfo = {
        name: pickup.name.trim(),
        phone: pickup.phone.replace(/[\s-]/g, ''),
        address: pickup.address.trim(),
    };

    if (
        !cleanPickup.name ||
        cleanPickup.name.length > 100 ||
        !/^\d{9,11}$/.test(cleanPickup.phone) ||
        !cleanPickup.address ||
        cleanPickup.address.length > 500
    ) {
        throw new Error(
            '수거지 정보를 확인해 주세요.'
        );
    }

    // 사진 크기 제한
    if (
        photoData !== null &&
        (
            !photoData.startsWith(
                'data:image/jpeg;base64,'
            ) ||
            photoData.length > 300000
        )
    ) {
        throw new Error(
            '첨부 사진을 확인해 주세요.'
        );
    }

    const requestId =
        getRequestId(orderId, itemIndex);

    const orderRef = doc(
        db, 'users', uid, 'orders', orderId
    );

    const requestRef = doc(
        db, 'users', uid, 'requests', requestId
    );

    await runTransaction(db, async (transaction) => {

        // 주문 및 신청 정보 확인
        const orderSnapshot =
            await transaction.get(orderRef);

        const requestSnapshot =
            await transaction.get(requestRef);

        if (requestSnapshot.exists()) {
            throw new Error(
                '이미 신청한 상품입니다.'
            );
        }

        if (!orderSnapshot.exists()) {
            throw new Error(
                '주문 정보를 찾을 수 없습니다.'
            );
        }

        const order =
            orderSnapshot.data() as OrderRecord;

        if (
            order.uid !== uid ||
            order.status !== 'paid'
        ) {
            throw new Error(
                '신청 가능한 주문이 아닙니다.'
            );
        }

        // 수령인이 배송지를 입력하는 선물은 등록 완료 후에만 신청 가능
        if (order.mode === 'gift' && order.gift?.deliveryMethod === 'recipient') {
            const addressSnapshot = await transaction.get(
                doc(orderRef, 'giftDelivery', 'address')
            );

            if (!addressSnapshot.exists()) {
                throw new Error('받는 분의 배송지 등록 후 신청할 수 있습니다.');
            }
        }

        const item = order.items[itemIndex];

        if (!item) {
            throw new Error(
                '신청 상품을 찾을 수 없습니다.'
            );
        }

        // 주문한 수량 이내에서만 신청
        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > item.quantity
        ) {
            throw new Error(
                '신청 수량을 확인해 주세요.'
            );
        }

        let cleanExchangeOption:
            ExchangeOption | null = null;

        // 교환 옵션 확인
        if (requestType === 'exchange') {

            if (!exchangeOption) {
                throw new Error(
                    '교환할 옵션을 선택해 주세요.'
                );
            }

            const details = getCartDetails({

                productId: item.productId,

                variantId:
                    exchangeOption.variantId,

                sizeOptionId:
                    exchangeOption.sizeOptionId,

                shippingOptionId:
                    exchangeOption.shippingOptionId,

            });

            if (!details?.canPurchase) {
                throw new Error(
                    '교환 가능한 상품 옵션을 선택해 주세요.'
                );
            }

            cleanExchangeOption = {
                ...exchangeOption,
                optionLabel: details.optionLabel,
            };

        }

        // 쿠폰 및 적립금을 반영한 반품 금액
        const refundAmount =
            requestType === 'return'
                ? calculateRefundAmount(
                    order,
                    item,
                    quantity
                )
                : null;

        if (auth.currentUser?.uid !== uid) {
            throw new Error(
                '로그인 정보를 확인해 주세요.'
            );
        }

        // 신청 정보 저장
        transaction.set(requestRef, {

            uid,
            orderId,
            itemIndex,

            requestType,
            quantity,

            reason: reason.trim(),
            description: description.trim(),

            photoData,

            exchangeOption: cleanExchangeOption,

            refundAmount,

            pickup: cleanPickup,

            status: 'received',

            createdAt: serverTimestamp(),

        });

    });

    return requestId;
};


// 회원별 신청 내역 실시간 조회
export const subscribeRequests = () => {

    let unsubscribeItems:
        (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(
        auth,
        (user) => {

            unsubscribeItems?.();

            if (!user) {

                useRequestStore.setState({
                    uid: null,
                    requests: [],
                    loading: false,
                    error: '',
                });

                return;

            }

            useRequestStore.setState({
                uid: user.uid,
                requests: [],
                loading: true,
                error: '',
            });

            const requestRef = collection(
                db,
                'users',
                user.uid,
                'requests'
            );

            unsubscribeItems = onSnapshot(
                requestRef,

                (snapshot) => {

                    if (
                        useRequestStore.getState().uid !==
                        user.uid
                    ) return;

                    const requests = snapshot.docs.map(
                        (item) => ({
                            ...item.data(),
                            id: item.id,
                        }) as RequestRecord
                    );

                    useRequestStore.setState({
                        requests,
                        loading: false,
                        error: '',
                    });

                },

                (err) => {

                    if (
                        useRequestStore.getState().uid !==
                        user.uid
                    ) return;

                    console.error(err);

                    useRequestStore.setState({
                        requests: [],
                        loading: false,
                        error: '신청 내역을 불러오지 못했습니다.',
                    });

                }
            );

        }
    );

    return () => {

        unsubscribeAuth();
        unsubscribeItems?.();

    };
};
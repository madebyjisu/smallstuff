import {
    doc,
    getDoc,
    setDoc,
    serverTimestamp,
    collectionGroup,
    query,
    where,
    onSnapshot,
    runTransaction,
} from 'firebase/firestore';

import { auth, db } from '../firebase/config';

import type { ShippingInfo } from '../types/checkout';
import type { OrderItem, OrderRecord } from '../types/order';
import type { GiftSummary, ReceivedGift } from '../types/gift';


// 수령인에게 공개할 선물 정보 생성
export const buildGiftSummary = (
    items: OrderItem[],
    message: string
): GiftSummary => ({

    items: items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        productName: item.productName,
        optionLabel: item.optionLabel,
        imageUrl: item.imageUrl,
        quantity: item.quantity,
    })),

    message: message.trim(),

});


// 선물 받는 분의 배송지 등록
export const submitGiftAddress = async (
    ownerUid: string,
    orderId: string,
    token: string,
    shipping: ShippingInfo
) => {

    const uid = auth.currentUser?.uid;

    if (!uid) {
        throw new Error('로그인이 필요합니다.');
    }

    if (
        !ownerUid ||
        !orderId ||
        ownerUid.includes('/') ||
        orderId.includes('/') ||
        !/^[a-f0-9-]{36}$/.test(token)
    ) {
        throw new Error('선물 링크를 확인해 주세요.');
    }

    const data: ShippingInfo = {
        recipient: shipping.recipient.trim(),
        phone: shipping.phone.replace(/[\s-]/g, ''),
        postcode: shipping.postcode.trim(),
        address: shipping.address.trim(),
        detailAddress: shipping.detailAddress.trim(),
        memo: shipping.memo.trim(),
    };

    if (
        !data.recipient ||
        !/^\d{9,11}$/.test(data.phone) ||
        !/^\d{5}$/.test(data.postcode) ||
        !data.address ||
        !data.detailAddress ||
        data.recipient.length > 100 ||
        data.address.length > 300 ||
        data.detailAddress.length > 300 ||
        data.memo.length > 500
    ) {
        throw new Error(
            '수령인 및 배송지 정보를 확인해 주세요.'
        );
    }

    await setDoc(

        doc(
            db,
            'users', ownerUid,
            'orders', orderId,
            'giftDelivery', 'address'
        ),

        {
            ...data,
            token,
            recipientUid: uid,
            createdAt: serverTimestamp(),
        }

    );

};


// 이전에 생성한 선물 주문의 공개 정보 보완
const ensureGiftSummary = async (
    uid: string,
    orderId: string
) => {

    const orderRef = doc(
        db, 'users', uid, 'orders', orderId
    );

    const summaryRef = doc(
        orderRef, 'giftDelivery', 'summary'
    );

    const existing = await getDoc(summaryRef);

    if (existing.exists()) return;

    await runTransaction(db, async (transaction) => {

        const summarySnapshot =
            await transaction.get(summaryRef);

        if (summarySnapshot.exists()) return;

        const orderSnapshot =
            await transaction.get(orderRef);

        if (!orderSnapshot.exists()) return;

        const order =
            orderSnapshot.data() as OrderRecord;

        if (
            order.uid !== uid ||
            order.mode !== 'gift' ||
            order.gift?.deliveryMethod !== 'recipient' ||
            auth.currentUser?.uid !== uid
        ) return;

        transaction.set(

            summaryRef,

            buildGiftSummary(
                order.items,
                order.gift.message
            )

        );

    });

};


// 주문자 본인의 선물 배송지 조회
export const getGiftAddress = async (
    orderId: string
): Promise<ShippingInfo | null> => {

    const uid = auth.currentUser?.uid;

    if (
        !uid ||
        !orderId ||
        orderId.includes('/')
    ) return null;

    // 이전 선물 주문에도 수령인용 상품 정보 생성
    await ensureGiftSummary(uid, orderId);

    const result = await getDoc(

        doc(
            db,
            'users', uid,
            'orders', orderId,
            'giftDelivery', 'address'
        )

    );

    if (
        !result.exists() ||
        auth.currentUser?.uid !== uid
    ) return null;

    const data = result.data();

    return {
        recipient: data.recipient,
        phone: data.phone,
        postcode: data.postcode,
        address: data.address,
        detailAddress: data.detailAddress,
        memo: data.memo,
    };

};


// 로그인한 회원이 받은 선물 조회
export const subscribeReceivedGifts = (
    uid: string,
    onChange: (gifts: ReceivedGift[]) => void,
    onError: () => void
) => {

    // 수령인의 UID가 등록된 선물만 조회
    const giftsQuery = query(

        collectionGroup(db, 'giftDelivery'),

        where('recipientUid', '==', uid)

    );

    let active = true;
    let revision = 0;

    const unsubscribe = onSnapshot(

        giftsQuery,

        async (snapshot) => {

            const currentRevision = ++revision;

            try {

                const gifts = await Promise.all(

                    snapshot.docs

                        .filter((item) =>
                            item.id === 'address'
                        )

                        .map(async (item): Promise<ReceivedGift> => {

                            const data = item.data();

                            let summary: GiftSummary | null = null;
                            let summaryError = false;

                            try {

                                const result = await getDoc(
                                    doc(item.ref.parent, 'summary')
                                );

                                if (result.exists()) {
                                    summary = result.data() as GiftSummary;
                                }

                            } catch (err) {

                                console.error(err);
                                summaryError = true;

                            }

                            return {

                                id: item.ref.path,

                                summary,
                                summaryError,

                                createdAt: data.createdAt ?? null,

                                shipping: {
                                    recipient: data.recipient,
                                    phone: data.phone,
                                    postcode: data.postcode,
                                    address: data.address,
                                    detailAddress: data.detailAddress,
                                    memo: data.memo,
                                },

                            };

                        })

                );

                if (
                    !active ||
                    currentRevision !== revision ||
                    auth.currentUser?.uid !== uid
                ) return;

                gifts.sort((a, b) =>
                    (b.createdAt?.toMillis() ?? 0) -
                    (a.createdAt?.toMillis() ?? 0)
                );

                onChange(gifts);

            } catch (err) {

                console.error(err);

                if (
                    active &&
                    currentRevision === revision &&
                    auth.currentUser?.uid === uid
                ) {
                    onError();
                }

            }

        },

        (err) => {

            console.error(err);

            revision += 1;

            if (
                active &&
                auth.currentUser?.uid === uid
            ) {
                onError();
            }

        }

    );

    return () => {

        active = false;
        unsubscribe();

    };

};

// 보내는 회원의 선물 배송지 실시간 조회
export const subscribeGiftAddress = (
    uid: string,
    orderId: string,
    onChange: (address: ShippingInfo | null) => void,
    onError: () => void,
    prepareSummary = false
) => {

    if (
        auth.currentUser?.uid !== uid ||
        !orderId ||
        orderId.includes('/')
    ) {
        onError();

        return () => { };
    }

    // 이전 선물 주문의 공개 정보 보완
    if (prepareSummary) {
        void ensureGiftSummary(uid, orderId)
            .catch(console.error);
    }

    const addressRef = doc(
        db,
        'users',
        uid,
        'orders',
        orderId,
        'giftDelivery',
        'address'
    );

    return onSnapshot(

        addressRef,

        { includeMetadataChanges: true },

        (snapshot) => {

            if (auth.currentUser?.uid !== uid) return;

            // 서버에서 확인하기 전에는 상태 확정하지 않음
            if (snapshot.metadata.fromCache) return;

            if (!snapshot.exists()) {
                onChange(null);
                return;
            }

            const data = snapshot.data();

            onChange({
                recipient: data.recipient,
                phone: data.phone,
                postcode: data.postcode,
                address: data.address,
                detailAddress: data.detailAddress,
                memo: data.memo,
            });

        },

        (err) => {
            console.error(err);

            if (auth.currentUser?.uid === uid) {
                onError();
            }
        }

    );

};
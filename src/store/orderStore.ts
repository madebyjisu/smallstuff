import { collection, doc, getDoc, runTransaction, serverTimestamp, } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { getCartDetails, getCartId, getShippingFee } from '../utils/cartUtils';
import { useAddressStore } from './addressStore';
import { buildGiftSummary } from './giftService';
import { getBenefitRef } from './benefitStore';

import { calculateBenefits, DEFAULT_BENEFITS, WELCOME_COUPON_CODE, EVENT_COUPON_CODE, } from '../utils/benefitUtils';

import type { MemberBenefits, BenefitSelection, } from '../types/benefit';

import type { CheckoutDraft, BuyerInfo, ShippingInfo, PaymentMethod, AddressInfo } from '../types/checkout';
import type { OrderItem, OrderRecord, GiftInfo } from '../types/order';

interface CreateOrderInput {
    orderId: string;
    draft: CheckoutDraft;
    buyer: BuyerInfo;
    shipping: ShippingInfo;
    paymentMethod: PaymentMethod;
    saveShippingAddress: boolean;
    gift?: GiftInfo;

    // 쿠폰 및 적립금 사용 정보
    benefitSelection: BenefitSelection;

    // 결제 화면에서 확인한 최종 금액
    expectedFinalTotal: number;
}

// 결제 시도마다 한 번 생성하는 고유 주문 ID
export const createOrderId = (uid: string) =>
    doc(collection(db, 'users', uid, 'orders')).id;

// 가상 결제 완료 및 주문 저장
export const createOrder = async ({
    orderId,
    draft,
    buyer,
    shipping,
    paymentMethod,
    saveShippingAddress,
    gift,
    benefitSelection,
    expectedFinalTotal,
}: CreateOrderInput) => {
    const uid = auth.currentUser?.uid;
    if (!uid || uid !== draft.uid) {
        throw new Error('로그인 정보를 확인해 주세요.');
    }

    const cleanBuyer: BuyerInfo = {
        name: buyer.name.trim(),
        phone: buyer.phone.replace(/[\s-]/g, ''),
        email: buyer.email.trim(),
    };
    const recipientEnters = draft.mode === 'gift' && gift?.deliveryMethod === 'recipient';
    if (draft.mode === 'gift' && (!gift ||
        !['recipient', 'direct'].includes(gift.deliveryMethod) ||
        gift.message.length > 500 ||
        (recipientEnters && !/^[a-f0-9-]{36}$/.test(gift.token ?? '')) ||
        (!recipientEnters && gift.token !== null))) {
        throw new Error('선물 배송 정보를 확인해 주세요.');
    }
    const cleanShipping: ShippingInfo = {
        recipient: shipping.recipient.trim(),
        phone: shipping.phone.replace(/[\s-]/g, ''),
        postcode: recipientEnters ? '' : shipping.postcode.trim(),
        address: recipientEnters ? '' : shipping.address.trim(),
        detailAddress: recipientEnters ? '' : shipping.detailAddress.trim(),
        memo: recipientEnters ? '' : shipping.memo.trim(),
    };
    const phonePattern = /^\d{9,11}$/;
    if (!cleanBuyer.name || !phonePattern.test(cleanBuyer.phone) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanBuyer.email) ||
        !cleanShipping.recipient || !phonePattern.test(cleanShipping.phone) ||
        (!recipientEnters && (!/^\d{5}$/.test(cleanShipping.postcode) ||
            !cleanShipping.address || !cleanShipping.detailAddress))) {
        throw new Error('주문자와 배송 정보를 확인해 주세요.');
    }
    if (!draft.items.length) throw new Error('주문할 상품이 없습니다.');

    // 현재 상품 정보를 다시 확인하고 주문 당시의 정보를 복사
    const items: OrderItem[] = draft.items.map((item) => {
        const details = getCartDetails(item);
        if (!details?.canPurchase || details.unitPrice === null ||
            !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) {
            throw new Error('구매 가능한 상품과 옵션을 확인해 주세요.');
        }
        return {
            productId: item.productId,
            variantId: item.variantId,
            sizeOptionId: item.sizeOptionId,
            shippingOptionId: item.shippingOptionId,
            productName: details.product.name,
            variantName: details.variant.sourceName,
            optionLabel: details.optionLabel || '기본 상품',
            imageUrl: details.imageUrl ?? null,
            quantity: item.quantity,
            unitPrice: details.unitPrice,
            regularPrice: Math.max(details.regularPrice ?? details.unitPrice, details.unitPrice),
            lineTotal: details.unitPrice * item.quantity,
        };
    });

    const totalPrice = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const originalTotal = items.reduce((sum, item) => sum + item.regularPrice * item.quantity, 0);
    const totalDiscount = originalTotal - totalPrice;
    const shippingFee = getShippingFee(totalPrice, items.length);

    // 장바구니에서 주문한 상품만 처리 (상세에서 바로 구매한 상품은 제외)
    const cartItems = draft.items.filter((item) => item.cartId !== undefined);
    const cartIds = new Set<string>();
    const cartRows = cartItems.map((item) => {
        const id = item.cartId!;
        if (id !== getCartId(item) || cartIds.has(id)) {
            throw new Error('장바구니 정보를 확인해 주세요.');
        }
        cartIds.add(id);
        return { item, ref: doc(db, 'users', uid, 'cart', id) };
    });

    // 배송지 저장 체크박스를 선택한 일반 주문만 저장
    const addressData: AddressInfo = {
        recipient: cleanShipping.recipient,
        phone: cleanShipping.phone,
        postcode: cleanShipping.postcode,
        address: cleanShipping.address,
        detailAddress: cleanShipping.detailAddress,
    };
    let shouldSaveAddress = false;
    if (saveShippingAddress && draft.mode === 'normal') {
        const state = useAddressStore.getState();
        if (state.uid !== uid || state.loading || state.error) {
            throw new Error('배송지 정보를 불러오지 못했습니다. 배송지 목록을 확인해 주세요.');
        }
        shouldSaveAddress = !state.addresses.some((address) =>
            address.recipient === addressData.recipient &&
            address.phone === addressData.phone &&
            address.postcode === addressData.postcode &&
            address.address === addressData.address &&
            address.detailAddress === addressData.detailAddress
        );
    }

    const orderRef = doc(db, 'users', uid, 'orders', orderId);
    const addressRef = doc(db, 'users', uid, 'addresses', orderId);
    const benefitRef = getBenefitRef(uid);

    // 주문 저장, 장바구니 정리, 선택한 배송지 저장을 함께 처리
    await runTransaction(db, async (transaction) => {
        // 같은 주문 ID로 재시도할 때 중복 주문을 방지
        const existingOrder = await transaction.get(orderRef);
        if (existingOrder.exists()) return;

        // 최신 회원 혜택 정보 조회
        const benefitSnapshot =
            await transaction.get(benefitRef);

        const benefitData = benefitSnapshot.data();

        const currentBenefits: MemberBenefits = {

            points:
                benefitData?.points ??
                DEFAULT_BENEFITS.points,

            welcomeCouponUsed:
                benefitData?.welcomeCouponUsed ??
                DEFAULT_BENEFITS.welcomeCouponUsed,

            eventCouponRegistered:
                benefitData?.eventCouponRegistered ??
                DEFAULT_BENEFITS.eventCouponRegistered,

            eventCouponUsed:
                benefitData?.eventCouponUsed ??
                DEFAULT_BENEFITS.eventCouponUsed,

        };

        // 최신 쿠폰 및 적립금 기준으로 금액 계산
        const calculation = calculateBenefits(
            totalPrice,
            shippingFee,
            currentBenefits,
            benefitSelection
        );

        // 쿠폰 사용 가능 여부 재확인
        if (
            calculation.couponCode !==
            (benefitSelection.couponCode ?? null)
        ) {
            throw new Error(
                '쿠폰 정보가 변경되었습니다. 다시 확인해 주세요.'
            );
        }

        // 적립금 사용 가능 여부 재확인
        if (
            calculation.usedPoints !==
            benefitSelection.usedPoints
        ) {
            throw new Error(
                '보유 적립금이 변경되었습니다. 다시 확인해 주세요.'
            );
        }

        // 결제 화면과 최종 결제금액 일치 여부
        if (
            calculation.finalTotal !== expectedFinalTotal
        ) {
            throw new Error(
                '결제 금액이 변경되었습니다. 다시 확인해 주세요.'
            );
        }

        // Firestore 트랜잭션에서는 모든 읽기를 쓰기보다 먼저 수행
        const snapshots = await Promise.all(cartRows.map(({ ref }) => transaction.get(ref)));
        const remaining = snapshots.map((snapshot, index) => {
            const item = cartRows[index].item;
            const data = snapshot.data();
            if (!data || data.productId !== item.productId ||
                data.variantId !== item.variantId || data.sizeOptionId !== item.sizeOptionId ||
                data.shippingOptionId !== item.shippingOptionId ||
                !Number.isInteger(data.quantity) || data.quantity < item.quantity) {
                throw new Error('장바구니 상품이 변경되었습니다. 장바구니에서 다시 주문해 주세요.');
            }
            return Number(data.quantity) - item.quantity;
        });
        if (auth.currentUser?.uid !== uid) throw new Error('로그인 정보를 확인해 주세요.');

        // 실제 결제 서비스는 호출하지 않음
        const order: Omit<OrderRecord, 'id' | 'createdAt'> = {
            uid,
            mode: draft.mode,
            buyer: cleanBuyer,
            shipping: cleanShipping,
            ...(draft.mode === 'gift' && gift ? { gift: { ...gift, message: gift.message.trim() } } : {}),
            items,
            originalTotal,
            totalDiscount,
            totalPrice,
            shippingFee,

            // 주문 당시 사용한 쿠폰 및 적립금
            benefits: {
                couponCode: calculation.couponCode,
                couponDiscount: calculation.couponDiscount,
                usedPoints: calculation.usedPoints,
                earnedPoints: calculation.earnedPoints,
                couponRemainderPoints: calculation.couponRemainderPoints,
            },

            finalTotal: calculation.finalTotal,

            paymentMethod,
            isSimulation: true,
            status: 'paid',
        };
        transaction.set(orderRef, { ...order, createdAt: serverTimestamp() });

        // ========================================
        // 쿠폰 사용 처리 및 적립금 갱신
        // ========================================

        transaction.set(benefitRef, {

            // 기존 적립금 - 사용 적립금 + 신규 적립금
            points:
                currentBenefits.points -
                calculation.usedPoints +
                calculation.earnedPoints +
                calculation.couponRemainderPoints,

            // 신규 회원 쿠폰 사용 여부
            welcomeCouponUsed:
                currentBenefits.welcomeCouponUsed ||
                calculation.couponCode ===
                WELCOME_COUPON_CODE,

            // 추가 쿠폰 등록 여부 유지
            eventCouponRegistered:
                currentBenefits.eventCouponRegistered,

            // 추가 쿠폰 사용 여부
            eventCouponUsed:
                currentBenefits.eventCouponUsed ||
                calculation.couponCode ===
                EVENT_COUPON_CODE,

            // 보안 규칙에서 주문과 혜택 변경을 함께 검증하기 위한 ID
            lastOrderId: orderId,

        });

        // 선물 수령인에게 공개할 상품 정보 저장
        if (recipientEnters && gift) {

            transaction.set(

                doc(
                    orderRef,
                    'giftDelivery',
                    'summary'
                ),

                buildGiftSummary(
                    items,
                    gift.message
                )

            );

        }

        // 주문 후 추가로 담긴 수량이 있다면 남은 수량은 유지
        cartRows.forEach(({ ref }, index) => {
            if (remaining[index] === 0) transaction.delete(ref);
            else transaction.update(ref, { quantity: remaining[index] });
        });

        if (shouldSaveAddress) transaction.set(addressRef, addressData);
    });

    return orderId;
};

// 주문 완료 및 주문 상세에서 사용할 회원별 주문 조회
export const getOrder = async (orderId: string): Promise<OrderRecord | null> => {
    const uid = auth.currentUser?.uid;
    if (!uid || !orderId || orderId.includes('/')) return null;
    const snapshot = await getDoc(doc(db, 'users', uid, 'orders', orderId));
    if (!snapshot.exists() || auth.currentUser?.uid !== uid) return null;
    return { ...snapshot.data(), id: snapshot.id } as OrderRecord;
};

// SMALLSTUFF_FEEDBACK_V3_20261211

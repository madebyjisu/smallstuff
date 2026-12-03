import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import type { ShippingInfo } from '../types/checkout';

// 선물 주소는 주문 본문과 분리하여 받는 분이 한 번만 등록
export const submitGiftAddress = async (
    ownerUid: string, orderId: string, token: string, shipping: ShippingInfo
) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('로그인이 필요합니다.');
    if (!ownerUid || !orderId || ownerUid.includes('/') || orderId.includes('/') ||
        !/^[a-f0-9-]{36}$/.test(token)) throw new Error('선물 링크를 확인해 주세요.');
    const data: ShippingInfo = {
        recipient: shipping.recipient.trim(),
        phone: shipping.phone.replace(/[\s-]/g, ''),
        postcode: shipping.postcode.trim(),
        address: shipping.address.trim(),
        detailAddress: shipping.detailAddress.trim(),
        memo: shipping.memo.trim(),
    };
    if (!data.recipient || !/^\d{9,11}$/.test(data.phone) ||
        !/^\d{5}$/.test(data.postcode) || !data.address || !data.detailAddress ||
        data.recipient.length > 100 || data.address.length > 300 ||
        data.detailAddress.length > 300 || data.memo.length > 500) {
        throw new Error('수령인 및 배송지 정보를 확인해 주세요.');
    }
    await setDoc(doc(db, 'users', ownerUid, 'orders', orderId, 'giftDelivery', 'address'), {
        ...data, token, recipientUid: uid, createdAt: serverTimestamp(),
    });
};

// 주문자 본인만 선물 배송지 조회
export const getGiftAddress = async (orderId: string): Promise<ShippingInfo | null> => {
    const uid = auth.currentUser?.uid;
    if (!uid || !orderId || orderId.includes('/')) return null;
    const result = await getDoc(doc(db, 'users', uid, 'orders', orderId, 'giftDelivery', 'address'));
    if (!result.exists() || auth.currentUser?.uid !== uid) return null;
    const data = result.data();
    return { recipient: data.recipient, phone: data.phone, postcode: data.postcode,
        address: data.address, detailAddress: data.detailAddress, memo: data.memo };
};

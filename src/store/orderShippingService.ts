// SMALLSTUFF_FEEDBACK_20261211
import { doc, runTransaction } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import type { OrderRecord } from '../types/order';
import type { ShippingInfo } from '../types/checkout';
import { getRequestId } from './requestStore';
export async function updateOrderShipping(orderId: string, shipping: ShippingInfo) {
    const uid = auth.currentUser?.uid;
    if (!uid || !orderId || orderId.includes('/')) throw new Error('로그인 및 주문 정보를 확인해 주세요.');
    const data: ShippingInfo = { recipient: shipping.recipient.trim(), phone: shipping.phone.replace(/[\s-]/g, ''), postcode: shipping.postcode.trim(), address: shipping.address.trim(), detailAddress: shipping.detailAddress.trim(), memo: shipping.memo.trim() };
    if (!data.recipient || data.recipient.length > 100 || !/^\d{9,11}$/.test(data.phone) || !/^\d{5}$/.test(data.postcode) || !data.address || !data.detailAddress || data.address.length > 300 || data.detailAddress.length > 300 || data.memo.length > 500) throw new Error('수령인과 배송지 정보를 확인해 주세요.');
    await runTransaction(db, async transaction => {
        const orderRef = doc(db, 'users', uid, 'orders', orderId);
        const snapshot = await transaction.get(orderRef);
        if (!snapshot.exists()) throw new Error('주문 정보를 찾을 수 없습니다.');
        const order = snapshot.data() as OrderRecord;
        if (order.uid !== uid || auth.currentUser?.uid !== uid || order.status !== 'paid' || order.isSimulation !== true || (order.mode === 'gift' && order.gift?.deliveryMethod !== 'direct')) throw new Error('배송지를 변경할 수 없는 주문입니다.');
        if (order.items.length > 10) throw new Error('상품 종류가 10개를 초과하는 주문은 배송지를 직접 변경할 수 없습니다.');
        const requests = await Promise.all(order.items.map((_, i) => transaction.get(doc(db, 'users', uid, 'requests', getRequestId(orderId, i)))));
        if (requests.some(item => item.exists())) throw new Error('교환·반품 신청 내역이 있는 주문은 배송지를 변경할 수 없습니다.');
        transaction.update(orderRef, { shipping: data });
    });
}

// SMALLSTUFF_FEEDBACK_V3_20261211

// SMALLSTUFF_FEEDBACK_20261211
import { useRef, useState } from 'react';
import type { ShippingInfo } from '../types/checkout';
import { Button } from './Button';
import { Input } from './Input';
import { DeliveryAddressFields } from './DeliveryAddressFields';
import { updateOrderShipping } from '../store/orderShippingService';
export function OrderShippingEditor({ orderId, shipping, allowed }: { orderId: string; shipping: ShippingInfo; allowed: boolean }) {
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState(shipping);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState('');
    const lock = useRef(false);
    const save = async () => {
        if (!allowed || lock.current) return;
        lock.current = true; setBusy(true); setNotice('');
        try { await updateOrderShipping(orderId, draft); setOpen(false); setNotice('배송지가 변경되었습니다.'); }
        catch (err) { console.error(err); setNotice('배송지를 변경하지 못했습니다. 입력 정보와 주문 상태를 확인해 주세요.'); }
        finally { lock.current = false; setBusy(false); }
    };
    if (!allowed && !open) return null;
    return <div className="order-shipping-editor">
        {!open ? <Button variant="outline" width={160} onClick={() => { setDraft(shipping); setNotice(''); setOpen(true); }}>배송지 변경</Button> : <form onSubmit={e => { e.preventDefault(); void save(); }}>
            <label htmlFor="edit-order-recipient">받는 분</label><Input id="edit-order-recipient" value={draft.recipient} disabled={busy} onChange={e => setDraft(p => ({ ...p, recipient: e.target.value }))} />
            <label htmlFor="edit-order-phone">연락처</label><Input id="edit-order-phone" type="tel" value={draft.phone} disabled={busy} onChange={e => setDraft(p => ({ ...p, phone: e.target.value }))} />
            <DeliveryAddressFields prefix="edit-order" value={draft} disabled={busy} onChange={value => setDraft(p => ({ ...p, ...value }))} />
            <label htmlFor="edit-order-memo">배송메모</label><Input id="edit-order-memo" value={draft.memo} disabled={busy} onChange={e => setDraft(p => ({ ...p, memo: e.target.value }))} />
            <div className="order-shipping-actions"><Button variant="outline" width={120} disabled={busy} onClick={() => { setOpen(false); setNotice(''); }}>취소</Button><Button type="submit" width={160} disabled={busy || !allowed}>{busy ? '저장 중...' : '배송지 저장'}</Button></div>
        </form>}
        {notice && <p role="status">{notice}</p>}
    </div>;
}

// SMALLSTUFF_FEEDBACK_20261211
import { useState } from 'react';
import { Input } from './Input';
import { Button } from './Button';
import type { DefaultDelivery } from '../utils/defaultDelivery';
import './scss/DeliveryAddressFields.scss';
export function DeliveryAddressFields({ prefix, value, onChange, disabled = false }: { prefix: string; value: DefaultDelivery; onChange: (next: DefaultDelivery) => void; disabled?: boolean }) {
    const [notice, setNotice] = useState('');
    const search = () => {
        const Postcode = (window as Window & { kakao?: { Postcode: new (opts: { oncomplete: (data: { zonecode: string; address: string }) => void }) => { open: () => void } } }).kakao?.Postcode;
        if (!Postcode) { setNotice('주소 검색을 불러오지 못했습니다. 직접 입력해 주세요.'); return; }
        try { new Postcode({ oncomplete: data => {
            onChange({ postcode: data.zonecode, address: data.address, detailAddress: '' });
            setNotice(''); document.getElementById(prefix + '-detail')?.focus();
        } }).open(); } catch { setNotice('주소 검색에 실패했습니다. 직접 입력해 주세요.'); }
    };
    return <div className="delivery-address-fields">
        <label htmlFor={prefix + '-postcode'}>우편번호</label>
        <div className="delivery-postcode-row"><Input id={prefix + '-postcode'} value={value.postcode} disabled={disabled} onChange={e => onChange({ ...value, postcode: e.target.value })} /><Button width={120} variant="outline" disabled={disabled} onClick={search}>주소찾기</Button></div>
        <label htmlFor={prefix + '-address'}>주소</label>
        <Input id={prefix + '-address'} value={value.address} disabled={disabled} onChange={e => onChange({ ...value, address: e.target.value })} />
        <label htmlFor={prefix + '-detail'}>상세주소</label>
        <Input id={prefix + '-detail'} value={value.detailAddress} disabled={disabled} onChange={e => onChange({ ...value, detailAddress: e.target.value })} />
        {notice && <p role="status">{notice}</p>}
    </div>;
}

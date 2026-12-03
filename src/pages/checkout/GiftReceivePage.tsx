import { useState, useRef } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { submitGiftAddress } from '../../store/giftService';
import { paths } from '../../router/paths';
import type { ShippingInfo } from '../../types/checkout';
import '../scss/GiftCheckout.scss';

interface PostcodeWindow extends Window {
    kakao?: { Postcode: new (options: {
        oncomplete: (data: { zonecode: string; address: string }) => void;
    }) => { open: () => void } };
}

export const GiftReceivePage = () => {
    const [params] = useSearchParams();
    const owner = params.get('owner') || '';
    const order = params.get('order') || '';
    const token = params.get('token') || '';
    return <GiftReceiveContent key={`${owner}:${order}:${token}`} owner={owner} order={order} token={token} />;
};

const GiftReceiveContent = ({ owner, order, token }: { owner: string; order: string; token: string }) => {
    const navigate = useNavigate();
    const [shipping, setShipping] = useState<ShippingInfo>({
        recipient: '', phone: '', postcode: '', address: '', detailAddress: '', memo: '',
    });
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState('');
    const lock = useRef(false);
    const validLink = !!owner && !!order && !owner.includes('/') && !order.includes('/') && /^[a-f0-9-]{36}$/.test(token);
    const change = (key: keyof ShippingInfo, value: string) => {
        setShipping(prev => ({ ...prev, [key]: value }));
        setError('');
    };
    const searchAddress = () => {
        const Postcode = (window as PostcodeWindow).kakao?.Postcode;
        if (!Postcode) { setError('주소 검색을 불러오지 못했습니다. 직접 입력해 주세요.'); return; }
        try {
            new Postcode({ oncomplete: data => {
                if (lock.current) return;
                setShipping(prev => ({ ...prev, postcode: data.zonecode, address: data.address, detailAddress: '' }));
                setError('');
                document.getElementById('gift-detail')?.focus();
            } }).open();
        } catch { setError('주소 검색을 실행하지 못했습니다. 직접 입력해 주세요.'); }
    };
    const submit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (lock.current || !validLink) return;
        lock.current = true; setBusy(true); setError('');
        try {
            await submitGiftAddress(owner, order, token, shipping);
            setDone(true);
        } catch (err) {
            console.error(err);
            setError('등록하지 못했습니다. 선물 링크와 주문 시 입력한 연락처를 확인해 주세요. 이미 등록한 링크는 다시 사용할 수 없습니다.');
        } finally { lock.current = false; setBusy(false); }
    };
    return (
        <div className="gift-receive-page">
            <section className="gift-receive-panel">
                <h1>{done ? '배송지가 등록됐어요' : '선물 배송지 입력'}</h1>
                {done ? <><p>선물 주문의 배송지 등록이 완료되었습니다.</p><Button width="100%" onClick={() => navigate(paths.home)}>홈으로 이동</Button></> : !validLink ? <p role="alert">올바른 선물 링크를 확인해 주세요.</p> : (
                    <form onSubmit={submit}>
                        <p>선물 주문에 등록된 연락처와 받을 주소를 입력해 주세요.</p>
                        <p className="gift-delivery-note">포트폴리오 체험용입니다. 테스트 연락처와 주소를 사용해 주세요. 실제 배송은 이루어지지 않습니다.</p>
                        <label htmlFor="gift-recipient">받는 분 성함</label>
                        <Input id="gift-recipient" value={shipping.recipient} disabled={busy} required onChange={e => change('recipient', e.target.value)} />
                        <label htmlFor="gift-phone">연락처</label>
                        <Input id="gift-phone" type="tel" value={shipping.phone} disabled={busy} required onChange={e => change('phone', e.target.value)} />
                        <label htmlFor="gift-postcode">우편번호</label>
                        <div className="gift-address-row">
                            <Input id="gift-postcode" value={shipping.postcode} disabled={busy} required onChange={e => change('postcode', e.target.value)} />
                            <Button width={141} disabled={busy} onClick={searchAddress}>주소찾기</Button>
                        </div>
                        <label htmlFor="gift-address">주소</label>
                        <Input id="gift-address" value={shipping.address} disabled={busy} required onChange={e => change('address', e.target.value)} />
                        <label htmlFor="gift-detail">상세주소</label>
                        <Input id="gift-detail" value={shipping.detailAddress} disabled={busy} required onChange={e => change('detailAddress', e.target.value)} />
                        <label htmlFor="gift-memo">배송메모 (선택)</label>
                        <Input id="gift-memo" value={shipping.memo} disabled={busy} onChange={e => change('memo', e.target.value)} />
                        {error && <p className="gift-error" role="alert">{error}</p>}
                        <Button width="100%" type="submit" disabled={busy}>{busy ? '등록 중...' : '배송지 등록'}</Button>
                    </form>
                )}
            </section>
        </div>
    );
};

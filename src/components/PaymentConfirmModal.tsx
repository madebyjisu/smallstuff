import { useState } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Select } from './Select';
import { Input } from './Input';
import { Checkbox } from './Checkbox';
import { formatCartPrice } from '../utils/cartUtils';
import { PAYMENT_LABELS } from '../types/order';
import type { PaymentMethod } from '../types/checkout';

interface PaymentConfirmModalProps {
    method: PaymentMethod;
    totalPrice: number;
    shippingFee: number;
    finalTotal: number;
    buyerName: string;
    busy: boolean;
    error: string;
    onClose: () => void;
    onConfirm: () => void;
}

// 실제 결제정보를 받지 않는 포트폴리오용 결제 창
export const PaymentConfirmModal = ({
    method, totalPrice, shippingFee, finalTotal, buyerName,
    busy, error, onClose, onConfirm,
}: PaymentConfirmModalProps) => {
    const [card, setCard] = useState('');
    const [installment, setInstallment] = useState('0');
    const [bank, setBank] = useState('');
    const [depositor, setDepositor] = useState(buyerName);
    const [agreed, setAgreed] = useState(false);

    const canConfirm = agreed && (
        method === 'card' ? !!card :
        method === 'bank' ? !!bank && !!depositor.trim() : true
    );

    return (
        <Modal open title={`${PAYMENT_LABELS[method]} 결제`} width={480}
            onClose={() => { if (!busy) onClose(); }}>
            <div className="payment-confirm">
                <dl className="payment-confirm-prices">
                    <div><dt>상품 금액</dt><dd>{formatCartPrice(totalPrice)}</dd></div>
                    <div><dt>배송비</dt><dd>{shippingFee === 0 ? '무료' : formatCartPrice(shippingFee)}</dd></div>
                    <div className="payment-confirm-total"><dt>결제금액</dt><dd>{formatCartPrice(finalTotal)}</dd></div>
                </dl>

                {method === 'card' && (
                    <div className="payment-fields">
                        <label htmlFor="payment-card">카드사</label>
                        <Select id="payment-card" value={card} disabled={busy}
                            placeholder="카드사를 선택해 주세요."
                            options={['신한카드', '삼성카드', '현대카드', 'KB국민카드', '롯데카드', '우리카드', '하나카드'].map(value => ({ value, label: value }))}
                            onChange={e => { setCard(e.target.value); setAgreed(false); }} />
                        {card && (
                            <div className="payment-test-card">
                                <strong>{card} · 테스트 카드</strong>
                                <label htmlFor="payment-test-number">카드 정보</label>
                                <Input id="payment-test-number" value="TEST •••• 0001" readOnly />
                                <p>테스트 카드가 자동 적용됩니다. 실제 카드정보는 입력하지 않습니다.</p>
                            </div>
                        )}
                        <label htmlFor="payment-installment">할부 선택</label>
                        <Select id="payment-installment" value={installment} disabled={busy}
                            options={[{value:'0',label:'일시불'}, ...['2','3','6','12'].map(value => ({value,label:`${value}개월 (테스트)`}))]}
                            onChange={e => { setInstallment(e.target.value); setAgreed(false); }} />
                    </div>
                )}

                {method === 'bank' && (
                    <div className="payment-fields">
                        <label htmlFor="payment-bank">입금 은행</label>
                        <Select id="payment-bank" value={bank} disabled={busy}
                            placeholder="은행을 선택해 주세요."
                            options={['국민은행','신한은행','우리은행','하나은행','농협은행'].map(value => ({value,label:value}))}
                            onChange={e => { setBank(e.target.value); setAgreed(false); }} />
                        <label htmlFor="payment-depositor">입금자명</label>
                        <Input id="payment-depositor" value={depositor} disabled={busy}
                            onChange={e => { setDepositor(e.target.value); setAgreed(false); }} />
                        {bank && <p className="payment-method-note">테스트 입금 확인 · 실제 송금 계좌는 제공되지 않습니다.</p>}
                    </div>
                )}

                {method === 'naverPay' && (
                    <div className="payment-method-note">
                        <strong>Npay 테스트 승인</strong>
                        <p>외부 로그인이나 실제 계정 정보 없이 결제를 체험합니다.</p>
                    </div>
                )}

                <p className="payment-confirm-notice">포트폴리오용 테스트 결제입니다. 실제 금액은 청구되지 않습니다.</p>
                <Checkbox  shape="circle" checked={agreed} disabled={busy} label="결제 정보를 확인했습니다."
                    onChange={e => setAgreed(e.target.checked)} />
                {error && <p className="checkout-error" role="alert">{error}</p>}
                <div className="payment-confirm-actions">
                    <Button variant="outline" width="100%" disabled={busy} onClick={onClose}>취소</Button>
                    <Button width="100%" disabled={busy || !canConfirm} onClick={onConfirm}>
                        {busy ? '처리 중...' : method === 'bank' ? '입금 확인' : '결제하기'}
                    </Button>
                </div>
            </div>
        </Modal>
    );
};

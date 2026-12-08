import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button';
import { getOrder } from '../../store/orderStore';
import type { OrderRecord } from '../../types/order';
import { formatCartPrice } from '../../utils/cartUtils';
import { paths } from '../../router/paths';
import '../scss/OrderFlow.scss';
import '../scss/GiftCheckout.scss';
import { getGiftAddress } from '../../store/giftService';
import type { ShippingInfo } from '../../types/checkout';
import { Input } from '../../components/Input';

export const OrderCompletePage = () => {
    const [params] = useSearchParams();
    const orderId = params.get('orderId') || '';
    return <OrderCompleteContent key={orderId} orderId={orderId} />;
};

// URL에 포함된 주문 ID로 로그인 회원의 주문을 조회
const OrderCompleteContent = ({ orderId }: { orderId: string }) => {
    const navigate = useNavigate();
    const [order, setOrder] = useState<OrderRecord | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [giftAddress, setGiftAddress] = useState<ShippingInfo | null>(null);
    const [giftAddressError, setGiftAddressError] = useState('');
    const [copyMessage, setCopyMessage] = useState('');

    useEffect(() => {
        let active = true;
        const loadOrder = async () => {
            try {
                const result = await getOrder(orderId);
                if (!active) return;
                setOrder(result);
                if (!result) setError('주문 정보를 찾을 수 없습니다.');
                if (result?.gift?.deliveryMethod === 'recipient') {
                    try {
                        const address = await getGiftAddress(orderId);
                        if (active) setGiftAddress(address);
                    } catch (err) {
                        console.error(err);
                        if (active) setGiftAddressError('선물 배송지 확인에 실패했습니다. 새로고침해 주세요.');
                    }
                }
            } catch (err) {
                console.error(err);
                if (active) setError('주문 정보를 불러오지 못했습니다.');
            } finally {
                if (active) setLoading(false);
            }
        };
        void loadOrder();
        return () => { active = false; };
    }, [orderId]);

    const waitingForGiftAddress = order?.gift?.deliveryMethod === 'recipient' && !giftAddress;
    const shipping = giftAddress ?? order?.shipping;
    const giftLink = waitingForGiftAddress && order?.gift?.token
        ? `${window.location.origin}/gift/receive?${new URLSearchParams({ owner: order.uid, order: order.id, token: order.gift.token })}`
        : '';
    const copyGiftLink = async () => {
        try {
            const message = order?.gift?.message;
            await navigator.clipboard.writeText(message ? `${message}\n${giftLink}` : giftLink);
            setCopyMessage('복사되었습니다. 받는 분에게 직접 전달해 주세요.');
        } catch {
            setCopyMessage('복사가 되지 않으면 아래 링크를 직접 복사해 주세요.');
        }
    };

    return (
        <div className="order-complete-page">
            <section className="order-complete-inner inner">
                <nav className="order-complete-breadcrumb" aria-label="현재 페이지">
                    <Link to={paths.home}>Home</Link>
                    <span>/</span>
                    <span>Order complete</span>
                </nav>
                {loading ? (
                    <p role="status">주문 정보를 불러오는 중입니다.</p>
                ) : !order ? (
                    <div className="order-complete-empty">
                        <h1>주문 정보</h1>
                        <p role="alert">{error}</p>
                        <Button width={170} onClick={() => navigate(paths.my)}>마이페이지</Button>
                    </div>
                ) : (
                    <>
                        <h1>{order.mode === 'gift' ? '선물 주문이 완료됐어요' : '주문이 완료됐어요'}</h1>
                        <div className="order-complete-panel">
                            <dl>
                                <div className="order-complete-number">
                                    <dt>주문번호</dt><dd>{order.id}</dd>
                                </div>
                                <div>
                                    <dt>주문 상품</dt>
                                    <dd>{order.items[0]?.productName || '주문 상품'}{order.items.length > 1 ? ` 외 ${order.items.length - 1}건` : ''}</dd>
                                </div>
                                {/* 쿠폰 할인 */}
                                {(order.benefits?.couponDiscount ?? 0) > 0 && (
                                    <div>
                                        <dt>쿠폰 할인</dt>

                                        <dd>
                                            -{formatCartPrice(
                                                order.benefits?.couponDiscount ?? 0
                                            )}
                                        </dd>
                                    </div>
                                )}

                                {/* 적립금 사용 */}
                                {(order.benefits?.usedPoints ?? 0) > 0 && (
                                    <div>
                                        <dt>적립금 사용</dt>

                                        <dd>
                                            -{formatCartPrice(
                                                order.benefits?.usedPoints ?? 0
                                            )}
                                        </dd>
                                    </div>
                                )}

                                {/* 최종 결제금액 */}
                                <div className="order-complete-total">

                                    <dt>결제 금액</dt>

                                    <dd>
                                        {formatCartPrice(order.finalTotal)}
                                    </dd>

                                </div>

                                {/* 신규 적립금 */}
                                {(order.benefits?.earnedPoints ?? 0) > 0 && (
                                    <div>
                                        <dt>구매 적립금</dt>

                                        <dd>
                                            +{formatCartPrice(
                                                order.benefits?.earnedPoints ?? 0
                                            )}
                                        </dd>
                                    </div>
                                )}
                                <div>
                                    <dt>배송지</dt>
                                    <dd>{giftAddressError || (waitingForGiftAddress ? '받는 분의 배송지 입력 대기' : `(${shipping?.postcode}) ${shipping?.address} ${shipping?.detailAddress}`)}</dd>
                                </div>
                            </dl>
                        </div>
                        {order.gift && (
                            <section className="gift-share-panel">
                                <h2>선물 정보</h2>
                                <p>{order.gift.deliveryMethod === 'recipient' ? '선물 받는 분이 입력' : '직접 입력'}</p>
                                {order.gift.message && <p>{order.gift.message}</p>}
                                {giftLink && !giftAddressError && <>
                                    <p>받는 분에게 아래 링크를 직접 전달해 주세요. 로그인 후 한 번만 배송지를 등록할 수 있습니다.</p>
                                    <label htmlFor="gift-link">배송지 입력 링크</label>
                                    <Input id="gift-link" value={giftLink} readOnly />
                                    <Button width="100%" onClick={() => void copyGiftLink()}>{order.gift.message ? '선물 메시지 및 링크 복사' : '선물 링크 복사'}</Button>
                                    {copyMessage && <p role="status">{copyMessage}</p>}
                                </>}
                                {giftAddress && <p>배송지 등록 완료</p>}
                            </section>
                        )}
                        <div className="order-complete-actions">
                            <Button width="100%" onClick={() => navigate(paths.orders)}>주문내역 확인하기</Button>
                            <Button variant="outline" width="100%" onClick={() => navigate(paths.shop)}>계속 쇼핑하기</Button>
                        </div>
                    </>
                )}
            </section>
        </div>
    );
};

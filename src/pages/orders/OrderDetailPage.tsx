import { useEffect, useState } from 'react';

import {
    Link,
    useNavigate,
    useParams,
} from 'react-router-dom';

import { Button } from '../../components/Button';

import { auth } from '../../firebase/config';

import { useOrderHistoryStore } from '../../store/orderHistoryStore';

import { getGiftAddress } from '../../store/giftService';

import { formatCartPrice } from '../../utils/cartUtils';

import { PAYMENT_LABELS } from '../../types/order';

import type { OrderRecord } from '../../types/order';
import type { ShippingInfo } from '../../types/checkout';

import { paths, productPath } from '../../router/paths';

import { useRequestStore, } from '../../store/requestStore';

import { REQUEST_LABELS, REQUEST_STATUS_LABELS, } from '../../types/request';

import { requestApplicationPath, requestCompletePath, } from '../../router/paths';

import '../scss/OrderDetailPage.scss';


// 주문 및 결제일시 출력
const formatOrderDateTime = (
    createdAt: OrderRecord['createdAt']
) => {

    if (!createdAt) return '확인 중';

    return new Intl.DateTimeFormat('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        timeZone: 'Asia/Seoul',
    }).format(createdAt.toDate());

};


// 주문 상세 페이지
export const OrderDetailPage = () => {

    const { orderId } = useParams();

    const navigate = useNavigate();

    const uid = useOrderHistoryStore(
        (state) => state.uid
    );

    const orders = useOrderHistoryStore(
        (state) => state.orders
    );

    const loading = useOrderHistoryStore(
        (state) => state.loading
    );

    const error = useOrderHistoryStore(
        (state) => state.error
    );

    // 현재 로그인한 회원의 주문인지 확인
    const isCurrentUser =
        !!uid && uid === auth.currentUser?.uid;

    // 선택한 주문 정보
    const order = isCurrentUser
        ? orders.find(
            (item) => item.id === orderId
        )
        : undefined;

    return (
        <div className="order-detail-page inner">

            {/* 현재 페이지 위치 */}
            <nav
                className="order-detail-breadcrumb"
                aria-label="현재 페이지"
            >

                <Link to={paths.home}>
                    Home
                </Link>

                <span>/</span>

                <Link to={paths.my}>
                    My page
                </Link>

                <span>/</span>

                <Link to={paths.orders}>
                    Orders
                </Link>

                <span>/</span>

                <span>Order detail</span>

            </nav>

            <h1 className="order-detail-title">
                주문 상세
            </h1>

            {/* 주문 정보 불러오기 */}
            {loading || !isCurrentUser ? (

                <div
                    className="order-detail-empty"
                    role="status"
                >
                    주문 정보를 불러오는 중입니다.
                </div>

            ) : error || !order ? (

                <div className="order-detail-empty">

                    <p role="alert">
                        {error ||
                            '주문 정보를 찾을 수 없습니다.'}
                    </p>

                    <Button
                        variant="outline"
                        width={170}
                        onClick={() =>
                            navigate(paths.orders)
                        }
                    >
                        주문내역 목록
                    </Button>

                </div>

            ) : (

                <OrderDetailContent
                    key={`${uid}:${order.id}`}
                    order={order}
                />

            )}

        </div>
    );
};


interface OrderDetailContentProps {
    order: OrderRecord;
}


// 실제 주문 상세 내용
const OrderDetailContent = ({
    order,
}: OrderDetailContentProps) => {

    const navigate = useNavigate();

    const isGift = order.mode === 'gift';

    // 교환 및 반품 신청 내역
    const requestState = useRequestStore();

    const requestsReady =
        requestState.uid === order.uid &&
        order.uid === auth.currentUser?.uid &&
        !requestState.loading &&
        !requestState.error;

    // 현재 주문의 신청 내역
    const orderRequests = requestsReady

        ? requestState.requests.filter(
            (request) => request.orderId === order.id
        )
        : [];

    // 결제일시
    const paymentDate =
        formatOrderDateTime(order.createdAt);

    // 받는 분이 직접 배송지를 등록하는 선물인지 확인
    const recipientEnters =
        isGift &&
        order.gift?.deliveryMethod === 'recipient';

    // 선물 받는 분이 등록한 배송지
    const [giftAddress, setGiftAddress] =
        useState<ShippingInfo | null>(null);

    const [giftLoading, setGiftLoading] =
        useState(recipientEnters);

    const [giftError, setGiftError] =
        useState('');

    // 선물 배송지 정보 불러오기
    useEffect(() => {

        if (!recipientEnters) return;

        let active = true;

        const loadGiftAddress = async () => {

            try {

                const result = await getGiftAddress(
                    order.id
                );

                if (
                    active &&
                    auth.currentUser?.uid === order.uid
                ) {
                    setGiftAddress(result);
                }

            } catch (err) {

                console.error(err);

                if (active) {
                    setGiftError(
                        '선물 배송지를 확인하지 못했습니다.'
                    );
                }

            } finally {

                if (active) {
                    setGiftLoading(false);
                }

            }

        };

        void loadGiftAddress();

        return () => {
            active = false;
        };

    }, [
        order.id,
        order.uid,
        recipientEnters,
    ]);

    // 최종 배송지 정보
    const shipping =
        giftAddress ?? order.shipping;

    // 선물 배송지 입력 대기 상태
    const waitingForAddress =
        recipientEnters &&
        !giftAddress;

    // 현재 주문 상태
    const deliveryStatus = giftLoading
        ? '배송지 확인 중'
        : giftError
            ? '배송지 확인 필요'
            : waitingForAddress
                ? '배송지 입력 대기'
                : order.status === 'paid'
                    ? '배송 준비 중'
                    : '주문 상태 확인 필요';

    // 결제 상태
    const paymentStatus =
        order.status === 'paid'
            ? '결제완료'
            : '결제 상태 확인 필요';

    // 배송지 주소
    const shippingAddress = giftLoading
        ? '확인 중'
        : giftError
            ? giftError
            : waitingForAddress
                ? '받는 분의 배송지 입력 대기'
                : `(${shipping.postcode}) ${shipping.address} ${shipping.detailAddress}`;

    // 결제수단 이름
    const paymentMethod =
        PAYMENT_LABELS[order.paymentMethod] ||
        '확인 필요';

    return (
        <div className="order-detail-content">

            {/* 주문번호 및 주문 상태 */}
            <section className="detail-order-header">

                <div className="detail-order-header-top">

                    <div className="detail-order-number">

                        <h2>
                            주문번호 {order.id}
                        </h2>

                        {/* 선물 주문일 때만 표시 */}
                        {isGift && (
                            <span className="detail-gift-label">
                                선물
                            </span>
                        )}

                    </div>

                    <strong>
                        {deliveryStatus}
                    </strong>

                </div>

                <p>
                    {paymentDate}
                    {' · '}
                    {paymentStatus}
                </p>

            </section>


            {/* 주문 상품 목록 */}
            <section
                className="detail-order-products"
                aria-label="주문 상품"
            >

                {order.items.map((item, index) => {

                    const detailPath =
                        `${productPath(item.productId)}?variant=${encodeURIComponent(
                            item.variantId
                        )
                        }`;

                    // 해당 상품의 기존 신청 내역
                    const existingRequest = orderRequests.find(
                        (request) =>
                            request.itemIndex === index
                    );

                    return (
                        <article
                            className="detail-order-product"
                            key={`${item.variantId}-${index}`}
                        >

                            {/* 상품 이미지 */}
                            <Link
                                to={detailPath}
                                className="detail-order-image"
                            >

                                {item.imageUrl && (
                                    <img
                                        src={item.imageUrl}
                                        alt={item.productName}
                                        loading="lazy"
                                    />
                                )}

                            </Link>

                            {/* 상품 정보 */}
                            <div className="detail-order-product-info">

                                <Link to={detailPath}>

                                    <h3>
                                        {item.productName}
                                    </h3>

                                </Link>

                                <p>
                                    {item.optionLabel ||
                                        '기본 상품'}
                                    {' - '}
                                    {item.quantity}개
                                </p>

                                {/* 주문 당시 가격 */}
                                <strong>
                                    {formatCartPrice(
                                        item.lineTotal
                                    )}
                                </strong>

                                {item.quantity > 1 && (
                                    <span className="detail-unit-price">
                                        개당{' '}
                                        {formatCartPrice(
                                            item.unitPrice
                                        )}
                                    </span>
                                )}

                            </div>

                            {/* 교환 및 반품 신청 */}
                            <div className="detail-request-actions">

                                {existingRequest ? (

                                    <>

                                        <p className="detail-request-status">

                                            {REQUEST_LABELS[
                                                existingRequest.requestType
                                            ]}

                                            {' '}

                                            {REQUEST_STATUS_LABELS[
                                                existingRequest.status
                                            ]}

                                        </p>

                                        <Button
                                            variant="outline"
                                            width="100%"
                                            onClick={() =>
                                                navigate(
                                                    requestCompletePath(
                                                        existingRequest.id
                                                    )
                                                )
                                            }
                                        >
                                            신청 내역 확인
                                        </Button>

                                    </>

                                ) : (

                                    <>

                                        <Button
                                            variant="outline"
                                            width="100%"
                                            disabled={
                                                !requestsReady ||
                                                order.status !== 'paid' ||
                                                giftLoading ||
                                                !!giftError ||
                                                waitingForAddress
                                            }
                                            onClick={() =>
                                                navigate(
                                                    requestApplicationPath(
                                                        order.id,
                                                        'exchange',
                                                        index
                                                    )
                                                )
                                            }
                                        >
                                            교환 신청
                                        </Button>

                                        <Button
                                            width="100%"
                                            disabled={
                                                !requestsReady ||
                                                order.status !== 'paid' ||
                                                giftLoading ||
                                                !!giftError ||
                                                waitingForAddress
                                            }
                                            onClick={() =>
                                                navigate(
                                                    requestApplicationPath(
                                                        order.id,
                                                        'return',
                                                        index
                                                    )
                                                )
                                            }
                                        >
                                            반품 신청
                                        </Button>

                                    </>

                                )}

                            </div>

                        </article>
                    );
                })}

            </section>


            {/* 주문자 정보 */}
            <section className="detail-order-section">

                <h2>주문자 정보</h2>

                <div className="detail-order-panel">

                    <dl className="detail-info-list">

                        <div>
                            <dt>주문자</dt>

                            <dd>{order.buyer.name}</dd>
                        </div>

                        <div>
                            <dt>연락처</dt>

                            <dd>{order.buyer.phone}</dd>
                        </div>

                        <div>
                            <dt>이메일</dt>

                            <dd>{order.buyer.email}</dd>
                        </div>

                    </dl>

                </div>

            </section>


            {/* 배송 정보 */}
            <section className="detail-order-section">

                <h2>배송 정보</h2>

                <div className="detail-order-panel">

                    <dl className="detail-info-list">

                        <div>
                            <dt>받는 분</dt>

                            <dd>{shipping.recipient}</dd>
                        </div>

                        <div>
                            <dt>연락처</dt>

                            <dd>{shipping.phone}</dd>
                        </div>

                        <div>
                            <dt>배송지</dt>

                            <dd>{shippingAddress}</dd>
                        </div>

                        <div>
                            <dt>배송메모</dt>

                            <dd>
                                {waitingForAddress
                                    ? '-'
                                    : shipping.memo ||
                                    '배송메모 없음'}
                            </dd>
                        </div>

                        <div>
                            <dt>배송 상태</dt>

                            <dd>{deliveryStatus}</dd>
                        </div>

                        <div>
                            <dt>택배사</dt>

                            <dd>배송 전</dd>
                        </div>

                        <div>
                            <dt>운송장 번호</dt>

                            <dd>배송 전</dd>
                        </div>

                    </dl>

                </div>

            </section>


            {/* 결제 정보 */}
            <section className="detail-order-section">

                <h2>결제 정보</h2>

                <div className="detail-order-panel detail-payment-panel">

                    {/* 결제 내역 */}
                    <dl className="detail-info-list">

                        <div>
                            <dt>결제수단</dt>

                            <dd>{paymentMethod}</dd>
                        </div>

                        <div>
                            <dt>결제일시</dt>

                            <dd>{paymentDate}</dd>
                        </div>

                        <div>
                            <dt>결제 상태</dt>

                            <dd>{paymentStatus}</dd>
                        </div>

                    </dl>

                    {/* 결제 금액 */}
                    <dl className="detail-payment-list">

                        <div>
                            <dt>총 상품금액</dt>

                            <dd>
                                {formatCartPrice(
                                    order.originalTotal
                                )}
                            </dd>
                        </div>

                        <div>
                            <dt>상품 할인금액</dt>

                            <dd>
                                {order.totalDiscount > 0
                                    ? '-'
                                    : ''}

                                {formatCartPrice(
                                    order.totalDiscount
                                )}
                            </dd>
                        </div>

                        <div>
                            <dt>배송비</dt>

                            <dd>
                                {order.shippingFee === 0
                                    ? '무료'
                                    : formatCartPrice(
                                        order.shippingFee
                                    )}
                            </dd>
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
                        <div className="detail-final-price">

                            <dt>최종 결제금액</dt>

                            <dd>
                                {formatCartPrice(
                                    order.finalTotal
                                )}
                            </dd>

                        </div>

                    </dl>

                </div>

            </section>


            {/* 선물 주문 정보 */}
            {isGift && (
                <section className="detail-order-section">

                    <h2>선물 정보</h2>

                    <div className="detail-order-panel">

                        <dl className="detail-info-list">

                            <div>
                                <dt>배송지 입력 방식</dt>

                                <dd>
                                    {order.gift?.deliveryMethod ===
                                        'recipient'
                                        ? '선물 받는 분이 입력'
                                        : order.gift?.deliveryMethod ===
                                            'direct'
                                            ? '직접 입력'
                                            : '확인 필요'}
                                </dd>
                            </div>

                            <div>
                                <dt>선물 메시지</dt>

                                <dd className="detail-gift-message">
                                    {order.gift?.message ||
                                        '등록된 메시지 없음'}
                                </dd>
                            </div>

                        </dl>

                        {/* 선물 공유 링크 다시 확인 */}
                        {waitingForAddress &&
                            !giftLoading &&
                            !giftError &&
                            order.gift?.token && (

                                <Button
                                    variant="outline"
                                    width={248}
                                    onClick={() =>
                                        navigate(
                                            `${paths.orderComplete}?orderId=${encodeURIComponent(
                                                order.id
                                            )
                                            }`
                                        )
                                    }
                                >
                                    선물 링크 확인하기
                                </Button>

                            )}

                    </div>

                </section>
            )}


            {/* 교환 및 반품 신청 내역 */}
            <section className="detail-order-section">

                <h2>신청 내역</h2>

                <div className="detail-order-panel">

                    {requestState.error ? (

                        <p role="alert">
                            {requestState.error}
                        </p>

                    ) : !requestsReady ? (

                        <p>신청 내역을 불러오는 중입니다.</p>

                    ) : orderRequests.length === 0 ? (

                        <div className="detail-request-empty">

                            <p>
                                접수한 교환·반품 신청이 없습니다.
                            </p>

                        </div>

                    ) : (

                        orderRequests.map((request) => (

                            <article
                                className="detail-request-record"
                                key={request.id}
                            >

                                <div className="detail-request-info">

                                    <strong>
                                        {order.items[
                                            request.itemIndex
                                        ]?.productName}
                                    </strong>

                                    <p>

                                        {REQUEST_LABELS[
                                            request.requestType
                                        ]}

                                        {' · '}

                                        {request.quantity}개

                                        {' · '}

                                        {REQUEST_STATUS_LABELS[
                                            request.status
                                        ]}

                                    </p>

                                    <p>
                                        신청 사유 : {request.reason}
                                    </p>

                                    {request.exchangeOption && (

                                        <p>
                                            교환 옵션 :{' '}
                                            {request.exchangeOption.optionLabel}
                                        </p>

                                    )}

                                    {request.refundAmount !== null && (

                                        <p>
                                            환불 검토 금액 :{' '}
                                            {formatCartPrice(
                                                request.refundAmount
                                            )}
                                        </p>

                                    )}

                                    {request.description && (

                                        <p className="detail-request-description">
                                            {request.description}
                                        </p>

                                    )}

                                    {request.photoData && (

                                        <img
                                            className="detail-request-photo"
                                            src={request.photoData}
                                            alt="신청 시 첨부한 상품 사진"
                                        />

                                    )}

                                </div>

                                <Button
                                    variant="outline"
                                    width={170}
                                    onClick={() =>
                                        navigate(
                                            requestCompletePath(
                                                request.id
                                            )
                                        )
                                    }
                                >
                                    진행 상태 확인
                                </Button>

                            </article>

                        ))

                    )}

                </div>

            </section>


            {/* 주문내역 목록 이동 */}
            <div className="detail-order-bottom">

                <Button
                    variant="outline"
                    width={354}
                    onClick={() =>
                        navigate(paths.orders)
                    }
                >
                    주문내역 목록
                </Button>

            </div>

        </div>
    );
};
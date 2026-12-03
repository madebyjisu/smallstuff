import { Link, useNavigate } from 'react-router-dom';

import { Button } from './Button';

import { auth } from '../firebase/config';

import { useOrderHistoryStore } from '../store/orderHistoryStore';

import { formatCartPrice, } from '../utils/cartUtils';

import { paths, productPath, orderPath, } from '../router/paths';

import { PAYMENT_LABELS, } from '../types/order';

import { useRequestStore } from '../store/requestStore';

import type { OrderRecord } from '../types/order';

import type { RequestRecord } from '../types/request';

import './scss/OrderHistory.scss';

interface OrderHistoryProps {
    recentOnly?: boolean;
}

// 주문 일자 표시
const formatOrderDate = (
    createdAt: OrderRecord['createdAt']
) => {

    if (!createdAt) return '주문일 확인 중';

    return new Intl.DateTimeFormat('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(createdAt.toDate());

};

// 최근 3개월 시작 날짜
const getRecentDate = () => {

    const date = new Date();

    const day = date.getDate();

    date.setDate(1);

    date.setMonth(date.getMonth() - 3);

    // 월별 마지막 날짜 확인
    const lastDay = new Date(
        date.getFullYear(),
        date.getMonth() + 1,
        0
    ).getDate();

    date.setDate(Math.min(day, lastDay));

    date.setHours(0, 0, 0, 0);

    return date;
};

// 주문내역 컴포넌트
export const OrderHistory = ({
    recentOnly = true,
}: OrderHistoryProps) => {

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

    // 현재 로그인한 회원인지 확인
    const isCurrentUser =
        !!uid && uid === auth.currentUser?.uid;

    // 최근 3개월 주문 조회 기준
    const recentDate = getRecentDate();

    // 최근 3개월 주문내역
    const recentOrders = orders.filter(
        (order) =>
            !order.createdAt ||
            order.createdAt.toDate() >= recentDate
    );

    // 주문 상태별 개수
    const orderStatus = [

        {
            label: '입금대기',
            count: 0,
        },

        {
            label: '배송준비',
            count: recentOrders.filter(
                (order) => order.status === 'paid'
            ).length,
        },

        {
            label: '배송중',
            count: 0,
        },

        {
            label: '배송완료',
            count: 0,
        },

    ];

    // 메인에서는 최근 주문 3건
    // 전체 주문 페이지에서는 모든 주문 출력
    const visibleOrders = recentOnly
        ? recentOrders.slice(0, 3)
        : orders;

    return (
        <section className="mypage-orders order-history">

            {/* 주문 조회 제목 */}
            <div className="order-header">

                <h2>
                    {recentOnly
                        ? '주문 조회'
                        : '전체 주문내역'}
                </h2>

                <span>
                    {recentOnly
                        ? '최근 3개월'
                        : `전체 ${isCurrentUser &&
                            !loading &&
                            !error
                            ? orders.length
                            : '-'
                        }건`}
                </span>

            </div>

            {/* 주문 상태별 개수 */}
            {recentOnly && (
                <div className="order-status">

                    {orderStatus.map((item) => (

                        <div
                            className="status-item"
                            key={item.label}
                        >

                            <span>
                                {item.label}
                            </span>

                            <strong>
                                {loading ||
                                    error ||
                                    !isCurrentUser
                                    ? '-'
                                    : item.count}
                            </strong>

                        </div>

                    ))}

                </div>
            )}

            {/* 주문 정보 불러오는 중 */}
            {loading || !isCurrentUser ? (

                <div
                    className="empty-orders"
                    role="status"
                >
                    주문내역을 불러오는 중입니다.
                </div>

            ) : error ? (

                <div
                    className="empty-orders"
                    role="alert"
                >
                    {error}
                </div>

            ) : visibleOrders.length === 0 ? (

                <div className="empty-orders">
                    주문 내역이 없습니다.
                </div>

            ) : (

                <div className="order-history-list">

                    {visibleOrders.map((order) => (

                        <OrderHistoryCard
                            key={order.id}
                            order={order}
                        />

                    ))}

                </div>

            )}

            {/* 전체 주문내역 보기 */}
            {recentOnly &&
                isCurrentUser &&
                !loading &&
                !error &&
                orders.length > 0 && (

                    <div className="order-history-more">

                        <Button
                            variant="outline"
                            width={260}
                            onClick={() =>
                                navigate(paths.orders)
                            }
                        >
                            전체 주문내역 보기
                        </Button>

                    </div>

                )}

        </section>
    );
};

// 개별 주문 카드 타입
interface OrderHistoryCardProps {
    order: OrderRecord;
}

// 개별 주문내역 카드
const OrderHistoryCard = ({
    order,
}: OrderHistoryCardProps) => {

    const navigate = useNavigate();

    const isGift = order.mode === 'gift';

    // 교환 및 반품 신청 내역
    const requestState = useRequestStore();

    // 현재 회원의 신청 내역인지 확인
    const requestsReady =
        requestState.uid === order.uid &&
        order.uid === auth.currentUser?.uid &&
        !requestState.loading &&
        !requestState.error;

    // 해당 주문의 교환 및 반품 내역
    const orderRequests = requestsReady
        ? requestState.requests.filter(
            (request) => request.orderId === order.id
        )
        : [];

    // 신청 상태에 따른 문구
    const getRequestLabel = (
        request: RequestRecord
    ) => {

        const label =
            request.requestType === 'exchange'
                ? '교환'
                : '반품';

        switch (request.status) {

            case 'received':
                return `${label} 신청`;

            case 'pickup':
                return `${label} 수거 예정`;

            case 'checking':
                return `${label} 상품 확인 중`;

            case 'completed':
                return `${label} 완료`;

            default:
                return `${label} 처리 중`;

        }
    };

    // 주문 전체 상태 표시
    const getOrderStatus = () => {

        if (!requestsReady) {
            return requestState.error
                ? '신청 상태 확인 필요'
                : '주문 상태 확인 중';
        }

        if (orderRequests.length === 0) {
            return order.status === 'paid'
                ? '결제완료'
                : '주문 상태 확인 필요';
        }

        const labels = [...new Set(
            orderRequests.map(getRequestLabel)
        )];

        // 교환과 반품이 모두 존재하는 경우
        return labels.join(' / ');

    };

    return (
        <article className="order-history-card">

            {/* 주문일 및 주문번호 */}
            <div className="history-card-header">

                <div className="history-order-number">

                    <strong>
                        {formatOrderDate(order.createdAt)}
                    </strong>

                    <span>
                        주문번호 {order.id}
                    </span>

                </div>

                {/* 선물 주문인 경우에만 표시 */}
                {isGift && (
                    <span className="history-order-type">
                        선물
                    </span>
                )}

            </div>

            {/* 주문 상품 목록 */}
            <div className="history-product-list">

                {order.items.map((item, index) => (

                    <div
                        className="history-product"
                        key={`${item.variantId}-${index}`}
                    >

                        {/* 상품 이미지 */}
                        <Link
                            className="history-product-image"
                            to={`${productPath(
                                item.productId
                            )}?variant=${encodeURIComponent(item.variantId)
                                }`}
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
                        <div className="history-product-info">

                            <Link
                                to={`${productPath(
                                    item.productId
                                )}?variant=${encodeURIComponent(item.variantId)
                                    }`}
                            >
                                <h3>
                                    {item.productName}
                                </h3>
                            </Link>

                            <p className="history-option">

                                {item.optionLabel ||
                                    '기본 상품'}

                                {' / '}

                                {item.quantity}개

                            </p>

                            <strong>
                                {formatCartPrice(
                                    item.lineTotal
                                )}
                            </strong>

                            {/* 여러 상품 또는 일부 수량 신청 시에만 표시 */}
                            {orderRequests
                                .filter(
                                    (request) =>
                                        request.itemIndex === index &&
                                        (
                                            order.items.length > 1 ||
                                            request.quantity < item.quantity
                                        )
                                )
                                .map((request) => (
                                    <span
                                        className="history-item-status"
                                        key={request.id}
                                    >
                                        {getRequestLabel(request)}
                                        {' · '}
                                        {request.quantity}개
                                    </span>
                                ))}

                        </div>

                    </div>

                ))}

            </div>

            {/* 결제금액 및 주문 정보 */}
            <div className="history-card-footer">

                <div className="history-payment">

                    <span className="history-status">
                        {getOrderStatus()}
                    </span>

                    <div className="history-price">

                        <span>총 결제금액</span>

                        <strong>
                            {formatCartPrice(
                                order.finalTotal
                            )}
                        </strong>

                    </div>

                    <p className="history-payment-method">

                        {PAYMENT_LABELS[
                            order.paymentMethod
                        ]}

                    </p>

                </div>

                <Button
                    variant="outline"
                    width={141}
                    onClick={() =>
                        navigate(orderPath(order.id))
                    }
                >
                    주문 상세보기
                </Button>

            </div>

        </article>
    );
};
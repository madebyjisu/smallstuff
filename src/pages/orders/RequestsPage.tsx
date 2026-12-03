import { useState } from 'react';

import { useNavigate } from 'react-router-dom';

import { Button } from '../../components/Button';
import { MemberProfile } from '../../components/MemberProfile';

import { auth } from '../../firebase/config';

import { useRequestStore } from '../../store/requestStore';
import { useOrderHistoryStore } from '../../store/orderHistoryStore';

import {
    REQUEST_LABELS,
    REQUEST_STATUS_LABELS,
} from '../../types/request';

import type {
    RequestRecord,
    RequestType,
} from '../../types/request';

import {
    paths,
    orderPath,
    requestCompletePath,
} from '../../router/paths';

import {
    formatCartPrice,
} from '../../utils/cartUtils';

import '../scss/MyPage.scss';
import '../scss/RequestsPage.scss';


// 신청 유형 필터
type RequestFilter = 'all' | RequestType;


// 필터 목록
const filters: {
    label: string;
    value: RequestFilter;
}[] = [
    { label: '전체', value: 'all' },
    { label: '교환', value: 'exchange' },
    { label: '반품', value: 'return' },
];


// 신청 날짜 표시
const formatRequestDate = (
    createdAt: RequestRecord['createdAt']
) => {

    if (!createdAt) return '접수일 확인 중';

    return new Intl.DateTimeFormat('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZone: 'Asia/Seoul',
    }).format(createdAt.toDate());

};


// 교환 및 반품 내역 페이지
export const RequestsPage = () => {

    const navigate = useNavigate();

    // 신청 유형 필터
    const [filter, setFilter] =
        useState<RequestFilter>('all');

    // 저장된 신청 정보
    const requestState = useRequestStore();

    // 저장된 주문 정보
    const orderState = useOrderHistoryStore();

    const uid = auth.currentUser?.uid;

    // 현재 로그인한 회원인지 확인
    const isCurrentUser =
        !!uid &&
        requestState.uid === uid &&
        orderState.uid === uid;

    // 신청 내역 로딩 상태
    const loading =
        requestState.loading ||
        orderState.loading ||
        !isCurrentUser;

    const error = isCurrentUser
        ? requestState.error || orderState.error
        : '';

    const ready = !loading && !error;

    // 최근 신청 순서로 정렬
    const requests = ready

        ? [...requestState.requests].sort(
            (a, b) =>
                (b.createdAt?.toMillis() ?? 0) -
                (a.createdAt?.toMillis() ?? 0)
        )

        : [];

    // 신청 상태별 개수
    const stages = [

        {
            label: '접수 완료',
            count: requests.filter(
                (item) =>
                    item.status === 'received'
            ).length,
        },

        {
            label: '수거 예정',
            count: requests.filter(
                (item) =>
                    item.status === 'pickup'
            ).length,
        },

        {
            label: '상품 확인',
            count: requests.filter(
                (item) =>
                    item.status === 'checking'
            ).length,
        },

        {
            label: '처리 완료',
            count: requests.filter(
                (item) =>
                    item.status === 'completed'
            ).length,
        },

    ];

    // 선택한 유형의 신청 내역
    const visibleRequests = filter === 'all'

        ? requests

        : requests.filter(
            (item) =>
                item.requestType === filter
        );


    return (
        <div className="mypage-main requests-page">

            {/* 회원 프로필 */}
            <section className="mypage-profile">

                <MemberProfile />

            </section>


            {/* 신청 내역 영역 */}
            <section className="requests-content">

                {/* 페이지 제목 */}
                <div className="requests-heading">

                    <h1>교환·반품 내역</h1>

                    <span>
                        전체 {ready
                            ? requests.length
                            : '-'}건
                    </span>

                </div>


                {/* 신청 상태별 개수 */}
                <div className="requests-stages">

                    {stages.map((stage) => (

                        <div
                            className="requests-stage"
                            key={stage.label}
                        >

                            <span>
                                {stage.label}
                            </span>

                            <strong>
                                {ready
                                    ? stage.count
                                    : '-'}
                            </strong>

                        </div>

                    ))}

                </div>


                {/* 신청 유형 필터 */}
                <div
                    className="requests-filters"
                    role="group"
                    aria-label="신청 유형 선택"
                >

                    {filters.map((item) => (

                        <button
                            key={item.value}
                            type="button"
                            className={
                                `requests-filter ${
                                    filter === item.value
                                        ? 'active'
                                        : ''
                                }`
                            }
                            aria-pressed={
                                filter === item.value
                            }
                            onClick={() =>
                                setFilter(item.value)
                            }
                        >

                            {item.label}

                        </button>

                    ))}

                </div>


                {/* 신청 내역 */}
                {loading ? (

                    <div
                        className="requests-empty"
                        role="status"
                    >

                        신청 내역을 불러오는 중입니다.

                    </div>

                ) : error ? (

                    <div
                        className="requests-empty"
                        role="alert"
                    >

                        {error}

                    </div>

                ) : visibleRequests.length === 0 ? (

                    <div className="requests-empty">

                        <p>
                            {filter === 'all'
                                ? '교환·반품 신청 내역이 없습니다.'
                                : `${REQUEST_LABELS[filter]} 신청 내역이 없습니다.`}
                        </p>

                        <Button
                            variant="outline"
                            width={170}
                            onClick={() =>
                                navigate(paths.orders)
                            }
                        >
                            주문내역 보기
                        </Button>

                    </div>

                ) : (

                    <div className="requests-list">

                        {visibleRequests.map((request) => {

                            // 신청한 주문 찾기
                            const order =
                                orderState.orders.find(
                                    (order) =>
                                        order.id ===
                                        request.orderId
                                );

                            // 신청 상품 찾기
                            const item =
                                order?.items[
                                    request.itemIndex
                                ];

                            return (
                                <article
                                    className="requests-card"
                                    key={request.id}
                                >

                                    {/* 신청 일자 및 상태 */}
                                    <div className="requests-card-header">

                                        <div className="requests-date">

                                            <strong>
                                                {formatRequestDate(
                                                    request.createdAt
                                                )}
                                            </strong>

                                            <span>
                                                주문번호 {request.orderId}
                                            </span>

                                        </div>

                                        <span className="requests-status">

                                            {REQUEST_LABELS[
                                                request.requestType
                                            ]}

                                            {' '}

                                            {REQUEST_STATUS_LABELS[
                                                request.status
                                            ]}

                                        </span>

                                    </div>


                                    {/* 신청 상품 */}
                                    <div className="requests-product">

                                        <div className="requests-product-image">

                                            {item?.imageUrl && (
                                                <img
                                                    src={item.imageUrl}
                                                    alt={item.productName}
                                                    loading="lazy"
                                                />
                                            )}

                                        </div>

                                        <div className="requests-product-info">

                                            <h2>
                                                {item?.productName ||
                                                    '상품 정보 확인 필요'}
                                            </h2>

                                            <p>
                                                {item?.optionLabel ||
                                                    '기본 상품'}

                                                {' · '}

                                                {request.quantity}개
                                            </p>

                                            {/* 교환할 옵션 */}
                                            {request.exchangeOption && (

                                                <p className="requests-option">

                                                    교환 옵션 :{' '}

                                                    <strong>
                                                        {request.exchangeOption.optionLabel ||
                                                            '기본 상품'}
                                                    </strong>

                                                </p>

                                            )}

                                            {/* 반품 금액 */}
                                            {request.refundAmount !== null && (

                                                <p className="requests-refund">

                                                    환불 검토 금액 :{' '}

                                                    <strong>
                                                        {formatCartPrice(
                                                            request.refundAmount
                                                        )}
                                                    </strong>

                                                </p>

                                            )}

                                        </div>

                                    </div>


                                    {/* 신청 사유 */}
                                    <div className="requests-reason">

                                        <span>신청 사유</span>

                                        <p>{request.reason}</p>

                                    </div>


                                    {/* 하단 버튼 */}
                                    <div className="requests-card-actions">

                                        <Button
                                            variant="outline"
                                            width={170}
                                            disabled={!order}
                                            onClick={() =>
                                                navigate(
                                                    orderPath(
                                                        request.orderId
                                                    )
                                                )
                                            }
                                        >
                                            주문 상세보기
                                        </Button>

                                        <Button
                                            width={170}
                                            disabled={!item}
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

                                    </div>

                                </article>
                            );

                        })}

                    </div>

                )}

            </section>

        </div>
    );
};
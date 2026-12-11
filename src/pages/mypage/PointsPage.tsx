import { useState } from 'react';

import { MemberProfile } from '../../components/MemberProfile';

import { useBenefitStore } from '../../store/benefitStore';
import { useOrderHistoryStore } from '../../store/orderHistoryStore';

import { formatCartPrice } from '../../utils/cartUtils';

import '../scss/MyPage.scss';
import '../scss/BenefitsPage.scss';


type PointTab = 'all' | 'earn' | 'use';

const tabs = [
    { value: 'all', label: '전체 내역' },
    { value: 'earn', label: '적립 내역' },
    { value: 'use', label: '사용 내역' },
] as const;


export const PointsPage = () => {

    // 회원 혜택 정보
    const benefitState = useBenefitStore();

    // 기존 주문내역 재사용
    const orderState = useOrderHistoryStore();

    const {
        benefits,
        loading,
        error,
    } = benefitState;

    const orders = orderState.orders;

    // 내역 필터
    const [tab, setTab] =
        useState<PointTab>('all');

    const isLoading =
        loading || orderState.loading;

    const loadError =
        error || orderState.error;

    const isReady =
        !isLoading &&
        !loadError &&
        !!benefitState.uid &&
        benefitState.uid === orderState.uid;

    // 총 적립 및 사용 금액
    const totalEarned = orders.reduce(
        (sum, order) =>
            sum + (order.benefits?.earnedPoints ?? 0) + (order.benefits?.couponRemainderPoints ?? 0),
        0
    );

    const totalUsed = orders.reduce(
        (sum, order) =>
            sum + (order.benefits?.usedPoints ?? 0),
        0
    );

    // 주문별 적립금 내역 생성
    const histories = orders.flatMap((order) => {

        if (!order.benefits) return [];

        const date =
            order.createdAt
                ?.toDate()
                .toLocaleDateString('ko-KR')
            ?? '-';

        const earned =
            order.benefits.earnedPoints;

        const used =
            order.benefits.usedPoints;
        const remainder = order.benefits.couponRemainderPoints ?? 0;

        return [

            ...(earned > 0 ? [{
                id: `${order.id}-earn`,
                type: 'earn' as const,
                date,
                description: '상품 구매 적립',
                amount: earned,
            }] : []),

            ...(remainder > 0 ? [{
                id: `${order.id}-coupon-remainder`,
                type: 'earn' as const,
                date,
                description: '선물 쿠폰 잔액 적립',
                amount: remainder,
            }] : []),

            ...(used > 0 ? [{
                id: `${order.id}-use`,
                type: 'use' as const,
                date,
                description: '주문 시 적립금 사용',
                amount: -used,
            }] : []),

        ];

    });

    // 선택한 탭의 내역만 표시
    const visibleHistories =
        histories.filter(
            (item) =>
                tab === 'all' ||
                item.type === tab
        );


    return (
        <div className="mypage-main">

            <section className="mypage-profile">
                <MemberProfile />
            </section>

            <section className="benefits-panel">

                <h2>적립금</h2>

                {/* 적립금 요약 */}
                <div className="point-summary">

                    <div>
                        <span>보유 적립금</span>

                        <strong>
                            {isReady
                                ? formatCartPrice(
                                    benefits.points
                                )
                                : '-'}
                        </strong>
                    </div>

                    <div>
                        <span>총 적립금</span>

                        <strong>
                            {isReady
                                ? formatCartPrice(
                                    totalEarned
                                )
                                : '-'}
                        </strong>
                    </div>

                    <div>
                        <span>사용 적립금</span>

                        <strong>
                            {isReady
                                ? formatCartPrice(
                                    totalUsed
                                )
                                : '-'}
                        </strong>
                    </div>

                </div>

                {/* 내역 필터 */}
                <div className="benefit-tabs point-tabs">

                    {tabs.map((item) => (

                        <button
                            key={item.value}
                            type="button"
                            className={
                                tab === item.value
                                    ? 'active'
                                    : ''
                            }
                            aria-pressed={
                                tab === item.value
                            }
                            onClick={() =>
                                setTab(item.value)
                            }
                        >
                            {item.label}
                        </button>

                    ))}

                </div>

                {isLoading ? (

                    <div className="benefit-empty">
                        적립금 내역을 불러오는 중입니다.
                    </div>

                ) : loadError ? (

                    <p
                        className="benefit-error"
                        role="alert"
                    >
                        {loadError}
                    </p>

                ) : !isReady ? (

                    <div className="benefit-empty">
                        회원 정보를 확인해 주세요.
                    </div>

                ) : visibleHistories.length === 0 ? (

                    <div className="benefit-empty">
                        적립금 내역이 없습니다.
                    </div>

                ) : (

                    <table className="point-history">

                        <thead>
                            <tr>
                                <th scope="col">날짜</th>
                                <th scope="col">내용</th>
                                <th scope="col">적립금</th>
                            </tr>
                        </thead>

                        <tbody>

                            {visibleHistories.map((item) => (

                                <tr key={item.id}>

                                    <td>{item.date}</td>

                                    <td>
                                        {item.description}
                                    </td>

                                    <td>
                                        {item.amount > 0
                                            ? '+'
                                            : '-'}
                                        {formatCartPrice(
                                            Math.abs(
                                                item.amount
                                            )
                                        )}
                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                )}

            </section>

        </div>
    );

};
// SMALLSTUFF_FEEDBACK_V3_20261211

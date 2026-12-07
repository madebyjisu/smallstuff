import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { Button } from './Button';
import { Modal } from './Modal';

import { auth } from '../firebase/config';

import { subscribeReceivedGifts } from '../store/giftService';

import { productPath } from '../router/paths';

import type {
    ReceivedGift,
    GiftItem,
} from '../types/gift';


interface ReceivedGiftHistoryProps {
    uid: string;
    recentSince?: Date;
}


// 받은 선물 목록
export const ReceivedGiftHistory = ({
    uid,
    recentSince,
}: ReceivedGiftHistoryProps) => {

    const [gifts, setGifts] =
        useState<ReceivedGift[]>([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState('');

    const [selectedId, setSelectedId] =
        useState<string | null>(null);


    // 현재 회원이 받은 선물 조회
    useEffect(() => {

        return subscribeReceivedGifts(

            uid,

            (data) => {

                setGifts(data);
                setLoading(false);
                setError('');

            },

            () => {

                setGifts([]);
                setLoading(false);
                setError(
                    '받은 선물 내역을 불러오지 못했습니다.'
                );

            }

        );

    }, [uid]);


    // 최근 3개월 또는 전체 선물 조회
    const filteredGifts = recentSince

        ? gifts.filter((gift) =>
            !gift.createdAt ||
            gift.createdAt.toDate() >= recentSince
        )

        : gifts;

    // 마이페이지 메인에서는 최대 3건 표시
    const visibleGifts = recentSince

        ? filteredGifts.slice(0, 3)

        : filteredGifts;

    // 상세보기 대상
    const selectedGift = gifts.find(
        (gift) => gift.id === selectedId
    );


    if (
        loading ||
        auth.currentUser?.uid !== uid
    ) {

        return (
            <div className="empty-orders" role="status">
                받은 선물을 불러오는 중입니다.
            </div>
        );

    }

    if (error) {

        return (
            <div className="empty-orders" role="alert">
                {error}
            </div>
        );

    }

    if (visibleGifts.length === 0) {

        return (
            <div className="empty-orders">
                받은 선물 내역이 없습니다.
            </div>
        );

    }


    return (
        <>

            <p className="received-gift-count">
                총 {filteredGifts.length}건
            </p>

            <div className="order-history-list">

                {visibleGifts.map((gift) => (

                    <article
                        className="order-history-card"
                        key={gift.id}
                    >

                        {/* 선물 받은 날짜 */}
                        <div className="history-card-header">

                            <div className="history-order-number">

                                <strong>

                                    {gift.createdAt

                                        ? new Intl.DateTimeFormat(
                                            'ko-KR',
                                            {
                                                year: 'numeric',
                                                month: '2-digit',
                                                day: '2-digit',
                                                timeZone: 'Asia/Seoul',
                                            }
                                        ).format(
                                            gift.createdAt.toDate()
                                        )

                                        : '날짜 확인 중'}

                                </strong>

                            </div>

                            <span className="history-order-type">
                                받은 선물
                            </span>

                        </div>


                        {/* 선물 상품 정보 */}
                        <GiftProducts gift={gift} />


                        {/* 선물 상태 및 상세보기 */}
                        <div className="history-card-footer">

                            {/* 선물 배송 상태 및 수령인 */}
                            <div className="history-gift-status">

                                <span className="history-status">
                                    배송지 등록 완료
                                </span>

                                <span className="history-gift-recipient">

                                    <span>수령인</span>

                                    <strong>
                                        {gift.shipping.recipient} 님
                                    </strong>

                                </span>

                            </div>

                            <Button
                                variant="outline"
                                width={141}
                                onClick={() =>
                                    setSelectedId(gift.id)
                                }
                            >
                                선물 상세보기
                            </Button>

                        </div>

                    </article>

                ))}

            </div>


            {/* 받은 선물 상세보기 */}
            <Modal
                open={!!selectedGift}
                title="받은 선물 상세"
                width={500}
                onClose={() => setSelectedId(null)}
            >

                <div className="received-gift-detail">

                    {selectedGift && (

                        <>

                            {/* 선물 메시지 */}
                            <section>

                                <h3>선물 메시지</h3>

                                <p className="gift-message">

                                    {selectedGift.summary
                                        ? selectedGift.summary.message ||
                                        '등록된 메시지가 없습니다.'
                                        : '선물 메시지 확인이 필요합니다.'}

                                </p>

                            </section>


                            {/* 선물 상품 */}
                            <section>

                                <h3>선물 상품</h3>

                                <GiftProducts gift={selectedGift} />

                            </section>


                            {/* 배송지 정보 */}
                            <section>

                                <h3>배송지 정보</h3>

                                <dl>

                                    <div>
                                        <dt>수령인</dt>
                                        <dd>
                                            {selectedGift.shipping.recipient}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt>연락처</dt>
                                        <dd>
                                            {selectedGift.shipping.phone}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt>배송지</dt>
                                        <dd>
                                            ({selectedGift.shipping.postcode})
                                            {' '}
                                            {selectedGift.shipping.address}
                                            {' '}
                                            {selectedGift.shipping.detailAddress}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt>배송 메모</dt>
                                        <dd>
                                            {selectedGift.shipping.memo || '-'}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt>현재 상태</dt>
                                        <dd>배송지 등록 완료</dd>
                                    </div>

                                </dl>

                            </section>


                            <Button
                                width="100%"
                                onClick={() =>
                                    setSelectedId(null)
                                }
                            >
                                확인
                            </Button>

                        </>

                    )}

                </div>

            </Modal>

        </>
    );
};


// 선물 상품 목록
const GiftProducts = ({
    gift,
}: {
    gift: ReceivedGift;
}) => {

    if (!gift.summary) {

        return (
            <p className="gift-summary-notice">

                {gift.summaryError
                    ? '상품 정보를 불러오지 못했습니다. 새로고침해 주세요.'
                    : '선물 상품 정보가 아직 연결되지 않았습니다.'}

            </p>
        );

    }

    return (
        <div className="history-product-list">

            {gift.summary.items.map(
                (item, index) => (

                    <GiftProduct
                        key={`${item.variantId}-${index}`}
                        item={item}
                    />

                )
            )}

        </div>
    );
};


// 개별 선물 상품
const GiftProduct = ({
    item,
}: {
    item: GiftItem;
}) => {

    const detailPath =
        productPath(item.productId) +
        `?variant=${encodeURIComponent(item.variantId)}`;

    return (
        <div className="history-product">

            <Link
                className="history-product-image"
                to={detailPath}
            >

                {item.imageUrl && (

                    <img
                        src={item.imageUrl}
                        alt={item.productName}
                        loading="lazy"
                    />

                )}

            </Link>

            <div className="history-product-info">

                <Link to={detailPath}>
                    <h3>{item.productName}</h3>
                </Link>

                <p className="history-option">
                    {item.optionLabel || '기본 상품'}
                    {' / '}
                    {item.quantity}개
                </p>

            </div>

        </div>
    );
};
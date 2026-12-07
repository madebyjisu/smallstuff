import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { Button } from '../../components/Button';
import { MemberProfile } from '../../components/MemberProfile';

import { auth } from '../../firebase/config';

import { useOrderHistoryStore } from '../../store/orderHistoryStore';

import {
    subscribeRestocks,
    removeRestock,
} from '../../store/restockService';

import type {
    RestockRecord,
} from '../../store/restockService';

import { getCartDetails } from '../../utils/cartUtils';

import { paths, productPath } from '../../router/paths';

import '../scss/MyPage.scss';
import '../../components/scss/OrderHistory.scss';
import '../scss/RestockPage.scss';


// 날짜 표시
const formatDate = (
    date: RestockRecord['createdAt']
) => {
    if (!date) return '날짜 확인 중';

    return new Intl.DateTimeFormat('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZone: 'Asia/Seoul',
    }).format(date.toDate());
};


// 재입고 및 오픈 알림 페이지
export const RestockPage = () => {
    const uid = useOrderHistoryStore(
        (state) => state.uid
    );

    if (!uid || uid !== auth.currentUser?.uid) {
        return (
            <p role="status">
                회원 정보를 불러오는 중입니다.
            </p>
        );
    }

    return (
        <RestockContent
            key={uid}
            uid={uid}
        />
    );
};


// 알림 신청 내역
const RestockContent = ({
    uid,
}: {
    uid: string;
}) => {
    const navigate = useNavigate();

    const [items, setItems] =
        useState<RestockRecord[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [actionError, setActionError] = useState('');
    const [message, setMessage] = useState('');

    const [removingId, setRemovingId] =
        useState<string | null>(null);

    const lock = useRef(false);

    // 회원별 알림 신청 내역 조회
    useEffect(() => {
        return subscribeRestocks(
            uid,

            (data) => {
                setItems(data);
                setLoading(false);
                setError('');
            },

            () => {
                setItems([]);
                setLoading(false);
                setError(
                    '알림 신청 내역을 불러오지 못했습니다.'
                );
            }
        );
    }, [uid]);


    // 알림 신청 취소
    const handleRemove = async (id: string) => {
        if (lock.current) return;

        lock.current = true;

        setRemovingId(id);
        setActionError('');
        setMessage('');

        try {
            await removeRestock(uid, id);

            setMessage(
                '알림 신청이 취소되었습니다.'
            );
        } catch (err) {
            console.error(err);

            setActionError(
                '신청을 취소하지 못했습니다.'
            );
        } finally {
            lock.current = false;
            setRemovingId(null);
        }
    };

    return (
        <div className="mypage-main restock-page">

            {/* 회원 프로필 */}
            <section className="mypage-profile">
                <MemberProfile />
            </section>

            {/* 알림 신청 내역 */}
            <section className="mypage-orders order-history">

                <div className="order-header">
                    <h2>재입고/오픈 알림</h2>

                    <span>
                        전체 {loading || error
                            ? '-'
                            : items.length}건
                    </span>
                </div>

                <p className="restock-guide">
                    신청한 상품의 현재 판매 상태를 확인하실 수 있습니다.
                </p>

                {message && (
                    <p
                        className="restock-message"
                        role="status"
                    >
                        {message}
                    </p>
                )}

                {actionError && (
                    <p
                        className="restock-error"
                        role="alert"
                    >
                        {actionError}
                    </p>
                )}

                {loading ? (

                    <div
                        className="empty-orders"
                        role="status"
                    >
                        알림 신청 내역을 불러오는 중입니다.
                    </div>

                ) : error ? (

                    <div
                        className="empty-orders"
                        role="alert"
                    >
                        {error}
                    </div>

                ) : items.length === 0 ? (

                    <div className="restock-empty">

                        <p>
                            신청한 알림 내역이 없습니다.
                        </p>

                        <Button
                            variant="outline"
                            width={170}
                            onClick={() =>
                                navigate(paths.shop)
                            }
                        >
                            쇼핑 계속하기
                        </Button>

                    </div>

                ) : (

                    <div className="order-history-list">

                        {items.map((item) => (
                            <RestockCard
                                key={item.id}
                                item={item}
                                removing={
                                    removingId === item.id
                                }
                                disabled={removingId !== null}
                                onRemove={() =>
                                    void handleRemove(item.id)
                                }
                            />
                        ))}

                    </div>

                )}

            </section>

        </div>
    );
};


// 개별 알림 신청 카드
interface RestockCardProps {
    item: RestockRecord;
    removing: boolean;
    disabled: boolean;
    onRemove: () => void;
}


const RestockCard = ({
    item,
    removing,
    disabled,
    onRemove,
}: RestockCardProps) => {
    const navigate = useNavigate();

    const details = getCartDetails(item);

    const detailPath =
        `${productPath(item.productId)}?variant=${
            encodeURIComponent(item.variantId)
        }`;

    // 현재 상품 데이터 기준 판매 상태
    const status = !details || !details.isOptionSelected
        ? '상품 정보 확인 필요'
        : details.variant.saleStatus === 'scheduled'
            ? '오픈 대기'
            : details.isSoldOut
                ? '재입고 대기'
                : details.canPurchase
                    ? '구매 가능'
                    : '판매 상태 확인 필요';

    const kindLabel = item.kind === 'open'
        ? '오픈 알림'
        : '재입고 알림';

    return (
        <article className="order-history-card">

            {/* 신청 날짜 및 상태 */}
            <div className="history-card-header">

                <div className="history-order-number">
                    <strong>
                        {formatDate(item.createdAt)}
                    </strong>

                    <span>{kindLabel}</span>
                </div>

                <span
                    className={`history-order-type ${
                        details?.canPurchase
                            ? 'restock-available'
                            : ''
                    }`}
                >
                    {status}
                </span>

            </div>

            {/* 신청 상품 */}
            <div className="history-product">

                {details ? (

                    <>
                        <Link
                            className="history-product-image"
                            to={detailPath}
                        >
                            {details.imageUrl && (
                                <img
                                    src={details.imageUrl}
                                    alt={details.product.name}
                                    loading="lazy"
                                />
                            )}
                        </Link>

                        <div className="history-product-info">

                            <Link to={detailPath}>
                                <h3>
                                    {details.product.name}
                                </h3>
                            </Link>

                            <p className="history-option">
                                {details.optionLabel ||
                                    '기본 상품'}
                            </p>

                        </div>
                    </>

                ) : (

                    <p className="restock-guide">
                        현재 상품 정보를 확인할 수 없습니다.
                    </p>

                )}

            </div>

            {/* 신청 상태 및 관리 버튼 */}
            <div className="history-card-footer">

                <span className="history-status">
                    알림 신청 완료
                </span>

                <div className="restock-card-actions">

                    <Button
                        variant="outline"
                        width={141}
                        disabled={disabled}
                        onClick={onRemove}
                    >
                        {removing
                            ? '취소 중...'
                            : '신청 취소'}
                    </Button>

                    <Button
                        variant="outline"
                        width={141}
                        disabled={!details}
                        onClick={() =>
                            navigate(detailPath)
                        }
                    >
                        상품 상세보기
                    </Button>

                </div>

            </div>

        </article>
    );
};
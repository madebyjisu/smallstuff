import {
    useEffect,
    useState,
    useRef,
} from 'react';

import type { FormEvent } from 'react';

import { Link } from 'react-router-dom';

import { auth } from '../../firebase/config';

import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { MemberProfile } from '../../components/MemberProfile';

import { useOrderHistoryStore } from '../../store/orderHistoryStore';
import { useRequestStore } from '../../store/requestStore';

import {
    createReview,
    updateReview,
    removeReview,
    subscribeMyReviews,
    getReviewKey,
} from '../../store/reviewService';

import type {
    OrderItem,
    OrderRecord,
} from '../../types/order';

import type {
    ReviewRecord,
} from '../../types/review';

import { productPath } from '../../router/paths';

import '../scss/MyPage.scss';
import '../scss/ReviewsPage.scss';


// 구매평 탭
type ReviewTab = 'available' | 'written';


// 구매평 작성 대상
interface ReviewTarget {
    order: OrderRecord;
    item: OrderItem;
    itemIndex: number;
    review?: ReviewRecord;
}


// 날짜 표시
const formatDate = (
    date: OrderRecord['createdAt']
) => {

    if (!date) return '날짜 확인 중';

    return new Intl.DateTimeFormat('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZone: 'Asia/Seoul',
    }).format(date.toDate());

};


// 별점 표시
const renderStars = (rating: number) => {

    return '★'.repeat(rating) +
        '☆'.repeat(5 - rating);

};


// 구매평 관리 페이지
export const ReviewsPage = () => {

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
        <ReviewContent
            key={uid}
            uid={uid}
        />
    );

};


// 구매평 관리 콘텐츠
const ReviewContent = ({
    uid,
}: {
    uid: string;
}) => {

    const [tab, setTab] =
        useState<ReviewTab>('available');

    const [reviews, setReviews] =
        useState<ReviewRecord[]>([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState('');

    const [message, setMessage] =
        useState('');

    // 작성 및 수정 대상
    const [target, setTarget] =
        useState<ReviewTarget | null>(null);

    // 삭제 대상
    const [deleteTarget, setDeleteTarget] =
        useState<ReviewRecord | null>(null);

    const [deleting, setDeleting] =
        useState(false);

    const [deleteError, setDeleteError] =
        useState('');

    const deleteLock = useRef(false);

    const orderState = useOrderHistoryStore();
    const requestState = useRequestStore();


    // 작성한 구매평 불러오기
    useEffect(() => {

        return subscribeMyReviews(

            uid,

            (data) => {

                setReviews(data);
                setLoading(false);
                setError('');

            },

            () => {

                setReviews([]);
                setLoading(false);

                setError(
                    '구매평을 불러오지 못했습니다.'
                );

            }

        );

    }, [uid]);


    // 회원별 데이터 확인
    const isCurrentUser =
        uid === auth.currentUser?.uid &&
        orderState.uid === uid &&
        requestState.uid === uid;

    const isLoading =
        loading ||
        orderState.loading ||
        requestState.loading ||
        !isCurrentUser;

    const loadError = isCurrentUser
        ? error ||
            orderState.error ||
            requestState.error
        : '';

    const ready = !isLoading && !loadError;


    // 이미 구매평을 작성한 주문 상품
    const reviewedKeys = new Set(

        reviews.map((review) =>
            getReviewKey(
                review.orderId,
                review.itemIndex
            )
        )

    );


    // 교환 및 반품 신청 상품
    const requestedKeys = new Set(

        requestState.requests.map((request) =>
            getReviewKey(
                request.orderId,
                request.itemIndex
            )
        )

    );


    // 구매평 작성 가능한 상품
    const availableReviews: ReviewTarget[] = ready

        ? orderState.orders

            .filter((order) =>
                order.mode === 'normal' &&
                order.status === 'paid'
            )

            .flatMap((order) =>

                order.items.flatMap(
                    (item, itemIndex) => {

                        const key = getReviewKey(
                            order.id,
                            itemIndex
                        );

                        if (
                            reviewedKeys.has(key) ||
                            requestedKeys.has(key)
                        ) {
                            return [];
                        }

                        return [{
                            order,
                            item,
                            itemIndex,
                        }];

                    }
                )

            )

        : [];


    // 작성한 구매평과 주문 상품 정보 연결
    const writtenReviews = ready

        ? reviews.map((review) => {

            const order = orderState.orders.find(
                (item) =>
                    item.id === review.orderId
            );

            return {

                review,
                order,

                item: order?.items[
                    review.itemIndex
                ],

            };

        })

        : [];


    // 구매평 삭제 처리
    const handleDelete = async () => {

        if (
            !deleteTarget ||
            deleteLock.current ||
            !ready ||
            auth.currentUser?.uid !== uid
        ) return;

        deleteLock.current = true;

        setDeleting(true);
        setDeleteError('');

        try {

            await removeReview(deleteTarget.id);

            setDeleteTarget(null);

            setMessage(
                '구매평이 삭제되었습니다.'
            );

        } catch {

            setDeleteError(
                '구매평을 삭제하지 못했습니다.'
            );

        } finally {

            deleteLock.current = false;
            setDeleting(false);

        }

    };


    return (
        <div className="mypage-main reviews-page">

            {/* 공통 회원 정보 */}
            <section className="mypage-profile">

                <MemberProfile />

            </section>


            <section className="reviews-content">

                <h1>구매평</h1>

                {/* 구매평 탭 */}
                <div
                    className="review-tabs"
                    role="group"
                    aria-label="구매평 구분"
                >

                    <button
                        type="button"
                        className={
                            tab === 'available'
                                ? 'active'
                                : ''
                        }
                        aria-pressed={
                            tab === 'available'
                        }
                        onClick={() =>
                            setTab('available')
                        }
                    >
                        작성 가능한 구매평
                        ({ready
                            ? availableReviews.length
                            : '-'})
                    </button>

                    <button
                        type="button"
                        className={
                            tab === 'written'
                                ? 'active'
                                : ''
                        }
                        aria-pressed={
                            tab === 'written'
                        }
                        onClick={() =>
                            setTab('written')
                        }
                    >
                        작성한 구매평
                        ({ready
                            ? writtenReviews.length
                            : '-'})
                    </button>

                </div>


                {/* 처리 결과 */}
                {message && (
                    <p
                        className="review-message"
                        role="status"
                    >
                        {message}
                    </p>
                )}


                {loadError ? (

                    <div
                        className="review-empty"
                        role="alert"
                    >
                        {loadError}
                    </div>

                ) : isLoading ? (

                    <div className="review-empty">
                        구매평을 불러오는 중입니다.
                    </div>

                ) : tab === 'available' ? (

                    // 작성 가능한 구매평
                    availableReviews.length > 0 ? (

                        <div className="review-list">

                            {availableReviews.map(
                                (entry) => (

                                    <article
                                        className="review-card"
                                        key={getReviewKey(
                                            entry.order.id,
                                            entry.itemIndex
                                        )}
                                    >

                                        <div className="review-card-date">
                                            {formatDate(
                                                entry.order.createdAt
                                            )} 주문
                                        </div>

                                        <ReviewProduct
                                            item={entry.item}
                                        />

                                        <div className="review-card-actions">

                                            <Button
                                                variant="outline"
                                                width={170}
                                                onClick={() => {

                                                    setMessage('');
                                                    setTarget(entry);

                                                }}
                                            >
                                                구매평 작성
                                            </Button>

                                        </div>

                                    </article>

                                )
                            )}

                        </div>

                    ) : (

                        <div className="review-empty">
                            작성 가능한 구매평이 없습니다.
                        </div>

                    )

                ) : writtenReviews.length > 0 ? (

                    // 작성한 구매평
                    <div className="review-list">

                        {writtenReviews.map((entry) => (

                            <article
                                className="review-card"
                                key={entry.review.id}
                            >

                                <div className="review-card-date">
                                    {formatDate(
                                        entry.review.createdAt
                                    )} 작성
                                </div>

                                {entry.item ? (

                                    <ReviewProduct
                                        item={entry.item}
                                    />

                                ) : (

                                    <Link
                                        to={productPath(
                                            entry.review.productId
                                        )}
                                    >
                                        상품 상세보기
                                    </Link>

                                )}

                                {/* 작성한 별점과 구매평 */}
                                <div className="written-review">

                                    <span
                                        className="review-stars"
                                        aria-label={
                                            `별점 ${entry.review.rating}점`
                                        }
                                    >
                                        {renderStars(
                                            entry.review.rating
                                        )}
                                    </span>

                                    <p>
                                        {entry.review.content}
                                    </p>

                                </div>

                                <div className="review-card-actions">

                                    <Button
                                        variant="outline"
                                        width={100}
                                        onClick={() => {

                                            setMessage('');
                                            setDeleteError('');

                                            setDeleteTarget(
                                                entry.review
                                            );

                                        }}
                                    >
                                        삭제
                                    </Button>

                                    <Button
                                        variant="outline"
                                        width={100}
                                        disabled={
                                            !entry.order ||
                                            !entry.item
                                        }
                                        onClick={() => {

                                            if (
                                                !entry.order ||
                                                !entry.item
                                            ) return;

                                            setMessage('');

                                            setTarget({
                                                order: entry.order,
                                                item: entry.item,
                                                itemIndex:
                                                    entry.review.itemIndex,
                                                review:
                                                    entry.review,
                                            });

                                        }}
                                    >
                                        수정
                                    </Button>

                                </div>

                            </article>

                        ))}

                    </div>

                ) : (

                    <div className="review-empty">
                        작성한 구매평이 없습니다.
                    </div>

                )}

            </section>


            {/* 구매평 작성 및 수정 */}
            {target && (

                <ReviewEditor
                    key={
                        target.review?.id ||
                        getReviewKey(
                            target.order.id,
                            target.itemIndex
                        )
                    }
                    target={target}
                    onClose={() =>
                        setTarget(null)
                    }
                    onSuccess={() => {

                        setTarget(null);
                        setTab('written');

                        setMessage(
                            '구매평이 저장되었습니다.'
                        );

                    }}
                />

            )}


            {/* 구매평 삭제 확인 */}
            <Modal
                open={!!deleteTarget}
                title="구매평 삭제"
                width={500}
                onClose={() => {

                    if (!deleteLock.current) {
                        setDeleteTarget(null);
                    }

                }}
            >

                <div className="review-delete-confirm">

                    <p>
                        작성한 구매평을 삭제하시겠습니까?
                    </p>

                    {deleteError && (
                        <p
                            className="review-error"
                            role="alert"
                        >
                            {deleteError}
                        </p>
                    )}

                    <div className="review-modal-actions">

                        <Button
                            variant="outline"
                            width="100%"
                            disabled={deleting}
                            onClick={() =>
                                setDeleteTarget(null)
                            }
                        >
                            취소
                        </Button>

                        <Button
                            width="100%"
                            disabled={deleting}
                            onClick={() =>
                                void handleDelete()
                            }
                        >
                            {deleting
                                ? '삭제 중...'
                                : '삭제'}
                        </Button>

                    </div>

                </div>

            </Modal>

        </div>
    );
};


// 구매 상품 정보
const ReviewProduct = ({
    item,
}: {
    item: OrderItem;
}) => {

    return (
        <Link
            className="review-product"
            to={
                `${productPath(item.productId)}`
                + `?variant=${encodeURIComponent(item.variantId)}`
            }
        >

            <div className="review-product-image">

                {item.imageUrl && (
                    <img
                        src={item.imageUrl}
                        alt={item.productName}
                    />
                )}

            </div>

            <div className="review-product-info">

                <h3>{item.productName}</h3>

                <p>{item.optionLabel}</p>

                <span>
                    {item.quantity}개
                </span>

            </div>

        </Link>
    );

};


// 구매평 작성 및 수정 모달
const ReviewEditor = ({
    target,
    onClose,
    onSuccess,
}: {
    target: ReviewTarget;
    onClose: () => void;
    onSuccess: () => void;
}) => {

    const [rating, setRating] =
        useState(target.review?.rating ?? 0);

    const [content, setContent] =
        useState(target.review?.content || '');

    const [saving, setSaving] =
        useState(false);

    const [error, setError] =
        useState('');

    const lock = useRef(false);


    // 구매평 저장
    const handleSubmit = async (
        e: FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();

        if (
            lock.current ||
            auth.currentUser?.uid !==
                target.order.uid
        ) return;

        lock.current = true;

        setSaving(true);
        setError('');

        try {

            if (target.review) {

                await updateReview(
                    target.review.id,
                    rating,
                    content
                );

            } else {

                await createReview({

                    orderId: target.order.id,
                    itemIndex: target.itemIndex,

                    rating,
                    content,

                });

            }

            onSuccess();

        } catch (err) {

            console.error(err);

            setError(
                '구매평을 저장하지 못했습니다. 작성 내용과 구매 상태를 확인해 주세요.'
            );

        } finally {

            lock.current = false;
            setSaving(false);

        }

    };


    return (
        <Modal
            open
            title={
                target.review
                    ? '구매평 수정'
                    : '구매평 작성'
            }
            width={500}
            onClose={() => {

                if (!lock.current) onClose();

            }}
        >

            <form
                className="review-editor"
                onSubmit={handleSubmit}
            >

                <ReviewProduct item={target.item} />

                {/* 별점 입력 */}
                <div className="review-rating">

                    <p>
                        상품은 만족스러우셨나요?
                    </p>

                    <div
                        className="rating-buttons"
                        role="group"
                        aria-label="별점 선택"
                    >

                        {[1, 2, 3, 4, 5].map(
                            (score) => (

                                <button
                                    key={score}
                                    type="button"
                                    className={
                                        score <= rating
                                            ? 'active'
                                            : ''
                                    }
                                    aria-label={`${score}점`}
                                    aria-pressed={
                                        rating === score
                                    }
                                    disabled={saving}
                                    onClick={() =>
                                        setRating(score)
                                    }
                                >
                                    {score <= rating
                                        ? '★'
                                        : '☆'}
                                </button>

                            )
                        )}

                    </div>

                    <span>
                        {rating > 0
                            ? `${rating}점 / 5점`
                            : '별점을 선택해 주세요.'}
                    </span>

                </div>


                {/* 구매평 입력 */}
                <div className="review-text-field">

                    <label htmlFor="review-content">
                        구매평
                    </label>

                    <textarea
                        id="review-content"
                        value={content}
                        maxLength={1000}
                        disabled={saving}
                        placeholder="상품에 대한 솔직한 구매평을 남겨 주세요."
                        onChange={(e) =>
                            setContent(e.target.value)
                        }
                    />

                    <span>
                        {content.length} / 1000자
                    </span>

                    <p className="review-message">
                        구매평은 공개됩니다.
                        개인정보는 작성하지 마세요.
                    </p>

                </div>

                {error && (
                    <p
                        className="review-error"
                        role="alert"
                    >
                        {error}
                    </p>
                )}

                <div className="review-modal-actions">

                    <Button
                        variant="outline"
                        width="100%"
                        disabled={saving}
                        onClick={onClose}
                    >
                        취소
                    </Button>

                    <Button
                        type="submit"
                        width="100%"
                        disabled={
                            saving ||
                            rating === 0 ||
                            !content.trim()
                        }
                    >
                        {saving
                            ? '저장 중...'
                            : '저장'}
                    </Button>

                </div>

            </form>

        </Modal>
    );
};
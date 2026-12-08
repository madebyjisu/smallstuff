import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { subscribeProductReviews } from '../store/reviewService';
import type { PublicReview } from '../types/review';
import { paths } from '../router/paths';
import sampleData from '../data/sampleReviews.json';
import '../pages/scss/ReviewsPage.scss';

interface ProductReviewsProps {
    productId: string;
}

interface SampleReview {
    id: string;
    productId: string;
    optionLabel: string;
    rating: number;
    content: string;
}

type ReviewTab = 'member' | 'sample';

const samples: SampleReview[] = sampleData;

const formatReviewDate = (date: PublicReview['createdAt']) =>
    date ? new Intl.DateTimeFormat('ko-KR', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        timeZone: 'Asia/Seoul',
    }).format(date.toDate()) : '등록 중';

const ReviewStars = ({ rating }: { rating: number }) => {
    const score = Math.max(0, Math.min(5, Math.round(rating)));
    return (
        <span className="review-stars" aria-label={`별점 ${rating.toFixed(1)}점`}>
            {'★'.repeat(score)}{'☆'.repeat(5 - score)}
        </span>
    );
};

export const ProductReviews = ({ productId }: ProductReviewsProps) => {
    const [reviews, setReviews] = useState<PublicReview[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [tab, setTab] = useState<ReviewTab | null>(null);

    // 실제 사이트 회원 구매평은 기존 Firebase 구독을 유지
    useEffect(() => {
        setReviews([]);
        setLoading(true);
        setError('');
        setTab(null);

        return subscribeProductReviews(
            productId,
            (data) => {
                setReviews(data);
                setLoading(false);
                setError('');
            },
            () => {
                setReviews([]);
                setLoading(false);
                setError('구매평을 불러오지 못했습니다.');
            }
        );
    }, [productId]);

    // 예시 데이터는 현재 상품 ID 기준으로만 조회
    const sampleReviews = samples.filter((item) => item.productId === productId);
    const activeTab = tab ?? (
        !loading && !error && reviews.length === 0 && sampleReviews.length > 0
            ? 'sample' : 'member'
    );
    const isSample = activeTab === 'sample';
    const visibleReviews: (PublicReview | SampleReview)[] = isSample ? sampleReviews : reviews;
    const count = visibleReviews.length;
    const average = count ? visibleReviews.reduce((sum, item) => sum + item.rating, 0) / count : 0;
    const ratingCounts = [5, 4, 3, 2, 1].map((score) => ({
        score,
        count: visibleReviews.filter((item) => item.rating === score).length,
    }));

    return (
        <div className="product-reviews">
            <div className="product-review-toolbar">
                <p>사이트 구매평 {loading || error ? '—' : `${reviews.length}개`}</p>
                <Link className="review-write-link" to={paths.reviews}>구매평 작성</Link>
            </div>

            {sampleReviews.length > 0 && (
                <div className="product-review-tabs" role="group" aria-label="구매평 유형">
                    <button type="button" className={activeTab === 'member' ? 'active' : ''}
                        aria-pressed={activeTab === 'member'} onClick={() => setTab('member')}>
                        사이트 구매평 ({loading || error ? '—' : reviews.length})
                    </button>
                    <button type="button" className={isSample ? 'active' : ''}
                        aria-pressed={isSample} onClick={() => setTab('sample')}>
                        예시 구매평 ({sampleReviews.length})
                    </button>
                </div>
            )}

            {isSample && (
                <p className="sample-review-notice">
                    아래 구매평과 별점은 화면 구현을 위한 가상의 예시이며 실제 고객 후기가 아닙니다.
                </p>
            )}
            {!isSample && loading ? (
                <div className="review-empty" role="status">구매평을 불러오는 중입니다.</div>
            ) : !isSample && error ? (
                <div className="review-empty" role="alert">{error}</div>
            ) : count === 0 ? (
                <div className="review-empty"><p>아직 작성된 구매평이 없습니다.</p></div>
            ) : (
                <>
                    <div className="product-review-summary">
                        <div className="review-average">
                            <span>{isSample ? '예시 별점' : '상품 만족도'}</span>
                            <strong>{average.toFixed(1)}<small> / 5</small></strong>
                            <ReviewStars rating={average} />
                            <p>총 {count}개의 {isSample ? '예시 구매평' : '사이트 구매평'}</p>
                        </div>
                        <div className="review-rating-chart">
                            {ratingCounts.map((item) => (
                                <div className="rating-chart-row" key={item.score}>
                                    <span>{item.score}점</span>
                                    <div className="rating-chart-track">
                                        <div className="rating-chart-fill" style={{ width: `${item.count / count * 100}%` }} />
                                    </div>
                                    <span>{item.count}개</span>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="public-review-list">
                        {visibleReviews.map((review) => (
                            <article className="public-review" key={review.id}>
                                <div className="public-review-header">
                                    <div>
                                        <ReviewStars rating={review.rating} />
                                        <p>{isSample ? '예시 구매평' : '사이트 회원'}</p>
                                    </div>
                                    {!isSample && 'createdAt' in review && <span>{formatReviewDate(review.createdAt)}</span>}
                                </div>
                                <p className="public-review-option">{review.optionLabel}</p>
                                <p className="public-review-content">{review.content}</p>
                            </article>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
};

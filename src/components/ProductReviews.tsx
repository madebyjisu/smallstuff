import { useEffect, useState } from 'react';

import { Link } from 'react-router-dom';

import { subscribeProductReviews } from '../store/reviewService';

import type { PublicReview } from '../types/review';

import { paths } from '../router/paths';

import '../pages/scss/ReviewsPage.scss';


interface ProductReviewsProps {
    productId: string;
}


export const ProductReviews = ({
    productId,
}: ProductReviewsProps) => {

    const [reviews, setReviews] =
        useState<PublicReview[]>([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState('');


    // 현재 상품의 구매평 가져오기
    useEffect(() => {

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

                setError(
                    '구매평을 불러오지 못했습니다.'
                );

            }

        );

    }, [productId]);


    // 평균 별점
    const average = reviews.length > 0

        ? reviews.reduce(
            (total, item) =>
                total + item.rating,
            0
        ) / reviews.length

        : 0;


    // 별점별 구매평 수
    const ratingCounts = [5, 4, 3, 2, 1].map(
        (score) => ({

            score,

            count: reviews.filter(
                (item) => item.rating === score
            ).length,

        })
    );


    return (
        <div className="product-reviews">

            {/* 구매평 관리 이동 */}
            <div className="product-review-toolbar">

                <p>
                    전체 구매평 {reviews.length}개
                </p>

                <Link
                    className="review-write-link"
                    to={paths.reviews}
                >
                    구매평 작성
                </Link>

            </div>


            {loading ? (

                <div className="review-empty">
                    구매평을 불러오는 중입니다.
                </div>

            ) : error ? (

                <div
                    className="review-empty"
                    role="alert"
                >
                    {error}
                </div>

            ) : reviews.length === 0 ? (

                <div className="review-empty">

                    <p>
                        아직 작성된 구매평이 없습니다.
                    </p>

                </div>

            ) : (

                <>

                    {/* 평균 별점 및 통계 */}
                    <div className="product-review-summary">

                        <div className="review-average">

                            <span>상품 만족도</span>

                            <strong>
                                {average.toFixed(1)}
                                <small> / 5</small>
                            </strong>

                            <div
                                className="review-stars"
                                aria-label={
                                    `평균 별점 ${average.toFixed(1)}점`
                                }
                            >
                                {'★'.repeat(
                                    Math.round(average)
                                )}

                                {'☆'.repeat(
                                    5 - Math.round(average)
                                )}
                            </div>

                            <p>
                                총 {reviews.length}개의 구매평
                            </p>

                        </div>


                        {/* 별점별 비율 */}
                        <div className="review-rating-chart">

                            {ratingCounts.map((item) => (

                                <div
                                    className="rating-chart-row"
                                    key={item.score}
                                >

                                    <span>
                                        {item.score}점
                                    </span>

                                    <div className="rating-chart-track">

                                        <div
                                            className="rating-chart-fill"
                                            style={{
                                                width: `${
                                                    item.count /
                                                    reviews.length *
                                                    100
                                                }%`,
                                            }}
                                        />

                                    </div>

                                    <span>
                                        {item.count}개
                                    </span>

                                </div>

                            ))}

                        </div>

                    </div>


                    {/* 공개 구매평 목록 */}
                    <div className="public-review-list">

                        {reviews.map((review) => (

                            <article
                                className="public-review"
                                key={review.id}
                            >

                                <div className="public-review-header">

                                    <div>

                                        <span
                                            className="review-stars"
                                            aria-label={
                                                `별점 ${review.rating}점`
                                            }
                                        >
                                            {'★'.repeat(review.rating)}
                                            {'☆'.repeat(5 - review.rating)}
                                        </span>

                                        <p>구매 회원</p>

                                    </div>

                                    <span>

                                        {review.createdAt

                                            ? new Intl.DateTimeFormat(
                                                'ko-KR',
                                                {
                                                    year: 'numeric',
                                                    month: '2-digit',
                                                    day: '2-digit',
                                                    timeZone: 'Asia/Seoul',
                                                }
                                            ).format(
                                                review.createdAt.toDate()
                                            )

                                            : '등록 중'}

                                    </span>

                                </div>

                                <p className="public-review-option">
                                    {review.optionLabel}
                                </p>

                                <p className="public-review-content">
                                    {review.content}
                                </p>

                            </article>

                        ))}

                    </div>

                </>

            )}

        </div>
    );
};
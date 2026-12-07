import { useEffect, useState } from 'react';
import {
    Link,
    useSearchParams,
    useNavigate,
} from 'react-router-dom';

import {
    collection,
    query,
    orderBy,
    limit,
    onSnapshot,
} from 'firebase/firestore';

import { db } from '../../firebase/config';

import { Button } from '../../components/Button';
import { Input } from '../../components/Input';

import { ICONS } from '../../constants/icons';

import { notices } from '../../data/notices';
import productData from '../../data/products.json';

import type { Product } from '../../types/product';
import type { PublicReview } from '../../types/review';
import type { Notice } from '../../data/notices';

import { paths, productPath } from '../../router/paths';

import '../scss/BoardPage.scss';


const products = productData as Product[];

const ambassadorUrl =
    'https://smallstuff.imweb.me/Ambassador';


// 공지사항 상세 이동 경로
const noticePath = (id: string) =>
    `${paths.board}?notice=${encodeURIComponent(id)}`;


// Board 페이지
export const BoardPage = () => {

    const [searchParams] = useSearchParams();

    const isReview =
        searchParams.get('tab') === 'review';

    const noticeId =
        searchParams.get('notice');

    const selectedNotice = notices.find(
        (item) => item.id === noticeId
    );

    const pageTitle = isReview
        ? 'Review'
        : 'Notice';

    return (
        <div className="board-page">

            <div className="board-inner">

                {/* 브레드크럼 */}
                <nav
                    className="board-breadcrumb"
                    aria-label="현재 페이지 경로"
                >

                    <Link to={paths.home}>
                        Home
                    </Link>

                    <img
                        src={ICONS.chevronRight}
                        alt=""
                    />

                    <Link to={paths.board}>
                        Board
                    </Link>

                    <img
                        src={ICONS.chevronRight}
                        alt=""
                    />

                    <span>{pageTitle}</span>

                </nav>


                {/* 페이지 제목 */}
                <div className="board-title">
                    <h1>{pageTitle}</h1>
                </div>


                {/* Board 하위 메뉴 */}
                <nav
                    className="board-tabs"
                    aria-label="게시판 메뉴"
                >

                    <Link
                        to={paths.board}
                        className={!isReview ? 'active' : ''}
                    >
                        Notice
                    </Link>

                    <a
                        href={ambassadorUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Ambassador
                    </a>

                    <Link
                        to={`${paths.board}?tab=review`}
                        className={isReview ? 'active' : ''}
                    >
                        Review
                    </Link>

                </nav>


                {/* 게시판 콘텐츠 */}
                {isReview ? (

                    <ReviewBoard />

                ) : selectedNotice ? (

                    <NoticeDetail
                        notice={selectedNotice}
                    />

                ) : (

                    <NoticeList />

                )}

            </div>

        </div>
    );
};


// ========================================
// 공지사항 목록
// ========================================

const NoticeList = () => {

    const [keyword, setKeyword] = useState('');
    const [search, setSearch] = useState('');

    // 공지사항 제목 검색
    const filteredNotices = notices.filter(
        (item) =>
            item.title.toLowerCase().includes(
                search.toLowerCase()
            )
    );

    return (
        <section className="board-notice-list">

            <div className="board-list-count">
                전체 {filteredNotices.length}건
            </div>

            {/* 공지사항 테이블 */}
            <table className="board-table">

                <thead>
                    <tr>
                        <th scope="col">번호</th>
                        <th scope="col">제목</th>
                        <th scope="col">작성자</th>
                        <th scope="col">작성일</th>
                    </tr>
                </thead>

                <tbody>

                    {filteredNotices.map((item) => (

                        <tr key={item.id}>

                            <td>

                                {item.pinned ? (

                                    <span className="notice-label">
                                        공지
                                    </span>

                                ) : (

                                    notices.length -
                                    notices.indexOf(item)

                                )}

                            </td>

                            <td>
                                <Link to={noticePath(item.id)}>
                                    {item.title}
                                </Link>
                            </td>

                            <td>SMALLSTUFF</td>

                            <td>
                                {item.date.replace(/-/g, '.')}
                            </td>

                        </tr>

                    ))}

                    {filteredNotices.length === 0 && (
                        <tr>
                            <td
                                colSpan={4}
                                className="board-empty"
                            >
                                검색 결과가 없습니다.
                            </td>
                        </tr>
                    )}

                </tbody>

            </table>


            {/* 공지사항 검색 */}
            <form
                className="board-search"
                onSubmit={(e) => {
                    e.preventDefault();
                    setSearch(keyword.trim());
                }}
            >

                <Input
                    value={keyword}
                    placeholder="공지사항 검색"
                    onChange={(e) =>
                        setKeyword(e.target.value)
                    }
                />

                <Button
                    type="submit"
                    width={100}
                    variant="outline"
                >
                    검색
                </Button>

            </form>


            <div className="board-inquiry-link">

                <Link to={paths.inquiries}>
                    다른 문의사항이 있으신가요? 1:1 문의
                </Link>

            </div>

        </section>
    );
};


// ========================================
// 공지사항 상세
// ========================================

const NoticeDetail = ({
    notice,
}: {
    notice: Notice;
}) => {

    const navigate = useNavigate();

    const index = notices.findIndex(
        (item) => item.id === notice.id
    );

    const prevNotice = notices[index - 1];
    const nextNotice = notices[index + 1];

    return (
        <article className="board-notice-detail">

            {/* 공지사항 제목 */}
            <header className="notice-detail-header">

                <h2>{notice.title}</h2>

                <div className="notice-detail-meta">
                    <span>SMALLSTUFF</span>
                    <span>{notice.date}</span>
                </div>

            </header>


            {/* 공지사항 본문 */}
            <div className="notice-detail-content">

                {notice.sections.map((section, index) => (

                    <section
                        key={index}
                        className="notice-section"
                    >

                        {section.title && (
                            <h3>{section.title}</h3>
                        )}

                        {section.lines.map((line, i) => (
                            <p key={i}>{line}</p>
                        ))}

                    </section>

                ))}

                {notice.sections.length === 0 && (
                    <p>
                        자세한 공지 내용은 공식몰에서
                        확인하실 수 있습니다.
                    </p>
                )}

                <a
                    className="notice-source"
                    href={notice.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    공식 공지사항 확인하기
                </a>

            </div>


            {/* 이전글 및 다음글 */}
            <div className="notice-navigation">

                {prevNotice && (
                    <Link to={noticePath(prevNotice.id)}>

                        <img
                            src={ICONS.chevronLeft}
                            alt=""
                        />

                        <span>이전글</span>

                        <p>{prevNotice.title}</p>

                    </Link>
                )}

                {nextNotice && (
                    <Link to={noticePath(nextNotice.id)}>

                        <img
                            src={ICONS.chevronRight}
                            alt=""
                        />

                        <span>다음글</span>

                        <p>{nextNotice.title}</p>

                    </Link>
                )}

            </div>


            <div className="board-actions">

                <Button
                    variant="outline"
                    width={170}
                    onClick={() => navigate(paths.board)}
                >
                    목록보기
                </Button>

            </div>

        </article>
    );
};


// ========================================
// 전체 공개 구매평
// ========================================

const ReviewBoard = () => {

    const [reviews, setReviews] =
        useState<PublicReview[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [visibleCount, setVisibleCount] =
        useState(12);


    // 전체 상품 공개 구매평 조회
    useEffect(() => {

        const reviewQuery = query(
            collection(db, 'productReviews'),
            orderBy('createdAt', 'desc'),
            limit(50)
        );

        return onSnapshot(

            reviewQuery,

            (snapshot) => {

                const data = snapshot.docs.map(
                    (item) => ({
                        ...item.data(),
                        id: item.id,
                    }) as PublicReview
                );

                setReviews(data);
                setLoading(false);
                setError('');

            },

            (err) => {
                console.error(err);

                setReviews([]);
                setLoading(false);
                setError('구매평을 불러오지 못했습니다.');
            }

        );

    }, []);


    return (
        <section className="board-reviews">

            <div className="board-review-header">

                <p>최근 구매평 {reviews.length}개</p>

                <Link to={paths.reviews}>
                    구매평 작성
                </Link>

            </div>


            {loading ? (

                <div className="board-empty" role="status">
                    구매평을 불러오는 중입니다.
                </div>

            ) : error ? (

                <div className="board-empty" role="alert">
                    {error}
                </div>

            ) : reviews.length === 0 ? (

                <div className="board-empty">
                    아직 등록된 구매평이 없습니다.
                </div>

            ) : (

                <div className="board-review-list">

                    {reviews
                        .slice(0, visibleCount)
                        .map((review) => {

                            const product = products.find(
                                (item) =>
                                    item.id === review.productId
                            );

                            const variant =
                                product?.variants.find(
                                    (item) =>
                                        item.id ===
                                        product.defaultVariantId
                                ) || product?.variants[0];

                            const image =
                                variant?.images.representative;

                            const imageUrl =
                                image?.localPath ||
                                image?.sourceUrl;

                            const rating = Math.min(
                                5,
                                Math.max(
                                    0,
                                    Math.round(review.rating)
                                )
                            );

                            return (
                                <article
                                    className="board-review-card"
                                    key={review.id}
                                >

                                    {/* 구매평 상품 */}
                                    {product && (
                                        <Link
                                            className="board-review-product"
                                            to={productPath(product.id)}
                                        >

                                            <div className="board-review-image">

                                                {imageUrl && (
                                                    <img
                                                        src={imageUrl}
                                                        alt={product.name}
                                                        loading="lazy"
                                                    />
                                                )}

                                            </div>

                                            <div className="board-review-product-info">

                                                <h3>
                                                    {product.name}
                                                </h3>

                                                <p>
                                                    {review.optionLabel}
                                                </p>

                                            </div>

                                        </Link>
                                    )}


                                    {/* 구매평 내용 */}
                                    <div className="board-review-content">

                                        <div className="board-review-meta">

                                            <span
                                                className="board-review-stars"
                                                aria-label={`${rating}점`}
                                            >
                                                {'★'.repeat(rating)}
                                                {'☆'.repeat(5 - rating)}
                                            </span>

                                            <span>구매 회원</span>

                                            <span>
                                                {review.createdAt
                                                    ?.toDate()
                                                    .toLocaleDateString(
                                                        'ko-KR'
                                                    )}
                                            </span>

                                        </div>

                                        <p>{review.content}</p>

                                    </div>

                                </article>
                            );

                        })}

                </div>

            )}


            {/* 구매평 더 보기 */}
            {visibleCount < reviews.length && (
                <div className="board-actions">

                    <Button
                        variant="outline"
                        width={248}
                        onClick={() =>
                            setVisibleCount((prev) => prev + 12)
                        }
                    >
                        더 보기 +
                    </Button>

                </div>
            )}

        </section>
    );
};
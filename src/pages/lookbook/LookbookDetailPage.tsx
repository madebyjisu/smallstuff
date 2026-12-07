import { useState } from 'react';

import { Link, useParams, useNavigate, } from 'react-router-dom';

import { Button } from '../../components/Button';

import { lookbooks, getLookbookProducts, getOtherLookbooks, } from '../../data/lookbooks';

import type { Lookbook } from '../../data/lookbooks';

import { paths, productPath, lookbookPath, } from '../../router/paths';

import { ICONS } from '../../constants/icons';

import NotFoundPage from '../system/NotFoundPage';

import '../scss/LookbookPage.scss';


// 룩북 상세 페이지
export const LookbookDetailPage = () => {

    const { lookbookId } = useParams();

    const lookbook = lookbooks.find(
        (item) => item.id === lookbookId
    );

    if (!lookbook) return <NotFoundPage />;

    return (
        <LookbookDetailContent
            key={lookbook.id}
            lookbook={lookbook}
        />
    );

};


// 룩북 상세 콘텐츠
const LookbookDetailContent = ({
    lookbook,
}: {
    lookbook: Lookbook;
}) => {

    const navigate = useNavigate();

    // 현재 선택된 상품 및 룩북 이미지
    const [activeProductIndex, setActiveProductIndex] =
        useState(0);

    const [activeImageIndex, setActiveImageIndex] =
        useState(0);

    // 관련 상품
    const relatedProducts =
        getLookbookProducts(lookbook);

    const activeProduct =
        relatedProducts[activeProductIndex];

    // 이전 상품 보기
    const handlePrevProduct = () => {

        setActiveProductIndex((prev) =>
            (prev - 1 + relatedProducts.length) %
            relatedProducts.length
        );

    };

    // 다음 상품 보기
    const handleNextProduct = () => {

        setActiveProductIndex((prev) =>
            (prev + 1) % relatedProducts.length
        );

    };

    // 메인 룩북 이미지
    const activeImage =
        lookbook.images[activeImageIndex] ||
        lookbook.cover;

    // 다른 룩북
    const otherLookbooks =
        getOtherLookbooks(lookbook.id);


    // 상품 상세 페이지 이동
    const handleProductDetail = () => {

        if (!activeProduct) return;

        navigate(
            `${productPath(activeProduct.product.id)}?variant=${encodeURIComponent(activeProduct.variant.id)
            }`
        );

    };


    return (
        <div className="lookbook-page lookbook-detail">

            <div className="lookbook-detail-inner">

                {/* 목록 돌아가기 */}
                <Link
                    to={paths.lookbook}
                    className="lookbook-back"
                >
                    ‹ Lookbook
                </Link>


                {/* 제목 및 설명 */}
                <div className="lookbook-detail-title">

                    <h1>{lookbook.title}</h1>

                    {lookbook.subtitle && (
                        <p>{lookbook.subtitle}</p>
                    )}

                    {relatedProducts.length > 0 && (
                        <span>
                            사진을 보며 관련 상품 정보를 확인해 보세요.
                        </span>
                    )}

                </div>


                {/* 피그마 공간 룩북 레이아웃 */}
                <section
                    className={`lookbook-feature ${relatedProducts.length === 0
                        ? 'lookbook-feature--single'
                        : ''
                        }`}
                >

                    {/* 메인 룩북 이미지 */}
                    <div className="lookbook-main">

                        <div className="lookbook-main-image">

                            {activeImage ? (

                                <img
                                    src={activeImage}
                                    alt={lookbook.title}
                                />

                            ) : (

                                <span className="lookbook-empty-image">
                                    룩북 이미지 준비 중
                                </span>

                            )}

                        </div>


                        {/* 룩북 이미지 페이지네이션 */}
                        {lookbook.images.length > 1 && (

                            <div className="lookbook-thumbnails">

                                {lookbook.images.map(
                                    (image, index) => (

                                        <button
                                            type="button"
                                            key={image}
                                            className={
                                                activeImageIndex === index
                                                    ? 'active'
                                                    : ''
                                            }
                                            aria-label={
                                                `${index + 1}번째 룩북 이미지`
                                            }
                                            aria-pressed={
                                                activeImageIndex === index
                                            }
                                            onClick={() =>
                                                setActiveImageIndex(index)
                                            }
                                        >

                                            <img
                                                src={image}
                                                alt=""
                                                loading="lazy"
                                            />

                                        </button>

                                    )
                                )}

                            </div>

                        )}

                    </div>


                    {/* 우측 상품 정보 패널 */}
                    {activeProduct && (

                        <aside className="lookbook-product-panel">

                            <h2>관련 상품</h2>

                            {/* 상품 대표 이미지 및 착용 이미지 */}
                            <div
                                className={`lookbook-product-images ${activeProduct.images.length < 2
                                    ? 'single-image'
                                    : ''
                                    }`}
                            >

                                {activeProduct.images.length > 0 ? (

                                    activeProduct.images
                                        .slice(0, 2)
                                        .map((image) => (

                                            <button
                                                type="button"
                                                className="lookbook-product-image"
                                                key={image}
                                                onClick={handleProductDetail}
                                                aria-label="상품 상세 보기"
                                            >

                                                <img
                                                    src={image}
                                                    alt={activeProduct.variant.sourceName}
                                                />

                                            </button>

                                        ))

                                ) : (

                                    <div className="lookbook-product-empty">
                                        상품 이미지 준비 중
                                    </div>

                                )}

                            </div>


                            {/* 상품 정보 */}
                            <div
                                className="lookbook-product-info"
                                aria-live="polite"
                            >

                                <h3>
                                    {activeProduct.product.name}
                                </h3>

                                {activeProduct.variant.color && (
                                    <p>
                                        {activeProduct.variant.color}
                                    </p>
                                )}

                            </div>


                            <Button
                                width="100%"
                                onClick={handleProductDetail}
                            >
                                제품 상세 보기
                            </Button>


                            {/* 관련 상품 페이지네이션 */}
                            {relatedProducts.length > 1 && (

                                <div className="lookbook-product-navigation">

                                    {/* 이전 상품 */}
                                    <button
                                        type="button"
                                        className="lookbook-arrow"
                                        aria-label="이전 상품 보기"
                                        onClick={handlePrevProduct}
                                    >
                                        <img
                                            src={ICONS.chevronLeft}
                                            alt=""
                                        />
                                    </button>


                                    {/* 페이지네이션 */}
                                    <div className="lookbook-pagination">

                                        {relatedProducts.map(
                                            (item, index) => (

                                                <button
                                                    type="button"
                                                    key={item.variant.id}
                                                    className={
                                                        activeProductIndex === index
                                                            ? 'active'
                                                            : ''
                                                    }
                                                    aria-label={
                                                        item.variant.sourceName
                                                    }
                                                    aria-pressed={
                                                        activeProductIndex === index
                                                    }
                                                    onClick={() =>
                                                        setActiveProductIndex(index)
                                                    }
                                                />

                                            )
                                        )}

                                    </div>


                                    {/* 다음 상품 */}
                                    <button
                                        type="button"
                                        className="lookbook-arrow"
                                        aria-label="다음 상품 보기"
                                        onClick={handleNextProduct}
                                    >
                                        <img
                                            src={ICONS.chevronRight}
                                            alt=""
                                        />
                                    </button>

                                </div>

                            )}

                        </aside>

                    )}

                </section>


                {/* 공식 룩북 원본 링크 */}
                <div className="lookbook-source">

                    <a
                        href={
                            lookbook.sourceUrl ||
                            'https://smallstuff.kr/Lookbook'
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        공식 룩북 보기
                    </a>

                </div>


                {/* 다른 룩북 */}
                <section className="lookbook-other">

                    <h2>다른 룩북도 둘러보기</h2>

                    <div className="lookbook-other-list">

                        {otherLookbooks.map((item) => (

                            <Link
                                key={item.id}
                                to={lookbookPath(item.id)}
                                className="lookbook-other-card"
                            >

                                <div className="lookbook-other-image">

                                    {item.cover ? (

                                        <img
                                            src={item.cover}
                                            alt={item.title}
                                            loading="lazy"
                                        />

                                    ) : (

                                        <span className="lookbook-empty-image">
                                            이미지 준비 중
                                        </span>

                                    )}

                                </div>

                                <h3>{item.title}</h3>

                            </Link>

                        ))}

                    </div>

                </section>


                {/* 목록 보기 */}
                <div className="lookbook-actions">

                    <Button
                        variant="outline"
                        width={170}
                        onClick={() =>
                            navigate(paths.lookbook)
                        }
                    >
                        목록보기
                    </Button>

                </div>

            </div>

        </div>
    );

};
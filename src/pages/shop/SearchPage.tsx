import { useState, useMemo } from 'react';

import type { FormEvent } from 'react';

import {
    Link,
    useSearchParams,
} from 'react-router-dom';

import { Input } from '../../components/Input';
import { Select } from '../../components/Select';
import { Button } from '../../components/Button';
import { ProductCard } from '../../components/ProductCard';
import { SectionTitle } from '../../components/SectionTitle';

import { ICONS } from '../../constants/icons';

import { paths } from '../../router/paths';

import {
    searchProducts,
} from '../../utils/searchUtils';

import '../scss/SearchPage.scss';


// 추천 검색어
const suggestedKeywords = [
    '계단',
    '의류',
    '가방',
    '침대',
    '장난감',
];


// 상품 정렬 옵션
const sortOptions = [
    { value: 'default', label: '관련도순' },
    { value: 'price-low', label: '낮은 가격순' },
    { value: 'price-high', label: '높은 가격순' },
    { value: 'name', label: '상품명순' },
];


// 검색 페이지
export const SearchPage = () => {

    const [params, setParams] =
        useSearchParams();

    // URL에 저장된 검색어
    const keyword = params.get('q')?.trim() || '';

    // 검색 실행
    const handleSearch = (value: string) => {

        const cleanKeyword = value.trim();

        if (!cleanKeyword) {
            setParams({});
            return;
        }

        setParams({
            q: cleanKeyword,
        });

    };

    return (
        <SearchContent
            key={keyword}
            keyword={keyword}
            onSearch={handleSearch}
        />
    );

};


interface SearchContentProps {
    keyword: string;
    onSearch: (value: string) => void;
}


// 검색 화면 콘텐츠
const SearchContent = ({
    keyword,
    onSearch,
}: SearchContentProps) => {

    // 검색창 입력값
    const [value, setValue] =
        useState(keyword);

    // 정렬 상태
    const [sort, setSort] =
        useState('default');


    // 검색 결과 불러오기
    const results = useMemo(
        () => searchProducts(keyword),
        [keyword]
    );


    // 검색 결과 정렬
    const sortedProducts = useMemo(() => {

        return [...results].sort((a, b) => {

            const priceA =
                a.variant.displayPrice;

            const priceB =
                b.variant.displayPrice;

            if (
                sort === 'price-low' ||
                sort === 'price-high'
            ) {

                // 가격이 없는 상품은 마지막에 배치
                if (priceA == null) {
                    return priceB == null ? 0 : 1;
                }

                if (priceB == null) return -1;

                return sort === 'price-low'
                    ? priceA - priceB
                    : priceB - priceA;

            }

            if (sort === 'name') {

                return a.product.name.localeCompare(
                    b.product.name
                );

            }

            return b.score - a.score;

        });

    }, [results, sort]);


    // 검색 버튼 및 엔터 입력
    const handleSubmit = (
        e: FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();

        setValue(value.trim());

        onSearch(value);

    };


    // 검색어 초기화
    const handleClear = () => {

        setValue('');

        onSearch('');

    };


    return (
        <div className="search-page inner">

            {/* 페이지 경로 */}
            <nav
                className="search-breadcrumb"
                aria-label="현재 페이지"
            >

                <Link to={paths.home}>
                    Home
                </Link>

                <span>/</span>

                <span>Search</span>

            </nav>


            {/* 검색창 영역 */}
            <section className="search-heading">

                <SectionTitle
                    title="Search"
                    align="center"
                    size="large"
                />

                <div className="search-controls">

                    <form
                        className="search-form"
                        role="search"
                        onSubmit={handleSubmit}
                    >

                        <Input
                            id="product-search"
                            type="text"
                            placeholder="검색어를 입력해 주세요."
                            value={value}
                            onChange={(e) =>
                                setValue(e.target.value)
                            }
                        />

                        {/* 검색어 지우기 */}
                        {value && (

                            <button
                                type="button"
                                className="search-clear"
                                aria-label="검색어 지우기"
                                onClick={handleClear}
                            >

                                <img
                                    src={ICONS.closeCircle}
                                    alt=""
                                />

                            </button>

                        )}

                        {/* 검색 실행 버튼 */}
                        <button
                            type="submit"
                            className="search-submit"
                            aria-label="상품 검색"
                        >

                            <img
                                src={ICONS.search}
                                alt=""
                            />

                        </button>

                    </form>


                    {/* 추천 검색어 */}
                    <div className="suggested-keywords">

                        <span>추천 검색어</span>

                        <div className="keyword-list">

                            {suggestedKeywords.map(
                                (word) => (

                                    <Button
                                        key={word}
                                        variant="outline"
                                        size="small"
                                        onClick={() => {

                                            setValue(word);

                                            onSearch(word);

                                        }}
                                    >
                                        {word}
                                    </Button>

                                )
                            )}

                        </div>

                    </div>

                </div>

            </section>


            {/* 검색 결과 */}
            <section className="search-content">

                {!keyword ? (

                    // 검색 전 상태
                    <div className="search-empty">

                        <img
                            src={ICONS.search}
                            alt=""
                        />

                        <p>
                            찾으시는 상품의 이름을
                            입력해 주세요.
                        </p>

                    </div>

                ) : (

                    <>

                        {/* 검색 결과 개수 및 정렬 */}
                        <div className="search-toolbar">

                            <p
                                className="search-count"
                                role="status"
                            >

                                <strong>
                                    ‘{keyword}’
                                </strong>

                                {' 검색 결과 '}

                                <strong>
                                    {sortedProducts.length}
                                </strong>

                                개

                            </p>

                            <Select
                                options={sortOptions}
                                value={sort}
                                width={170}
                                onChange={(e) =>
                                    setSort(e.target.value)
                                }
                            />

                        </div>


                        {/* 상품 카드 */}
                        {sortedProducts.length > 0 ? (

                            <div className="search-grid">

                                {sortedProducts.map(
                                    (item) => (

                                        <ProductCard
                                            key={item.product.id}
                                            product={item.product}
                                            variantId={item.variant.id}
                                            variant="list"
                                        />

                                    )
                                )}

                            </div>

                        ) : (

                            // 검색 결과가 없는 경우
                            <div className="search-empty">

                                <img
                                    src={ICONS.search}
                                    alt=""
                                />

                                <h2>
                                    검색 결과가 없습니다.
                                </h2>

                                <p>
                                    검색어를 확인하거나
                                    다른 검색어로 검색해 주세요.
                                </p>

                                <Link
                                    className="search-shop-link"
                                    to={paths.shop}
                                >
                                    전체 상품 보기
                                </Link>

                            </div>

                        )}

                    </>

                )}

            </section>

        </div>
    );
};
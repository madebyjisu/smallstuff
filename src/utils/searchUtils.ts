import type {
    Product,
    ProductVariant,
} from '../types/product';

import productData from '../data/products.json';
import categories from '../data/categories.json';

const products = productData as Product[];


// 카테고리별 한글 검색어
const categoryKeywords: Record<string, string[]> = {

    home: ['홈', '가구', '리빙'],

    step: ['계단', '스텝'],

    bedding: ['침대', '방석', '쿠션', '침구'],

    dining: ['식기', '밥그릇', '식탁'],

    bag: ['가방', '백'],

    crossbody: ['크로스백', '슬링백'],

    carrier: ['이동가방', '캐리어'],

    clothing: ['의류', '옷', '강아지옷'],

    top: ['상의', '티셔츠'],

    'all-in-one': ['올인원'],

    outer: ['아우터', '외투', '패딩'],

    homewear: ['실내복', '홈웨어'],

    walk: ['산책', '산책용품'],

    'walk-jacket': ['산책자켓', '산책재킷'],

    'walk-accessories': ['산책악세사리'],

    toy: ['장난감', '놀이'],

    new: ['신상품', '신상'],

    sale: ['할인', '세일'],

};


// 색상별 한글 검색어
const colorKeywords: Record<string, string[]> = {

    black: ['검정', '검은색', '블랙'],

    white: ['흰색', '화이트'],

    cream: ['크림', '크림색'],

    ivory: ['아이보리'],

    beige: ['베이지'],

    brown: ['갈색', '브라운'],

    gray: ['회색', '그레이'],

    grey: ['회색', '그레이'],

    charcoal: ['차콜'],

    blue: ['파랑', '블루'],

    pink: ['분홍', '핑크'],

    green: ['초록', '그린'],

    yellow: ['노랑', '옐로우'],

    red: ['빨강', '레드'],

    lavender: ['라벤더', '보라'],

    oatmeal: ['오트밀'],

};


// 검색 결과 타입
export interface SearchResult {
    product: Product;
    variant: ProductVariant;
    score: number;
}


// 검색어 정리
// 대소문자, 공백, 특수문자 차이 무시
const normalize = (value: string) => {

    return value
        .normalize('NFKC')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]/gu, '');

};


// 상품 카테고리 검색어 가져오기
const getCategoryKeywords = (
    categoryIds: string[]
) => {

    return categoryIds.flatMap((id) => {

        const category = categories.find(
            (item) => item.id === id
        );

        return [

            id,

            category?.name || '',

            ...(categoryKeywords[id] || []),

        ];

    });

};


// 상품 색상 검색어 가져오기
const getColorKeywords = (
    color: string | null
) => {

    if (!color) return [];

    const normalizedColor = normalize(color);

    return Object.entries(colorKeywords)

        .filter(([key]) =>
            normalizedColor.includes(key)
        )

        .flatMap(([, keywords]) => keywords);

};


// 검색어와 일치하는 상품 찾기
export const searchProducts = (
    keyword: string
): SearchResult[] => {

    // 여러 단어로 검색할 수 있도록 분리
    const words = keyword
        .trim()
        .split(/\s+/)
        .map(normalize)
        .filter(Boolean);

    if (words.length === 0) return [];

    const results: SearchResult[] = [];

    products.forEach((product) => {

        const matches: SearchResult[] = [];

        product.variants.forEach((variant) => {

            // 상품명
            const names = [
                product.name,
                variant.sourceName,
            ].map(normalize);

            // 검색에 사용할 전체 데이터
            const fields = [

                ...names,

                variant.color || '',

                ...variant.tags,

                ...getCategoryKeywords(
                    variant.categoryIds
                ),

                ...getColorKeywords(
                    variant.color
                ),

            ].map(normalize);

            // 입력한 모든 검색어가 포함되는지 확인
            const isMatch = words.every(
                (word) => fields.some(
                    (field) => field.includes(word)
                )
            );

            if (!isMatch) return;

            // 상품명에 직접 일치할수록 높은 점수
            const score = words.reduce(
                (total, word) => {

                    if (names.some(
                        (name) => name === word
                    )) {
                        return total + 10;
                    }

                    if (names.some(
                        (name) => name.includes(word)
                    )) {
                        return total + 5;
                    }

                    return total + 1;

                },
                0
            );

            matches.push({
                product,
                variant,
                score,
            });

        });

        // 검색어와 일치하는 대표 색상 선택
        matches.sort((a, b) => {

            if (a.score !== b.score) {
                return b.score - a.score;
            }

            const aDefault =
                a.variant.id ===
                product.defaultVariantId;

            const bDefault =
                b.variant.id ===
                product.defaultVariantId;

            return Number(bDefault) -
                Number(aDefault);

        });

        // 같은 상품은 한 번만 표시
        if (matches.length > 0) {
            results.push(matches[0]);
        }

    });

    // 관련도가 높은 상품부터 표시
    return results.sort(
        (a, b) => b.score - a.score
    );

};
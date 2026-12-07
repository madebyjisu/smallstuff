import productData from './products.json';
import mediaData from './lookbookMedia.json';

import type { Product } from '../types/product';

const products = productData as Product[];


// 룩북 데이터 타입
export interface Lookbook {
    id: string;
    title: string;
    subtitle?: string;
    cover: string;
    fullImage?: string;
    images: string[];
    sourceUrl: string;
    variantIds: string[];
}


// 공식 룩북 전체 데이터
export const lookbooks: Lookbook[] =
    mediaData;


// 룩북과 연결된 상품 정보
export const getLookbookProducts = (
    lookbook: Lookbook
) => {

    return lookbook.variantIds.flatMap((variantId) => {

        // 상품 찾기
        const product = products.find((item) =>
            item.variants.some(
                (variant) => variant.id === variantId
            )
        );

        if (!product) return [];

        // 해당 색상 옵션 찾기
        const variant = product.variants.find(
            (item) => item.id === variantId
        );

        if (!variant) return [];

        // 대표 및 추가 이미지 가져오기
        const images = [
            ...new Set(
                [
                    variant.images.representative,
                    ...variant.images.additional,
                ]
                    .map(
                        (item) =>
                            item?.localPath ||
                            item?.sourceUrl
                    )
                    .filter(
                        (url): url is string =>
                            Boolean(url)
                    )
            ),
        ];

        return [{
            product,
            variant,
            images,
        }];

    });

};


// 다른 룩북 추천
export const getOtherLookbooks = (
    currentId: string
) => {

    const index = lookbooks.findIndex(
        (item) => item.id === currentId
    );

    if (index === -1) {
        return lookbooks.slice(0, 3);
    }

    return [1, 2, 3]
        .map((offset) =>
            lookbooks[
                (index + offset) % lookbooks.length
            ]
        )
        .filter(
            (item) =>
                item && item.id !== currentId
        );

};


// 룩북 대표 이미지
export const getLookbookCover = (
    lookbook: Lookbook
) => lookbook.cover;


// 룩북 상세 이미지
export const getLookbookImages = (
    lookbook: Lookbook
) => lookbook.images;
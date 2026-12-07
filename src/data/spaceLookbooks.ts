import productData from './products.json';

import type { Product } from '../types/product';

const products = productData as Product[];


// 공간 룩북 데이터 타입
export interface SpaceLookbook {
    id: string;
    title: string;
    label: string;
    image: string;
    variantIds: string[];
}


// 공식 룩북 콘텐츠 기반 데이터
export const spaceLookbooks: SpaceLookbook[] = [
    {
        id: 'texture-of-autumn',
        title: 'Texture of autumn',
        label: 'Texture of autumn',
        image: '/images/lookbook/texture-of-autumn.jpg',
        variantIds: [
            'ss-90',  // Dig step vegan leather Cream
            'ss-93',  // Dig step vegan leather Black
            'ss-180', // Striped t-shirt Navy
        ],
    },
    {
        id: 'plump-step-fur',
        title: 'Plump step fur',
        label: 'Plump step fur',
        image: '/images/lookbook/plump-step-fur.jpg',
        variantIds: [
            'ss-96',
        ],
    },
    {
        id: 'spring-at-home',
        title: 'Spring at Home',
        label: 'Spring at Home',
        image: '/images/lookbook/spring-at-home.jpg',
        variantIds: [
            'ss-58', // Paper cup toy Milk
            'ss-63', // Caramel
            'ss-62', // Latte
        ],
    },
    {
        id: 'everyday-cool',
        title: 'Everyday Cool',
        label: 'Everyday Cool',
        image: '/images/lookbook/everyday-cool.jpg',
        variantIds: [
            'ss-331', // Cool touch Walk jacket Black
            'ss-333', // Mist Blue
            'ss-209', // Pink pop
        ],
    },
];


// 공간에 연결된 상품 가져오기
export const getSpaceProducts = (
    space: SpaceLookbook
) => {
    return space.variantIds.flatMap((variantId) => {

        const product = products.find((item) =>
            item.variants.some(
                (variant) => variant.id === variantId
            )
        );

        if (!product) return [];

        const variant = product.variants.find(
            (item) => item.id === variantId
        );

        if (!variant) return [];

        // 상품 대표 및 추가 이미지
        const images = [
            ...new Set(
                [
                    variant.images.representative,
                    ...variant.images.additional,
                ]
                    .map((item) =>
                        item.localPath || item.sourceUrl
                    )
                    .filter(
                        (url): url is string => Boolean(url)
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


// 공간 이미지가 없을 경우 임시 대체 이미지
export const getSpaceFallback = (
    space: SpaceLookbook
) => {
    const item = getSpaceProducts(space)[0];

    return item?.images[1] ||
        item?.images[0] ||
        '/images/home/lookbook.png';
};
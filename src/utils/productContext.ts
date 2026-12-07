import productData from '../data/products.json';

import type { Product } from '../types/product';

import { productPath } from '../router/paths';


// 상품 및 색상 식별 정보
export interface ProductRef {
    productId: string;
    variantId: string;
}

export const products = productData as Product[];


// 상품 및 색상 옵션 조회
export const getProductSelection = (
    productId: string,
    variantId?: string | null
) => {

    const product = products.find(
        (item) => item.id === productId
    );

    if (!product) return null;

    const variant =
        product.variants.find(
            (item) => item.id === variantId
        ) ||
        product.variants.find(
            (item) => item.id === product.defaultVariantId
        ) ||
        product.variants[0];

    if (!variant) return null;

    return { product, variant };
};


// 선택한 색상까지 유지하는 상품 상세 주소
export const getProductLink = (
    reference: ProductRef
) => {

    const params = new URLSearchParams({
        variant: reference.variantId,
    });

    return (
        `${productPath(reference.productId)}?${params}`
    );
};
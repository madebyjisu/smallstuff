import {
    getProductSelection,
} from './productContext';

import type {
    ProductRef,
} from './productContext';


// 로컬 저장소 키
const STORAGE_KEY = 'smallstuff-recent-products';

const MAX_PRODUCTS = 8;


// ========================================
// 최근 본 상품 불러오기
// ========================================

export const getRecentProducts = (): ProductRef[] => {

    try {

        const saved = localStorage.getItem(
            STORAGE_KEY
        );

        if (!saved) return [];


        const data: unknown = JSON.parse(saved);


        if (!Array.isArray(data)) return [];


        return data.filter(
            (item): item is ProductRef => {

                if (
                    !item ||
                    typeof item.productId !== 'string' ||
                    typeof item.variantId !== 'string'
                ) {

                    return false;

                }


                const selection = getProductSelection(

                    item.productId,

                    item.variantId

                );


                return (

                    selection !== null &&

                    selection.variant.id === item.variantId

                );

            }
        ).slice(0, MAX_PRODUCTS);

    } catch {

        return [];

    }
};


// ========================================
// 최근 본 상품 저장
// ========================================

export const saveRecentProduct = (
    reference: ProductRef
) => {

    try {

        const recentProducts = getRecentProducts();


        // 동일 상품은 제거 후 가장 앞으로 이동
        const nextProducts = [

            reference,

            ...recentProducts.filter(

                (item) =>
                    item.productId !== reference.productId

            ),

        ].slice(0, MAX_PRODUCTS);


        localStorage.setItem(

            STORAGE_KEY,

            JSON.stringify(nextProducts)

        );

    } catch {

        // 저장소를 사용할 수 없는 환경에서도
        // 상품 상세 기능은 정상적으로 유지

    }
};


// ========================================
// 최근 본 상품 전체 삭제
// ========================================

export const clearRecentProducts = () => {

    try {

        localStorage.removeItem(STORAGE_KEY);

    } catch {

        // 로컬 저장소 접근 제한 대응

    }
};
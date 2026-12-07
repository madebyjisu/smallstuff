import { useState } from 'react';

import { ProductCard } from './ProductCard';

import { SectionTitle } from './SectionTitle';

import {
    getProductSelection,
} from '../utils/productContext';

import {
    getRecentProducts,
    clearRecentProducts,
} from '../utils/recentProducts';

import './scss/RecentProducts.scss';


interface RecentProductsProps {

    excludeProductId?: string;

}


export const RecentProducts = ({

    excludeProductId,

}: RecentProductsProps) => {


    const [recentProducts, setRecentProducts] =

        useState(getRecentProducts);


    // 현재 보고 있는 상품 제외
    const visibleProducts = recentProducts

        .filter(

            (item) =>
                item.productId !== excludeProductId

        )

        .slice(0, 4);


    // 최근 본 상품이 없으면 섹션 숨김
    if (visibleProducts.length === 0) {

        return null;

    }


    // 전체 기록 삭제
    const handleClear = () => {

        clearRecentProducts();

        setRecentProducts([]);

    };


    return (

        <section className="recent-products">

            <div className="recent-products-header">

                <SectionTitle title="최근 본 상품" />

                <button

                    type="button"

                    onClick={handleClear}

                >

                    전체 삭제

                </button>

            </div>


            <div className="recent-products-grid">

                {visibleProducts.map((item) => {


                    const selection = getProductSelection(

                        item.productId,

                        item.variantId

                    );


                    if (!selection) return null;


                    return (

                        <ProductCard

                            key={item.productId}

                            product={selection.product}

                            variantId={selection.variant.id}

                            variant="home"

                        />

                    );

                })}

            </div>

        </section>

    );
};
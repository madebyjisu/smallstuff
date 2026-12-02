import { useNavigate } from 'react-router-dom';

import { MemberProfile } from '../../components/MemberProfile';
import { ProductCard } from '../../components/ProductCard';
import { WishlistButton } from '../../components/WishlistButton';
import { Button } from '../../components/Button';

import { useWishlistStore } from '../../store/wishlistStore';

import productData from '../../data/products.json';
import type { Product } from '../../types/product';

import { paths } from '../../router/paths';

import '../scss/WishlistPage.scss';

const products = productData as Product[];

export const WishlistPage = () => {

    const navigate = useNavigate();

    // 등록된 위시리스트 정보
    const items = useWishlistStore(
        (state) => state.items
    );

    const loading = useWishlistStore(
        (state) => state.loading
    );

    const error = useWishlistStore(
        (state) => state.error
    );

    // 저장된 ID를 이용해 실제 상품 정보 가져오기
    const wishlistProducts = items.flatMap((item) => {

        const product = products.find(
            (product) => product.id === item.productId
        );

        if (!product) return [];

        const variant = product.variants.find(
            (variant) => variant.id === item.variantId
        );

        if (!variant) return [];

        return [{
            product,
            variant,
        }];

    });

    return (
        <div className="wishlist-page">

            {/* 공통 회원 프로필 */}
            <MemberProfile />

            {/* 위시리스트 본문 */}
            <section className="wishlist-section">

                {/* 위시리스트 제목 및 개수 */}
                <div className="wishlist-header">

                    <h2>위시리스트</h2>

                    {!loading && !error && (
                        <span className="wishlist-count">
                            {wishlistProducts.length}
                        </span>
                    )}

                </div>

                {/* 불러오기 상태 */}
                {loading ? (

                    <div className="wishlist-empty">
                        위시리스트를 불러오는 중입니다.
                    </div>

                ) : error ? (

                    <div
                        className="wishlist-empty"
                        role="alert"
                    >
                        {error}
                    </div>

                ) : wishlistProducts.length > 0 ? (

                    <div className="wishlist-grid">

                        {wishlistProducts.map(
                            ({ product, variant }) => (

                                <div
                                    className="wishlist-item"
                                    key={JSON.stringify([
                                        product.id,
                                        variant.id,
                                    ])}
                                >

                                    {/* 상품 카드 */}
                                    <ProductCard
                                        product={product}
                                        variant="wishlist"
                                        variantId={variant.id}
                                    />

                                    {/* 호버 시 오버레이 및 하트 */}
                                    <div className="wishlist-overlay">

                                        <WishlistButton
                                            productId={product.id}
                                            variantId={variant.id}
                                            iconOnly
                                        />

                                    </div>

                                </div>

                            )
                        )}

                    </div>

                ) : (

                    <div className="wishlist-empty">

                        <p>
                            등록된 관심 상품이 없습니다.
                        </p>

                        <Button
                            variant="outline"
                            width={170}
                            onClick={() =>
                                navigate(paths.shop)
                            }
                        >
                            쇼핑 계속하기
                        </Button>

                    </div>

                )}

            </section>

        </div>
    );
};
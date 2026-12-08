import { useNavigate } from 'react-router-dom';

import { MemberProfile } from '../../components/MemberProfile';
import { ProductCard } from '../../components/ProductCard';
import { WishlistButton } from '../../components/WishlistButton';
import { Button } from '../../components/Button';
import { useState, useRef } from 'react';
import { Checkbox } from '../../components/Checkbox';
import { DeleteConfirmModal } from '../../components/DeleteConfirmModal';

import { useWishlistStore, removeWishlistItems, } from '../../store/wishlistStore';

import type { WishlistItem, } from '../../store/wishlistStore';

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

    // 상품 및 색상별 선택 상태
    const [selectedIds, setSelectedIds] =
        useState<string[]>([]);

    const [deleteTargets, setDeleteTargets] =
        useState<WishlistItem[] | null>(null);

    const [deleting, setDeleting] =
        useState(false);

    const [deleteError, setDeleteError] =
        useState('');

    const deleteLock = useRef(false);

    const getItemKey = (item: WishlistItem) =>
        JSON.stringify([
            item.productId,
            item.variantId
        ]);

    // 화면에 표시되는 상품
    const visibleItems = wishlistProducts.map(
        ({ product, variant }) => ({
            productId: product.id,
            variantId: variant.id,
        })
    );

    // 현재 선택된 상품
    const selectedItems = visibleItems.filter(
        (item) =>
            selectedIds.includes(getItemKey(item))
    );

    const allChecked =
        visibleItems.length > 0 &&
        selectedItems.length === visibleItems.length;

    // 개별 선택
    const handleSelect = (
        id: string,
        checked: boolean
    ) => {

        setSelectedIds((prev) =>
            checked
                ? [...new Set([...prev, id])]
                : prev.filter((key) => key !== id)
        );

    };

    // 전체 선택
    const handleSelectAll = (checked: boolean) => {

        setSelectedIds(
            checked
                ? visibleItems.map(getItemKey)
                : []
        );

    };

    // 삭제 확인
    const handleDelete = async () => {

        if (
            !deleteTargets?.length ||
            deleteLock.current
        ) return;

        deleteLock.current = true;
        setDeleting(true);
        setDeleteError('');

        try {

            await removeWishlistItems(deleteTargets);

            setSelectedIds((prev) =>
                prev.filter((id) =>
                    !deleteTargets.some(
                        (item) => getItemKey(item) === id
                    )
                )
            );

            setDeleteTargets(null);

        } catch (err) {

            console.error(err);

            setDeleteError(
                '상품을 삭제하지 못했습니다. 다시 시도해 주세요.'
            );

        } finally {

            setDeleting(false);
            deleteLock.current = false;

        }

    };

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

                {/* 위시리스트 선택 및 삭제 */}
                {!loading && !error && items.length > 0 && (

                    <div className="wishlist-toolbar">

                        <Checkbox
                            checked={allChecked}
                            disabled={
                                deleting ||
                                visibleItems.length === 0
                            }
                            label={`전체 선택 ${selectedItems.length}개`}
                            onChange={(e) =>
                                handleSelectAll(e.target.checked)
                            }
                        />

                        <div className="wishlist-delete-actions">

                            <Button
                                variant="outline"
                                width={170}
                                disabled={
                                    deleting ||
                                    selectedItems.length === 0
                                }
                                onClick={() => {
                                    setDeleteError('');
                                    setDeleteTargets(selectedItems);
                                }}
                            >
                                선택 삭제
                            </Button>

                            <Button
                                variant="outline"
                                width={170}
                                disabled={deleting}
                                onClick={() => {
                                    setDeleteError('');
                                    setDeleteTargets(items);
                                }}
                            >
                                전체 삭제
                            </Button>

                        </div>

                    </div>

                )}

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

                                    <div className="wishlist-select">

                                        <Checkbox
                                            checked={selectedIds.includes(
                                                getItemKey({
                                                    productId: product.id,
                                                    variantId: variant.id,
                                                })
                                            )}
                                            disabled={deleting}
                                            ariaLabel={`${product.name} 선택`}
                                            onChange={(e) =>
                                                handleSelect(
                                                    getItemKey({
                                                        productId: product.id,
                                                        variantId: variant.id,
                                                    }),
                                                    e.target.checked
                                                )
                                            }
                                        />

                                    </div>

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

                {/* 위시리스트 삭제 확인 */}
                {/* 위시리스트 삭제 확인 */}
                <DeleteConfirmModal
                    open={deleteTargets !== null}
                    title="관심 상품 삭제"
                    message={`${deleteTargets?.length ?? 0}개의 관심 상품을 삭제하시겠습니까?`}
                    deleting={deleting}
                    error={deleteError}
                    onClose={() => setDeleteTargets(null)}
                    onConfirm={() => void handleDelete()}
                />

            </section>

        </div>
    );
};
import { useState, useRef } from 'react';

import { Link, useNavigate, } from 'react-router-dom';

import { Button } from '../../components/Button';
import { Checkbox } from '../../components/Checkbox';
import { ProductCard } from '../../components/ProductCard';
import { CartAddButton } from '../../components/CartAddButton';

import { ICONS } from '../../constants/icons';

import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';

import { getCartDetails, formatCartPrice, getShippingFee, } from '../../utils/cartUtils';

import { paths, productPath } from '../../router/paths';

import type { CartItem } from '../../types/cart';
import type { Product } from '../../types/product';

import { CartOptionModal } from '../../components/CartOptionModal';
import { DeleteConfirmModal } from '../../components/DeleteConfirmModal';
import { getCartId } from '../../utils/cartUtils';
import type { CartOption } from '../../types/cart';

import { CheckoutButton } from '../../components/CheckoutButton';


import productData from '../../data/products.json';

import '../scss/CartPage.scss';

const products = productData as Product[];

// 회원 변경 시 선택 상태 초기화
export const CartPage = () => {

    const uid = useCartStore((state) => state.uid);

    return <CartContent key={uid ?? 'guest'} />;
};

const CartContent = () => {

    const navigate = useNavigate();

    // 장바구니 데이터
    const items = useCartStore((state) => state.items);
    const loading = useCartStore((state) => state.loading);
    const error = useCartStore((state) => state.error);
    const uid = useCartStore((state) => state.uid);

    const updateQuantity = useCartStore(
        (state) => state.updateQuantity
    );

    const removeCart = useCartStore(
        (state) => state.removeCart
    );

    const removeSelected = useCartStore(
        (state) => state.removeSelected
    );

    // 장바구니 옵션 변경 함수
    const changeCartOption = useCartStore(
        (state) => state.changeCartOption
    );

    // 옵션 변경 중인 상품 ID
    const [editingId, setEditingId] =
        useState<string | null>(null);

    // 옵션 변경 중인 상품 정보
    const editingItem = items.find(
        (item) => item.id === editingId
    );

    // 체크 해제한 상품 ID
    const [uncheckedIds, setUncheckedIds] =
        useState<string[]>([]);

    // 장바구니 변경 처리 상태
    const [isSaving, setIsSaving] = useState(false);

    // 삭제할 상품 정보
    const [deleteTarget, setDeleteTarget] =
        useState<{
            ids: string[];
            type: 'single' | 'selected' | 'soldOut';
        } | null>(null);

    // 삭제 처리 상태
    const [deleting, setDeleting] =
        useState(false);

    const [deleteError, setDeleteError] =
        useState('');

    const deleteLock = useRef(false);

    // 변경한 옵션 저장
    const handleSaveOption = async (
        option: CartOption
    ) => {

        if (!editingItem) return;

        const oldId = editingItem.id;
        const newId = getCartId(option);

        // Firestore 옵션 변경
        await changeCartOption(oldId, option);

        // 변경된 상품은 선택 상태로 표시
        if (oldId !== newId) {
            setUncheckedIds((prev) =>
                prev.filter(
                    (id) => id !== oldId && id !== newId
                )
            );
        }

        // 팝업 닫기
        setEditingId(null);
    };

    // 구매 가능한 상품
    const availableItems = items.filter(
        (item) => getCartDetails(item)?.canPurchase
    );

    // 선택된 상품
    const selectedItems = availableItems.filter(
        (item) => !uncheckedIds.includes(item.id)
    );

    // 선택된 결제 상품 정보
    const checkoutItems = selectedItems.map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        sizeOptionId: item.sizeOptionId,
        shippingOptionId: item.shippingOptionId,
        quantity: item.quantity,

        // 결제 완료 후 장바구니에서 삭제할 ID
        cartId: item.id,
    }));

    // 전체 선택 여부
    const isAllChecked =
        availableItems.length > 0 &&
        selectedItems.length === availableItems.length;

    // 전체 선택 및 해제
    const handleCheckAll = () => {

        setUncheckedIds(
            isAllChecked
                ? availableItems.map((item) => item.id)
                : []
        );

    };

    // 개별 상품 선택 및 해제
    const handleCheck = (id: string) => {

        setUncheckedIds((prev) =>
            prev.includes(id)
                ? prev.filter((item) => item !== id)
                : [...prev, id]
        );

    };

    // 상품 변경 공통 함수
    const handleAction = async (
        action: () => Promise<void>
    ) => {

        if (isSaving) return;

        setIsSaving(true);

        try {

            await action();

        } catch (err) {

            console.error(err);

            alert(
                '장바구니를 변경하지 못했습니다.'
            );

        } finally {

            setIsSaving(false);

        }

    };

    // 삭제 확인 모달 열기
    const openDeleteModal = (
        ids: string[],
        type: 'single' | 'selected' | 'soldOut'
    ) => {

        if (
            ids.length === 0 ||
            isSaving ||
            deleting
        ) return;

        setDeleteError('');

        setDeleteTarget({
            ids,
            type,
        });

    };


    // 선택 상품 삭제
    const handleRemoveSelected = () => {

        openDeleteModal(
            selectedItems.map((item) => item.id),
            'selected'
        );

    };


    // 품절 상품
    const soldOutItems = items.filter(
        (item) => getCartDetails(item)?.isSoldOut
    );


    // 품절 상품 삭제
    const handleRemoveSoldOut = () => {

        openDeleteModal(
            soldOutItems.map((item) => item.id),
            'soldOut'
        );

    };


    // 삭제 확인 후 Firestore 상품 삭제
    const handleConfirmDelete = async () => {

        if (
            !deleteTarget ||
            deleteLock.current ||
            isSaving
        ) return;

        deleteLock.current = true;

        setDeleting(true);
        setIsSaving(true);
        setDeleteError('');

        try {

            if (deleteTarget.type === 'single') {

                await removeCart(deleteTarget.ids[0]);

            } else {

                await removeSelected(deleteTarget.ids);

            }

            // 삭제된 상품의 선택 상태 정리
            setUncheckedIds((prev) =>
                prev.filter((id) =>
                    !deleteTarget.ids.includes(id)
                )
            );

            setDeleteTarget(null);

        } catch (err) {

            console.error(err);

            setDeleteError(
                '상품을 삭제하지 못했습니다. 다시 시도해 주세요.'
            );

        } finally {

            setDeleting(false);
            setIsSaving(false);

            deleteLock.current = false;

        }

    };

    // 할인 적용 후 상품 금액 합계
    const totalPrice = selectedItems.reduce(
        (total, item) => {

            const details = getCartDetails(item);

            return total +
                (details?.unitPrice ?? 0) *
                item.quantity;

        },
        0
    );

    // 할인 금액 합계
    const totalDiscount = selectedItems.reduce(
        (total, item) => {

            const details = getCartDetails(item);

            return total +
                (details?.discount ?? 0) *
                item.quantity;

        },
        0
    );

    // 할인 적용 전 상품 금액
    const originalTotal =
        totalPrice + totalDiscount;

    // 선택한 상품에 따른 배송비
    const shippingFee = getShippingFee(
        totalPrice,
        selectedItems.length
    );

    // 배송비를 포함한 최종 주문금액
    const finalTotal = totalPrice + shippingFee;

    return (
        <div className="cart-page inner">

            {/* 현재 페이지 위치 */}
            <div className="cart-breadcrumb">
                <Link to={paths.home}>Home</Link>
                <span>/</span>
                <span>Cart</span>
            </div>

            <h1 className="cart-title">
                장바구니
            </h1>

            {/* 장바구니 본문 */}
            <div className="cart-layout">

                {/* 상품 목록 */}
                <section className="cart-list">

                    <div className="cart-toolbar">

                        <Checkbox
                            checked={isAllChecked}
                            label={`전체 선택 ${selectedItems.length}개`}
                            disabled={
                                availableItems.length === 0 ||
                                isSaving
                            }
                            onChange={handleCheckAll}
                        />

                        <div className="cart-toolbar-actions">

                            <Button
                                variant="outline"
                                width={170}
                                disabled={
                                    selectedItems.length === 0 ||
                                    isSaving
                                }
                                onClick={handleRemoveSelected}
                            >
                                선택 삭제
                            </Button>

                            <Button
                                variant="outline"
                                width={170}
                                disabled={
                                    soldOutItems.length === 0 ||
                                    isSaving
                                }
                                onClick={handleRemoveSoldOut}
                            >
                                품절 삭제
                            </Button>

                        </div>

                    </div>

                    {/* 목록 상태 */}
                    {loading ? (

                        <div className="cart-empty">
                            장바구니를 불러오는 중입니다.
                        </div>

                    ) : error ? (

                        <div className="cart-empty" role="alert">
                            {error}
                        </div>

                    ) : items.length === 0 ? (

                        <div className="cart-empty">

                            <p>
                                {uid
                                    ? '장바구니에 담긴 상품이 없습니다.'
                                    : '로그인 후 장바구니를 이용해 주세요.'}
                            </p>

                            <Button
                                variant="outline"
                                width={170}
                                onClick={() =>
                                    navigate(
                                        uid
                                            ? paths.shop
                                            : paths.login,
                                        {
                                            state: {
                                                returnTo: paths.cart,
                                            },
                                        }
                                    )
                                }
                            >
                                {uid
                                    ? '쇼핑 계속하기'
                                    : '로그인'}
                            </Button>

                        </div>

                    ) : (

                        <>
                            <div className="cart-list-header">
                                <span>상품 정보</span>
                                <span>주문금액</span>
                                <span>배송 정보</span>
                            </div>

                            <div className="cart-items">

                                {items.map((item) => (

                                    <CartRow
                                        key={item.id}
                                        item={item}
                                        checked={
                                            selectedItems.some(
                                                (selected) =>
                                                    selected.id === item.id
                                            )
                                        }
                                        disabled={isSaving}
                                        onCheck={() =>
                                            handleCheck(item.id)
                                        }
                                        onQuantity={(quantity) =>
                                            void handleAction(() =>
                                                updateQuantity(
                                                    item.id,
                                                    quantity
                                                )
                                            )
                                        }
                                        onRemove={() =>
                                            openDeleteModal(
                                                [item.id],
                                                'single'
                                            )
                                        }
                                        onEdit={() => setEditingId(item.id)}
                                    />

                                ))}

                            </div>
                        </>

                    )}

                </section>

                {/* 주문 예상 금액 */}
                <aside className="cart-summary">

                    <h2>주문 예상 금액</h2>

                    <div className="cart-summary-prices">

                        <div>
                            <span>총 상품 금액</span>
                            <strong>
                                {formatCartPrice(originalTotal)}
                            </strong>
                        </div>

                        <div>
                            <span>상품 할인금액</span>

                            <span className="cart-discount">
                                {totalDiscount > 0 ? '-' : ''}
                                {formatCartPrice(totalDiscount)}
                            </span>
                        </div>

                        <div className="cart-discount-detail">
                            <span>즉시/기간 할인</span>

                            <span>
                                {totalDiscount > 0 ? '-' : ''}
                                {formatCartPrice(totalDiscount)}
                            </span>
                        </div>

                        <div>
                            <span>배송비</span>

                            <span>
                                {selectedItems.length === 0
                                    ? '0원'
                                    : shippingFee === 0
                                        ? '무료'
                                        : formatCartPrice(shippingFee)}
                            </span>
                        </div>

                    </div>

                    <div className="cart-summary-total">

                        <span>총 주문금액</span>

                        <strong>
                            {formatCartPrice(finalTotal)}
                        </strong>

                    </div>

                    <div className="cart-summary-actions">

                        {/* 선택 상품 주문 */}
                        <CheckoutButton
                            items={checkoutItems}
                            disabled={isSaving || loading || !!error}
                        >
                            주문하기
                        </CheckoutButton>

                        {/* 선택 상품 선물하기 */}
                        <CheckoutButton
                            items={checkoutItems}
                            mode="gift"
                            variant="outline"
                            disabled={isSaving || loading || !!error}
                        >
                            선물하기
                        </CheckoutButton>

                        <p>
                            70,000원 이상 구매 시 무료 배송
                        </p>

                    </div>

                </aside>

            </div>

            {/* 장바구니 하단 위시리스트 */}
            <CartWishlist />

            {/* 장바구니 상품 삭제 확인 */}
            <DeleteConfirmModal

                open={deleteTarget !== null}

                title="상품 삭제"

                message={
                    deleteTarget?.type === 'single'
                        ? '해당 상품을 삭제하시겠습니까?'
                        : deleteTarget?.type === 'soldOut'
                            ? `${deleteTarget.ids.length}개의 품절 상품을 삭제하시겠습니까?`
                            : `선택한 ${deleteTarget?.ids.length ?? 0}개의 상품을 삭제하시겠습니까?`
                }

                deleting={deleting}

                error={deleteError}

                onClose={() =>
                    setDeleteTarget(null)
                }

                onConfirm={() =>
                    void handleConfirmDelete()
                }

            />

            {/* 상품 옵션 변경 팝업 */}
            {editingItem && (
                <CartOptionModal
                    key={editingItem.id}
                    item={editingItem}
                    onClose={() => setEditingId(null)}
                    onSave={handleSaveOption}
                />
            )}

        </div>
    );
};

// 장바구니 상품 행 타입
interface CartRowProps {
    item: CartItem;
    checked: boolean;
    disabled: boolean;
    onCheck: () => void;
    onQuantity: (quantity: number) => void;
    onRemove: () => void;
    onEdit: () => void;
}

// 장바구니 개별 상품
const CartRow = ({
    item,
    checked,
    disabled,
    onCheck,
    onQuantity,
    onRemove,
    onEdit,
}: CartRowProps) => {

    const details = getCartDetails(item);

    if (!details) {
        return (
            <div className="cart-invalid">

                <p>상품 정보를 확인할 수 없습니다.</p>

                <Button
                    variant="outline"
                    disabled={disabled}
                    onClick={onRemove}
                >
                    삭제
                </Button>

            </div>
        );
    }

    const {
        product,
        variant,
        optionLabel,
        imageUrl,
        unitPrice,
        regularPrice,
        discount,
        isSoldOut,
        canPurchase,
        shipping,
    } = details;

    const detailPath =
        `${productPath(product.id)}?variant=${encodeURIComponent(variant.id)
        }`;

    const totalPrice = unitPrice !== null
        ? unitPrice * item.quantity
        : null;

    return (
        <article className="cart-row">

            {/* 상품 정보 영역 */}
            <div className="cart-product">

                <Checkbox
                    checked={checked}
                    disabled={disabled || !canPurchase}
                    ariaLabel={`${variant.sourceName} 선택`}
                    onChange={onCheck}
                />

                <Link
                    to={detailPath}
                    className="cart-product-image"
                >
                    {imageUrl ? (
                        <img
                            src={imageUrl}
                            alt={variant.sourceName}
                        />
                    ) : (
                        <span>상품 이미지</span>
                    )}
                </Link>

                <div className="cart-product-content">

                    <div className="cart-product-heading">

                        <Link to={detailPath}>
                            {product.name}
                        </Link>

                        <button
                            type="button"
                            className="cart-icon"
                            aria-label="상품 삭제"
                            disabled={disabled}
                            onClick={onRemove}
                        >
                            <img
                                src={ICONS.delete}
                                alt=""
                            />
                        </button>

                    </div>

                    {/* 선택한 옵션 및 수량 */}
                    <div className="cart-option-box">

                        <div className="cart-option-top">

                            <span>
                                {optionLabel || '기본 상품'}
                            </span>

                            {/* 옵션 변경 팝업 구현 후 연결 */}
                            <button
                                type="button"
                                className="cart-icon"
                                aria-label="옵션 변경"
                                disabled={disabled}
                                onClick={onEdit}
                            >
                                <img src={ICONS.edit} alt="" />
                            </button>

                        </div>

                        <div className="cart-option-bottom">

                            <div className="cart-quantity">

                                <button
                                    type="button"
                                    aria-label="수량 감소"
                                    disabled={
                                        disabled ||
                                        !canPurchase ||
                                        item.quantity <= 1
                                    }
                                    onClick={() =>
                                        onQuantity(item.quantity - 1)
                                    }
                                >
                                    <img src={ICONS.minus} alt="" />
                                </button>

                                <span>{item.quantity}</span>

                                <button
                                    type="button"
                                    aria-label="수량 증가"
                                    disabled={
                                        disabled ||
                                        !canPurchase ||
                                        item.quantity >= 99
                                    }
                                    onClick={() =>
                                        onQuantity(item.quantity + 1)
                                    }
                                >
                                    <img src={ICONS.plus} alt="" />
                                </button>

                            </div>

                            <div className="cart-option-price">

                                {discount > 0 && (
                                    <del>
                                        {formatCartPrice(regularPrice)}
                                    </del>
                                )}

                                <span>
                                    {formatCartPrice(unitPrice)}
                                </span>

                            </div>

                        </div>

                    </div>

                    {!canPurchase && (
                        <p className="cart-unavailable">
                            {isSoldOut
                                ? '품절된 상품입니다.'
                                : '상품 옵션을 확인해 주세요.'}
                        </p>
                    )}

                </div>

            </div>

            {/* 상품 주문금액 */}
            <div className="cart-row-price">

                {discount > 0 &&
                    regularPrice !== null && (
                        <del>
                            {formatCartPrice(
                                regularPrice * item.quantity
                            )}
                        </del>
                    )}

                <strong>
                    {formatCartPrice(totalPrice)}
                </strong>

                <CheckoutButton
                    items={[
                        {
                            productId: item.productId,
                            variantId: item.variantId,
                            sizeOptionId: item.sizeOptionId,
                            shippingOptionId: item.shippingOptionId,
                            quantity: item.quantity,
                            cartId: item.id,
                        },
                    ]}
                    variant="outline"
                    disabled={disabled || !canPurchase}
                >
                    바로 구매
                </CheckoutButton>

            </div>

            {/* 배송 정보 */}
            <div className="cart-shipping">

                <strong>택배</strong>

                {shipping?.label && (
                    <span>{shipping.label}</span>
                )}

                <span>70,000원 이상 무료 배송</span>

            </div>

        </article>
    );
};

// 하단 위시리스트 상품
const CartWishlist = () => {

    const navigate = useNavigate();

    const items = useWishlistStore(
        (state) => state.items
    );

    const wishlistProducts = items.flatMap((item) => {

        const product = products.find(
            (p) => p.id === item.productId
        );

        if (!product) return [];

        const variant = product.variants.find(
            (v) => v.id === item.variantId
        );

        if (!variant) return [];

        return [{ product, variant }];

    }).slice(0, 4);

    // 찜한 상품이 없으면 영역 숨김
    if (wishlistProducts.length === 0) return null;

    return (
        <section className="cart-wishlist">

            <div className="cart-wishlist-heading">

                <h2>찜한 상품</h2>

                <Link to={paths.myWishlist}>
                    더보기
                </Link>

            </div>

            <div className="cart-wishlist-grid">

                {wishlistProducts.map(
                    ({ product, variant }) => (

                        <div
                            className="cart-wishlist-item"
                            key={`${product.id}-${variant.id}`}
                        >

                            <ProductCard
                                product={product}
                                variant="wishlist"
                                variantId={variant.id}
                            />

                            <div className="cart-wishlist-actions">

                                <Button
                                    variant="outline"
                                    width="100%"
                                    onClick={() =>
                                        navigate(
                                            `${productPath(product.id)}?variant=${encodeURIComponent(variant.id)
                                            }`
                                        )
                                    }
                                >
                                    상품 보기
                                </Button>

                                <CartAddButton
                                    productId={product.id}
                                    variantId={variant.id}
                                    sizeOptionId={null}
                                    shippingOptionId={null}
                                    allowOptionLink
                                />

                            </div>

                        </div>
                    )
                )}

            </div>

        </section>
    );
};
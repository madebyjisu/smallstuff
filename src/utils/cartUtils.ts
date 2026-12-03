import productData from '../data/products.json';

import type { Product } from '../types/product';
import type { CartOption } from '../types/cart';

const products = productData as Product[];

// 상품 및 옵션을 조합한 장바구니 고유 ID
export const getCartId = (option: CartOption) => {

    return encodeURIComponent(
        JSON.stringify([
            option.productId,
            option.variantId,
            option.sizeOptionId,
            option.shippingOptionId,
        ])
    );
};

// 장바구니 상품의 실제 정보 가져오기
export const getCartDetails = (option: CartOption) => {

    const product = products.find(
        (item) => item.id === option.productId
    );

    if (!product) return null;

    const variant = product.variants.find(
        (item) => item.id === option.variantId
    );

    if (!variant) return null;

    // 사이즈 옵션
    const sizes = variant.sizeOptions || [];

    const size = sizes.find(
        (item) => item.id === option.sizeOptionId
    );

    // 배송 옵션
    const shippingOptions =
        variant.otherOptionGroups?.find(
            (item) => item.label === 'Shipping'
        )?.values || [];

    const shipping = shippingOptions.find(
        (item) => item.id === option.shippingOptionId
    );

    // 필요한 옵션이 모두 선택되었는지 확인
    const isOptionSelected =
        (sizes.length > 0
            ? !!size
            : option.sizeOptionId === null) &&
        (shippingOptions.length > 0
            ? !!shipping
            : option.shippingOptionId === null);

    // 상품 및 옵션의 품절 여부
    const isSoldOut =
        variant.soldOut === true ||
        variant.saleStatus === 'sold-out' ||
        size?.soldOut === true ||
        shipping?.soldOut === true;

    // 옵션 추가 금액
    const additionalPrice =
        (size?.additionalPrice ?? 0) +
        (shipping?.additionalPrice ?? 0);

    // 옵션을 포함한 판매 가격
    const unitPrice = variant.displayPrice !== null
        ? variant.displayPrice + additionalPrice
        : null;

    // 옵션을 포함한 할인 전 가격
    const regularPrice = variant.regularPrice !== null
        ? variant.regularPrice + additionalPrice
        : unitPrice;

    // 할인 금액
    const discount = unitPrice !== null &&
        regularPrice !== null
        ? Math.max(0, regularPrice - unitPrice)
        : 0;

    // 구매 가능 여부
    const canPurchase =
        isOptionSelected &&
        !isSoldOut &&
        variant.saleStatus === 'listed' &&
        unitPrice !== null &&
        Number.isFinite(unitPrice) &&
        unitPrice >= 0;

    // 대표 이미지
    const image = variant.images.representative;

    const imageUrl =
        image?.localPath || image?.sourceUrl;

    // 선택한 옵션 이름
    const optionLabel = [
        variant.color,
        size?.label,
        shipping?.label,
    ].filter(Boolean).join(' / ');

    return {
        product,
        variant,
        size,
        shipping,
        isOptionSelected,
        isSoldOut,
        canPurchase,
        unitPrice,
        regularPrice,
        discount,
        imageUrl,
        optionLabel,
    };
};

// 금액 출력 형식
export const formatCartPrice = (
    price: number | null
) => {

    return price !== null
        ? `${price.toLocaleString()}원`
        : '가격 확인 필요';
};

// 배송비 정책
export const FREE_SHIPPING_AMOUNT = 70000;
export const DEFAULT_SHIPPING_FEE = 4000;

// 주문 상품 금액에 따른 배송비 계산
export const getShippingFee = (
    totalPrice: number,
    itemCount: number
) => {

    // 선택한 상품이 없는 경우
    if (itemCount === 0) return 0;

    // 7만원 이상 구매 시 무료 배송
    return totalPrice >= FREE_SHIPPING_AMOUNT
        ? 0
        : DEFAULT_SHIPPING_FEE;
};
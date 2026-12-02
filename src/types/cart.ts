// 장바구니에 저장할 상품 옵션
export interface CartOption {
    productId: string;
    variantId: string;
    sizeOptionId: string | null;
    shippingOptionId: string | null;
}

// 장바구니 상품 데이터
export interface CartItem extends CartOption {
    id: string;
    quantity: number;
}
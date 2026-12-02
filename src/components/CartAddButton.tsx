import { useState } from 'react';

import {
    useNavigate,
    useLocation,
} from 'react-router-dom';

import { Button } from './Button';

import { auth } from '../firebase/config';

import { useCartStore } from '../store/cartStore';

import { getCartDetails } from '../utils/cartUtils';

import { paths, productPath } from '../router/paths';

import type { CartOption } from '../types/cart';

interface CartAddButtonProps extends CartOption {
    quantity?: number;
    disabled?: boolean;
    allowOptionLink?: boolean;
}

export const CartAddButton = ({
    productId,
    variantId,
    sizeOptionId,
    shippingOptionId,
    quantity = 1,
    disabled = false,
    allowOptionLink = false,
}: CartAddButtonProps) => {

    const navigate = useNavigate();
    const location = useLocation();

    const [isSaving, setIsSaving] = useState(false);

    const addCart = useCartStore(
        (state) => state.addCart
    );

    const loading = useCartStore(
        (state) => state.loading
    );

    const error = useCartStore(
        (state) => state.error
    );

    // 선택한 상품 옵션
    const option = {
        productId,
        variantId,
        sizeOptionId,
        shippingOptionId,
    };

    const details = getCartDetails(option);

    // 추가 옵션 선택이 필요한 경우
    const needsOptions =
        allowOptionLink &&
        !!details &&
        !details.isOptionSelected &&
        !details.isSoldOut &&
        details.variant.saleStatus === 'listed';

    // 장바구니 담기
    const handleAddCart = async () => {

        if (!details || loading || isSaving) return;

        // 추가 옵션이 필요하면 상세 페이지로 이동
        if (needsOptions) {

            navigate(
                `${productPath(productId)}?variant=${
                    encodeURIComponent(variantId)
                }`
            );

            return;
        }

        // 비로그인 회원은 로그인 페이지로 이동
        if (!auth.currentUser) {

            navigate(paths.login, {
                state: {
                    returnTo:
                        location.pathname +
                        location.search,
                },
            });

            return;
        }

        setIsSaving(true);

        try {

            await addCart(option, quantity);

            const moveToCart = window.confirm(
                '장바구니에 상품을 담았습니다.\n장바구니로 이동하시겠습니까?'
            );

            if (moveToCart) {
                navigate(paths.cart);
            }

        } catch (err) {

            console.error(err);

            alert(
                err instanceof Error
                    ? err.message
                    : '장바구니에 담지 못했습니다.'
            );

        } finally {

            setIsSaving(false);

        }

    };

    return (
        <Button
            variant="outline"
            width="100%"
            disabled={
                disabled ||
                loading ||
                isSaving ||
                !!error ||
                (!needsOptions && !details?.canPurchase)
            }
            onClick={handleAddCart}
        >
            {isSaving
                ? '담는 중...'
                : details?.isSoldOut
                    ? '품절'
                    : needsOptions
                        ? '옵션 선택'
                        : '장바구니 담기'}
        </Button>
    );
};
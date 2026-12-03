import type { ReactNode } from 'react';

import {
    useNavigate,
    useLocation,
} from 'react-router-dom';

import { Button } from './Button';

import { auth } from '../firebase/config';
import { paths } from '../router/paths';

import { useCheckoutStore } from '../store/checkoutStore';

import { getCartDetails } from '../utils/cartUtils';

import type {
    CheckoutItem,
    CheckoutMode,
} from '../types/checkout';

interface CheckoutButtonProps {
    children: ReactNode;
    items: CheckoutItem[];
    mode?: CheckoutMode;
    variant?: 'default' | 'outline';
    width?: string | number;
    disabled?: boolean;
}

export const CheckoutButton = ({
    children,
    items,
    mode = 'normal',
    variant = 'default',
    width = '100%',
    disabled = false,
}: CheckoutButtonProps) => {

    const navigate = useNavigate();
    const location = useLocation();

    const startCheckout = useCheckoutStore(
        (state) => state.startCheckout
    );

    // 구매 가능한 상품인지 확인
    const canPurchase =
        items.length > 0 &&
        items.every((item) =>
            getCartDetails(item)?.canPurchase &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0 &&
            item.quantity <= 99
        );

    // 결제 페이지 이동
    const handleCheckout = () => {

        if (!canPurchase) return;

        // 비로그인 상태라면 로그인 페이지 이동
        if (!auth.currentUser) {

            navigate(paths.login, {
                state: {
                    returnTo:
                        location.pathname +
                        location.search +
                        location.hash,
                },
            });

            return;
        }

        try {

            // 선택한 상품과 주문 유형 저장
            startCheckout(mode, items);

            // 결제 페이지 이동
            navigate(paths.checkout);

        } catch (err) {

            alert(
                err instanceof Error
                    ? err.message
                    : '주문 정보를 확인해 주세요.'
            );

        }

    };

    return (
        <Button
            variant={variant}
            width={width}
            disabled={disabled || !canPurchase}
            onClick={handleCheckout}
        >
            {children}
        </Button>
    );
};
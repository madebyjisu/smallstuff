import { useState } from 'react';

import { useNavigate, useLocation, } from 'react-router-dom';

import { Button } from './Button';

import { auth } from '../firebase/config';

import { useCartStore } from '../store/cartStore';

import { getCartDetails } from '../utils/cartUtils';

import { paths, productPath } from '../router/paths';

import type { CartOption } from '../types/cart';

import { Modal } from './Modal';
import './scss/CartAddButton.scss';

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

    // 장바구니 담기 결과 팝업
    const [modalType, setModalType] =
        useState<'success' | 'error' | null>(null);

    // 장바구니 담기 실패 메시지
    const [modalError, setModalError] = useState('');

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
                `${productPath(productId)}?variant=${encodeURIComponent(variantId)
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

            // 장바구니 저장 성공 시 팝업 표시
            setModalType('success');

        } catch (err) {

            console.error(err);

            setModalError(
                err instanceof Error
                    ? err.message
                    : '장바구니에 담지 못했습니다.'
            );

            // 저장 실패 시 안내 팝업 표시
            setModalType('error');

        } finally {

            setIsSaving(false);

        }

    };

    return (
        <>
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

            {/* 장바구니 담기 결과 팝업 */}
            <Modal
                open={modalType !== null}
                title="장바구니"
                width={500}
                onClose={() => setModalType(null)}
            >

                <div className="cart-add-result">

                    {modalType === 'success' ? (

                        <>
                            <div className="cart-add-message">

                                <img
                                    src="/images/icons/cart.svg"
                                    alt=""
                                />

                                <h3>
                                    장바구니에 상품을 담았습니다.
                                </h3>

                                <p>
                                    장바구니로 이동하시겠습니까?
                                </p>

                            </div>

                            <div className="cart-add-actions">

                                <Button
                                    variant="outline"
                                    width="100%"
                                    onClick={() =>
                                        setModalType(null)
                                    }
                                >
                                    계속 쇼핑하기
                                </Button>

                                <Button
                                    width="100%"
                                    onClick={() => {
                                        setModalType(null);
                                        navigate(paths.cart);
                                    }}
                                >
                                    장바구니 이동
                                </Button>

                            </div>
                        </>

                    ) : (

                        <>
                            <div className="cart-add-message">
                                <p>{modalError}</p>
                            </div>

                            <Button
                                width="100%"
                                onClick={() =>
                                    setModalType(null)
                                }
                            >
                                확인
                            </Button>
                        </>

                    )}

                </div>

            </Modal>
        </>
    );
};
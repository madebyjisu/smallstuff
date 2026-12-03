import { useState } from 'react';

import { Modal } from './Modal';
import { Select } from './Select';
import { Button } from './Button';

import {
    getCartDetails,
    formatCartPrice,
} from '../utils/cartUtils';

import type {
    CartItem,
    CartOption,
} from '../types/cart';

import type { Product } from '../types/product';

import productData from '../data/products.json';

import './scss/CartOptionModal.scss';

const products = productData as Product[];

interface CartOptionModalProps {
    item: CartItem;
    onClose: () => void;
    onSave: (option: CartOption) => Promise<void>;
}

export const CartOptionModal = ({
    item,
    onClose,
    onSave,
}: CartOptionModalProps) => {

    // 기존 장바구니 옵션 불러오기
    const [variantId, setVariantId] =
        useState(item.variantId);

    const [sizeId, setSizeId] =
        useState(item.sizeOptionId || '');

    const [shippingId, setShippingId] =
        useState(item.shippingOptionId || '');

    // 저장 처리 상태
    const [isSaving, setIsSaving] = useState(false);

    const [error, setError] = useState('');

    // 현재 상품 정보
    const product = products.find(
        (p) => p.id === item.productId
    );

    // 선택된 색상 정보
    const selectedVariant = product?.variants.find(
        (v) => v.id === variantId
    );

    // 선택 가능한 색상 목록
    const colorOptions = product?.variants.map(
        (variant) => ({
            value: variant.id,
            label: variant.color || variant.sourceName,
            disabled:
                variant.soldOut === true ||
                variant.saleStatus !== 'listed',
        })
    ) || [];

    // 사이즈 목록
    const sizeOptions =
        selectedVariant?.sizeOptions || [];

    // 배송 옵션 목록
    const shippingOptions =
        selectedVariant?.otherOptionGroups?.find(
            (group) => group.label === 'Shipping'
        )?.values || [];

    // 변경할 상품 옵션
    const option: CartOption = {
        productId: item.productId,
        variantId,
        sizeOptionId: sizeId || null,
        shippingOptionId: shippingId || null,
    };

    // 변경된 상품 및 가격 정보
    const details = getCartDetails(option);

    // 상품 대표 이미지
    const image = selectedVariant?.images.representative;

    const imageUrl =
        image?.localPath || image?.sourceUrl;

    // 옵션별 추가 금액 표시
    const getOptionLabel = (
        label: string,
        additionalPrice: number | null,
        soldOut: boolean | null
    ) => {

        const priceText = additionalPrice
            ? ` (${additionalPrice > 0 ? '+' : ''}${additionalPrice.toLocaleString()}원)`
            : '';

        return label + priceText +
            (soldOut ? ' (품절)' : '');
    };

    // 색상 변경 시 기존 사이즈와 배송 옵션 초기화
    const handleColorChange = (value: string) => {

        setVariantId(value);
        setSizeId('');
        setShippingId('');
        setError('');

    };

    // 변경한 옵션 저장
    const handleSave = async () => {

        if (isSaving || !details?.canPurchase) return;

        setIsSaving(true);
        setError('');

        try {

            await onSave(option);

        } catch (err) {

            setError(
                err instanceof Error
                    ? err.message
                    : '옵션을 변경하지 못했습니다.'
            );

        } finally {

            setIsSaving(false);

        }
    };

    return (
        <Modal
            open
            title="옵션 변경"
            width={480}
            onClose={() => {
                if (!isSaving) onClose();
            }}
        >

            <div className="cart-option-editor">

                {/* 상품 정보 */}
                <div className="option-product">

                    <div className="option-product-image">

                        {imageUrl && (
                            <img
                                src={imageUrl}
                                alt={selectedVariant?.sourceName || ''}
                            />
                        )}

                    </div>

                    <div className="option-product-info">

                        <h3>{product?.name}</h3>

                        <p>
                            {formatCartPrice(
                                selectedVariant?.displayPrice ?? null
                            )}
                        </p>

                    </div>

                </div>

                {/* 색상 선택 */}
                <div className="option-field">

                    <label htmlFor="cart-edit-color">
                        색상
                    </label>

                    <Select
                        id="cart-edit-color"
                        options={colorOptions}
                        value={variantId}
                        disabled={isSaving}
                        onChange={(e) =>
                            handleColorChange(e.target.value)
                        }
                    />

                </div>

                {/* 사이즈 선택 */}
                {sizeOptions.length > 0 && (
                    <div className="option-field">

                        <label htmlFor="cart-edit-size">
                            사이즈
                        </label>

                        <Select
                            id="cart-edit-size"
                            options={sizeOptions.map(
                                (size) => ({
                                    value: size.id,

                                    label: getOptionLabel(
                                        size.label,
                                        size.additionalPrice,
                                        size.soldOut
                                    ),

                                    disabled:
                                        size.soldOut === true,
                                })
                            )}
                            value={sizeId}
                            placeholder="사이즈 선택"
                            disabled={isSaving}
                            onChange={(e) => {
                                setSizeId(e.target.value);
                                setError('');
                            }}
                        />

                    </div>
                )}

                {/* 배송 옵션 선택 */}
                {shippingOptions.length > 0 && (
                    <div className="option-field">

                        <label htmlFor="cart-edit-shipping">
                            배송 옵션
                        </label>

                        <Select
                            id="cart-edit-shipping"
                            options={shippingOptions.map(
                                (shipping) => ({
                                    value: shipping.id,

                                    label: getOptionLabel(
                                        shipping.label,
                                        shipping.additionalPrice,
                                        shipping.soldOut
                                    ),

                                    disabled:
                                        shipping.soldOut === true,
                                })
                            )}
                            value={shippingId}
                            placeholder="배송 옵션 선택"
                            disabled={isSaving}
                            onChange={(e) => {
                                setShippingId(e.target.value);
                                setError('');
                            }}
                        />

                    </div>
                )}

                {/* 변경 후 예상 금액 */}
                <div className="option-total">

                    <span>
                        총 상품금액 ({item.quantity}개)
                    </span>

                    <strong>
                        {details?.canPurchase &&
                            details.unitPrice !== null
                            ? formatCartPrice(
                                details.unitPrice *
                                item.quantity
                            )
                            : '-'}
                    </strong>

                </div>

                {/* 오류 메시지 */}
                {error && (
                    <p
                        className="option-error"
                        role="alert"
                    >
                        {error}
                    </p>
                )}

                {/* 취소 및 변경 버튼 */}
                <div className="option-actions">

                    <Button
                        variant="outline"
                        width="100%"
                        disabled={isSaving}
                        onClick={onClose}
                    >
                        취소
                    </Button>

                    <Button
                        width="100%"
                        disabled={
                            isSaving ||
                            !details?.canPurchase
                        }
                        onClick={handleSave}
                    >
                        {isSaving
                            ? '변경 중...'
                            : '변경하기'}
                    </Button>

                </div>

            </div>

        </Modal>
    );
};
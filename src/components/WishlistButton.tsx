import { useState } from 'react';

import { useNavigate, useLocation, } from 'react-router-dom';

import { Button } from './Button';

import { auth } from '../firebase/config';
import { ICONS } from '../constants/icons';
import { paths } from '../router/paths';

import { useWishlistStore, } from '../store/wishlistStore';

interface WishlistButtonProps {
    productId: string;
    variantId: string;
    width?: string | number;
    iconOnly?: boolean;
}

export const WishlistButton = ({
    productId,
    variantId,
    width = '100%',
    iconOnly = false,
}: WishlistButtonProps) => {

    const navigate = useNavigate();
    const location = useLocation();

    const [isSaving, setIsSaving] = useState(false);

    // 위시리스트 정보
    const items = useWishlistStore(
        (state) => state.items
    );

    const loading = useWishlistStore(
        (state) => state.loading
    );

    const error = useWishlistStore(
        (state) => state.error
    );

    const toggleWishlist = useWishlistStore(
        (state) => state.toggleWishlist
    );

    // 현재 상품의 위시리스트 등록 여부
    const isWishlist = items.some(
        (item) =>
            item.productId === productId &&
            item.variantId === variantId
    );

    // 위시리스트 버튼 클릭
    const handleWishlist = async () => {

        if (loading || isSaving || error) return;

        // 비로그인 회원은 로그인 페이지로 이동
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

        setIsSaving(true);

        try {

            await toggleWishlist(
                productId,
                variantId
            );

        } catch (err) {

            console.error(err);

            alert(
                '위시리스트를 변경하지 못했습니다.'
            );

        } finally {

            setIsSaving(false);

        }

    };

    // 아이콘만 표시하는 위시리스트 버튼
    if (iconOnly) {
        return (
            <button
                type="button"
                className="wishlist-icon-button"
                aria-label={
                    isWishlist
                        ? '위시리스트 해제'
                        : '위시리스트 등록'
                }
                title={
                    isWishlist
                        ? '위시리스트 해제'
                        : '위시리스트 등록'
                }
                aria-pressed={isWishlist}
                disabled={loading || isSaving || !!error}
                onClick={handleWishlist}
            >
                <img
                    src={
                        isWishlist
                            ? ICONS.heartFilled
                            : ICONS.heart
                    }
                    alt=""
                />
            </button>
        );
    }

    return (
        <Button
            variant="outline"
            width={width}
            disabled={loading || isSaving || !!error}
            onClick={handleWishlist}
        >

            <span className="wishlist-button-content">

                <img
                    src={isWishlist
                        ? ICONS.heartFilled
                        : ICONS.heart}
                    alt=""
                    width={18}
                    height={18}
                />

                {error
                    ? '불러오기 실패'
                    : isSaving
                        ? '처리 중...'
                        : isWishlist
                            ? '위시리스트 해제'
                            : '위시리스트'}

            </span>

        </Button>
    );
};
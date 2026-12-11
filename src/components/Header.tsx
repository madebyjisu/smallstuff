import {
    useState,
    useEffect,
    useId,
    useRef,
} from 'react';

import type { ReactNode } from 'react';

import {
    Link,
    useLocation,
    useNavigate,
} from 'react-router-dom';

import {
    paths,
    categoryPath,
} from '../router/paths';

import {
    onAuthStateChanged,
    signOut,
} from 'firebase/auth';

import type { User } from 'firebase/auth';

import { auth } from '../firebase/config';
import { ICONS } from '../constants/icons';
import { useCartStore } from '../store/cartStore';

import categories from '../data/categories.json';

import './scss/Header.scss';


// 대분류 카테고리
const mainCategories = categories.filter(
    (item) => item.parentId === null
);

const ambassadorUrl =
    'https://smallstuff.imweb.me/Ambassador';


// ========================================
// 공통 드롭다운 메뉴
// ========================================

interface HeaderMenuProps {
    label: string;
    children: ReactNode;
    hoverEnabled?: boolean;
    nested?: boolean;
}

const HeaderMenu = ({
    label,
    children,
    hoverEnabled = true,
    nested = false,
}: HeaderMenuProps) => {

    const [open, setOpen] = useState(false);

    const menuId = useId();

    const triggerRef =
        useRef<HTMLButtonElement>(null);

    return (
        <div
            className={`
                menu-item
                ${nested ? 'menu-item--nested' : ''}
                ${open ? 'is-open' : ''}
            `}

            // PC 호버 시 메뉴 열기
            onPointerEnter={(e) => {
                if (
                    hoverEnabled &&
                    e.pointerType === 'mouse'
                ) {
                    setOpen(true);
                }
            }}

            // 메뉴 영역을 벗어나면 닫기
            onPointerLeave={(e) => {
                if (
                    hoverEnabled &&
                    e.pointerType === 'mouse'
                ) {
                    const focused = document.activeElement;

                    if (
                        !e.currentTarget.contains(focused) ||
                        !focused?.matches(':focus-visible')
                    ) {
                        setOpen(false);
                    }
                }
            }}

            // 키보드 포커스가 벗어나면 닫기
            onBlur={(e) => {
                if (
                    !e.currentTarget.contains(
                        e.relatedTarget as Node | null
                    )
                ) {
                    setOpen(false);
                }
            }}

            // 링크 선택 시 닫기
            onClick={(e) => {
                if (
                    e.target instanceof Element &&
                    e.target.closest('a')
                ) {
                    setOpen(false);
                }
            }}

            // ESC 키로 메뉴 닫기
            onKeyDown={(e) => {
                if (e.key === 'Escape' && open) {
                    e.stopPropagation();
                    setOpen(false);
                    triggerRef.current?.focus();
                }
            }}
        >

            <button
                ref={triggerRef}
                type="button"
                aria-expanded={open}
                aria-controls={menuId}
                onClick={() =>
                    setOpen((prev) => !prev)
                }
            >

                {label}

                <img
                    className="menu-chevron"
                    src={
                        nested && hoverEnabled
                            ? ICONS.chevronRight
                            : ICONS.chevronDown
                    }
                    alt=""
                />

            </button>

            {open && (
                <div
                    className="dropdown-menu"
                    id={menuId}
                >
                    {children}
                </div>
            )}

        </div>
    );
};


// ========================================
// 공통 주메뉴
// ========================================

interface PrimaryNavigationProps {
    mobile?: boolean;
    onSelect?: () => void;
}

const PrimaryNavigation = ({
    mobile = false,
    onSelect,
}: PrimaryNavigationProps) => {

    return (
        <nav
            className="gnb"
            aria-label="주메뉴"
        >

            <Link
                to={paths.about}
                onClick={onSelect}
            >
                About us
            </Link>


            {/* Shop */}
            <HeaderMenu
                label="Shop"
                hoverEnabled={!mobile}
            >

                <Link
                    to={paths.shop}
                    onClick={onSelect}
                >
                    All
                </Link>

                {mainCategories.map((category) => {

                    // 대분류에 해당하는 하위 카테고리
                    const children = categories.filter(
                        (item) =>
                            item.parentId === category.id
                    );

                    // 하위 카테고리가 없는 경우
                    if (children.length === 0) {

                        return (
                            <Link
                                key={category.id}
                                to={categoryPath(category.id)}
                                onClick={onSelect}
                            >
                                {category.name}
                            </Link>
                        );

                    }

                    // 하위 카테고리가 있는 경우
                    return (
                        <HeaderMenu
                            key={category.id}
                            label={category.name}
                            hoverEnabled={!mobile}
                            nested
                        >

                            <Link
                                to={categoryPath(category.id)}
                                onClick={onSelect}
                            >
                                All {category.name}
                            </Link>

                            {children.map((child) => (

                                <Link
                                    key={child.id}
                                    to={categoryPath(child.id)}
                                    onClick={onSelect}
                                >
                                    {child.name}
                                </Link>

                            ))}

                        </HeaderMenu>
                    );

                })}

            </HeaderMenu>


            <Link
                to={paths.lookbook}
                onClick={onSelect}
            >
                Lookbook
            </Link>


            {/* Board */}
            <HeaderMenu
                label="Board"
                hoverEnabled={!mobile}
            >

                <Link
                    to={paths.board}
                    onClick={onSelect}
                >
                    Notice
                </Link>

                <a
                    href={ambassadorUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onSelect}
                >
                    Ambassador
                </a>

                <Link
                    to={`${paths.board}?tab=review`}
                    onClick={onSelect}
                >
                    Review
                </Link>

            </HeaderMenu>


            <Link
                to={paths.fit}
                className="fit-link"
                onClick={onSelect}
            >
                맞춤 상품 찾기
            </Link>

        </nav>
    );
};


// ========================================
// 헤더 메인 영역
// ========================================

interface HeaderMainProps {
    user: User | null;
    authLoading: boolean;
    cartCount: number;
    onLogout: () => Promise<void>;
}

const HeaderMain = ({
    user,
    authLoading,
    cartCount,
    onLogout,
}: HeaderMainProps) => {

    const [mobileOpen, setMobileOpen] =
        useState(false);

    const mobileMenuId = useId();

    const menuButtonRef =
        useRef<HTMLButtonElement>(null);

    const mobileDrawerRef =
        useRef<HTMLDialogElement>(null);

    const closeMobileMenu = () =>
        setMobileOpen(false);

    // 모바일 사이드 메뉴 열기 및 닫기
    useEffect(() => {

        const drawer = mobileDrawerRef.current;

        if (!drawer) return;

        if (!mobileOpen) {

            if (drawer.open) {
                drawer.close();
            }

            return;
        }

        if (!drawer.open) {
            drawer.showModal();
        }

        // 메뉴가 열려 있을 때 배경 스크롤 방지
        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = 'hidden';

        return () => {
            document.body.style.overflow =
                previousOverflow;
        };

    }, [mobileOpen]);


    // PC 크기로 변경되면 모바일 메뉴 닫기
    useEffect(() => {

        const media = window.matchMedia(
            '(min-width: 1280px)'
        );

        const handleResize = () => {
            if (media.matches) {
                setMobileOpen(false);
            }
        };

        media.addEventListener('change', handleResize);

        return () =>
            media.removeEventListener(
                'change',
                handleResize
            );

    }, []);


    return (
        <>
            <div className="header-main">

                <div className="inner">

                    {/* 왼쪽 메뉴 및 로고 */}
                    <div className="header-left">

                        {/* 모바일 햄버거 버튼 */}
                        <button
                            ref={menuButtonRef}
                            type="button"
                            className="header-menu-toggle"
                            aria-label={
                                mobileOpen
                                    ? '메뉴 닫기'
                                    : '메뉴 열기'
                            }
                            aria-expanded={mobileOpen}
                            aria-controls={mobileMenuId}
                            onClick={() =>
                                setMobileOpen(
                                    (prev) => !prev
                                )
                            }
                        >

                            <img
                                src={
                                    mobileOpen
                                        ? ICONS.close
                                        : ICONS.menu
                                }
                                alt=""
                            />

                        </button>


                        {/* 로고 */}
                        <Link
                            to={paths.home}
                            className="logo"
                            onClick={closeMobileMenu}
                        >
                            <img
                                src={ICONS.logo}
                                alt="small stuff"
                            />
                        </Link>


                        {/* PC 주메뉴 */}
                        <PrimaryNavigation />

                    </div>


                    {/* PC 우측 메뉴 */}
                    <nav
                        className="header-right"
                        aria-label="회원 및 쇼핑 메뉴"
                    >

                        <Link to={paths.search}>
                            <img
                                src={ICONS.search}
                                alt=""
                            />
                            Search
                        </Link>

                        {!authLoading && (
                            user ? (

                                <button
                                    type="button"
                                    className="logout-button"
                                    onClick={() =>
                                        void onLogout()
                                    }
                                >
                                    Logout
                                </button>

                            ) : (

                                <Link to={paths.login}>
                                    Login
                                </Link>

                            )
                        )}

                        <Link to={paths.my}>
                            Mypage
                        </Link>

                        <Link to={paths.cart} aria-label={`장바구니 ${cartCount}개`}>
                            Cart
                            {cartCount > 0 && <span className="cart-count">{cartCount > 99 ? '99+' : cartCount}</span>}
                        </Link>

                        <HeaderMenu label="KR">
                            <span className="language-current">
                                KR
                            </span>
                        </HeaderMenu>

                    </nav>


                    {/* 태블릿·모바일 우측 아이콘 */}
                    <nav
                        className="header-mobile-actions"
                        aria-label="검색 및 장바구니"
                    >

                        <Link
                            to={paths.search}
                            aria-label="검색"
                            onClick={closeMobileMenu}
                        >
                            <img
                                src={ICONS.search}
                                alt=""
                            />
                        </Link>

                        <Link
                            to={paths.cart}
                            className="mobile-cart"
                            aria-label={`장바구니 ${cartCount}개`}
                            onClick={closeMobileMenu}
                        >

                            <img
                                src={ICONS.cart}
                                alt=""
                            />

                            {cartCount > 0 && (
                                <span className="mobile-cart-count">
                                    {cartCount > 99
                                        ? '99+'
                                        : cartCount}
                                </span>
                            )}

                        </Link>

                    </nav>

                </div>

            </div>


            {/* 태블릿·모바일 사이드 메뉴 */}
            <dialog
                ref={mobileDrawerRef}
                className="header-mobile-menu"
                id={mobileMenuId}
                aria-label="전체 메뉴"

                // ESC 키로 닫기
                onCancel={(e) => {
                    e.preventDefault();
                    closeMobileMenu();
                }}

                // 메뉴 바깥쪽 클릭 시 닫기
                onClick={(e) => {

                    if (e.target !== e.currentTarget) return;

                    const rect =
                        e.currentTarget.getBoundingClientRect();

                    if (
                        e.clientX < rect.left ||
                        e.clientX > rect.right ||
                        e.clientY < rect.top ||
                        e.clientY > rect.bottom
                    ) {
                        closeMobileMenu();
                    }

                }}
            >

                {/* 사이드 메뉴 상단 */}
                <div className="mobile-drawer-header">

                    <Link
                        to={paths.home}
                        className="mobile-drawer-logo"
                        onClick={closeMobileMenu}
                    >
                        <img
                            src={ICONS.logo}
                            alt="small stuff"
                        />
                    </Link>

                    <button
                        type="button"
                        className="mobile-drawer-close"
                        aria-label="메뉴 닫기"
                        onClick={closeMobileMenu}
                    >
                        <img
                            src={ICONS.close}
                            alt=""
                        />
                    </button>

                </div>


                {/* 주메뉴 */}
                <PrimaryNavigation
                    key={String(mobileOpen)}
                    mobile
                    onSelect={closeMobileMenu}
                />


                {/* 회원 메뉴 */}
                <nav
                    className="mobile-account-menu"
                    aria-label="회원 메뉴"
                >

                    {!authLoading && (
                        user ? (

                            <button
                                type="button"
                                onClick={() => {
                                    closeMobileMenu();
                                    void onLogout();
                                }}
                            >
                                Logout
                            </button>

                        ) : (

                            <Link
                                to={paths.login}
                                onClick={closeMobileMenu}
                            >
                                Login
                            </Link>

                        )
                    )}

                    <Link
                        to={paths.my}
                        onClick={closeMobileMenu}
                    >
                        Mypage
                    </Link>

                    <span>KR</span>

                </nav>

            </dialog>

        </>
    );
};


// ========================================
// 공통 헤더
// ========================================

export const Header = () => {

    const location = useLocation();
    const navigate = useNavigate();

    const [user, setUser] =
        useState<User | null>(null);

    const [authLoading, setAuthLoading] =
        useState(true);


    // 로그인 상태 감지
    useEffect(() => {

        return onAuthStateChanged(
            auth,
            (currentUser) => {
                setUser(currentUser);
                setAuthLoading(false);
            }
        );

    }, []);


    // 로그아웃
    const handleLogout = async () => {

        try {

            await signOut(auth);

            navigate(paths.home);

        } catch {

            alert('로그아웃에 실패했습니다.');

        }

    };


    // 메인 페이지 확인
    const isHome =
        location.pathname === paths.home;


    // 상단 공지 표시 여부
    const [showNotice, setShowNotice] =
        useState(() => {

            const hiddenUntil =
                localStorage.getItem(
                    'noticeHiddenUntil'
                );

            return !hiddenUntil ||
                Date.now() > Number(hiddenUntil);

        });


    // 공지 24시간 숨기기
    const handleCloseNotice = () => {

        const tomorrow =
            Date.now() + 24 * 60 * 60 * 1000;

        localStorage.setItem(
            'noticeHiddenUntil',
            String(tomorrow)
        );

        setShowNotice(false);

    };


    // 장바구니 총수량
    const cartCount = useCartStore(
        (state) => state.items.reduce(
            (total, item) =>
                total + item.quantity,
            0
        )
    );


    return (
        <header className="header">

            {/* 메인 페이지 상단 공지 */}
            {isHome && showNotice && (

                <div className="header-notice">

                    <div className="inner">

                        <a
                            href="https://pf.kakao.com/_Hxnxlxod"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            카카오 채널을 추가하고
                            5% 할인 혜택을 받아보세요.
                        </a>

                        <button
                            type="button"
                            aria-label="1일 동안 보지 않음"
                            onClick={handleCloseNotice}
                        >

                            <span>
                                1일 동안 보지 않음
                            </span>

                            <img
                                src={ICONS.close}
                                alt=""
                            />

                        </button>

                    </div>

                </div>

            )}


            {/* 페이지 이동 시 열린 메뉴 초기화 */}
            <HeaderMain
                key={location.key}
                user={user}
                authLoading={authLoading}
                cartCount={cartCount}
                onLogout={handleLogout}
            />

        </header>
    );
};
// SMALLSTUFF_FEEDBACK_20261211

import { useState, useId } from 'react';
import { NavLink, useLocation } from 'react-router-dom';

import { paths } from '../router/paths';
import { ICONS } from '../constants/icons';

import './scss/MyPageSidebar.scss';


// 마이페이지 주요 메뉴
const primaryMenus = [
    {
        name: '주문 조회',
        path: paths.my,
        icon: 'order',
    },
    {
        name: '교환·반품 내역',
        path: paths.requests,
        icon: 'request',
    },
    {
        name: '위시 리스트',
        path: paths.myWishlist,
        icon: 'heart',
    },
    {
        name: '배송지 관리',
        path: paths.addresses,
        icon: 'address',
    },
] as const;


// 나머지 메뉴
const secondaryMenus = [
    { name: '쿠폰함', path: paths.coupons },
    { name: '적립금', path: paths.points },
    { name: '재입고/오픈 알림', path: paths.restock },
    { name: '구매평', path: paths.reviews },
    { name: '1:1 문의', path: paths.inquiries },
    { name: '정보 수정', path: paths.profile },
    { name: '회원탈퇴', path: paths.withdrawal },
];


// PC 메뉴
const desktopMenus = [
    ...primaryMenus,
    { name: 'White (기본등급)', path: null },
    ...secondaryMenus,
];


// 주요 메뉴 아이콘
const MenuIcon = ({
    type,
}: {
    type: typeof primaryMenus[number]['icon'];
}) => {

    const icons = {
        order: ICONS.order,
        request: ICONS.exchange,
        heart: ICONS.heart,
        address: ICONS.address,
    };

    return (
        <img
            src={icons[type]}
            alt=""
            aria-hidden="true"
        />
    );
};


// 마이페이지 공통 메뉴
export const MyPageSidebar = () => {

    const [expanded, setExpanded] = useState(false);

    const location = useLocation();
    const menuId = useId();

    // 현재 메뉴 확인
    const isCurrentMenu = (path: string) => {

        if (path === paths.my) {
            return (
                location.pathname === paths.my ||
                location.pathname === paths.orders
            );
        }

        return location.pathname === path;
    };

    const activeSecondary = secondaryMenus.find(
        (item) => isCurrentMenu(item.path)
    );

    return (
        <aside className="mypage-sidebar">

            {/* PC 사이드바 */}
            <nav
                className="mypage-desktop-nav"
                aria-label="마이페이지 메뉴"
            >
                <ul>
                    {desktopMenus.map((item) => (
                        <li key={item.name}>

                            {item.path ? (
                                <NavLink
                                    to={item.path}
                                    end
                                    className={
                                        isCurrentMenu(item.path)
                                            ? 'active'
                                            : ''
                                    }
                                >
                                    {item.name}
                                </NavLink>
                            ) : (
                                <span>{item.name}</span>
                            )}

                        </li>
                    ))}
                </ul>
            </nav>


            {/* 태블릿 및 모바일 메뉴 */}
            <nav
                className="mypage-responsive-nav"
                aria-label="마이페이지 메뉴"
            >

                {/* 메뉴 상단 */}
                <div className="mypage-nav-header">

                    <h2>My page</h2>

                    <button
                        type="button"
                        className="mypage-menu-toggle"
                        aria-expanded={expanded}
                        aria-controls={menuId}
                        onClick={() =>
                            setExpanded((prev) => !prev)
                        }
                    >
                        {expanded
                            ? '메뉴 접기'
                            : activeSecondary
                                ? `전체 메뉴 · ${activeSecondary.name}`
                                : '전체 메뉴'}

                        <img
                            src={ICONS.chevronDown}
                            alt=""
                        />
                    </button>

                </div>


                <div className="mypage-nav-panel">

                    {/* 주요 메뉴 */}
                    <ul className="mypage-primary-menu">

                        {primaryMenus.map((item) => (
                            <li key={item.path}>

                                <NavLink
                                    to={item.path}
                                    end
                                    className={
                                        isCurrentMenu(item.path)
                                            ? 'active'
                                            : ''
                                    }
                                    onClick={() =>
                                        setExpanded(false)
                                    }
                                >
                                    <MenuIcon type={item.icon} />

                                    <span>
                                        {item.icon === 'request'
                                            ? '교환·반품'
                                            : item.name}
                                    </span>
                                </NavLink>

                            </li>
                        ))}

                    </ul>


                    {/* 전체 메뉴 펼치기 */}
                    <div
                        id={menuId}
                        className={
                            `mypage-secondary-panel ${expanded ? 'is-open' : ''
                            }`
                        }
                        inert={!expanded}
                    >

                        <div className="mypage-secondary-inner">

                            <ul className="mypage-secondary-menu">

                                {secondaryMenus.map((item) => (
                                    <li key={item.path}>

                                        <NavLink
                                            to={item.path}
                                            end
                                            className={
                                                isCurrentMenu(item.path)
                                                    ? 'active'
                                                    : ''
                                            }
                                            onClick={() =>
                                                setExpanded(false)
                                            }
                                        >
                                            {item.name}
                                        </NavLink>

                                    </li>
                                ))}

                            </ul>

                        </div>

                    </div>

                </div>

            </nav>

        </aside>
    );
};
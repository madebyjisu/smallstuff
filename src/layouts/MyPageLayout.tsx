import { Outlet, useLocation } from 'react-router-dom';
import { MyPageSidebar } from '../components/MyPageSidebar';
import { paths } from '../router/paths';

import './scss/MyPageLayout.scss';

export default function MyPageLayout() {

    const location = useLocation();

    // 회색 배경을 사용하는 마이페이지 메뉴
    const isGrayPage =
        location.pathname === paths.my ||
        location.pathname === paths.myWishlist ||
        location.pathname === paths.requests ||
        location.pathname === paths.addresses ||
        location.pathname === paths.profile ||
        location.pathname === paths.reviews ||
        location.pathname === paths.inquiries ||
        location.pathname === paths.orders ||
        location.pathname === paths.restock ||
        location.pathname === paths.coupons ||
        location.pathname === paths.points ||
        location.pathname === paths.withdrawal;

    return (
        <div
            className={`mypage-shell ${isGrayPage ? 'mypage-shell--main' : ''
                }`}
        >
            <div className="inner--account mypage-layout">

                {/* 공통 사이드바 */}
                <MyPageSidebar />

                {/* 메뉴별 콘텐츠 */}
                <section className="mypage-content">
                    <Outlet />
                </section>

            </div>
        </div>
    );
}
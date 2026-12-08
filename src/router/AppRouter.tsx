import { lazy, Suspense } from 'react';
import type { ReactElement } from 'react';

import {
    BrowserRouter,
    Navigate,
    Route,
    Routes,
} from 'react-router-dom';

import RootLayout from '../layouts/RootLayout';
import MyPageLayout from '../layouts/MyPageLayout';
import NotFoundPage from '../pages/system/NotFoundPage';
import ProtectedRoute from './ProtectedRoute';

import { paths } from './paths';
import { HomePage } from '../pages/home/HomePage';

import '../pages/scss/SystemPage.scss';


// ========================================
// 상품 관련 페이지
// ========================================

const ProductListPage = lazy(() =>
    import('../pages/shop/ProductListPage')
        .then(module => ({
            default: module.ProductListPage,
        }))
);

const ProductDetailPage = lazy(() =>
    import('../pages/shop/ProductDetailPage')
        .then(module => ({
            default: module.ProductDetailPage,
        }))
);

const SearchPage = lazy(() =>
    import('../pages/shop/SearchPage')
        .then(module => ({
            default: module.SearchPage,
        }))
);

const FitPage = lazy(() =>
    import('../pages/fit/FitPage')
        .then(module => ({
            default: module.FitPage,
        }))
);


// ========================================
// 로그인 및 회원가입
// ========================================

const LoginPage = lazy(() =>
    import('../pages/auth/AuthPages')
        .then(module => ({
            default: module.LoginPage,
        }))
);

const SignupPage = lazy(() =>
    import('../pages/auth/AuthPages')
        .then(module => ({
            default: module.SignupPage,
        }))
);

const FindAccountPage = lazy(() =>
    import('../pages/auth/AuthPages')
        .then(module => ({
            default: module.FindAccountPage,
        }))
);


// ========================================
// 장바구니 및 결제
// ========================================

const CartPage = lazy(() =>
    import('../pages/cart/CartPage')
        .then(module => ({
            default: module.CartPage,
        }))
);

const CheckoutPage = lazy(() =>
    import('../pages/checkout/CheckoutPage')
        .then(module => ({
            default: module.CheckoutPage,
        }))
);

const OrderCompletePage = lazy(() =>
    import('../pages/checkout/OrderCompletePage')
        .then(module => ({
            default: module.OrderCompletePage,
        }))
);

const GiftReceivePage = lazy(() =>
    import('../pages/checkout/GiftReceivePage')
        .then(module => ({
            default: module.GiftReceivePage,
        }))
);


// ========================================
// 마이페이지
// ========================================

const MyPage = lazy(() =>
    import('../pages/mypage/MyPage')
        .then(module => ({
            default: module.MyPage,
        }))
);

const WishlistPage = lazy(() =>
    import('../pages/mypage/WishlistPage')
        .then(module => ({
            default: module.WishlistPage,
        }))
);

const AddressesPage = lazy(() =>
    import('../pages/mypage/AddressesPage')
        .then(module => ({
            default: module.AddressesPage,
        }))
);

const ProfilePage = lazy(() =>
    import('../pages/mypage/ProfilePage')
        .then(module => ({
            default: module.ProfilePage,
        }))
);

const ReviewsPage = lazy(() =>
    import('../pages/mypage/ReviewsPage')
        .then(module => ({
            default: module.ReviewsPage,
        }))
);

const InquiriesPage = lazy(() =>
    import('../pages/mypage/InquiriesPage')
        .then(module => ({
            default: module.InquiriesPage,
        }))
);

const RestockPage = lazy(() =>
    import('../pages/mypage/RestockPage')
        .then(module => ({
            default: module.RestockPage,
        }))
);

const WithdrawalPage = lazy(() =>
    import('../pages/mypage/WithdrawalPage')
        .then(module => ({
            default: module.WithdrawalPage,
        }))
);

const CouponsPage = lazy(() =>
    import('../pages/mypage/CouponsPage')
        .then(module => ({
            default: module.CouponsPage,
        }))
);

const PointsPage = lazy(() =>
    import('../pages/mypage/PointsPage')
        .then(module => ({
            default: module.PointsPage,
        }))
);


// ========================================
// 주문 및 교환·반품
// ========================================

const OrdersPage = lazy(() =>
    import('../pages/orders/OrdersPage')
        .then(module => ({
            default: module.OrdersPage,
        }))
);

const OrderDetailPage = lazy(() =>
    import('../pages/orders/OrderDetailPage')
        .then(module => ({
            default: module.OrderDetailPage,
        }))
);

const RequestsPage = lazy(() =>
    import('../pages/orders/RequestsPage')
        .then(module => ({
            default: module.RequestsPage,
        }))
);

// default export 사용 페이지
const RequestApplicationPage = lazy(() =>
    import('../pages/orders/RequestApplicationPage')
);

const RequestCompletePage = lazy(() =>
    import('../pages/orders/RequestCompletePage')
        .then(module => ({
            default: module.RequestCompletePage,
        }))
);


// ========================================
// 브랜드 및 콘텐츠 페이지
// ========================================

const AboutPage = lazy(() =>
    import('../pages/about/AboutPage')
        .then(module => ({
            default: module.AboutPage,
        }))
);

const LookbookPage = lazy(() =>
    import('../pages/lookbook/LookbookPage')
        .then(module => ({
            default: module.LookbookPage,
        }))
);

const LookbookDetailPage = lazy(() =>
    import('../pages/lookbook/LookbookDetailPage')
        .then(module => ({
            default: module.LookbookDetailPage,
        }))
);

const BoardPage = lazy(() =>
    import('../pages/board/BoardPage')
        .then(module => ({
            default: module.BoardPage,
        }))
);


// ========================================
// 페이지 공통 로딩 처리
// ========================================

const renderPage = (
    page: ReactElement,
    message = '페이지를 불러오고 있습니다.'
) => {

    return (
        <Suspense
            fallback={
                <div
                    className="system-loading"
                    role="status"
                >
                    {message}
                </div>
            }
        >
            {page}
        </Suspense>
    );
};


// ========================================
// 전체 페이지 라우터
// ========================================

export default function AppRouter() {

    return (
        <BrowserRouter>

            <Routes>

                <Route element={<RootLayout />}>

                    {/* 메인 */}
                    <Route
                        index
                        element={<HomePage />}
                    />

                    {/* 브랜드 소개 */}
                    <Route
                        path={paths.about}
                        element={renderPage(<AboutPage />)}
                    />

                    {/* 전체 상품 목록 */}
                    <Route
                        path={paths.shop}
                        element={renderPage(
                            <ProductListPage />,
                            '상품을 불러오고 있습니다.'
                        )}
                    />

                    {/* 카테고리별 상품 목록 */}
                    <Route
                        path={paths.category}
                        element={renderPage(
                            <ProductListPage />,
                            '상품을 불러오고 있습니다.'
                        )}
                    />

                    {/* 상품 상세 */}
                    <Route
                        path={paths.product}
                        element={renderPage(
                            <ProductDetailPage />,
                            '상품 정보를 불러오고 있습니다.'
                        )}
                    />

                    {/* 룩북 */}
                    <Route
                        path={paths.lookbook}
                        element={renderPage(<LookbookPage />)}
                    />

                    <Route
                        path={paths.lookbookDetail}
                        element={renderPage(<LookbookDetailPage />)}
                    />

                    {/* 게시판 */}
                    <Route
                        path={paths.board}
                        element={renderPage(<BoardPage />)}
                    />

                    {/* 상품 검색 */}
                    <Route
                        path={paths.search}
                        element={renderPage(<SearchPage />)}
                    />

                    {/* 맞춤 상품 찾기 */}
                    <Route
                        path={paths.fit}
                        element={renderPage(<FitPage />)}
                    />

                    {/* 로그인 */}
                    <Route
                        path={paths.login}
                        element={renderPage(<LoginPage />)}
                    />

                    {/* 회원가입 */}
                    <Route
                        path={paths.signup}
                        element={renderPage(<SignupPage />)}
                    />

                    {/* 비밀번호 찾기 */}
                    <Route
                        path={paths.findAccount}
                        element={renderPage(<FindAccountPage />)}
                    />

                    {/* 장바구니 */}
                    <Route
                        path={paths.cart}
                        element={renderPage(<CartPage />)}
                    />

                    {/* 위시리스트 이동 */}
                    <Route
                        path={paths.wishlist}
                        element={
                            <Navigate
                                to={paths.myWishlist}
                                replace
                            />
                        }
                    />


                    {/* ========================================
                        로그인 후 접근 가능한 페이지
                    ======================================== */}

                    <Route element={<ProtectedRoute />}>

                        {/* 결제 */}
                        <Route
                            path={paths.checkout}
                            element={renderPage(<CheckoutPage />)}
                        />

                        {/* 주문 완료 */}
                        <Route
                            path={paths.orderComplete}
                            element={renderPage(<OrderCompletePage />)}
                        />

                        {/* 마이페이지 */}
                        <Route
                            path={paths.my}
                            element={<MyPageLayout />}
                        >

                            <Route
                                index
                                element={renderPage(<MyPage />)}
                            />

                            {/* 반려견 정보는 마이페이지에서 관리 */}
                            <Route
                                path={paths.pets}
                                element={
                                    <Navigate
                                        to={paths.my}
                                        replace
                                    />
                                }
                            />

                            <Route
                                path={paths.myWishlist}
                                element={renderPage(<WishlistPage />)}
                            />

                            <Route
                                path={paths.addresses}
                                element={renderPage(<AddressesPage />)}
                            />

                            <Route
                                path={paths.profile}
                                element={renderPage(<ProfilePage />)}
                            />

                            <Route
                                path={paths.orders}
                                element={renderPage(<OrdersPage />)}
                            />

                            <Route
                                path={paths.requests}
                                element={renderPage(<RequestsPage />)}
                            />

                            <Route
                                path={paths.inquiries}
                                element={renderPage(<InquiriesPage />)}
                            />

                            <Route
                                path={paths.reviews}
                                element={renderPage(<ReviewsPage />)}
                            />

                            <Route
                                path={paths.restock}
                                element={renderPage(<RestockPage />)}
                            />

                            <Route
                                path={paths.withdrawal}
                                element={renderPage(<WithdrawalPage />)}
                            />

                            <Route
                                path={paths.coupons}
                                element={renderPage(<CouponsPage />)}
                            />

                            <Route
                                path={paths.points}
                                element={renderPage(<PointsPage />)}
                            />

                        </Route>

                        {/* 주문 상세 */}
                        <Route
                            path={paths.order}
                            element={renderPage(<OrderDetailPage />)}
                        />

                        {/* 선물 배송지 등록 */}
                        <Route
                            path={paths.giftReceive}
                            element={renderPage(<GiftReceivePage />)}
                        />

                        {/* 교환 및 반품 신청 */}
                        <Route
                            path={paths.requestApplication}
                            element={renderPage(
                                <RequestApplicationPage />
                            )}
                        />

                        {/* 교환 및 반품 접수 완료 */}
                        <Route
                            path={paths.requestComplete}
                            element={renderPage(
                                <RequestCompletePage />
                            )}
                        />

                    </Route>

                    {/* 존재하지 않는 페이지 */}
                    <Route
                        path="*"
                        element={<NotFoundPage />}
                    />

                </Route>

            </Routes>

        </BrowserRouter>
    );
}
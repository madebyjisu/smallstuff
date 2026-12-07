import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import RootLayout from '../layouts/RootLayout'
import MyPageLayout from '../layouts/MyPageLayout'

import RequestApplicationPage from '../pages/orders/RequestApplicationPage'
import NotFoundPage from '../pages/system/NotFoundPage'
import PageTitle from '../pages/system/PageTitle'
import ProtectedRoute from './ProtectedRoute'
import { paths } from './paths'
import { HomePage } from '../pages/home/HomePage';
import { FitPage } from '../pages/fit/FitPage';

import { CartPage } from '../pages/cart/CartPage';

import { WishlistPage } from '../pages/mypage/WishlistPage';

import { LoginPage, SignupPage, FindAccountPage, } from '../pages/auth/AuthPages';

import { MyPage } from '../pages/mypage/MyPage';

import { CheckoutPage } from '../pages/checkout/CheckoutPage';

import { OrderCompletePage } from '../pages/checkout/OrderCompletePage';

import { OrdersPage } from '../pages/orders/OrdersPage';

import { OrderDetailPage } from '../pages/orders/OrderDetailPage';

import { RequestCompletePage } from '../pages/orders/RequestCompletePage';

import { RequestsPage } from '../pages/orders/RequestsPage';

import { AddressesPage } from '../pages/mypage/AddressesPage';

import { ProfilePage } from '../pages/mypage/ProfilePage';

import { GiftReceivePage } from '../pages/checkout/GiftReceivePage';

import { SearchPage } from '../pages/shop/SearchPage';

import { ReviewsPage } from '../pages/mypage/ReviewsPage';

import { InquiriesPage } from '../pages/mypage/InquiriesPage';

import { RestockPage } from '../pages/mypage/RestockPage';

import { WithdrawalPage } from '../pages/mypage/WithdrawalPage';

import { AboutPage } from '../pages/about/AboutPage';

import { LookbookPage } from '../pages/lookbook/LookbookPage';

import { LookbookDetailPage } from '../pages/lookbook/LookbookDetailPage';

import { BoardPage } from '../pages/board/BoardPage';

const CategoryPage = lazy(() => import('../pages/shop/ShopPages').then(module => ({ default: module.CategoryPage })))
const ProductPage = lazy(() => import('../pages/shop/ShopPages').then(module => ({ default: module.ProductPage })))

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<RootLayout />}>
          <Route index element={<HomePage />} />
          <Route path={paths.about} element={<AboutPage />} />
          <Route path={paths.shop} element={<Suspense fallback={<p>Loading...</p>}><CategoryPage /></Suspense>} />
          <Route path={paths.category} element={<Suspense fallback={<p role="status">Loading category...</p>}><CategoryPage /></Suspense>} />
          <Route path={paths.product} element={<Suspense fallback={<p role="status">Loading product...</p>}><ProductPage /></Suspense>} />
          <Route path={paths.lookbook} element={<LookbookPage />} />
          <Route path={paths.lookbookDetail} element={<LookbookDetailPage />} />
          <Route path={paths.board}  element={<BoardPage />} />
          <Route path={paths.search} element={<SearchPage />} />
          <Route path={paths.fit} element={<FitPage />} />
          <Route path={paths.login} element={<LoginPage />} />
          <Route path={paths.signup} element={<SignupPage />} />
          <Route path={paths.findAccount} element={<FindAccountPage />} />
          <Route path={paths.cart} element={<CartPage />} />
          <Route path={paths.wishlist} element={<Navigate to={paths.myWishlist} replace />} />
          <Route element={<ProtectedRoute />}>
            <Route path={paths.checkout} element={<CheckoutPage />} />
            <Route path={paths.orderComplete} element={<OrderCompletePage />} />
            <Route path={paths.my} element={<MyPageLayout />}>
              <Route index element={<MyPage />} />
              <Route path={paths.pets} element={<PageTitle title="Pet profiles" />} />
              <Route path={paths.myWishlist} element={<WishlistPage />} />
              <Route path={paths.addresses} element={<AddressesPage />} />
              <Route path={paths.profile} element={<ProfilePage />} />
              <Route path={paths.orders} element={<OrdersPage />} />
              <Route path={paths.requests} element={<RequestsPage />} />
              <Route path={paths.inquiries} element={<InquiriesPage />} />
              <Route path={paths.reviews} element={<ReviewsPage />} />
              <Route path={paths.restock} element={<RestockPage />} />
              <Route path={paths.withdrawal} element={<WithdrawalPage />} />
            </Route>
            <Route path={paths.order} element={<OrderDetailPage />} />

            <Route path={paths.giftReceive} element={<GiftReceivePage />} />

            {/* 교환 및 반품 신청 */}
            <Route path={paths.requestApplication} element={<RequestApplicationPage />} />

            {/* 교환 및 반품 접수 완료 */}
            <Route path={paths.requestComplete} element={<RequestCompletePage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

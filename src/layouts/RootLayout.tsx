import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';

import ScrollToTop from '../router/ScrollToTop';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';

import { subscribePet } from '../store/petStore';
import { subscribeWishlist } from '../store/wishlistStore';
import { subscribeCart } from '../store/cartStore';
import { subscribeCheckout } from '../store/checkoutStore';
import { subscribeAddresses } from '../store/addressStore';
import { subscribeOrders } from '../store/orderHistoryStore';
import { subscribeRequests } from '../store/requestStore';
import { TopButton } from '../components/TopButton';
import { subscribeBenefits } from '../store/benefitStore';

export default function RootLayout() {

    // 로그인 상태에 따른 반려견 정보 관리
    useEffect(() => {

        return subscribePet();

    }, []);

    // 로그인 상태에 따른 위시리스트 관리
    useEffect(() => {

        return subscribeWishlist();

    }, []);

    // 로그인한 회원의 장바구니 정보 관리
    useEffect(() => {

        return subscribeCart();

    }, []);

    // 회원 변경 시 결제 정보 초기화
    useEffect(() => {

        return subscribeCheckout();

    }, []);

    // 로그인한 회원의 배송지 정보 관리
    useEffect(() => {

        return subscribeAddresses();

    }, []);

    // 로그인한 회원의 주문내역 관리
    useEffect(() => {

        return subscribeOrders();

    }, []);

    // 교환 및 반품 신청 내역 관리
    useEffect(() => {

        return subscribeRequests();

    }, []);

    // 회원별 쿠폰 및 적립금 관리
    useEffect(() => {

        return subscribeBenefits();

    }, []);

    return (
        <>
            <ScrollToTop />

            <Header />

            <main>
                <Outlet />
            </main>

            <Footer />

            <TopButton />

        </>
    );
}
import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';

import ScrollToTop from '../router/ScrollToTop';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';

import { subscribePet } from '../store/petStore';
import { subscribeWishlist } from '../store/wishlistStore';
import { subscribeCart } from '../store/cartStore';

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

    return (
        <>
            <ScrollToTop />

            <Header />

            <main>
                <Outlet />
            </main>

            <Footer />
        </>
    );
}
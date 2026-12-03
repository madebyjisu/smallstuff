import { create } from 'zustand';

import { onAuthStateChanged } from 'firebase/auth';

import {
    collection,
    onSnapshot,
    query,
    orderBy,
} from 'firebase/firestore';

import { auth, db } from '../firebase/config';

import type { OrderRecord } from '../types/order';

// 주문내역 스토어 타입
interface OrderHistoryStore {
    uid: string | null;
    orders: OrderRecord[];
    loading: boolean;
    error: string;
}

// 주문내역 전역 상태 관리
export const useOrderHistoryStore =
    create<OrderHistoryStore>(() => ({

        uid: null,
        orders: [],
        loading: true,
        error: '',

    }));

// 로그인한 회원의 주문내역 불러오기
export const subscribeOrders = () => {

    let unsubscribeOrders:
        (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(
        auth,
        (user) => {

            // 이전 회원의 주문 정보 구독 해제
            unsubscribeOrders?.();

            // 로그아웃 상태
            if (!user) {

                useOrderHistoryStore.setState({
                    uid: null,
                    orders: [],
                    loading: false,
                    error: '',
                });

                return;
            }

            // 회원 변경 시 기존 정보 초기화
            useOrderHistoryStore.setState({
                uid: user.uid,
                orders: [],
                loading: true,
                error: '',
            });

            // 회원별 주문내역 경로
            const ordersRef = collection(
                db,
                'users',
                user.uid,
                'orders'
            );

            // 최근 주문부터 정렬
            const ordersQuery = query(
                ordersRef,
                orderBy('createdAt', 'desc')
            );

            // Firestore 주문내역 실시간 감지
            unsubscribeOrders = onSnapshot(

                ordersQuery,

                (snapshot) => {

                    // 다른 회원으로 변경됐는지 확인
                    if (
                        useOrderHistoryStore.getState().uid !==
                        user.uid
                    ) return;

                    const orders = snapshot.docs.map(
                        (item) => ({
                            ...item.data(),
                            id: item.id,
                        }) as OrderRecord
                    );

                    useOrderHistoryStore.setState({
                        orders,
                        loading: false,
                        error: '',
                    });

                },

                (err) => {

                    if (
                        useOrderHistoryStore.getState().uid !==
                        user.uid
                    ) return;

                    console.error(err);

                    useOrderHistoryStore.setState({
                        orders: [],
                        loading: false,
                        error: '주문내역을 불러오지 못했습니다.',
                    });

                }

            );

        }
    );

    return () => {
        unsubscribeAuth();
        unsubscribeOrders?.();
    };
};
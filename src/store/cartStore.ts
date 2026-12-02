import { create } from 'zustand';

import { onAuthStateChanged } from 'firebase/auth';

import {
    collection,
    doc,
    onSnapshot,
    runTransaction,
    updateDoc,
    deleteDoc,
    writeBatch,
} from 'firebase/firestore';

import { auth, db } from '../firebase/config';

import type {
    CartItem,
    CartOption,
} from '../types/cart';

import {
    getCartId,
    getCartDetails,
} from '../utils/cartUtils';

interface CartStore {
    uid: string | null;
    items: CartItem[];
    loading: boolean;
    error: string;

    addCart: (
        option: CartOption,
        quantity: number
    ) => Promise<void>;

    updateQuantity: (
        id: string,
        quantity: number
    ) => Promise<void>;

    removeCart: (id: string) => Promise<void>;

    removeSelected: (
        ids: string[]
    ) => Promise<void>;
}

// 현재 로그인한 회원 확인
const checkUser = (uid: string | null) => {

    if (!uid || auth.currentUser?.uid !== uid) {
        throw new Error('로그인이 필요합니다.');
    }

    return uid;
};

export const useCartStore =
    create<CartStore>((_set, get) => ({

        uid: null,
        items: [],
        loading: true,
        error: '',

        // 장바구니 상품 등록
        addCart: async (option, quantity) => {

            const { uid, loading, error } = get();

            const userId = checkUser(uid);

            if (loading || error) {
                throw new Error(
                    '장바구니 정보를 확인해 주세요.'
                );
            }

            // 선택한 상품 구매 가능 여부 확인
            const details = getCartDetails(option);

            if (!details?.canPurchase) {
                throw new Error(
                    '구매 가능한 상품 옵션을 선택해 주세요.'
                );
            }

            if (
                !Number.isInteger(quantity) ||
                quantity < 1 ||
                quantity > 99
            ) {
                throw new Error('수량을 확인해 주세요.');
            }

            const id = getCartId(option);

            const itemRef = doc(
                db,
                'users',
                userId,
                'cart',
                id
            );

            // 동일한 상품 옵션은 수량만 증가
            await runTransaction(db, async (transaction) => {

                const snapshot =
                    await transaction.get(itemRef);

                const previousQuantity = snapshot.exists()
                    ? Number(snapshot.data().quantity)
                    : 0;

                const nextQuantity =
                    previousQuantity + quantity;

                if (nextQuantity > 99) {
                    throw new Error(
                        '상품은 최대 99개까지 담을 수 있습니다.'
                    );
                }

                transaction.set(itemRef, {
                    productId: option.productId,
                    variantId: option.variantId,
                    sizeOptionId: option.sizeOptionId,
                    shippingOptionId: option.shippingOptionId,
                    quantity: nextQuantity,
                });

            });

        },

        // 상품 수량 변경
        updateQuantity: async (id, quantity) => {

            const userId = checkUser(get().uid);

            if (
                !Number.isInteger(quantity) ||
                quantity < 1 ||
                quantity > 99
            ) return;

            const itemRef = doc(
                db,
                'users',
                userId,
                'cart',
                id
            );

            await updateDoc(itemRef, {
                quantity,
            });

        },

        // 개별 상품 삭제
        removeCart: async (id) => {

            const userId = checkUser(get().uid);

            await deleteDoc(
                doc(db, 'users', userId, 'cart', id)
            );

        },

        // 선택한 상품 일괄 삭제
        removeSelected: async (ids) => {

            const userId = checkUser(get().uid);

            if (ids.length === 0) return;

            const batch = writeBatch(db);

            ids.forEach((id) => {

                batch.delete(
                    doc(db, 'users', userId, 'cart', id)
                );

            });

            await batch.commit();

        },

    }));

// 로그인한 회원의 장바구니 불러오기
export const subscribeCart = () => {

    let unsubscribeItems: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(
        auth,
        (user) => {

            unsubscribeItems?.();

            // 로그아웃 상태
            if (!user) {

                useCartStore.setState({
                    uid: null,
                    items: [],
                    loading: false,
                    error: '',
                });

                return;
            }

            // 회원 변경 시 이전 데이터 초기화
            useCartStore.setState({
                uid: user.uid,
                items: [],
                loading: true,
                error: '',
            });

            const cartRef = collection(
                db,
                'users',
                user.uid,
                'cart'
            );

            // 장바구니 데이터 실시간 감지
            unsubscribeItems = onSnapshot(
                cartRef,
                (snapshot) => {

                    if (
                        useCartStore.getState().uid !==
                        user.uid
                    ) return;

                    const items = snapshot.docs.map(
                        (item) => ({
                            ...item.data(),
                            id: item.id,
                        }) as CartItem
                    );

                    useCartStore.setState({
                        items,
                        loading: false,
                        error: '',
                    });

                },
                (err) => {

                    if (
                        useCartStore.getState().uid !==
                        user.uid
                    ) return;

                    console.error(err);

                    useCartStore.setState({
                        items: [],
                        loading: false,
                        error: '장바구니를 불러오지 못했습니다.',
                    });

                }
            );

        }
    );

    return () => {
        unsubscribeAuth();
        unsubscribeItems?.();
    };
};
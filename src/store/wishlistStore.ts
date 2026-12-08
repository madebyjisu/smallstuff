import { create } from 'zustand';
import { onAuthStateChanged } from 'firebase/auth';

import { collection, doc, onSnapshot, setDoc, deleteDoc, writeBatch, } from 'firebase/firestore';

import { auth, db } from '../firebase/config';

// 위시리스트 상품 타입
export interface WishlistItem {
    productId: string;
    variantId: string;
}

// 위시리스트 스토어 타입
interface WishlistStore {
    uid: string | null;
    items: WishlistItem[];
    loading: boolean;
    error: string;

    toggleWishlist: (
        productId: string,
        variantId: string
    ) => Promise<void>;
}

// 상품과 색상을 조합한 고유 ID
const getWishlistId = (
    productId: string,
    variantId: string
) => {
    return encodeURIComponent(
        JSON.stringify([productId, variantId])
    );
};

// 위시리스트 전역 상태 관리
export const useWishlistStore =
    create<WishlistStore>((_set, get) => ({

        uid: null,
        items: [],
        loading: true,
        error: '',

        // 위시리스트 등록 및 해제
        toggleWishlist: async (productId, variantId) => {

            const {
                uid,
                items,
                loading,
                error,
            } = get();

            // 로그인 상태 확인
            if (!uid || auth.currentUser?.uid !== uid) {
                throw new Error('로그인이 필요합니다.');
            }

            if (loading || error) {
                throw new Error(
                    '위시리스트를 불러오지 못했습니다.'
                );
            }

            // 이미 등록된 상품인지 확인
            const exists = items.some(
                (item) =>
                    item.productId === productId &&
                    item.variantId === variantId
            );

            // Firestore 문서 위치
            const itemRef = doc(
                db,
                'users',
                uid,
                'wishlist',
                getWishlistId(productId, variantId)
            );

            if (exists) {

                // 이미 등록된 경우 삭제
                await deleteDoc(itemRef);

            } else {

                // 등록되지 않은 경우 추가
                await setDoc(itemRef, {
                    productId,
                    variantId,
                });

            }

        },

    }));

// 로그인한 회원의 위시리스트 불러오기
export const subscribeWishlist = () => {

    let unsubscribeItems: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(
        auth,
        (user) => {

            // 이전 회원 데이터 구독 해제
            unsubscribeItems?.();

            // 로그아웃 상태
            if (!user) {

                useWishlistStore.setState({
                    uid: null,
                    items: [],
                    loading: false,
                    error: '',
                });

                return;
            }

            // 현재 회원의 데이터로 초기화
            useWishlistStore.setState({
                uid: user.uid,
                items: [],
                loading: true,
                error: '',
            });

            const wishlistRef = collection(
                db,
                'users',
                user.uid,
                'wishlist'
            );

            // Firestore 위시리스트 실시간 감지
            unsubscribeItems = onSnapshot(
                wishlistRef,
                (snapshot) => {

                    // 계정이 변경된 경우 반영하지 않음
                    if (
                        useWishlistStore.getState().uid !==
                        user.uid
                    ) return;

                    const items = snapshot.docs.map(
                        (item) =>
                            item.data() as WishlistItem
                    );

                    useWishlistStore.setState({
                        items,
                        loading: false,
                        error: '',
                    });

                },
                (error) => {

                    if (
                        useWishlistStore.getState().uid !==
                        user.uid
                    ) return;

                    console.error(error);

                    useWishlistStore.setState({
                        items: [],
                        loading: false,
                        error: '위시리스트를 불러오지 못했습니다.',
                    });

                }
            );

        }
    );

    // 컴포넌트 종료 시 구독 해제
    return () => {

        unsubscribeAuth();
        unsubscribeItems?.();

    };
};

// 위시리스트 선택 상품 일괄 삭제
export const removeWishlistItems = async (
    targets: WishlistItem[]
) => {

    const { uid, items, loading, error } =
        useWishlistStore.getState();

    if (!uid || auth.currentUser?.uid !== uid) {
        throw new Error('로그인이 필요합니다.');
    }

    if (loading || error) {
        throw new Error(
            '위시리스트 정보를 확인해 주세요.'
        );
    }

    // 현재 등록되어 있는 상품만 삭제
    const ids = [...new Set(

        targets.filter((target) =>
            items.some((item) =>
                item.productId === target.productId &&
                item.variantId === target.variantId
            )
        ).map((item) =>
            getWishlistId(
                item.productId,
                item.variantId
            )
        )

    )];

    // Firestore 일괄 작업 제한을 고려해 분할 처리
    for (let i = 0; i < ids.length; i += 450) {

        if (auth.currentUser?.uid !== uid) {
            throw new Error(
                '로그인 정보를 확인해 주세요.'
            );
        }

        const batch = writeBatch(db);

        ids.slice(i, i + 450).forEach((id) => {

            batch.delete(
                doc(
                    db,
                    'users',
                    uid,
                    'wishlist',
                    id
                )
            );

        });

        await batch.commit();

    }

};
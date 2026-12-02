import { create } from 'zustand';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import type { PetInfo } from '../types/pet';

// 반려견 정보 스토어 타입
interface PetStore {
    uid: string | null;
    pet: PetInfo | null;
    loading: boolean;
    error: string;

    savePet: (pet: PetInfo) => Promise<void>;
}

// 반려견 정보 전역 상태 관리
export const usePetStore = create<PetStore>((set, get) => ({
    uid: null,
    pet: null,
    loading: true,
    error: '',

    // 반려견 정보 저장
    savePet: async (pet) => {
        const { uid, loading, error } = get();

        // 현재 로그인한 사용자인지 확인
        if (!uid || auth.currentUser?.uid !== uid) {
            throw new Error('로그인이 필요합니다');
        }
        if (loading || error) {
            throw new Error('반려견 정보를 먼저 불러와주세요.');
        }

        // firestore 사용자 문서 위치
        const userRef = doc(db, 'users', uid);

        // 반려견 정보 저장
        await setDoc(
            userRef,
            { pet },
            { mergeFields: ['pet'] }
        );

        // 같은 계정으로 로그인 중인 경우만 상태 변경
        if (get().uid === uid) {
            set({ pet });
        }
    },
}));

// 로그인 상태와 반려견 정보 연동
export const subscribePet = () => {
    // 기존 Firestore 구독 해제 함수
    let unsubscribePet: (() => void) | undefined;

    // firebase 로그인 상태 감지
    const unsubscribeAuth = onAuthStateChanged(
        auth,
        (user) => {
            // 이전 회원 정보 구독 해제
            unsubscribePet?.();

            // 로그아웃 상태
            if (!user) {
                usePetStore.setState({
                    uid: null,
                    pet: null,
                    loading: false,
                    error: '',
                });
                return;
            }

            // 새로운 회원 정보 불러오기
            usePetStore.setState({
                uid: user.uid,
                pet: null,
                loading: true,
                error: '',
            });

            const userRef = doc(
                db,
                'users',
                user.uid
            );

            // Firestore 데이터 변경 감지
            unsubscribePet = onSnapshot(
                userRef,
                (snapshot) => {
                    // 다른계정으로 변경됐는지 확인
                    if (
                        usePetStore.getState().uid !== user.uid
                    ) return;

                    const pet = snapshot.exists()
                        ? snapshot.data().pet as PetInfo | undefined
                        : null;

                    usePetStore.setState({
                        pet: pet ?? null,
                        loading: false,
                        error: '',
                    });
                },
                (error) => {
                    if (
                        usePetStore.getState().uid !== user.uid
                    ) return;

                    console.error(error);

                    usePetStore.setState({
                        pet: null,
                        loading: false,
                        error: '반려견 정보를 불러오지 못했습니다.',
                    });
                }
            );
        }
    );

    // 컴포넌트 종료 시 구독 해제
    return () => {
        unsubscribeAuth();
        unsubscribePet?.();
    };
};

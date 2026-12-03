import { create } from 'zustand';

import { onAuthStateChanged } from 'firebase/auth';

import { collection, doc, onSnapshot, addDoc, deleteDoc, updateDoc, } from 'firebase/firestore';

import { auth, db } from '../firebase/config';

import type { AddressInfo, SavedAddress, } from '../types/checkout';

// 배송지 스토어 타입
interface AddressStore {
    uid: string | null;
    addresses: SavedAddress[];
    loading: boolean;
    error: string;
}

// 배송지 전역 상태 관리
export const useAddressStore =
    create<AddressStore>(() => ({

        uid: null,
        addresses: [],
        loading: true,
        error: '',

    }));

// 현재 로그인한 회원 확인
const checkUser = () => {

    const {
        uid,
        loading,
        error,
    } = useAddressStore.getState();

    if (!uid || auth.currentUser?.uid !== uid) {
        throw new Error('로그인이 필요합니다.');
    }

    if (loading || error) {
        throw new Error(
            '배송지 정보를 불러오지 못했습니다.'
        );
    }

    return uid;
};

// 배송지 등록 및 수정
export const saveAddress = async (
    address: AddressInfo,
    addressId?: string
) => {

    const uid = checkUser();

    // 입력한 배송지 정보 정리
    const data: AddressInfo = {
        recipient: address.recipient.trim(),
        phone: address.phone.replace(/[\s-]/g, ''),
        postcode: address.postcode.trim(),
        address: address.address.trim(),
        detailAddress: address.detailAddress.trim(),
    };

    // 배송지 유효성 검사
    if (
        !data.recipient ||
        !/^\d{9,11}$/.test(data.phone) ||
        !/^\d{5}$/.test(data.postcode) ||
        !data.address ||
        !data.detailAddress
    ) {
        throw new Error(
            '수령인, 연락처 및 주소를 모두 확인해 주세요.'
        );
    }

    const { addresses } =
        useAddressStore.getState();

    // 수정할 배송지 확인
    if (
        addressId &&
        !addresses.some(
            (item) => item.id === addressId
        )
    ) {
        throw new Error(
            '수정할 배송지를 찾을 수 없습니다.'
        );
    }

    // 동일한 배송지 중복 등록 방지
    const exists = addresses.some(
        (item) =>
            item.id !== addressId &&
            item.recipient === data.recipient &&
            item.phone === data.phone &&
            item.postcode === data.postcode &&
            item.address === data.address &&
            item.detailAddress === data.detailAddress
    );

    if (exists) {

        if (addressId) {
            throw new Error(
                '이미 등록된 배송지입니다.'
            );
        }

        return;
    }

    if (auth.currentUser?.uid !== uid) {
        throw new Error(
            '로그인 정보를 확인해 주세요.'
        );
    }

    // 기존 배송지 수정
    if (addressId) {

        await updateDoc(
            doc(
                db,
                'users',
                uid,
                'addresses',
                addressId
            ),
            { ...data }
        );

        return;
    }

    // 새로운 배송지 등록
    await addDoc(
        collection(
            db,
            'users',
            uid,
            'addresses'
        ),
        data
    );

};

// 배송지 삭제
export const removeAddress = async (
    id: string
) => {

    const uid = checkUser();

    await deleteDoc(
        doc(db, 'users', uid, 'addresses', id)
    );
};

// 회원별 배송지 정보 불러오기
export const subscribeAddresses = () => {

    let unsubscribeItems:
        (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(
        auth,
        (user) => {

            // 이전 회원의 데이터 구독 해제
            unsubscribeItems?.();

            // 로그아웃 상태
            if (!user) {

                useAddressStore.setState({
                    uid: null,
                    addresses: [],
                    loading: false,
                    error: '',
                });

                return;
            }

            // 현재 회원 정보 초기화
            useAddressStore.setState({
                uid: user.uid,
                addresses: [],
                loading: true,
                error: '',
            });

            const addressRef = collection(
                db,
                'users',
                user.uid,
                'addresses'
            );

            // 배송지 정보 실시간 감지
            unsubscribeItems = onSnapshot(
                addressRef,
                (snapshot) => {

                    if (
                        useAddressStore.getState().uid !==
                        user.uid
                    ) return;

                    const addresses = snapshot.docs.map(
                        (item) => ({
                            ...item.data(),
                            id: item.id,
                        }) as SavedAddress
                    );

                    useAddressStore.setState({
                        addresses,
                        loading: false,
                        error: '',
                    });

                },
                (err) => {

                    if (
                        useAddressStore.getState().uid !==
                        user.uid
                    ) return;

                    console.error(err);

                    useAddressStore.setState({
                        addresses: [],
                        loading: false,
                        error: '배송지를 불러오지 못했습니다.',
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
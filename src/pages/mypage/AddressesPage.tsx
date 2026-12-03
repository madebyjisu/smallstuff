import { useState, useRef } from 'react';

import type { FormEvent } from 'react';

import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Modal } from '../../components/Modal';
import { MemberProfile } from '../../components/MemberProfile';

import { auth } from '../../firebase/config';

import {
    useAddressStore,
    saveAddress,
    removeAddress,
} from '../../store/addressStore';

import type {
    AddressInfo,
    SavedAddress,
} from '../../types/checkout';

import '../scss/MyPage.scss';
import '../scss/AddressesPage.scss';


// 카카오 주소 검색 타입
interface PostcodeWindow extends Window {

    kakao?: {
        Postcode: new (options: {

            oncomplete: (data: {
                zonecode: string;
                address: string;
            }) => void;

        }) => {
            open: () => void;
        };
    };

}


// 배송지 초기값
const initialAddress: AddressInfo = {
    recipient: '',
    phone: '',
    postcode: '',
    address: '',
    detailAddress: '',
};


// 배송지 관리 페이지
export const AddressesPage = () => {

    const uid = useAddressStore(
        (state) => state.uid
    );

    return (
        <AddressContent
            key={uid || 'guest'}
        />
    );

};


// 배송지 관리 콘텐츠
const AddressContent = () => {

    const {
        uid,
        addresses,
        loading,
        error: loadError,
    } = useAddressStore();

    // 현재 로그인한 회원 확인
    const isCurrentUser =
        !!uid &&
        uid === auth.currentUser?.uid;

    const ready =
        isCurrentUser &&
        !loading &&
        !loadError;

    // 모달 종류
    const [modalType, setModalType] =
        useState<'create' | 'edit' | 'delete' | null>(
            null
        );

    // 선택한 배송지
    const [selectedId, setSelectedId] =
        useState<string | null>(null);

    // 입력한 배송지 정보
    const [address, setAddress] =
        useState<AddressInfo>({
            ...initialAddress,
        });

    // 저장 상태
    const [saving, setSaving] =
        useState(false);

    const [error, setError] =
        useState('');

    const [message, setMessage] =
        useState('');

    // 중복 저장 방지
    const lock = useRef(false);


    // 배송지 등록 모달 열기
    const openCreate = () => {

        setSelectedId(null);

        setAddress({
            ...initialAddress,
        });

        setError('');
        setMessage('');
        setModalType('create');

    };


    // 배송지 수정 모달 열기
    const openEdit = (
        item: SavedAddress
    ) => {

        setSelectedId(item.id);

        setAddress({
            recipient: item.recipient,
            phone: item.phone,
            postcode: item.postcode,
            address: item.address,
            detailAddress: item.detailAddress,
        });

        setError('');
        setMessage('');
        setModalType('edit');

    };


    // 배송지 삭제 모달 열기
    const openDelete = (
        item: SavedAddress
    ) => {

        setSelectedId(item.id);

        setError('');
        setMessage('');
        setModalType('delete');

    };


    // 모달 닫기
    const closeModal = () => {

        if (lock.current) return;

        setModalType(null);
        setSelectedId(null);
        setError('');

    };


    // 배송지 입력값 변경
    const handleChange = (
        key: keyof AddressInfo,
        value: string
    ) => {

        setAddress((prev) => ({
            ...prev,
            [key]: value,
        }));

        setError('');

    };


    // 카카오 주소찾기
    const handleSearchAddress = () => {

        const Postcode =
            (window as PostcodeWindow)
                .kakao?.Postcode;

        if (!Postcode) {

            setError(
                '주소 검색을 불러오지 못했습니다. 직접 입력해 주세요.'
            );

            return;
        }

        try {

            new Postcode({

                oncomplete: (data) => {

                    if (
                        lock.current ||
                        auth.currentUser?.uid !== uid
                    ) return;

                    setAddress((prev) => ({

                        ...prev,

                        postcode: data.zonecode,
                        address: data.address,
                        detailAddress: '',

                    }));

                    setError('');

                    document
                        .getElementById(
                            'saved-detail-address'
                        )
                        ?.focus();

                },

            }).open();

        } catch {

            setError(
                '주소 검색을 실행하지 못했습니다.'
            );

        }

    };


    // 배송지 등록 및 수정
    const handleSave = async (
        e: FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();

        if (
            lock.current ||
            !ready ||
            auth.currentUser?.uid !== uid
        ) return;

        if (
            modalType === 'edit' &&
            !selectedId
        ) return;

        lock.current = true;

        setSaving(true);
        setError('');

        try {

            await saveAddress(
                address,
                modalType === 'edit'
                    ? selectedId!
                    : undefined
            );

            setMessage(
                modalType === 'edit'
                    ? '배송지가 수정되었습니다.'
                    : '배송지 목록에 반영되었습니다.'
            );

            setModalType(null);
            setSelectedId(null);

        } catch (err) {

            console.error(err);

            setError(
                err instanceof Error
                    ? err.message
                    : '배송지를 저장하지 못했습니다.'
            );

        } finally {

            lock.current = false;
            setSaving(false);

        }

    };


    // 배송지 삭제
    const handleDelete = async () => {

        if (
            lock.current ||
            !ready ||
            !selectedId ||
            auth.currentUser?.uid !== uid
        ) return;

        lock.current = true;

        setSaving(true);
        setError('');

        try {

            await removeAddress(selectedId);

            setMessage(
                '배송지가 삭제되었습니다.'
            );

            setModalType(null);
            setSelectedId(null);

        } catch {

            setError(
                '배송지를 삭제하지 못했습니다.'
            );

        } finally {

            lock.current = false;
            setSaving(false);

        }

    };


    return (
        <div className="mypage-main addresses-page">

            {/* 공통 회원 프로필 */}
            <section className="mypage-profile">

                <MemberProfile />

            </section>


            {/* 배송지 관리 */}
            <section className="addresses-content">

                <div className="addresses-heading">

                    <div className="addresses-title">

                        <h1>배송지 관리</h1>

                        <span>
                            {ready
                                ? addresses.length
                                : '-'}개
                        </span>

                    </div>

                    <Button
                        width={170}
                        disabled={!ready}
                        onClick={openCreate}
                    >
                        배송지 추가
                    </Button>

                </div>


                {/* 저장 및 삭제 안내 */}
                {message && (

                    <p
                        className="addresses-message"
                        role="status"
                    >
                        {message}
                    </p>

                )}


                {/* 배송지 목록 */}
                {loading || !isCurrentUser ? (

                    <div className="addresses-empty">
                        배송지를 불러오는 중입니다.
                    </div>

                ) : loadError ? (

                    <div
                        className="addresses-empty"
                        role="alert"
                    >
                        {loadError}
                    </div>

                ) : addresses.length === 0 ? (

                    <div className="addresses-empty">

                        <p>
                            등록된 배송지가 없습니다.
                        </p>

                        <Button
                            variant="outline"
                            width={170}
                            onClick={openCreate}
                        >
                            배송지 등록
                        </Button>

                    </div>

                ) : (

                    <div className="addresses-list">

                        {addresses.map((item) => (

                            <article
                                className="saved-address-card"
                                key={item.id}
                            >

                                {/* 수령인 정보 */}
                                <div className="saved-address-info">

                                    <h2>
                                        {item.recipient}
                                    </h2>

                                    <p>
                                        {item.phone}
                                    </p>

                                    <p>
                                        ({item.postcode})
                                        {' '}
                                        {item.address}
                                    </p>

                                    <p>
                                        {item.detailAddress}
                                    </p>

                                </div>

                                {/* 배송지 수정 및 삭제 */}
                                <div className="saved-address-actions">

                                    <Button
                                        variant="outline"
                                        width={100}
                                        onClick={() =>
                                            openDelete(item)
                                        }
                                    >
                                        삭제
                                    </Button>

                                    <Button
                                        variant="outline"
                                        width={100}
                                        onClick={() =>
                                            openEdit(item)
                                        }
                                    >
                                        수정
                                    </Button>

                                </div>

                            </article>

                        ))}

                    </div>

                )}

            </section>


            {/* 배송지 등록 및 수정 모달 */}
            <Modal
                open={
                    modalType === 'create' ||
                    modalType === 'edit'
                }
                title={
                    modalType === 'edit'
                        ? '배송지 수정'
                        : '배송지 등록'
                }
                width={500}
                onClose={closeModal}
            >

                <form
                    className="address-edit-form"
                    onSubmit={handleSave}
                    noValidate
                >

                    <div className="address-edit-field">

                        <label htmlFor="saved-recipient">
                            수령인
                        </label>

                        <Input
                            id="saved-recipient"
                            placeholder="수령인 이름"
                            value={address.recipient}
                            disabled={saving}
                            onChange={(e) =>
                                handleChange(
                                    'recipient',
                                    e.target.value
                                )
                            }
                        />

                    </div>


                    <div className="address-edit-field">

                        <label htmlFor="saved-phone">
                            연락처
                        </label>

                        <Input
                            id="saved-phone"
                            type="tel"
                            placeholder="휴대전화 번호"
                            value={address.phone}
                            disabled={saving}
                            onChange={(e) =>
                                handleChange(
                                    'phone',
                                    e.target.value
                                )
                            }
                        />

                    </div>


                    <div className="address-edit-field">

                        <label htmlFor="saved-postcode">
                            주소
                        </label>

                        <div className="address-search-row">

                            <Input
                                id="saved-postcode"
                                placeholder="우편번호"
                                value={address.postcode}
                                disabled={saving}
                                onChange={(e) =>
                                    handleChange(
                                        'postcode',
                                        e.target.value
                                    )
                                }
                            />

                            <Button
                                width={120}
                                disabled={saving}
                                onClick={handleSearchAddress}
                            >
                                주소찾기
                            </Button>

                        </div>

                        <Input
                            id="saved-address"
                            placeholder="기본 주소"
                            value={address.address}
                            disabled={saving}
                            onChange={(e) =>
                                handleChange(
                                    'address',
                                    e.target.value
                                )
                            }
                        />

                        <Input
                            id="saved-detail-address"
                            placeholder="상세주소"
                            value={address.detailAddress}
                            disabled={saving}
                            onChange={(e) =>
                                handleChange(
                                    'detailAddress',
                                    e.target.value
                                )
                            }
                        />

                    </div>


                    {/* 오류 메시지 */}
                    {error && (

                        <p
                            className="address-edit-error"
                            role="alert"
                        >
                            {error}
                        </p>

                    )}


                    {/* 하단 버튼 */}
                    <div className="address-modal-actions">

                        <Button
                            variant="outline"
                            width="100%"
                            disabled={saving}
                            onClick={closeModal}
                        >
                            취소
                        </Button>

                        <Button
                            type="submit"
                            width="100%"
                            disabled={saving}
                        >
                            {saving
                                ? '저장 중...'
                                : '저장'}
                        </Button>

                    </div>

                </form>

            </Modal>


            {/* 배송지 삭제 모달 */}
            <Modal
                open={modalType === 'delete'}
                title="배송지 삭제"
                width={500}
                onClose={closeModal}
            >

                <div className="address-delete-confirm">

                    <p>
                        선택한 배송지를 삭제하시겠습니까?
                    </p>

                    <p className="address-delete-notice">
                        삭제한 배송지는 배송지 목록에서
                        제거됩니다.
                    </p>

                    {error && (

                        <p
                            className="address-edit-error"
                            role="alert"
                        >
                            {error}
                        </p>

                    )}

                    <div className="address-modal-actions">

                        <Button
                            variant="outline"
                            width="100%"
                            disabled={saving}
                            onClick={closeModal}
                        >
                            취소
                        </Button>

                        <Button
                            width="100%"
                            disabled={saving}
                            onClick={() =>
                                void handleDelete()
                            }
                        >
                            {saving
                                ? '삭제 중...'
                                : '삭제'}
                        </Button>

                    </div>

                </div>

            </Modal>

        </div>
    );
};
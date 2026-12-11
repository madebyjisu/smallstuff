import { readDelivery, cleanDelivery, validDelivery } from '../../utils/defaultDelivery';
import { useState, useEffect, useRef } from 'react';
import type { FormEvent } from 'react';

import { useNavigate } from 'react-router-dom';

import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Select } from '../../components/Select';
import { Radio } from '../../components/Radio';
import { Checkbox } from '../../components/Checkbox';

import { auth, db } from '../../firebase/config';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import { ICONS } from '../../constants/icons';

import { getCartDetails, formatCartPrice, getShippingFee, } from '../../utils/cartUtils';

import { useCheckoutStore } from '../../store/checkoutStore';

import { Modal } from '../../components/Modal';

import { useAddressStore, saveAddress, removeAddress, } from '../../store/addressStore';

import { useBenefitStore } from '../../store/benefitStore';

import { calculateBenefits, DEFAULT_BENEFITS, getMemberCoupons, canUseCoupon, EVENT_COUPON_CODE, } from '../../utils/benefitUtils';

import { BackLink } from '../../components/BackLink';

import type { CouponCode } from '../../types/benefit';

import type { SavedAddress } from '../../types/checkout';

import type { CheckoutDraft, BuyerInfo, ShippingInfo, PaymentMethod, } from '../../types/checkout';

import { paths, productPath } from '../../router/paths';

import '../scss/CheckoutPage.scss';
import '../scss/OrderFlow.scss';
import '../scss/GiftCheckout.scss';
import type { GiftDeliveryMethod } from '../../types/order';

import { createOrder, createOrderId } from '../../store/orderStore';
import { PaymentConfirmModal } from '../../components/PaymentConfirmModal';

// 카카오 주소 검색 결과 타입
interface PostcodeData {
    zonecode: string;
    address: string;
}

// 카카오 우편번호 서비스 타입
interface PostcodeWindow extends Window {
    kakao?: {
        Postcode: new (options: {
            oncomplete: (data: PostcodeData) => void;
        }) => {
            open: () => void;
        };
    };
}

// 배송메모 선택 목록
const memoOptions = [
    {
        value: 'none',
        label: '배송메모 없음',
    },
    {
        value: '문 앞에 놓아주세요.',
        label: '문 앞에 놓아주세요.',
    },
    {
        value: '배송 전에 연락해 주세요.',
        label: '배송 전에 연락해 주세요.',
    },
    {
        value: '경비실에 맡겨주세요.',
        label: '경비실에 맡겨주세요.',
    },
    {
        value: 'direct',
        label: '직접 입력',
    },
];

// 결제수단 목록
const paymentOptions: {
    value: PaymentMethod;
    label: string;
}[] = [
        { value: 'card', label: '신용카드' },
        { value: 'bank', label: '무통장입금' },
        { value: 'naverPay', label: 'Npay' },
    ];

// 결제 페이지
export const CheckoutPage = () => {

    const navigate = useNavigate();

    const draft = useCheckoutStore(
        (state) => state.draft
    );

    // 주문 상품이 없는 경우
    if (!draft || draft.uid !== auth.currentUser?.uid) {

        return (
            <div className="checkout-page">

                <div className="checkout-empty inner">

                    <h1>결제하기</h1>

                    <p>
                        주문할 상품을 선택해 주세요.
                    </p>

                    <Button
                        variant="outline"
                        width={170}
                        onClick={() =>
                            navigate(paths.cart)
                        }
                    >
                        장바구니 이동
                    </Button>

                </div>

            </div>
        );
    }

    return (
        <CheckoutContent
            key={JSON.stringify(draft)}
            draft={draft}
        />
    );
};

interface CheckoutContentProps {
    draft: CheckoutDraft;
}

// 실제 주문·결제 화면
const CheckoutContent = ({
    draft,
}: CheckoutContentProps) => {

    const user = auth.currentUser;
    const navigate = useNavigate();
    const clearCheckout = useCheckoutStore((state) => state.clearCheckout);

    // 같은 결제 시도에서는 동일한 주문 ID를 사용
    const [orderId] = useState(() => createOrderId(draft.uid));
    const [isPaying, setIsPaying] = useState(false);
    const [paymentError, setPaymentError] = useState('');
    const paymentLock = useRef(false);

    // 구매 방식에 따른 이전 페이지
    const fromCart = draft.items.some(
        (item) => Boolean(item.cartId)
    );

    const firstItem = draft.items[0];

    const backPath = fromCart
        ? paths.cart
        : firstItem
            ? `${productPath(firstItem.productId)}?variant=${encodeURIComponent(firstItem.variantId)}`
            : paths.shop;

    const backLabel = fromCart
        ? '장바구니로 돌아가기'
        : firstItem
            ? '상품 상세로 돌아가기'
            : '상품 목록으로 돌아가기';

    // ========================================
    // 회원별 쿠폰 및 적립금
    // ========================================

    const benefitUid = useBenefitStore((state) => state.uid);
    const benefits = useBenefitStore((state) => state.benefits);
    const benefitLoading = useBenefitStore((state) => state.loading);
    const benefitError = useBenefitStore((state) => state.error);

    // 회원 혜택 조회 완료 여부
    const benefitsReady =
        benefitUid === draft.uid &&
        !benefitLoading &&
        !benefitError;

    // 실제 적용한 쿠폰
    const [selectedCouponCode, setSelectedCouponCode] =
        useState<CouponCode | null>(null);

    // 쿠폰 선택 모달
    const [showCouponModal, setShowCouponModal] =
        useState(false);

    // 모달에서 임시로 선택한 쿠폰
    const [draftCouponCode, setDraftCouponCode] =
        useState<CouponCode | null>(null);

    // 사용할 적립금
    const [pointAmount, setPointAmount] =
        useState(0);

    const benefitCheckoutReady = true;

    // 일반 주문 / 선물 주문 구분
    const isGift = draft.mode === 'gift';
    const [giftMethod, setGiftMethod] = useState<GiftDeliveryMethod>('recipient');
    const [giftMessage, setGiftMessage] = useState('');
    // 동일한 주문 시도에서 공유 토큰 유지
    const [giftToken] = useState(() => isGift ? crypto.randomUUID() : null);
    const recipientEnters = isGift && giftMethod === 'recipient';

    // 주문자 정보
    const [buyer, setBuyer] = useState<BuyerInfo>({
        name: user?.displayName || '',
        phone: user?.phoneNumber || '',
        email: user?.email || '',
    });

    // 주문자 정보 수정 상태
    const [isBuyerEditing, setIsBuyerEditing] =
        useState(
            !buyer.name ||
            !buyer.phone ||
            !buyer.email
        );

    // 주문자 정보 불러오기 및 저장 상태
    const [buyerLoading, setBuyerLoading] =
        useState(true);

    const [isBuyerSaving, setIsBuyerSaving] =
        useState(false);

    const [buyerMessage, setBuyerMessage] =
        useState('');

    // 주문자 정보와 배송지 정보 동일 여부
    const [sameAsBuyer, setSameAsBuyer] =
        useState(!isGift);

    // 배송 정보
    const [shipping, setShipping] =
        useState<ShippingInfo>({
            recipient: '',
            phone: '',
            postcode: '',
            address: '',
            detailAddress: '',
            memo: '',
        });

    const shippingTouched = useRef(false);
    const [savedDefaultAddress, setSavedDefaultAddress] = useState(() => readDelivery(null));
    const [defaultDeliveryNotice, setDefaultDeliveryNotice] = useState('');
    const [savingDefaultDelivery, setSavingDefaultDelivery] = useState(false);
    const defaultDeliveryLock = useRef(false);

    // 저장된 배송지 정보
    const addresses = useAddressStore(
        (state) => state.addresses
    );

    const addressLoading = useAddressStore(
        (state) => state.loading
    );

    const addressLoadError = useAddressStore(
        (state) => state.error
    );

    // 배송지 목록 팝업 상태
    const [showAddresses, setShowAddresses] =
        useState(false);

    // 배송지 저장 여부
    const [saveAddressOnOrder, setSaveAddressOnOrder] =
        useState(false);

    // 배송지 변경 처리 상태
    const [isAddressSaving, setIsAddressSaving] =
        useState(false);

    // 배송지 팝업 안내 메시지
    const [addressMessage, setAddressMessage] =
        useState('');

    // 배송메모
    const [memoType, setMemoType] =
        useState('');

    // 결제수단
    const [paymentMethod, setPaymentMethod] =
        useState<PaymentMethod>('card');

    // 결제 진행 동의
    const [agreed, setAgreed] =
        useState(false);

    // 오류 안내
    const [error, setError] =
        useState('');

    // 입력 확인 상태
    const [isReady, setIsReady] =
        useState(false);

    // Firestore에 저장된 주문자 정보 불러오기
    useEffect(() => {

        let active = true;

        const loadBuyer = async () => {

            try {

                const buyerRef = doc(
                    db,
                    'users',
                    draft.uid,
                    'checkoutProfile',
                    'buyer'
                );

                const snapshot = await getDoc(buyerRef);

                // 페이지 이동 또는 계정 변경 시 반영하지 않음
                if (
                    !active ||
                    auth.currentUser?.uid !== draft.uid
                ) return;

                // 저장된 주문자 정보가 있는 경우
                if (snapshot.exists()) {

                    const data = snapshot.data();

                    const savedBuyer: BuyerInfo = {
                        name: data.name || '',
                        phone: data.phone || '',
                        email: data.email || '',
                    };

                    setBuyer(savedBuyer);
                    const defaultAddress = cleanDelivery(readDelivery(data.defaultAddress));
                    setSavedDefaultAddress(defaultAddress);
                    if (!isGift && !shippingTouched.current && validDelivery(defaultAddress)) {
                        setShipping(prev => ({ ...prev, ...defaultAddress }));
                    }

                    setIsBuyerEditing(
                        !savedBuyer.name ||
                        !savedBuyer.phone ||
                        !savedBuyer.email
                    );

                }

            } catch (err) {

                console.error(err);

                if (active) {
                    setBuyerMessage(
                        '저장된 주문자 정보를 불러오지 못했습니다.'
                    );
                }

            } finally {

                if (active) {
                    setBuyerLoading(false);
                }

            }

        };

        void loadBuyer();

        return () => {
            active = false;
        };

    }, [draft.uid, isGift]);

    // 주문자 정보 입력
    const handleBuyerChange = (
        key: keyof BuyerInfo,
        value: string
    ) => {

        setBuyer((prev) => ({
            ...prev,
            [key]: value,
        }));

        setBuyerMessage('');

    };

    // 주문자 정보 저장
    const handleSaveBuyer = async () => {

        if (buyerLoading || isBuyerSaving) return;

        const data: BuyerInfo = {
            name: buyer.name.trim(),
            phone: buyer.phone.replace(/[\s-]/g, ''),
            email: buyer.email.trim(),
        };

        // 필수 정보 확인
        if (
            !data.name ||
            !/^\d{9,11}$/.test(data.phone) ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)
        ) {

            setBuyerMessage(
                '이름, 연락처, 이메일을 확인해 주세요.'
            );

            return;
        }

        setIsBuyerSaving(true);
        setBuyerMessage('');

        try {

            if (auth.currentUser?.uid !== draft.uid) {
                throw new Error('로그인 정보를 확인해 주세요.');
            }

            const buyerRef = doc(
                db,
                'users',
                draft.uid,
                'checkoutProfile',
                'buyer'
            );

            // 주문자 정보 저장
            await setDoc(buyerRef, data, { merge: true });

            setBuyer(data);
            setIsBuyerEditing(false);
            setIsReady(false);

        } catch (err) {

            console.error(err);

            setBuyerMessage(
                '주문자 정보를 저장하지 못했습니다.'
            );

        } finally {

            setIsBuyerSaving(false);

        }

    };

    const saveDefaultDelivery = async () => {
        if (isGift || buyerLoading || defaultDeliveryLock.current || auth.currentUser?.uid !== draft.uid) return;
        const address = cleanDelivery(shipping);
        const cleanBuyer = { name: buyer.name.trim(), phone: buyer.phone.replace(/[\s-]/g, ''), email: buyer.email.trim() };
        if (!sameAsBuyer || !validDelivery(address) || !cleanBuyer.name || !/^\d{9,11}$/.test(cleanBuyer.phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanBuyer.email)) {
            setDefaultDeliveryNotice('주문자 정보와 동일한 배송지를 모두 입력해 주세요.'); return;
        }
        defaultDeliveryLock.current = true; setSavingDefaultDelivery(true); setDefaultDeliveryNotice('');
        try {
            await setDoc(doc(db, 'users', draft.uid, 'checkoutProfile', 'buyer'), { ...cleanBuyer, defaultAddress: address }, { merge: true });
            setSavedDefaultAddress(address);
            setDefaultDeliveryNotice('기본 배송지가 저장되었습니다.');
        } catch (err) { console.error(err); setDefaultDeliveryNotice('기본 배송지를 저장하지 못했습니다. 다시 시도해 주세요.'); }
        finally { defaultDeliveryLock.current = false; setSavingDefaultDelivery(false); }
    };

    // 배송 정보 입력
    const handleShippingChange = (
        key: keyof ShippingInfo,
        value: string
    ) => {

        shippingTouched.current = true;
        setShipping((prev) => ({
            ...prev,
            [key]: value,
        }));

    };

    // 주문자 정보와 동일한 경우
    // 수령인과 연락처에 주문자 정보 사용
    const recipient = sameAsBuyer
        ? buyer.name
        : shipping.recipient;

    const recipientPhone = sameAsBuyer
        ? buyer.phone
        : shipping.phone;

    // 저장된 배송지 선택
    const handleSelectAddress = (
        item: SavedAddress
    ) => {

        shippingTouched.current = true;
        // 저장된 수령인 정보 사용
        setSameAsBuyer(false);

        // 배송지 정보 자동 입력
        setShipping((prev) => ({
            ...prev,
            recipient: item.recipient,
            phone: item.phone,
            postcode: item.postcode,
            address: item.address,
            detailAddress: item.detailAddress,
        }));

        // 기존 결제 정보 확인 상태 초기화
        setIsReady(false);
        setError('');

        // 팝업 닫기
        setShowAddresses(false);
    };

    // 현재 입력한 배송지 저장
    const handleSaveAddress = async () => {

        if (isAddressSaving) return;

        setIsAddressSaving(true);
        setAddressMessage('');

        try {

            await saveAddress({
                recipient,
                phone: recipientPhone,
                postcode: shipping.postcode,
                address: shipping.address,
                detailAddress: shipping.detailAddress,
            });

            setAddressMessage(
                '배송지 목록에 등록되었습니다.'
            );

        } catch (err) {

            setAddressMessage(
                err instanceof Error
                    ? err.message
                    : '배송지를 저장하지 못했습니다.'
            );

        } finally {

            setIsAddressSaving(false);

        }
    };

    // 저장된 배송지 삭제
    const handleRemoveAddress = async (
        id: string
    ) => {

        if (isAddressSaving) return;

        setIsAddressSaving(true);
        setAddressMessage('');

        try {

            await removeAddress(id);

            setAddressMessage(
                '배송지를 삭제했습니다.'
            );

        } catch {

            setAddressMessage(
                '배송지를 삭제하지 못했습니다.'
            );

        } finally {

            setIsAddressSaving(false);

        }
    };

    // 실제 상품 정보 가져오기
    const checkoutProducts =
        draft.items.flatMap((item) => {

            const details = getCartDetails(item);

            if (!details) return [];

            return [{
                item,
                details,
            }];

        });

    // 구매 가능 여부
    const canPurchase =
        checkoutProducts.length === draft.items.length &&
        checkoutProducts.length > 0 &&
        checkoutProducts.every(
            ({ item, details }) =>
                details.canPurchase &&
                Number.isInteger(item.quantity) &&
                item.quantity > 0 &&
                item.quantity <= 99
        );

    // 할인 적용 후 상품 금액
    const totalPrice = checkoutProducts.reduce(
        (total, { item, details }) =>
            total +
            (details.unitPrice ?? 0) *
            item.quantity,
        0
    );

    // 상품 할인 금액
    const totalDiscount = checkoutProducts.reduce(
        (total, { item, details }) =>
            total +
            details.discount *
            item.quantity,
        0
    );

    // 할인 적용 전 상품 금액
    const originalTotal =
        totalPrice + totalDiscount;


    // 배송비 계산
    const shippingFee = getShippingFee(
        totalPrice,
        checkoutProducts.length
    );

    // 보유 중인 사용 가능 쿠폰
    const availableCoupons = benefitsReady
        ? getMemberCoupons(benefits).filter(
            (coupon) => !coupon.used
        )
        : [];

    // 현재 주문에서 사용할 수 있는 쿠폰
    const usableCoupons = availableCoupons.filter(
        (coupon) => canUseCoupon(coupon, totalPrice)
    );

    // 쿠폰 및 적립금 적용 금액 계산
    const benefitCalculation = calculateBenefits(
        totalPrice,
        shippingFee,
        benefitsReady ? benefits : DEFAULT_BENEFITS,
        {
            couponCode:
                benefitsReady ? selectedCouponCode : null,

            usedPoints:
                benefitsReady ? pointAmount : 0,
        }
    );

    const {
        couponDiscount,
        couponRemainderPoints,
        maxUsablePoints,
        usedPoints,
        earnedPoints,
        finalTotal,
    } = benefitCalculation;

    // 현재 적용된 쿠폰 정보
    const appliedCoupon = usableCoupons.find(
        (coupon) =>
            coupon.code === benefitCalculation.couponCode
    );

    // 쿠폰 선택 모달 열기
    const handleOpenCouponModal = () => {

        setDraftCouponCode(
            appliedCoupon?.code ?? null
        );

        setShowCouponModal(true);

    };

    // 선택한 쿠폰 적용
    const handleApplyCoupon = () => {

        if (!benefitsReady || isPaying) return;

        if (
            draftCouponCode !== null &&
            !usableCoupons.some(
                (coupon) =>
                    coupon.code === draftCouponCode
            )
        ) return;

        setSelectedCouponCode(draftCouponCode);

        setShowCouponModal(false);

    };

    // 배송메모 변경
    const handleMemoChange = (value: string) => {

        setMemoType(value);

        handleShippingChange(
            'memo',
            value === 'direct' || value === 'none'
                ? ''
                : value
        );

    };

    // 카카오 주소찾기
    const handleSearchAddress = () => {

        const postcodeWindow =
            window as PostcodeWindow;

        const Postcode =
            postcodeWindow.kakao?.Postcode;

        if (!Postcode) {

            setError(
                '주소 검색 서비스를 불러오지 못했습니다. 주소를 직접 입력해 주세요.'
            );

            return;
        }

        try {

            new Postcode({

                oncomplete: (data) => {

                    shippingTouched.current = true;
                    // 선택한 주소 자동 입력
                    setShipping((prev) => ({
                        ...prev,
                        postcode: data.zonecode,
                        address: data.address,
                        detailAddress: '',
                    }));

                    setError('');
                    setIsReady(false);

                    // 상세주소 입력창으로 이동
                    document
                        .getElementById('shipping-detail')
                        ?.focus();

                },

            }).open();

        } catch {

            setError(
                '주소 검색을 실행하지 못했습니다. 주소를 직접 입력해 주세요.'
            );

        }

    };

    // 결제 정보 유효성 검사
    const handlePayment = (
        e: FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();
        if (!benefitCheckoutReady) return;

        if (paymentLock.current) return;

        setError('');
        setPaymentError('');
        setIsReady(false);

        // 주문자 정보 확인 및 저장 완료 여부
        if (buyerLoading || isBuyerSaving) return;

        if (isBuyerEditing) {
            setError('주문자 정보를 입력하고 확인 버튼을 눌러 주세요.');
            return;
        }

        // 상품 정보 확인
        if (!canPurchase) {

            setError(
                '구매할 수 없는 상품이 포함되어 있습니다.'
            );

            return;
        }

        // 주문자 이름 확인
        if (!buyer.name.trim()) {

            setError('주문자 이름을 입력해 주세요.');
            setIsBuyerEditing(true);

            return;
        }

        // 주문자 연락처 확인
        const phonePattern =
            /^\d{9,11}$/;

        if (
            !phonePattern.test(
                buyer.phone.replace(/[\s-]/g, '')
            )
        ) {

            setError(
                '주문자 연락처를 확인해 주세요.'
            );

            setIsBuyerEditing(true);

            return;
        }

        // 이메일 확인
        const emailPattern =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (
            !emailPattern.test(buyer.email.trim())
        ) {

            setError(
                '주문자 이메일을 확인해 주세요.'
            );

            setIsBuyerEditing(true);

            return;
        }

        // 수령인 정보 확인
        if (
            !recipient.trim() ||
            !phonePattern.test(
                recipientPhone.replace(/[\s-]/g, '')
            )
        ) {

            setError(
                '수령인 이름과 연락처를 확인해 주세요.'
            );

            return;
        }

        // 배송지 확인
        if (!recipientEnters && (
            !/^\d{5}$/.test(shipping.postcode.trim()) ||
            !shipping.address.trim() ||
            !shipping.detailAddress.trim()
        )) {

            setError(
                '우편번호와 배송지 주소를 입력해 주세요.'
            );

            return;
        }

        // 직접 입력한 배송메모 확인
        if (
            !recipientEnters && memoType === 'direct' &&
            !shipping.memo.trim()
        ) {

            setError(
                '배송메모를 입력해 주세요.'
            );

            return;
        }

        // 결제 진행 동의 확인
        if (!agreed) {

            setError(
                '구매조건 확인 및 결제진행에 동의해 주세요.'
            );

            return;
        }

        // 입력 확인 후 가상 결제 확인 팝업 열기
        setIsReady(true);

    };

    // 결제 확인 팝업에서 최종 결제를 선택한 경우
    const handleConfirmPayment = async () => {

        if (
            !isReady ||
            paymentLock.current ||
            !benefitsReady ||
            !benefitCheckoutReady
        ) return;

        paymentLock.current = true;
        setIsPaying(true);
        setPaymentError('');

        try {
            const savedOrderId = await createOrder({
                orderId,
                draft,
                buyer,

                shipping: {
                    ...shipping,
                    recipient,
                    phone: recipientPhone,
                },

                paymentMethod,

                saveShippingAddress:
                    !isGift && saveAddressOnOrder,

                gift: isGift ? {
                    deliveryMethod: giftMethod,
                    message: giftMessage,
                    token: recipientEnters
                        ? giftToken
                        : null,
                } : undefined,

                // 선택한 쿠폰 및 적립금 정보
                benefitSelection: {
                    couponCode: benefitCalculation.couponCode,
                    usedPoints,
                },

                // 결제 화면에서 확인한 금액
                expectedFinalTotal: finalTotal,
            });

            // 저장 성공 후 주문 완료 페이지로 이동
            navigate(`${paths.orderComplete}?orderId=${encodeURIComponent(savedOrderId)}`, {
                replace: true,
            });
            clearCheckout();
        } catch (err) {
            console.error(err);
            setPaymentError(err instanceof Error
                ? err.message
                : '주문을 저장하지 못했습니다. 다시 시도해 주세요.');
        } finally {
            paymentLock.current = false;
            setIsPaying(false);
        }
    };

    return (
        <div className="checkout-page">

            <div className="checkout-inner inner">

                <BackLink
                    to={backPath}
                    label={backLabel}
                    disabled={isPaying}
                />

                {/* 페이지 제목 */}
                <h1 className="checkout-title">
                    {isGift ? '선물하기' : '결제하기'}
                </h1>

                <form
                    className="checkout-layout"
                    onSubmit={handlePayment}
                    onChange={() => {
                        setError('');
                        setIsReady(false);
                    }}
                    noValidate
                >

                    {/* 왼쪽 주문 정보 영역 */}
                    <div className="checkout-form">

                        {/* 주문 상품 정보 */}
                        <section className="checkout-panel">

                            <h2>주문 상품 정보</h2>

                            <div className="checkout-products">

                                {checkoutProducts.map(
                                    ({ item, details }, index) => (

                                        <article
                                            className="checkout-product"
                                            key={item.cartId || index}
                                        >

                                            <div className="checkout-product-image">

                                                {details.imageUrl && (
                                                    <img
                                                        src={details.imageUrl}
                                                        alt={
                                                            details.variant.sourceName
                                                        }
                                                    />
                                                )}

                                            </div>

                                            <div className="checkout-product-info">

                                                <h3>
                                                    {details.product.name}
                                                </h3>

                                                <div className="checkout-product-option">

                                                    {details.optionLabel && (
                                                        <span className="option-required">
                                                            필수
                                                        </span>
                                                    )}

                                                    <span>
                                                        {details.optionLabel ||
                                                            '기본 상품'}
                                                        {' - '}
                                                        {item.quantity}개
                                                    </span>

                                                </div>

                                                <strong>
                                                    {details.unitPrice !== null
                                                        ? formatCartPrice(
                                                            details.unitPrice *
                                                            item.quantity
                                                        )
                                                        : '가격 확인 필요'}
                                                </strong>

                                                {!details.canPurchase && (
                                                    <p className="checkout-error">
                                                        구매할 수 없는 상품입니다.
                                                    </p>
                                                )}

                                            </div>

                                        </article>

                                    )
                                )}

                                <div className="checkout-shipping-price">

                                    <span>배송비</span>

                                    <strong>
                                        {!canPurchase
                                            ? '확인 필요'
                                            : shippingFee === 0
                                                ? '무료'
                                                : formatCartPrice(shippingFee)}
                                    </strong>

                                </div>

                            </div>

                        </section>

                        {/* 주문자 정보 */}
                        <section className="checkout-panel">

                            <h2>주문자 정보</h2>

                            <div className="checkout-info-heading">

                                <span>
                                    {buyerLoading
                                        ? '주문자 정보를 불러오는 중입니다.'
                                        : isBuyerEditing
                                            ? '주문자 정보를 입력해 주세요.'
                                            : buyer.name}
                                </span>

                                <Button
                                    size="small"
                                    width={67}
                                    disabled={buyerLoading || isBuyerSaving}
                                    onClick={() => {
                                        if (isBuyerEditing) {
                                            void handleSaveBuyer();
                                        } else {
                                            setIsBuyerEditing(true);
                                            setBuyerMessage('');
                                            setIsReady(false);
                                        }
                                    }}
                                >
                                    {isBuyerSaving
                                        ? '저장 중'
                                        : isBuyerEditing
                                            ? '확인'
                                            : '수정'}
                                </Button>

                            </div>

                            {isBuyerEditing ? (

                                <div className="checkout-fields">

                                    <Input
                                        id="buyer-name"
                                        variant="checkout"
                                        placeholder="주문자 이름"
                                        value={buyer.name}
                                        disabled={buyerLoading || isBuyerSaving}
                                        onChange={(e) =>
                                            handleBuyerChange(
                                                'name',
                                                e.target.value
                                            )
                                        }
                                    />

                                    <Input
                                        id="buyer-phone"
                                        type="tel"
                                        variant="checkout"
                                        placeholder="연락처"
                                        value={buyer.phone}
                                        disabled={buyerLoading || isBuyerSaving}
                                        onChange={(e) =>
                                            handleBuyerChange(
                                                'phone',
                                                e.target.value
                                            )
                                        }
                                    />

                                    <Input
                                        id="buyer-email"
                                        type="email"
                                        variant="checkout"
                                        placeholder="이메일"
                                        value={buyer.email}
                                        disabled={buyerLoading || isBuyerSaving}
                                        onChange={(e) =>
                                            handleBuyerChange(
                                                'email',
                                                e.target.value
                                            )
                                        }
                                    />

                                </div>

                            ) : (

                                <div className="checkout-buyer-summary">

                                    <p>{buyer.phone}</p>
                                    <p>{buyer.email}</p>

                                </div>

                            )}

                            {buyerMessage && (
                                <p className="checkout-error" role="alert">
                                    {buyerMessage}
                                </p>
                            )}

                        </section>

                        {/* 배송 정보 */}
                        <section className="checkout-panel">

                            <div className="checkout-info-heading">

                                <h2>
                                    {isGift
                                        ? '선물 배송지 정보'
                                        : '배송 정보'}
                                </h2>

                                {!isGift && (
                                    <Button
                                        variant="outline"
                                        size="small"
                                        width={120}
                                        onClick={() => {
                                            setAddressMessage('');
                                            setShowAddresses(true);
                                        }}
                                    >
                                        배송지 목록
                                    </Button>
                                )}

                            </div>

                            {!isGift && (
                                <div className="checkout-shipping-choice">

                                    <Radio
                                        name="shipping-type"
                                        value="same"
                                        label="주문자 정보와 동일"
                                        checked={sameAsBuyer}
                                        onChange={() => {
                                            shippingTouched.current = true;
                                            setSameAsBuyer(true);
                                            if (validDelivery(savedDefaultAddress)) {
                                                setShipping(prev => ({ ...prev, ...savedDefaultAddress }));
                                            }
                                            setIsReady(false);
                                        }}
                                    />

                                    <Radio
                                        name="shipping-type"
                                        value="different"
                                        label="직접 입력"
                                        checked={!sameAsBuyer}
                                        onChange={() => {
                                            shippingTouched.current = true;
                                            setSameAsBuyer(false);
                                            setShipping(prev => ({ ...prev, recipient: buyer.name, phone: buyer.phone }));
                                            setIsReady(false);
                                        }}
                                    />

                                </div>
                            )}

                            {isGift && (
                                <div className="gift-delivery-choice">
                                    <Radio name="gift-delivery" value="recipient"
                                        label="선물 받는 분이 입력"
                                        checked={recipientEnters}
                                        onChange={() => setGiftMethod('recipient')} />
                                    <Radio name="gift-delivery" value="direct"
                                        label="직접 입력"
                                        checked={!recipientEnters}
                                        onChange={() => setGiftMethod('direct')} />
                                </div>
                            )}

                            <div className="checkout-fields">

                                {/* 수령인 및 연락처 */}
                                <div className="checkout-field-row">

                                    <Input
                                        id="shipping-recipient"
                                        variant="checkout"
                                        placeholder={isGift ? '받는 분 성함' : '수령인'}
                                        value={recipient}
                                        readOnly={sameAsBuyer}
                                        onChange={(e) =>
                                            handleShippingChange(
                                                'recipient',
                                                e.target.value
                                            )
                                        }
                                    />

                                    <Input
                                        id="shipping-phone"
                                        variant="checkout"
                                        type="tel"
                                        placeholder="연락처"
                                        value={recipientPhone}
                                        readOnly={sameAsBuyer}
                                        onChange={(e) =>
                                            handleShippingChange(
                                                'phone',
                                                e.target.value
                                            )
                                        }
                                    />

                                </div>

                                {recipientEnters ? (
                                    <p className="gift-delivery-note">
                                        주문 완료 후 배송지 입력 링크를 전달해 주세요.
                                        받는 분이 직접 주소를 등록할 수 있습니다.
                                    </p>
                                ) : (
                                    <>
                                        {/* 우편번호 및 주소찾기 */}
                                        <div className="checkout-address-row">

                                            <Input
                                                id="shipping-postcode"
                                                variant="checkout"
                                                placeholder="우편번호"
                                                value={shipping.postcode}
                                                onChange={(e) =>
                                                    handleShippingChange(
                                                        'postcode',
                                                        e.target.value
                                                    )
                                                }
                                            />

                                            <Button
                                                width={141}
                                                onClick={handleSearchAddress}
                                            >
                                                주소찾기
                                            </Button>

                                        </div>

                                        {/* 기본 주소 */}
                                        <Input
                                            id="shipping-address"
                                            variant="checkout"
                                            placeholder="주소"
                                            value={shipping.address}
                                            onChange={(e) =>
                                                handleShippingChange(
                                                    'address',
                                                    e.target.value
                                                )
                                            }
                                        />

                                        {/* 상세주소 */}
                                        <Input
                                            id="shipping-detail"
                                            variant="checkout"
                                            placeholder="상세주소"
                                            value={shipping.detailAddress}
                                            onChange={(e) =>
                                                handleShippingChange(
                                                    'detailAddress',
                                                    e.target.value
                                                )
                                            }
                                        />

                                    </>
                                )}
                            </div>

                            {!isGift && sameAsBuyer && (
                                <div className="checkout-default-delivery">
                                    <Button variant="outline" width={180} disabled={buyerLoading || savingDefaultDelivery || isPaying} onClick={() => void saveDefaultDelivery()}>기본 배송지로 저장</Button>
                                    {defaultDeliveryNotice && <p role="status">{defaultDeliveryNotice}</p>}
                                </div>
                            )}
                            {!isGift && !buyerLoading && sameAsBuyer && !validDelivery(savedDefaultAddress) && (
                                <p className="checkout-default-delivery-hint">마이페이지의 정보 수정에서 기본 배송지를 등록하면 다음 주문 시 자동으로 입력됩니다.</p>
                            )}
                            {/* 배송지 저장은 이후 연동 */}
                            {!isGift && (
                                <Checkbox
                                    shape="circle"
                                    checked={saveAddressOnOrder}
                                    label="배송지 목록에 추가"
                                    onChange={(e) =>
                                        setSaveAddressOnOrder(e.target.checked)
                                    }
                                />
                            )}

                            {/* 배송메모 */}
                            {!recipientEnters && (
                                <div className="checkout-memo">

                                    <label htmlFor="shipping-memo">
                                        배송메모
                                    </label>

                                    <Select
                                        id="shipping-memo"
                                        options={memoOptions}
                                        value={memoType}
                                        placeholder="배송메모를 선택해 주세요."
                                        onChange={(e) =>
                                            handleMemoChange(
                                                e.target.value
                                            )
                                        }
                                    />

                                    {memoType === 'direct' && (
                                        <Input
                                            variant="checkout"
                                            placeholder="배송메모를 입력해 주세요."
                                            value={shipping.memo}
                                            onChange={(e) =>
                                                handleShippingChange(
                                                    'memo',
                                                    e.target.value
                                                )
                                            }
                                        />
                                    )}

                                </div>
                            )}
                        </section>

                        {isGift && (
                            <section className="checkout-panel gift-message-panel">
                                <h2>선물 메시지</h2>
                                <textarea id="gift-message" aria-label="선물 메시지"
                                    placeholder="선물 메시지 입력(선택사항)"
                                    maxLength={500} value={giftMessage}
                                    onChange={(e) => setGiftMessage(e.target.value)} />
                                <p className="gift-message-count">{giftMessage.length} / 500</p>
                            </section>
                        )}

                    </div>

                    {/* 오른쪽 결제 정보 */}
                    <aside className="checkout-summary">

                        {/* 주문 요약 */}
                        <section className="checkout-panel">

                            <h2>주문 요약</h2>

                            <div className="checkout-price-list">

                                <div>
                                    <span>총 상품 금액</span>

                                    <strong>
                                        {formatCartPrice(originalTotal)}
                                    </strong>
                                </div>

                                <div>
                                    <span>배송비</span>

                                    <span>
                                        {!canPurchase
                                            ? '확인 필요'
                                            : shippingFee === 0
                                                ? '무료'
                                                : formatCartPrice(shippingFee)}
                                    </span>
                                </div>

                                <div>
                                    <span>상품 할인금액</span>

                                    <span>
                                        {totalDiscount > 0
                                            ? '-'
                                            : ''}
                                        {formatCartPrice(totalDiscount)}
                                    </span>
                                </div>

                                <div className="checkout-discount-detail">

                                    <span>즉시/기간 할인</span>

                                    <span>
                                        {totalDiscount > 0
                                            ? '-'
                                            : ''}
                                        {formatCartPrice(totalDiscount)}
                                    </span>

                                </div>

                                {/* 쿠폰 할인 */}
                                <div className="checkout-discount-detail">

                                    <span>쿠폰 할인</span>

                                    <span>
                                        {couponDiscount > 0 ? '-' : ''}
                                        {formatCartPrice(couponDiscount)}
                                    </span>

                                </div>

                                {/* 적립금 사용 */}
                                <div className="checkout-discount-detail">

                                    <span>적립금 사용</span>

                                    <span>
                                        {usedPoints > 0 ? '-' : ''}
                                        {formatCartPrice(usedPoints)}
                                    </span>

                                </div>

                            </div>

                            <div className="checkout-total">

                                <span>총 주문금액</span>

                                <strong>
                                    {canPurchase
                                        ? formatCartPrice(finalTotal)
                                        : '확인 필요'}
                                </strong>

                            </div>

                            <p className="checkout-notice">
                                70,000원 이상 구매 시 무료 배송
                            </p>

                        </section>

                        {/* 쿠폰 */}
                        <section className="checkout-panel">

                            <h2>쿠폰</h2>

                            <div className="checkout-address-row">

                                <Input
                                    variant="checkout"
                                    placeholder="사용할 쿠폰을 선택해 주세요."
                                    value={appliedCoupon?.name ?? ''}
                                    readOnly
                                />

                                <Button
                                    width={141}
                                    disabled={
                                        !benefitsReady ||
                                        availableCoupons.length === 0 ||
                                        isPaying
                                    }
                                    onClick={handleOpenCouponModal}
                                >
                                    쿠폰 선택
                                </Button>

                            </div>

                            <p className="checkout-point-notice">

                                {benefitLoading
                                    ? '쿠폰 정보를 불러오는 중입니다.'
                                    : !benefitsReady
                                        ? '쿠폰 정보를 확인해 주세요.'
                                        : `사용 가능한 쿠폰 ${usableCoupons.length}장`}

                            </p>

                            {appliedCoupon && (

                                <div className="checkout-applied-coupon">

                                    <span>
                                        {formatCartPrice(couponDiscount)} 할인 적용
                                        {couponRemainderPoints > 0 && (
                                            <small className="coupon-remainder-notice">결제 후 잔액 {formatCartPrice(couponRemainderPoints)} 적립</small>
                                        )}
                                    </span>

                                    <button
                                        type="button"
                                        disabled={isPaying}
                                        onClick={() =>
                                            setSelectedCouponCode(null)
                                        }
                                    >
                                        적용 해제
                                    </button>

                                </div>

                            )}
                        </section>


                        {/* 적립금 */}
                        <section className="checkout-panel">

                            <h2>White (기본등급)</h2>

                            <div className="checkout-address-row">

                                <Input
                                    id="checkout-points"
                                    variant="checkout"
                                    type="number"
                                    value={usedPoints}
                                    disabled={
                                        !benefitsReady ||
                                        maxUsablePoints === 0 ||
                                        isPaying
                                    }
                                    onChange={(e) => {

                                        const value = Math.floor(
                                            Number(e.target.value) || 0
                                        );

                                        setPointAmount(
                                            Math.max(
                                                0,
                                                Math.min(
                                                    maxUsablePoints,
                                                    value
                                                )
                                            )
                                        );

                                    }}
                                />

                                <Button
                                    width={141}
                                    disabled={
                                        !benefitsReady ||
                                        maxUsablePoints === 0 ||
                                        isPaying
                                    }
                                    onClick={() =>
                                        setPointAmount(maxUsablePoints)
                                    }
                                >
                                    전액사용
                                </Button>

                            </div>

                            {/* 적립금 안내 */}
                            <div className="checkout-point-summary">

                                <div className="checkout-point-balance">

                                    <span>
                                        보유{' '}
                                        <strong>
                                            {benefitsReady
                                                ? formatCartPrice(benefits.points)
                                                : '확인 중'}
                                        </strong>
                                    </span>

                                    <span>
                                        사용 가능{' '}
                                        <strong>
                                            {benefitsReady
                                                ? formatCartPrice(maxUsablePoints)
                                                : '-'}
                                        </strong>
                                    </span>

                                </div>

                                <span className="checkout-point-expected">
                                    예상 적립금{' '}
                                    <strong>
                                        {benefitsReady
                                            ? formatCartPrice(earnedPoints + couponRemainderPoints)
                                            : '-'}
                                    </strong>
                                </span>

                            </div>

                        </section>

                        {/* 결제수단 */}
                        <section className="checkout-panel">

                            <h2>결제수단</h2>

                            <div className="checkout-payment-methods">

                                {paymentOptions.map((method) => (

                                    <div
                                        className="checkout-payment-option"
                                        key={method.value}
                                    >

                                        <Radio
                                            name="payment-method"
                                            value={method.value}
                                            checked={
                                                paymentMethod ===
                                                method.value
                                            }
                                            label={
                                                method.value !== 'naverPay'
                                                    ? method.label
                                                    : undefined
                                            }
                                            ariaLabel={method.label}
                                            onChange={() =>
                                                setPaymentMethod(
                                                    method.value
                                                )
                                            }
                                        />

                                        {method.value === 'naverPay' && (
                                            <span className="checkout-npay">
                                                <img
                                                    src={ICONS.naverPay}
                                                    alt=""
                                                />
                                                Npay
                                            </span>
                                        )}

                                    </div>

                                ))}

                            </div>


                        </section>

                        {/* 약관 및 결제 동의 */}
                        <section className="checkout-panel checkout-agreement">

                            <h2>이용 및 정보 제공 약관</h2>

                            <p>
                                결제 전 주문 상품 및 결제 정보를
                                확인해 주세요.
                            </p>

                            <Checkbox
                                shape="circle"
                                checked={agreed}
                                label="구매조건 확인 및 결제진행 동의"
                                onChange={(e) =>
                                    setAgreed(e.target.checked)
                                }
                            />

                        </section>

                        {/* 오류 안내 */}
                        {error && (
                            <p
                                className="checkout-error"
                                role="alert"
                            >
                                {error}
                            </p>
                        )}

                        {/* 결제하기 */}
                        <Button
                            type="submit"
                            width="100%"
                            disabled={
                                !benefitCheckoutReady ||
                                !benefitsReady ||
                                !agreed ||
                                !canPurchase ||
                                buyerLoading ||
                                isBuyerSaving ||
                                isPaying
                            }
                        >
                            {isGift
                                ? '선물 결제하기'
                                : '결제하기'}
                        </Button>

                    </aside>

                </form>

                {/* 선택한 결제수단에 따른 결제 창 */}
                {isReady && (
                    <PaymentConfirmModal
                        key={paymentMethod}
                        method={paymentMethod}
                        totalPrice={totalPrice}
                        shippingFee={shippingFee}
                        finalTotal={finalTotal}
                        buyerName={buyer.name}
                        busy={isPaying}
                        error={paymentError}
                        couponDiscount={couponDiscount}
                        usedPoints={usedPoints}
                        onClose={() => {
                            if (!paymentLock.current) setIsReady(false);
                        }}
                        onConfirm={() => void handleConfirmPayment()}
                    />
                )}

                {/* 쿠폰 선택 팝업 */}
                <Modal
                    open={showCouponModal}
                    title="쿠폰 선택"
                    width={520}
                    onClose={() =>
                        setShowCouponModal(false)
                    }
                >

                    <div className="checkout-coupon-modal">

                        <p className="coupon-modal-count">
                            사용 가능한 쿠폰 {usableCoupons.length}장
                        </p>

                        {/* 쿠폰 목록 */}
                        <div className="checkout-coupon-list">

                            {availableCoupons.map((coupon) => {

                                const isDisabled =
                                    !canUseCoupon(coupon, totalPrice);

                                const isSelected =
                                    draftCouponCode === coupon.code;

                                return (

                                    <div
                                        key={coupon.code}
                                        className={
                                            `checkout-coupon-option
                            ${isSelected ? 'selected' : ''}
                            ${isDisabled ? 'disabled' : ''}`
                                        }
                                    >

                                        <label
                                            className="coupon-option-info"
                                            htmlFor={`coupon-${coupon.code}`}
                                        >

                                            <strong>
                                                {formatCartPrice(coupon.amount)}
                                                {' '}할인
                                            </strong>

                                            <span>{coupon.name}</span>

                                            <p>
                                                {coupon.code === EVENT_COUPON_CODE
                                                    ? '남은 금액은 결제 후 적립금으로 지급'
                                                    : `${formatCartPrice(coupon.amount)} 이상 상품 구매 시`}
                                            </p>

                                            {isDisabled && (
                                                <p>
                                                    최소 주문금액 미충족
                                                </p>
                                            )}

                                        </label>

                                        <Radio
                                            id={`coupon-${coupon.code}`}
                                            name="checkout-coupon"
                                            value={coupon.code}
                                            checked={isSelected}
                                            disabled={isDisabled}
                                            ariaLabel={coupon.name}
                                            onChange={() =>
                                                setDraftCouponCode(
                                                    coupon.code
                                                )
                                            }
                                        />

                                    </div>

                                );

                            })}

                        </div>

                        {availableCoupons.length === 0 && (

                            <p className="coupon-modal-empty">
                                사용 가능한 쿠폰이 없습니다.
                            </p>

                        )}

                        {/* 쿠폰 사용하지 않기 */}
                        <Radio
                            name="checkout-coupon"
                            value=""
                            checked={draftCouponCode === null}
                            label="쿠폰 사용하지 않기"
                            onChange={() =>
                                setDraftCouponCode(null)
                            }
                        />

                        {/* 하단 버튼 */}
                        <div className="coupon-modal-actions">

                            <Button
                                variant="outline"
                                width="100%"
                                onClick={() =>
                                    setShowCouponModal(false)
                                }
                            >
                                취소
                            </Button>

                            <Button
                                width="100%"
                                disabled={
                                    !benefitsReady ||
                                    isPaying ||
                                    (
                                        draftCouponCode !== null &&
                                        !usableCoupons.some(
                                            (coupon) =>
                                                coupon.code === draftCouponCode
                                        )
                                    )
                                }
                                onClick={handleApplyCoupon}
                            >
                                적용하기
                            </Button>

                        </div>

                    </div>

                </Modal>

                {/* 배송지 목록 팝업 */}
                <Modal
                    open={showAddresses && !isGift}
                    title="배송지 목록"
                    width={520}
                    onClose={() => {
                        if (!isAddressSaving) {
                            setShowAddresses(false);
                        }
                    }}
                >

                    <div className="saved-addresses">

                        {/* 배송지 목록 */}
                        {addressLoading ? (

                            <p className="address-empty">
                                배송지를 불러오는 중입니다.
                            </p>

                        ) : addressLoadError ? (

                            <p className="address-empty">
                                {addressLoadError}
                            </p>

                        ) : addresses.length === 0 ? (

                            <p className="address-empty">
                                등록된 배송지가 없습니다.
                            </p>

                        ) : (

                            <div className="address-list">

                                {addresses.map((item) => (

                                    <article
                                        className="address-item"
                                        key={item.id}
                                    >

                                        {/* 수령인 정보 */}
                                        <div className="address-info">

                                            <h3>{item.recipient}</h3>

                                            <p>{item.phone}</p>

                                            <p>
                                                ({item.postcode})
                                                {' '}
                                                {item.address}
                                            </p>

                                            <p>
                                                {item.detailAddress}
                                            </p>

                                        </div>

                                        {/* 배송지 선택 및 삭제 */}
                                        <div className="address-actions">

                                            <Button
                                                variant="outline"
                                                size="small"
                                                width={67}
                                                disabled={isAddressSaving}
                                                onClick={() =>
                                                    handleRemoveAddress(item.id)
                                                }
                                            >
                                                삭제
                                            </Button>

                                            <Button
                                                size="small"
                                                width={67}
                                                disabled={isAddressSaving}
                                                onClick={() =>
                                                    handleSelectAddress(item)
                                                }
                                            >
                                                선택
                                            </Button>

                                        </div>

                                    </article>

                                ))}

                            </div>

                        )}

                        {/* 저장 및 삭제 결과 안내 */}
                        {addressMessage && (
                            <p
                                className="address-message"
                                role="status"
                            >
                                {addressMessage}
                            </p>
                        )}

                        {/* 현재 입력한 배송지 저장 */}
                        <Button
                            variant="outline"
                            width="100%"
                            disabled={
                                isAddressSaving ||
                                addressLoading ||
                                !!addressLoadError
                            }
                            onClick={handleSaveAddress}
                        >
                            {isAddressSaving
                                ? '처리 중...'
                                : '현재 입력한 배송지 저장'}
                        </Button>

                    </div>

                </Modal>


            </div>

        </div>
    );
};
// SMALLSTUFF_FEEDBACK_20261211

// SMALLSTUFF_FEEDBACK_V2_20261211

// SMALLSTUFF_FEEDBACK_V3_20261211

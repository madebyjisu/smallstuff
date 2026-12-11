import { useEffect, useRef, useState } from 'react';

import type { FormEvent } from 'react';

import {
    onAuthStateChanged,
    updateProfile,
    sendPasswordResetEmail,
} from 'firebase/auth';

import type { User } from 'firebase/auth';

import {
    doc,
    getDoc,
    setDoc,
} from 'firebase/firestore';

import { auth, db } from '../../firebase/config';

import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { MemberProfile } from '../../components/MemberProfile';
import { DeliveryAddressFields } from '../../components/DeliveryAddressFields';
import { emptyDelivery, readDelivery, cleanDelivery, validDelivery } from '../../utils/defaultDelivery';

import type { BuyerInfo } from '../../types/checkout';

import '../scss/MyPage.scss';
import '../scss/ProfilePage.scss';


// 처리 중인 기능
type ProfileAction = 'account' | 'buyer' | 'password';

// 처리 결과 메시지
interface Feedback {
    action: ProfileAction;
    message: string;
    error: boolean;
}


// 회원 정보 수정 페이지
export const ProfilePage = () => {

    const [user, setUser] =
        useState<User | null>(auth.currentUser);

    useEffect(() => {

        return onAuthStateChanged(auth, setUser);

    }, []);

    if (!user) {

        return (
            <p role="status">
                회원 정보를 불러오는 중입니다.
            </p>
        );

    }

    return (
        <ProfileContent
            key={user.uid}
            user={user}
        />
    );
};


// 회원 정보 수정 콘텐츠
const ProfileContent = ({
    user,
}: {
    user: User;
}) => {

    const uid = user.uid;

    // 회원 이름
    const [name, setName] =
        useState(user.displayName || '');

    // 주문자 정보
    const [buyer, setBuyer] =
        useState<BuyerInfo>({

            name: user.displayName || '',
            phone: user.phoneNumber || '',
            email: user.email || '',

        });

    const [defaultDelivery, setDefaultDelivery] = useState(emptyDelivery);

    // 주문자 정보 조회 상태
    const [buyerLoading, setBuyerLoading] =
        useState(true);

    const [buyerError, setBuyerError] =
        useState('');

    const [reload, setReload] =
        useState(0);

    // 저장 및 처리 상태
    const [busy, setBusy] =
        useState<ProfileAction | null>(null);

    const [feedback, setFeedback] =
        useState<Feedback | null>(null);

    const lock = useRef(false);

    // 이메일 로그인 회원인지 확인
    const hasPassword = user.providerData.some(
        (provider) =>
            provider.providerId === 'password'
    );

    // Google 로그인 회원인지 확인
    const hasGoogle = user.providerData.some(
        (provider) =>
            provider.providerId === 'google.com'
    );

    // 로그인 방식
    const loginMethod = hasPassword && hasGoogle
        ? '이메일 / Google'
        : hasGoogle
            ? 'Google'
            : hasPassword
                ? '이메일'
                : '기타 로그인';


    // 저장된 주문자 정보 불러오기
    useEffect(() => {

        let active = true;

        const loadBuyer = async () => {

            setBuyerLoading(true);
            setBuyerError('');

            try {

                const buyerRef = doc(
                    db,
                    'users',
                    uid,
                    'checkoutProfile',
                    'buyer'
                );

                const snapshot =
                    await getDoc(buyerRef);

                if (
                    !active ||
                    auth.currentUser?.uid !== uid
                ) return;

                if (snapshot.exists()) {

                    const data = snapshot.data();
                    setDefaultDelivery(readDelivery(data.defaultAddress));

                    setBuyer({

                        name: typeof data.name === 'string'
                            ? data.name
                            : '',

                        phone: typeof data.phone === 'string'
                            ? data.phone
                            : '',

                        email: typeof data.email === 'string'
                            ? data.email
                            : '',

                    });

                }

            } catch (err) {

                console.error(err);

                if (active) {
                    setBuyerError(
                        '주문자 정보를 불러오지 못했습니다.'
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

    }, [uid, reload]);


    // 주문자 정보 입력값 변경
    const handleBuyerChange = (
        key: keyof BuyerInfo,
        value: string
    ) => {

        setBuyer((prev) => ({
            ...prev,
            [key]: value,
        }));

        setFeedback(null);

    };


    // 공통 저장 및 요청 처리
    const runAction = async (
        action: ProfileAction,
        task: () => Promise<void>,
        successMessage: string,
        errorMessage: string
    ) => {

        if (lock.current) return;

        if (auth.currentUser?.uid !== uid) {

            setFeedback({
                action,
                message: '로그인 정보를 확인해 주세요.',
                error: true,
            });

            return;
        }

        lock.current = true;

        setBusy(action);
        setFeedback(null);

        try {

            await task();

            if (auth.currentUser?.uid !== uid) return;

            setFeedback({
                action,
                message: successMessage,
                error: false,
            });

        } catch (err) {

            console.error(err);

            if (auth.currentUser?.uid !== uid) return;

            setFeedback({
                action,
                message: errorMessage,
                error: true,
            });

        } finally {

            lock.current = false;
            setBusy(null);

        }

    };


    // 회원 이름 수정
    const handleSaveAccount = async (
        e: FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();

        const cleanName = name.trim();

        if (
            !cleanName ||
            cleanName.length > 100
        ) {

            setFeedback({
                action: 'account',
                message: '회원 이름을 확인해 주세요.',
                error: true,
            });

            return;
        }

        await runAction(

            'account',

            async () => {

                await updateProfile(user, {
                    displayName: cleanName,
                });

                setName(cleanName);

            },

            '회원 정보가 수정되었습니다.',

            '회원 정보를 수정하지 못했습니다.'

        );

    };


    // 기본 주문자 정보 저장
    const handleSaveBuyer = async (
        e: FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();

        if (buyerLoading || buyerError) return;

        const data: BuyerInfo = {

            name: buyer.name.trim(),

            phone: buyer.phone.replace(
                /[\s-]/g,
                ''
            ),

            email: buyer.email.trim(),

        };

        const delivery = cleanDelivery(defaultDelivery);
        if (!validDelivery(delivery)) {
            setFeedback({ action: 'buyer', message: '기본 배송지의 우편번호, 주소, 상세주소를 확인해 주세요.', error: true });
            return;
        }

        // 입력 정보 확인
        if (
            !data.name ||
            !/^\d{9,11}$/.test(data.phone) ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                data.email
            )
        ) {

            setFeedback({
                action: 'buyer',
                message: '이름, 연락처, 이메일을 확인해 주세요.',
                error: true,
            });

            return;
        }

        await runAction(

            'buyer',

            async () => {

                const buyerRef = doc(
                    db,
                    'users',
                    uid,
                    'checkoutProfile',
                    'buyer'
                );

                await setDoc(buyerRef, { ...data, defaultAddress: delivery }, { merge: true });

                setBuyer(data);

            },

            '기본 주문자 정보와 배송지가 저장되었습니다.',

            '주문자 정보를 저장하지 못했습니다.'

        );

    };


    // 비밀번호 재설정 이메일 발송
    const handlePasswordReset = async () => {

        const email = user.email;

        if (!hasPassword || !email) return;

        await runAction(

            'password',

            async () => {

                await sendPasswordResetEmail(
                    auth,
                    email
                );

            },

            '비밀번호 재설정 메일을 발송했습니다. 이메일을 확인해 주세요.',

            '메일을 발송하지 못했습니다. 잠시 후 다시 시도해 주세요.'

        );

    };


    // 처리 결과 안내
    const renderFeedback = (
        action: ProfileAction
    ) => {

        if (feedback?.action !== action) {
            return null;
        }

        return (
            <p
                className={
                    feedback.error
                        ? 'profile-error'
                        : 'profile-message'
                }
                role={
                    feedback.error
                        ? 'alert'
                        : 'status'
                }
            >
                {feedback.message}
            </p>
        );

    };


    return (
        <div className="mypage-main profile-page">

            {/* 공통 회원 프로필 */}
            <section className="mypage-profile">

                <MemberProfile />

            </section>


            {/* 회원 정보 수정 */}
            <section className="profile-content">

                <h1>정보 수정</h1>


                {/* 기본 회원 정보 */}
                <form
                    className="profile-panel"
                    onSubmit={handleSaveAccount}
                    noValidate
                >

                    <h2>기본 회원 정보</h2>

                    <div className="profile-fields">

                        {/* 이름 */}
                        <div className="profile-field">

                            <label htmlFor="profile-name">
                                이름
                            </label>

                            <Input
                                id="profile-name"
                                value={name}
                                disabled={!!busy}
                                onChange={(e) => {

                                    setName(e.target.value);
                                    setFeedback(null);

                                }}
                            />

                        </div>

                        {/* 로그인 이메일 */}
                        <div className="profile-field">

                            <label htmlFor="profile-email">
                                이메일
                            </label>

                            <Input
                                id="profile-email"
                                type="email"
                                value={user.email || ''}
                                disabled
                            />

                            <p className="profile-notice">
                                로그인에 사용하는 이메일은
                                변경할 수 없습니다.
                            </p>

                        </div>

                        {/* 로그인 방식 */}
                        <div className="profile-field">

                            <span className="profile-label">
                                로그인 방식
                            </span>

                            <p>{loginMethod}</p>

                        </div>

                    </div>

                    {renderFeedback('account')}

                    <div className="profile-actions">

                        <Button
                            type="submit"
                            width={170}
                            disabled={
                                !!busy ||
                                name.trim() ===
                                    (user.displayName || '')
                            }
                        >
                            {busy === 'account'
                                ? '저장 중...'
                                : '저장'}
                        </Button>

                    </div>

                </form>


                {/* 기본 주문자 정보 */}
                <form
                    className="profile-panel"
                    onSubmit={handleSaveBuyer}
                    noValidate
                >

                    <div className="profile-panel-heading">

                        <h2>기본 주문자 정보</h2>

                        <p className="profile-notice">
                            상품 주문 시 자동으로
                            입력되는 정보입니다.
                        </p>

                    </div>

                    {buyerLoading ? (

                        <p role="status">
                            주문자 정보를 불러오는 중입니다.
                        </p>

                    ) : buyerError ? (

                        <>

                            <p
                                className="profile-error"
                                role="alert"
                            >
                                {buyerError}
                            </p>

                            <Button
                                variant="outline"
                                width={170}
                                onClick={() =>
                                    setReload(
                                        (prev) => prev + 1
                                    )
                                }
                            >
                                다시 불러오기
                            </Button>

                        </>

                    ) : (

                        <>

                            <div className="profile-fields">

                                <div className="profile-field">

                                    <label htmlFor="profile-buyer-name">
                                        주문자 이름
                                    </label>

                                    <Input
                                        id="profile-buyer-name"
                                        value={buyer.name}
                                        disabled={!!busy}
                                        onChange={(e) =>
                                            handleBuyerChange(
                                                'name',
                                                e.target.value
                                            )
                                        }
                                    />

                                </div>

                                <div className="profile-field">

                                    <label htmlFor="profile-phone">
                                        연락처
                                    </label>

                                    <Input
                                        id="profile-phone"
                                        type="tel"
                                        placeholder="휴대전화 번호"
                                        value={buyer.phone}
                                        disabled={!!busy}
                                        onChange={(e) =>
                                            handleBuyerChange(
                                                'phone',
                                                e.target.value
                                            )
                                        }
                                    />

                                </div>

                                <div className="profile-field">

                                    <label htmlFor="profile-buyer-email">
                                        이메일
                                    </label>

                                    <Input
                                        id="profile-buyer-email"
                                        type="email"
                                        value={buyer.email}
                                        disabled={!!busy}
                                        onChange={(e) =>
                                            handleBuyerChange(
                                                'email',
                                                e.target.value
                                            )
                                        }
                                    />

                                </div>

                            </div>

                            <div className="profile-default-delivery">
                                <h3>기본 배송지</h3>
                                <p className="profile-notice">이름·연락처·이메일과 함께 저장됩니다. 일반 주문서에 자동 입력되며 선물 주문에는 적용되지 않습니다.</p>
                                <DeliveryAddressFields prefix="profile-default" value={defaultDelivery} disabled={!!busy} onChange={value => { setDefaultDelivery(value); setFeedback(null); }} />
                            </div>
                            {renderFeedback('buyer')}

                            <div className="profile-actions">

                                <Button
                                    type="submit"
                                    width={170}
                                    disabled={!!busy}
                                >
                                    {busy === 'buyer'
                                        ? '저장 중...'
                                        : '저장'}
                                </Button>

                            </div>

                        </>

                    )}

                </form>


                {/* 비밀번호 변경 */}
                <section className="profile-panel">

                    <h2>비밀번호 변경</h2>

                    {hasPassword && user.email ? (

                        <>

                            <p className="profile-notice">
                                가입한 이메일로 비밀번호
                                재설정 링크를 보내드립니다.
                            </p>

                            {renderFeedback('password')}

                            <div className="profile-actions">

                                <Button
                                    variant="outline"
                                    width={248}
                                    disabled={!!busy}
                                    onClick={() =>
                                        void handlePasswordReset()
                                    }
                                >
                                    {busy === 'password'
                                        ? '발송 중...'
                                        : '비밀번호 재설정 메일 보내기'}
                                </Button>

                            </div>

                        </>

                    ) : (

                        <p className="profile-notice">
                            {hasGoogle
                                ? 'Google 계정의 비밀번호는 Google 계정 설정에서 변경할 수 있습니다.'
                                : '현재 로그인 방식에서는 비밀번호를 변경할 수 없습니다.'}
                        </p>

                    )}

                </section>

            </section>

        </div>
    );
};
// SMALLSTUFF_FEEDBACK_20261211

// SMALLSTUFF_FEEDBACK_V2_20261211

import { useState } from 'react';
import type { FormEvent } from 'react';

import { MemberProfile } from '../../components/MemberProfile';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';

import {
    useBenefitStore,
    registerCoupon,
} from '../../store/benefitStore';

import { getMemberCoupons, EVENT_COUPON_CODE } from '../../utils/benefitUtils';
import { formatCartPrice } from '../../utils/cartUtils';

import '../scss/MyPage.scss';
import '../scss/BenefitsPage.scss';


export const CouponsPage = () => {

    const benefits = useBenefitStore(
        (state) => state.benefits
    );

    const loading = useBenefitStore(
        (state) => state.loading
    );

    const loadError = useBenefitStore(
        (state) => state.error
    );

    // 쿠폰 등록 상태
    const [couponCode, setCouponCode] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    // 사용 가능 / 사용 완료 탭
    const [tab, setTab] = useState<
        'available' | 'used'
    >('available');

    const coupons = getMemberCoupons(benefits);

    const availableCoupons = coupons.filter(
        (coupon) => !coupon.used
    );

    const usedCoupons = coupons.filter(
        (coupon) => coupon.used
    );

    const visibleCoupons =
        tab === 'available'
            ? availableCoupons
            : usedCoupons;


    // 쿠폰 등록
    const handleRegister = async (
        e: FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();

        if (saving || loading || loadError) return;

        setError('');
        setMessage('');
        setSaving(true);

        try {

            await registerCoupon(couponCode);

            setCouponCode('');
            setTab('available');

            setMessage(
                '쿠폰이 등록되었습니다.'
            );

        } catch (err) {

            setError(
                err instanceof Error
                    ? err.message
                    : '쿠폰을 등록하지 못했습니다.'
            );

        } finally {

            setSaving(false);

        }

    };


    return (
        <div className="mypage-main">

            {/* 회원 프로필 */}
            <section className="mypage-profile">
                <MemberProfile />
            </section>

            {/* 쿠폰함 */}
            <section className="benefits-panel">

                <h2>쿠폰함</h2>

                {/* 쿠폰 코드 등록 */}
                <form
                    className="coupon-register"
                    onSubmit={handleRegister}
                >

                    <label htmlFor="coupon-code">
                        쿠폰 등록
                    </label>

                    <div className="coupon-register-row">

                        <Input
                            id="coupon-code"
                            placeholder="쿠폰 코드를 입력해 주세요."
                            value={couponCode}
                            disabled={
                                saving ||
                                loading ||
                                !!loadError
                            }
                            onChange={(e) => {
                                setCouponCode(e.target.value);
                                setMessage('');
                                setError('');
                            }}
                        />

                        <Button
                            type="submit"
                            width={141}
                            disabled={
                                saving ||
                                loading ||
                                !!loadError ||
                                !couponCode.trim()
                            }
                        >
                            {saving
                                ? '등록 중...'
                                : '등록'}
                        </Button>

                    </div>

                    {error && (
                        <p
                            className="benefit-error"
                            role="alert"
                        >
                            {error}
                        </p>
                    )}

                    {message && (
                        <p
                            className="benefit-message"
                            role="status"
                        >
                            {message}
                        </p>
                    )}

                </form>

                {loading ? (

                    <p role="status">
                        쿠폰 정보를 불러오는 중입니다.
                    </p>

                ) : loadError ? (

                    <p
                        className="benefit-error"
                        role="alert"
                    >
                        {loadError}
                    </p>

                ) : (

                    <>

                        {/* 쿠폰 목록 탭 */}
                        <div className="benefit-tabs">

                            <button
                                type="button"
                                className={
                                    tab === 'available'
                                        ? 'active'
                                        : ''
                                }
                                aria-pressed={
                                    tab === 'available'
                                }
                                onClick={() =>
                                    setTab('available')
                                }
                            >
                                사용 가능 ({availableCoupons.length})
                            </button>

                            <button
                                type="button"
                                className={
                                    tab === 'used'
                                        ? 'active'
                                        : ''
                                }
                                aria-pressed={
                                    tab === 'used'
                                }
                                onClick={() =>
                                    setTab('used')
                                }
                            >
                                사용 완료 ({usedCoupons.length})
                            </button>

                        </div>

                        {/* 보유 쿠폰 목록 */}
                        <div className="coupon-list">

                            {visibleCoupons.map((coupon) => (

                                <article
                                    key={coupon.code}
                                    className={
                                        `coupon-card ${
                                            coupon.used
                                                ? 'coupon-card--used'
                                                : ''
                                        }`
                                    }
                                >

                                    <span className="coupon-code">
                                        {coupon.code === EVENT_COUPON_CODE ? '1234567' : coupon.code}
                                    </span>

                                    <strong>
                                        {formatCartPrice(coupon.amount)}
                                    </strong>

                                    <h3>{coupon.name}</h3>

                                    <p>{coupon.description}</p>

                                    <div className="coupon-card-bottom">

                                        <span>
                                            {coupon.code === EVENT_COUPON_CODE
                                                ? '상품금액에 사용 · 잔액은 적립금으로 지급'
                                                : `${formatCartPrice(coupon.amount)} 이상 상품 구매 시`}
                                        </span>

                                        <span>
                                            {coupon.used
                                                ? '사용 완료'
                                                : '사용 가능'}
                                        </span>

                                    </div>

                                </article>

                            ))}

                        </div>

                        {visibleCoupons.length === 0 && (
                            <div className="benefit-empty">
                                {tab === 'available'
                                    ? '사용 가능한 쿠폰이 없습니다.'
                                    : '사용한 쿠폰이 없습니다.'}
                            </div>
                        )}

                    </>

                )}

            </section>

        </div>
    );

};
// SMALLSTUFF_FEEDBACK_V2_20261211

// SMALLSTUFF_FEEDBACK_V3_20261211

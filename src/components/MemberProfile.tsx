import { useState } from 'react';
import { Link } from 'react-router-dom';

import { auth } from '../firebase/config';

import { useBenefitStore } from '../store/benefitStore';

import { getMemberCoupons } from '../utils/benefitUtils';
import { formatCartPrice } from '../utils/cartUtils';

import { paths } from '../router/paths';

import './scss/MemberProfile.scss';


export const MemberProfile = () => {

    // 현재 로그인한 회원 정보
    const user = auth.currentUser;

    const userName =
        user?.displayName ||
        user?.email?.split('@')[0] ||
        '회원';

    // 프로필 이미지 로딩 실패 처리
    const [failedPhoto, setFailedPhoto] =
        useState<string | null>(null);

    const showPhoto =
        !!user?.photoURL &&
        user.photoURL !== failedPhoto;

    // 회원 혜택 정보
    const uid = useBenefitStore(
        (state) => state.uid
    );

    const benefits = useBenefitStore(
        (state) => state.benefits
    );

    const loading = useBenefitStore(
        (state) => state.loading
    );

    const error = useBenefitStore(
        (state) => state.error
    );

    const benefitsReady =
        !!user &&
        uid === user.uid &&
        !loading &&
        !error;

    // 사용 가능한 쿠폰 개수
    const couponCount = getMemberCoupons(
        benefits
    ).filter(
        (coupon) => !coupon.used
    ).length;


    return (
        <div className="member-info">

            <div className="member-left">

                {/* 회원 프로필 이미지 */}
                <div className="member-avatar">

                    {showPhoto ? (
                        <img
                            src={user?.photoURL ?? ''}
                            alt="회원 프로필"
                            onError={() =>
                                setFailedPhoto(
                                    user?.photoURL ?? null
                                )
                            }
                        />
                    ) : (
                        userName.slice(-2)
                    )}

                </div>

                {/* 회원 이름 */}
                <div className="member-name">

                    <h2>{userName} 님</h2>

                    <p>회원 정보</p>

                </div>

            </div>

            {/* 회원 등급 및 혜택 */}
            <div className="member-right">

                <div className="member-grade">
                    <p>White (기본등급)</p>
                </div>

                <div className="member-benefits">

                    <Link
                        to={paths.coupons}
                        className="member-benefit-item"
                    >

                        <span>보유 쿠폰</span>

                        <strong>
                            {benefitsReady
                                ? `${couponCount}장`
                                : '-'}
                        </strong>

                    </Link>

                    <Link
                        to={paths.points}
                        className="member-benefit-item"
                    >

                        <span>적립금</span>

                        <strong>
                            {benefitsReady
                                ? formatCartPrice(
                                    benefits.points
                                )
                                : '-'}
                        </strong>

                    </Link>

                </div>

            </div>

        </div>
    );

};
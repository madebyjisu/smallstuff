import { auth } from '../firebase/config';

import './scss/MemberProfile.scss';

export const MemberProfile = () => {

    // 현재 로그인한 회원 정보
    const user = auth.currentUser;

    const userName =
        user?.displayName ||
        user?.email?.split('@')[0] ||
        '회원';

    return (
        <div className="member-info">

            <div className="member-left">

                {/* 회원 프로필 이미지 */}
                <div className="member-avatar">
                    {user?.photoURL ? (
                        <img
                            src={user.photoURL}
                            alt="회원 프로필"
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

            {/* 회원 등급 */}
            <div className="member-grade">
                <p>White (기본등급)</p>
            </div>

        </div>
    );
};
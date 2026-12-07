import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';

import { useNavigate } from 'react-router-dom';

import {
    doc,
    setDoc,
    deleteDoc,
    onSnapshot,
    serverTimestamp,
} from 'firebase/firestore';

import type { Timestamp } from 'firebase/firestore';

import { auth, db } from '../../firebase/config';

import { Button } from '../../components/Button';
import { Select } from '../../components/Select';
import { Checkbox } from '../../components/Checkbox';
import { MemberProfile } from '../../components/MemberProfile';

import { useOrderHistoryStore } from '../../store/orderHistoryStore';

import { paths } from '../../router/paths';

import '../scss/MyPage.scss';
import '../scss/WithdrawalPage.scss';


// 회원탈퇴 사유
const withdrawalReasons = [
    { value: 'unused', label: '이용 빈도가 낮음' },
    { value: 'product', label: '상품 및 서비스 불만족' },
    { value: 'price', label: '상품 가격 불만족' },
    { value: 'privacy', label: '개인정보 보호' },
    { value: 'other', label: '기타' },
];


// 회원탈퇴 신청 데이터
interface WithdrawalRecord {
    reason: string;
    comment: string;
    status: 'pending';
    createdAt: Timestamp | null;
}


// 회원탈퇴 페이지
export const WithdrawalPage = () => {
    const uid = useOrderHistoryStore(
        (state) => state.uid
    );

    if (!uid || uid !== auth.currentUser?.uid) {
        return (
            <p role="status">
                회원 정보를 불러오는 중입니다.
            </p>
        );
    }

    return (
        <WithdrawalContent
            key={uid}
            uid={uid}
        />
    );
};


// 회원탈퇴 콘텐츠
const WithdrawalContent = ({
    uid,
}: {
    uid: string;
}) => {
    const navigate = useNavigate();

    const [reason, setReason] = useState('');
    const [comment, setComment] = useState('');
    const [agreed, setAgreed] = useState(false);

    const [record, setRecord] =
        useState<WithdrawalRecord | null>(null);

    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [busy, setBusy] = useState(false);

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const lock = useRef(false);


    // 기존 탈퇴 신청 내역 확인
    useEffect(() => {
        const requestRef = doc(
            db,
            'users',
            uid,
            'accountRequests',
            'withdrawal'
        );

        return onSnapshot(
            requestRef,

            (snapshot) => {
                if (auth.currentUser?.uid !== uid) return;

                setRecord(
                    snapshot.exists()
                        ? snapshot.data() as WithdrawalRecord
                        : null
                );

                setLoading(false);
                setLoadError('');
            },

            (err) => {
                console.error(err);

                setLoading(false);
                setLoadError(
                    '탈퇴 신청 정보를 불러오지 못했습니다.'
                );
            }
        );
    }, [uid]);


    // 탈퇴 신청
    const handleSubmit = async (
        e: FormEvent<HTMLFormElement>
    ) => {
        e.preventDefault();

        if (
            lock.current ||
            loading ||
            loadError ||
            record ||
            auth.currentUser?.uid !== uid
        ) return;

        if (!withdrawalReasons.some(
            (item) => item.value === reason
        )) {
            setError('탈퇴 사유를 선택해 주세요.');
            return;
        }

        if (!agreed) {
            setError('회원탈퇴 안내 사항을 확인해 주세요.');
            return;
        }

        lock.current = true;
        setBusy(true);
        setError('');
        setMessage('');

        try {
            await setDoc(
                doc(
                    db,
                    'users',
                    uid,
                    'accountRequests',
                    'withdrawal'
                ),

                {
                    reason,
                    comment: comment.trim(),
                    status: 'pending',
                    createdAt: serverTimestamp(),
                }
            );

            if (auth.currentUser?.uid !== uid) return;

            setMessage(
                '회원탈퇴 신청이 접수되었습니다.'
            );

        } catch (err) {
            console.error(err);

            setError(
                '탈퇴 신청에 실패했습니다. 다시 시도해 주세요.'
            );

        } finally {
            lock.current = false;
            setBusy(false);
        }
    };


    // 탈퇴 신청 취소
    const handleCancelRequest = async () => {
        if (
            lock.current ||
            !record ||
            loading ||
            loadError ||
            auth.currentUser?.uid !== uid
        ) return;

        lock.current = true;
        setBusy(true);
        setMessage('');
        setError('');

        try {
            await deleteDoc(
                doc(
                    db,
                    'users',
                    uid,
                    'accountRequests',
                    'withdrawal'
                )
            );

            if (auth.currentUser?.uid !== uid) return;

            setReason('');
            setComment('');
            setAgreed(false);

            setMessage(
                '회원탈퇴 신청이 취소되었습니다.'
            );

        } catch (err) {
            console.error(err);

            setError(
                '탈퇴 신청을 취소하지 못했습니다.'
            );

        } finally {
            lock.current = false;
            setBusy(false);
        }
    };


    return (
        <div className="mypage-main withdrawal-page">

            {/* 회원 프로필 */}
            <section className="mypage-profile">
                <MemberProfile />
            </section>

            <section className="withdrawal-content">

                <h2>회원탈퇴</h2>

                {message && (
                    <p
                        className="withdrawal-message"
                        role="status"
                    >
                        {message}
                    </p>
                )}

                {error && (
                    <p
                        className="withdrawal-error"
                        role="alert"
                    >
                        {error}
                    </p>
                )}

                {loading ? (

                    <div className="withdrawal-panel">
                        <p role="status">
                            신청 내역을 불러오는 중입니다.
                        </p>
                    </div>

                ) : loadError ? (

                    <div className="withdrawal-panel">
                        <p role="alert">
                            {loadError}
                        </p>
                    </div>

                ) : record ? (

                    /* 탈퇴 신청 완료 상태 */
                    <div className="withdrawal-panel">

                        <div className="withdrawal-complete">

                            <h3>
                                회원탈퇴 신청이 접수되었습니다.
                            </h3>

                            <p>
                                현재 탈퇴 처리 대기 상태입니다.
                            </p>

                            <p>
                                포트폴리오 체험용으로
                                실제 계정은 삭제되지 않습니다.
                            </p>

                        </div>

                        <div className="withdrawal-request-info">

                            <div>
                                <span>처리 상태</span>
                                <strong>처리 대기</strong>
                            </div>

                            <div>
                                <span>탈퇴 사유</span>

                                <strong>
                                    {withdrawalReasons.find(
                                        (item) =>
                                            item.value === record.reason
                                    )?.label || '기타'}
                                </strong>
                            </div>

                            <div>
                                <span>신청 일자</span>

                                <strong>
                                    {record.createdAt
                                        ? record.createdAt
                                            .toDate()
                                            .toLocaleDateString('ko-KR')
                                        : '확인 중'}
                                </strong>
                            </div>

                        </div>

                        <div className="withdrawal-actions">

                            <Button
                                variant="outline"
                                width={170}
                                disabled={busy}
                                onClick={() =>
                                    navigate(paths.my)
                                }
                            >
                                마이페이지
                            </Button>

                            <Button
                                width={170}
                                disabled={busy}
                                onClick={() =>
                                    void handleCancelRequest()
                                }
                            >
                                {busy
                                    ? '취소 중...'
                                    : '탈퇴 신청 취소'}
                            </Button>

                        </div>

                    </div>

                ) : (

                    /* 회원탈퇴 신청 폼 */
                    <form
                        className="withdrawal-panel"
                        onSubmit={handleSubmit}
                    >

                        <div className="withdrawal-guide">

                            <h3>회원탈퇴 안내</h3>

                            <ul>
                                <li>
                                    실제 탈퇴 처리 후에는 회원 서비스를
                                    이용할 수 없습니다.
                                </li>

                                <li>
                                    진행 중인 주문 및 교환·반품 내역을
                                    확인해 주세요.
                                </li>

                                <li>
                                    탈퇴 처리 전에는 신청을
                                    취소할 수 있습니다.
                                </li>

                                <li>
                                    본 사이트는 포트폴리오 체험용이며
                                    실제 계정 삭제는 진행되지 않습니다.
                                </li>
                            </ul>

                        </div>


                        {/* 탈퇴 사유 */}
                        <div className="withdrawal-field">

                            <label htmlFor="withdrawal-reason">
                                탈퇴 사유
                            </label>

                            <Select
                                id="withdrawal-reason"
                                options={withdrawalReasons}
                                value={reason}
                                placeholder="탈퇴 사유를 선택해 주세요."
                                disabled={busy}
                                required
                                onChange={(e) => {
                                    setReason(e.target.value);
                                    setError('');
                                }}
                            />

                        </div>


                        {/* 추가 의견 */}
                        <div className="withdrawal-field">

                            <label htmlFor="withdrawal-comment">
                                추가 의견 (선택)
                            </label>

                            <textarea
                                id="withdrawal-comment"
                                value={comment}
                                maxLength={500}
                                disabled={busy}
                                placeholder="의견을 입력해 주세요."
                                onChange={(e) =>
                                    setComment(e.target.value)
                                }
                            />

                            <span className="withdrawal-count">
                                {comment.length} / 500
                            </span>

                        </div>


                        {/* 탈퇴 안내 동의 */}
                        <div className="withdrawal-agreement">

                            <Checkbox
                                shape="circle"
                                checked={agreed}
                                disabled={busy}
                                label="회원탈퇴 안내 사항을 확인했습니다."
                                onChange={(e) => {
                                    setAgreed(e.target.checked);
                                    setError('');
                                }}
                            />

                        </div>


                        <div className="withdrawal-actions">

                            <Button
                                variant="outline"
                                width={170}
                                disabled={busy}
                                onClick={() =>
                                    navigate(paths.my)
                                }
                            >
                                취소
                            </Button>

                            <Button
                                type="submit"
                                width={170}
                                disabled={
                                    busy ||
                                    !agreed ||
                                    !reason
                                }
                            >
                                {busy
                                    ? '신청 중...'
                                    : '탈퇴 신청'}
                            </Button>

                        </div>

                    </form>

                )}

            </section>

        </div>
    );
};
import { useRef, useState } from 'react';

import {
    Link,
    useLocation,
    useNavigate,
} from 'react-router-dom';

import { Button } from './Button';

import { auth } from '../firebase/config';
import { paths } from '../router/paths';

import { createRestock } from '../store/restockService';

import type { CartOption } from '../types/cart';

import '../pages/scss/RestockPage.scss';


interface RestockButtonProps {
    option: CartOption;
    disabled?: boolean;
    isScheduled?: boolean;
}


// 재입고 및 오픈 알림 신청 버튼
export const RestockButton = ({
    option,
    disabled = false,
    isScheduled = false,
}: RestockButtonProps) => {
    const navigate = useNavigate();
    const location = useLocation();

    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [requested, setRequested] = useState(false);

    const lock = useRef(false);

    const handleRequest = async () => {
        if (disabled || lock.current || requested) return;

        if (!auth.currentUser) {
            navigate(paths.login, {
                state: {
                    returnTo:
                        location.pathname + location.search,
                },
            });

            return;
        }

        lock.current = true;

        setSaving(true);
        setError('');
        setMessage('');

        try {
            const created = await createRestock(option);

            setRequested(true);

            setMessage(
                created
                    ? '알림 신청이 완료되었습니다.'
                    : '이미 알림을 신청한 상품입니다.'
            );
        } catch (err) {
            console.error(err);

            setError(
                '알림 신청에 실패했습니다. 다시 시도해 주세요.'
            );
        } finally {
            lock.current = false;
            setSaving(false);
        }
    };

    return (
        <div className="restock-action">

            <p className="restock-guide">
                {disabled
                    ? '알림을 신청할 상품 옵션을 선택해 주세요.'
                    : isScheduled
                        ? '판매 예정 상품입니다.'
                        : '선택한 상품은 현재 품절 상태입니다.'}
            </p>

            <Button
                width="100%"
                disabled={disabled || saving || requested}
                onClick={handleRequest}
            >
                {saving
                    ? '신청 중...'
                    : requested
                        ? '알림 신청 완료'
                        : isScheduled
                            ? '오픈 알림 신청'
                            : '재입고 알림 신청'}
            </Button>

            {message && (
                <div
                    className="restock-result"
                    role="status"
                >
                    <p>{message}</p>

                    <Link to={paths.restock}>
                        신청 내역 확인하기
                    </Link>
                </div>
            )}

            {error && (
                <p
                    className="restock-error"
                    role="alert"
                >
                    {error}
                </p>
            )}

            <p className="restock-guide">
                포트폴리오 체험용이며 실제 문자 및 이메일은 발송되지 않습니다.
            </p>

        </div>
    );
};
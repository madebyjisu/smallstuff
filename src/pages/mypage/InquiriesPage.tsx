import {
    useEffect,
    useState,
    useRef,
} from 'react';

import type { FormEvent } from 'react';

import { useSearchParams } from 'react-router-dom';

import { auth } from '../../firebase/config';

import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Select } from '../../components/Select';
import { Modal } from '../../components/Modal';
import { MemberProfile } from '../../components/MemberProfile';

import { useOrderHistoryStore } from '../../store/orderHistoryStore';

import {
    createInquiry,
    subscribeMyInquiries,
} from '../../store/inquiryService';

import {
    INQUIRY_LABELS,
    isInquiryCategory,
} from '../../types/inquiry';

import type {
    InquiryCategory,
    InquiryRecord,
} from '../../types/inquiry';

import '../scss/MyPage.scss';
import '../scss/InquiriesPage.scss';


// 문의 유형 옵션
const inquiryOptions = Object.entries(
    INQUIRY_LABELS
).map(([value, label]) => ({

    value,
    label,

}));


// 날짜 표시
const formatDate = (
    date: InquiryRecord['createdAt']
) => {

    if (!date) return '날짜 확인 중';

    return new Intl.DateTimeFormat('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZone: 'Asia/Seoul',
    }).format(date.toDate());

};


// 1:1 문의 페이지
export const InquiriesPage = () => {

    const uid = useOrderHistoryStore(
        (state) => state.uid
    );

    if (
        !uid ||
        uid !== auth.currentUser?.uid
    ) {

        return (
            <p role="status">
                회원 정보를 불러오는 중입니다.
            </p>
        );

    }

    return (
        <InquiryContent
            key={uid}
            uid={uid}
        />
    );

};


// 문의 페이지 콘텐츠
const InquiryContent = ({
    uid,
}: {
    uid: string;
}) => {

    const [searchParams, setSearchParams] =
        useSearchParams();

    const isWriting =
        searchParams.get('write') === '1';

    const initialCategory =
        searchParams.get('category') || '';

    const [inquiries, setInquiries] =
        useState<InquiryRecord[]>([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState('');

    const [message, setMessage] =
        useState('');

    const [selectedId, setSelectedId] =
        useState<string | null>(null);


    // 회원별 문의 내역 조회
    useEffect(() => {

        return subscribeMyInquiries(

            uid,

            (data) => {

                setInquiries(data);
                setLoading(false);
                setError('');

            },

            () => {

                setInquiries([]);
                setLoading(false);

                setError(
                    '문의 내역을 불러오지 못했습니다.'
                );

            }

        );

    }, [uid]);


    // 문의 작성 화면 열기
    const openWrite = () => {

        setMessage('');
        setSearchParams({ write: '1' });

    };


    // 문의 목록으로 이동
    const closeWrite = () => {

        setSearchParams({}, { replace: true });

    };


    // 문의 등록 완료
    const handleComplete = () => {

        setMessage('문의가 정상적으로 등록되었습니다.');
        closeWrite();

    };


    // 상세보기 대상
    const selectedInquiry = inquiries.find(
        (item) => item.id === selectedId
    );


    return (
        <div className="mypage-main inquiries-page">

            {/* 회원 프로필 */}
            <section className="mypage-profile">
                <MemberProfile />
            </section>


            {/* 문의 콘텐츠 */}
            <section className="inquiries-content">

                {/* 제목 및 문의하기 버튼 */}
                <div className="inquiry-header">

                    <h2>
                        {isWriting
                            ? '1:1 문의 작성'
                            : '1:1 문의'}
                    </h2>

                    {!isWriting && (

                        <Button
                            width={141}
                            onClick={openWrite}
                        >
                            문의하기
                        </Button>

                    )}

                </div>


                {/* 등록 완료 메시지 */}
                {message && (
                    <p
                        className="inquiry-message"
                        role="status"
                    >
                        {message}
                    </p>
                )}


                {isWriting ? (

                    <InquiryForm
                        key={initialCategory}
                        uid={uid}
                        initialCategory={initialCategory}
                        onCancel={closeWrite}
                        onComplete={handleComplete}
                    />

                ) : (

                    <>

                        {/* 문의 내역 안내 */}
                        <div className="inquiry-list-header">

                            <p>
                                문의하신 내용을 확인하실 수 있습니다.
                            </p>

                            <span>
                                전체 {loading || error
                                    ? '-'
                                    : inquiries.length}건
                            </span>

                        </div>


                        {/* 문의 목록 */}
                        {loading ? (

                            <div
                                className="empty-inquiries"
                                role="status"
                            >
                                문의 내역을 불러오는 중입니다.
                            </div>

                        ) : error ? (

                            <div
                                className="empty-inquiries"
                                role="alert"
                            >
                                {error}
                            </div>

                        ) : inquiries.length === 0 ? (

                            <div className="empty-inquiries">

                                <p>
                                    등록된 문의 내역이 없습니다.
                                </p>

                                <Button
                                    variant="outline"
                                    width={141}
                                    onClick={openWrite}
                                >
                                    문의하기
                                </Button>

                            </div>

                        ) : (

                            <div className="inquiry-list">

                                {inquiries.map((item) => (

                                    <article
                                        className="inquiry-card"
                                        key={item.id}
                                    >

                                        <div className="inquiry-card-header">

                                            <div className="inquiry-meta">

                                                <span>
                                                    {INQUIRY_LABELS[item.category]}
                                                </span>

                                                <span>
                                                    {formatDate(item.createdAt)}
                                                </span>

                                            </div>

                                            <span
                                                className={`inquiry-status ${
                                                    item.status === 'answered'
                                                        ? 'answered'
                                                        : ''
                                                }`}
                                            >

                                                {item.status === 'answered'
                                                    ? '답변 완료'
                                                    : '답변 대기'}

                                            </span>

                                        </div>


                                        <div className="inquiry-card-body">

                                            <h3>
                                                {item.title}
                                            </h3>

                                            <Button
                                                variant="outline"
                                                width={141}
                                                onClick={() =>
                                                    setSelectedId(item.id)
                                                }
                                            >
                                                상세보기
                                            </Button>

                                        </div>

                                    </article>

                                ))}

                            </div>

                        )}

                    </>

                )}

            </section>


            {/* 문의 상세보기 모달 */}
            <Modal
                open={!!selectedInquiry}
                title="1:1 문의 상세"
                width={500}
                onClose={() => setSelectedId(null)}
            >

                <div className="inquiry-detail">

                    {selectedInquiry && (

                        <>

                            <div className="inquiry-detail-meta">

                                <span>
                                    {INQUIRY_LABELS[
                                        selectedInquiry.category
                                    ]}
                                </span>

                                <span>
                                    {formatDate(
                                        selectedInquiry.createdAt
                                    )}
                                </span>

                            </div>

                            <section className="inquiry-question">

                                <h3>
                                    {selectedInquiry.title}
                                </h3>

                                <p>
                                    {selectedInquiry.content}
                                </p>

                            </section>


                            {/* 문의 답변 */}
                            <section className="inquiry-answer">

                                <h3>
                                    {selectedInquiry.status === 'answered'
                                        ? '답변 내용'
                                        : '답변 대기'}
                                </h3>

                                <p>
                                    {selectedInquiry.status === 'answered'
                                        ? selectedInquiry.reply ||
                                            '등록된 답변이 없습니다.'
                                        : '아직 등록된 답변이 없습니다.'}
                                </p>

                            </section>

                            <Button
                                width="100%"
                                onClick={() =>
                                    setSelectedId(null)
                                }
                            >
                                확인
                            </Button>

                        </>

                    )}

                </div>

            </Modal>

        </div>
    );

};


// 문의 작성 폼
interface InquiryFormProps {
    uid: string;
    initialCategory: string;
    onCancel: () => void;
    onComplete: () => void;
}


const InquiryForm = ({
    uid,
    initialCategory,
    onCancel,
    onComplete,
}: InquiryFormProps) => {

    const [category, setCategory] =
        useState<InquiryCategory | ''>(

            isInquiryCategory(initialCategory)
                ? initialCategory
                : ''

        );

    const [title, setTitle] =
        useState('');

    const [content, setContent] =
        useState('');

    const [saving, setSaving] =
        useState(false);

    const [error, setError] =
        useState('');

    const saveLock = useRef(false);


    // 문의 등록
    const handleSubmit = async (
        e: FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();

        // 중복 등록 방지
        if (saveLock.current) return;

        if (!category) {

            setError('문의 유형을 선택해 주세요.');
            return;

        }

        if (!title.trim() || !content.trim()) {

            setError('제목과 문의 내용을 입력해 주세요.');
            return;

        }

        saveLock.current = true;

        setSaving(true);
        setError('');

        try {

            await createInquiry(uid, {
                category,
                title,
                content,
            });

            if (auth.currentUser?.uid === uid) {
                onComplete();
            }

        } catch (err) {

            console.error(err);

            setError(
                '문의를 등록하지 못했습니다. 다시 시도해 주세요.'
            );

        } finally {

            saveLock.current = false;
            setSaving(false);

        }

    };


    return (
        <form
            className="inquiry-form"
            onSubmit={handleSubmit}
        >

            {/* 문의 유형 */}
            <div className="inquiry-field">

                <label htmlFor="inquiry-category">
                    문의 유형
                </label>

                <Select
                    id="inquiry-category"
                    options={inquiryOptions}
                    value={category}
                    placeholder="문의 유형을 선택해 주세요."
                    disabled={saving}
                    required
                    onChange={(e) => {

                        const value = e.target.value;

                        setCategory(
                            isInquiryCategory(value)
                                ? value
                                : ''
                        );

                        setError('');

                    }}
                />

            </div>


            {/* 문의 제목 */}
            <div className="inquiry-field">

                <label htmlFor="inquiry-title">
                    제목
                </label>

                <Input
                    id="inquiry-title"
                    value={title}
                    placeholder="문의 제목을 입력해 주세요."
                    disabled={saving}
                    required
                    onChange={(e) => {

                        setTitle(
                            e.target.value.slice(0, 100)
                        );

                        setError('');

                    }}
                />

            </div>


            {/* 문의 내용 */}
            <div className="inquiry-field">

                <label htmlFor="inquiry-content">
                    문의 내용
                </label>

                <textarea
                    id="inquiry-content"
                    value={content}
                    placeholder="궁금하신 내용을 입력해 주세요."
                    maxLength={2000}
                    disabled={saving}
                    required
                    onChange={(e) => {

                        setContent(e.target.value);
                        setError('');

                    }}
                />

                <span className="inquiry-character-count">
                    {content.length} / 2000
                </span>

            </div>


            {/* 문의 작성 안내 */}
            <div className="inquiry-notice">

                <p>
                    개인정보 및 결제 정보는 입력하지 말아 주세요.
                </p>

                <p>
                    포트폴리오 체험용 문의이며 실제 상담 답변은 제공되지 않습니다.
                </p>

            </div>


            {error && (
                <p
                    className="inquiry-error"
                    role="alert"
                >
                    {error}
                </p>
            )}


            {/* 취소 및 등록 */}
            <div className="inquiry-actions">

                <Button
                    variant="outline"
                    width={170}
                    disabled={saving}
                    onClick={onCancel}
                >
                    취소
                </Button>

                <Button
                    type="submit"
                    width={170}
                    disabled={saving}
                >
                    {saving
                        ? '등록 중...'
                        : '등록하기'}
                </Button>

            </div>

        </form>
    );

};
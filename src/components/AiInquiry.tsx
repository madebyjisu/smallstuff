import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';

import { Link, useMatch, useLocation, } from 'react-router-dom';

import { AiProductCard } from './AiProductCard';

import { getProductSelection, } from '../utils/productContext';

import type { ProductRef, } from '../utils/productContext';

import { ICONS } from '../constants/icons';
import { paths } from '../router/paths';

import type { ChatMessage } from '../firebase/supportAi';

import './scss/AiInquiry.scss';


// 자주 묻는 질문
const questions = [
    '우리 강아지 옷 사이즈가 궁금해요.',
    '계단은 어떻게 선택하나요?',
    '배송비가 얼마인가요?',
    '교환·반품은 어떻게 하나요?',
];


// 첫 상담 메시지
const initialMessage: ChatMessage = {
    role: 'assistant',
    text:
        '안녕하세요! 스몰스터프 AI 쇼핑 도우미입니다.\n\n' +
        '반려견에게 맞는 상품부터 사이즈, 배송, 교환 및 반품까지 궁금한 내용을 물어보세요.',
};


export const AiInquiry = () => {

    const [open, setOpen] = useState(false);

    const [messages, setMessages] =
        useState<ChatMessage[]>([initialMessage]);

    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const dialogRef = useRef<HTMLDialogElement>(null);
    const messageListRef = useRef<HTMLDivElement>(null);
    const pendingRef = useRef(false);


    // 상담창 열기
    const openChat = () => {

        if (!dialogRef.current ||
            dialogRef.current.open) return;

        dialogRef.current.showModal();
        setOpen(true);
    };


    // 상담창 닫기
    const closeChat = () => {

        dialogRef.current?.close();
        setOpen(false);
    };

    // 현재 페이지 및 상품 확인
    const location = useLocation();

    const productMatch = useMatch(paths.product);


    // URL에서 현재 선택한 색상 가져오기
    const variantId = new URLSearchParams(
        location.search
    ).get('variant');


    // 현재 상품 데이터
    const currentSelection = productMatch?.params.productId

        ? getProductSelection(

            productMatch.params.productId,

            variantId

        )

        : null;


    // AI에 전달할 현재 상품 정보
    const currentProduct: ProductRef | undefined =

        currentSelection

            ? {

                productId: currentSelection.product.id,

                variantId: currentSelection.variant.id,

            }

            : undefined;

    // 상담 상태에 따른 자동 스크롤
    useEffect(() => {

        const list = messageListRef.current;

        if (!open || !list) return;

        // 최초 상담 및 새로운 상담
        if (messages.length === 1) {

            list.scrollTop = 0;

            return;
        }

        const reduceMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches;

        const behavior = reduceMotion
            ? 'instant'
            : 'smooth';

        // 답변 생성 중 또는 오류 발생 시
        if (loading || error) {

            list.scrollTo({
                top: list.scrollHeight,
                behavior,
            });

            return;
        }

        // 마지막 AI 답변 찾기
        const answers = list.querySelectorAll(
            '[data-message-role="assistant"]'
        );

        const lastAnswer = answers[answers.length - 1];

        if (!lastAnswer) return;

        // 마지막 AI 답변의 시작 위치 계산
        const top =
            list.scrollTop +
            lastAnswer.getBoundingClientRect().top -
            list.getBoundingClientRect().top -
            16;

        // AI 답변 시작 위치로 부드럽게 이동
        list.scrollTo({

            top: Math.max(0, top),

            behavior,

        });

    }, [messages, loading, error, open]);


    // 메시지 전송
    const sendMessage = async (value: string) => {

        const question = value.trim();

        if (!question || pendingRef.current) return;

        pendingRef.current = true;

        const nextMessages: ChatMessage[] = [
            ...messages,
            {
                role: 'user',
                text: question,
            },
        ];

        setMessages(nextMessages);
        setInput('');
        setError('');
        setLoading(true);

        try {

            // 질문을 전송할 때만 AI 모듈 로딩
            const { getSupportAnswer } =
                await import('../firebase/supportAi');

            const answer = await getSupportAnswer(

                nextMessages,

                currentProduct

            );


            // AI 답변 및 연결 상품 저장
            setMessages((prev) => [

                ...prev,

                {

                    role: 'assistant',

                    text: answer.text,

                    products: answer.products,

                },

            ]);

        } catch (err) {

            console.error('AI 상담 오류:', err);

            setError(
                '현재 AI 상담에 연결할 수 없습니다.\n' +
                '다시 시도하거나 1:1 문의를 이용해 주세요.'
            );

        } finally {

            pendingRef.current = false;
            setLoading(false);

        }
    };


    // 입력창 메시지 전송
    const handleSubmit = (
        e: FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();

        void sendMessage(input);
    };


    // 새로운 상담 시작
    const resetChat = () => {

        if (pendingRef.current) return;

        setMessages([initialMessage]);
        setInput('');
        setError('');
    };


    return (
        <>

            {/* AI 문의 플로팅 버튼 */}
            <button
                type="button"
                className="ai-inquiry-button"
                aria-label="AI 상담 열기"
                aria-expanded={open}
                aria-haspopup="dialog"
                aria-controls="ai-inquiry-dialog"
                onClick={openChat}
            >

                <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                >
                    <path
                        d="M20 11.5C20 15.64 16.42 19 12 19H5L6.5 15.5C4.94 14.15 4 12.9 4 11.5C4 7.36 7.58 4 12 4C16.42 4 20 7.36 20 11.5Z"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinejoin="round"
                    />

                    <circle
                        cx="8"
                        cy="11.5"
                        r="1"
                        fill="currentColor"
                    />

                    <circle
                        cx="12"
                        cy="11.5"
                        r="1"
                        fill="currentColor"
                    />

                    <circle
                        cx="16"
                        cy="11.5"
                        r="1"
                        fill="currentColor"
                    />
                </svg>

                <span>AI 문의</span>

            </button>


            {/* AI 상담창 */}
            <dialog
                ref={dialogRef}
                id="ai-inquiry-dialog"
                className="ai-inquiry-dialog"
                aria-labelledby="ai-inquiry-title"
                onClose={() => setOpen(false)}
                onClick={(e) => {

                    if (e.target !== e.currentTarget) return;

                    const rect =
                        e.currentTarget.getBoundingClientRect();

                    if (
                        e.clientX < rect.left ||
                        e.clientX > rect.right ||
                        e.clientY < rect.top ||
                        e.clientY > rect.bottom
                    ) {
                        closeChat();
                    }
                }}
            >

                {/* 상담창 헤더 */}
                <header className="ai-chat-header">

                    <div className="ai-brand">

                        <img
                            src={ICONS.logo}
                            alt="small stuff"
                        />

                        <h2 id="ai-inquiry-title">
                            AI 쇼핑 도우미
                        </h2>

                    </div>

                    <button
                        type="button"
                        className="ai-chat-close"
                        aria-label="상담창 닫기"
                        onClick={closeChat}
                    >
                        <img
                            src={ICONS.close}
                            alt=""
                        />
                    </button>

                </header>

                {/* 현재 보고 있는 상품 */}
                {currentProduct && (

                    <div className="ai-current-product">

                        <h3>현재 보고 있는 상품</h3>

                        <AiProductCard

                            reference={currentProduct}

                            onSelect={closeChat}

                        />

                    </div>

                )}


                {/* 채팅 내용 */}
                <div
                    className="ai-chat-messages"
                    ref={messageListRef}
                    role="log"
                    aria-live="polite"
                >

                    {/* 채팅 메시지 출력 */}
                    {messages.map((message, index) => (

                        <div
                            key={index}
                            data-message-role={message.role}
                            className={`ai-message ai-message--${message.role}`}
                        >

                            {/* AI 이름 */}
                            {message.role === 'assistant' && (

                                <span className="ai-message-name">
                                    small stuff AI
                                </span>

                            )}

                            {/* 채팅 메시지 본문 */}
                            <p className="ai-message-text">
                                {message.text}
                            </p>

                            {/* AI 답변 관련 상품 */}
                            {message.role === 'assistant' &&
                                !!message.products?.length && (

                                    <div className="ai-product-links">

                                        <span className="ai-product-label">
                                            관련 상품
                                        </span>

                                        {message.products.map((reference) => (

                                            <AiProductCard
                                                key={`${reference.productId}-${reference.variantId}`}
                                                reference={reference}
                                                onSelect={closeChat}
                                            />

                                        ))}

                                    </div>

                                )}

                        </div>

                    ))}


                    {/* 자주 묻는 질문 */}
                    {!loading && (

                        <div className="ai-quick-questions">

                            {questions.map((question) => (

                                <button
                                    key={question}
                                    type="button"
                                    disabled={loading}
                                    onClick={() =>
                                        void sendMessage(question)
                                    }
                                >

                                    {question}

                                    <img
                                        src={ICONS.chevronRight}
                                        alt=""
                                    />

                                </button>

                            ))}

                        </div>

                    )}


                    {/* 답변 생성 중 */}
                    {loading && (

                        <div
                            className="ai-typing"
                            role="status"
                        >

                            <span />
                            <span />
                            <span />

                            <p>답변을 준비하고 있어요.</p>

                        </div>

                    )}


                    {/* 오류 메시지 */}
                    {error && (

                        <p
                            className="ai-chat-error"
                            role="alert"
                        >
                            {error}
                        </p>

                    )}

                </div>


                {/* 상담창 하단 */}
                <div className="ai-chat-bottom">

                    <div className="ai-chat-tools">

                        <button
                            type="button"
                            disabled={loading}
                            onClick={resetChat}
                        >
                            새로운 상담
                        </button>

                    </div>


                    {/* 관련 기능 연결 */}
                    <nav
                        className="ai-chat-links"
                        aria-label="관련 서비스"
                    >

                        <Link
                            to={paths.fit}
                            onClick={closeChat}
                        >
                            맞춤 상품 찾기
                        </Link>

                        <Link
                            to={`${paths.inquiries}?write=1`}
                            onClick={closeChat}
                        >
                            1:1 문의
                        </Link>

                    </nav>


                    {/* 질문 입력창 */}
                    <form
                        className="ai-chat-form"
                        onSubmit={handleSubmit}
                    >

                        <input
                            className="field"
                            type="text"
                            value={input}
                            maxLength={500}
                            aria-label="상담 내용"
                            placeholder="궁금한 내용을 입력해 주세요."
                            onChange={(e) =>
                                setInput(e.target.value)
                            }
                        />

                        <button
                            type="submit"
                            aria-label="메시지 전송"
                            disabled={!input.trim() || loading}
                        >

                            <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                aria-hidden="true"
                            >
                                <path
                                    d="M12 20V4M5 11L12 4L19 11"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>

                        </button>

                    </form>


                    {/* AI 이용 안내 */}
                    <p className="ai-chat-notice">
                        AI 답변은 참고용이며 Gemini를 통해 생성됩니다.
                        개인정보는 입력하지 마세요.
                    </p>

                </div>

            </dialog>

        </>
    );
};
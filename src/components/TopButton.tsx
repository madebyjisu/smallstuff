import { useEffect, useState } from 'react';

import { AiInquiry } from './AiInquiry';

import './scss/TopButton.scss';


// 공통 플로팅 버튼 영역
export const TopButton = () => {

    const [visible, setVisible] = useState(false);

    // 푸터와 겹치지 않도록 위치 조절
    const [footerOffset, setFooterOffset] =
        useState(0);


    useEffect(() => {

        let frame = 0;

        const handleScroll = () => {

            cancelAnimationFrame(frame);

            frame = requestAnimationFrame(() => {

                // 400px 이상 스크롤하면 TOP 버튼 표시
                setVisible(window.scrollY > 400);

                const footer =
                    document.querySelector('.footer');

                if (!footer) {

                    setFooterOffset(0);
                    return;
                }

                const footerTop =
                    footer.getBoundingClientRect().top;

                const overlap = Math.max(
                    0,
                    window.innerHeight - footerTop
                );

                // 모바일에서 버튼이 화면 밖으로
                // 밀려나지 않도록 최대 이동 범위 제한
                setFooterOffset(
                    Math.min(
                        overlap,
                        Math.max(
                            0,
                            window.innerHeight - 180
                        )
                    )
                );

            });

        };

        window.addEventListener(
            'scroll',
            handleScroll,
            { passive: true }
        );

        window.addEventListener(
            'resize',
            handleScroll
        );

        const observer =
            new ResizeObserver(handleScroll);

        observer.observe(document.body);

        handleScroll();

        return () => {

            window.removeEventListener(
                'scroll',
                handleScroll
            );

            window.removeEventListener(
                'resize',
                handleScroll
            );

            observer.disconnect();

            cancelAnimationFrame(frame);

        };

    }, []);


    // 페이지 최상단으로 이동
    const handleTop = () => {

        const reduceMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches;

        window.scrollTo({

            top: 0,

            behavior: reduceMotion
                ? 'instant'
                : 'smooth',

        });

    };


    return (
        <div
            className="floating-actions"
            style={{
                marginBottom: footerOffset,
            }}
        >

            {/* AI 문의 */}
            <AiInquiry />


            {/* 최상단 이동 버튼 */}
            <button
                type="button"
                className={`top-button ${
                    visible ? 'visible' : ''
                }`}
                aria-label="페이지 최상단으로 이동"
                aria-hidden={!visible}
                tabIndex={visible ? 0 : -1}
                onClick={handleTop}
            >

                <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                >

                    <path
                        d="M12 19V5M5 12L12 5L19 12"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />

                </svg>

                <span>TOP</span>

            </button>

        </div>
    );
};
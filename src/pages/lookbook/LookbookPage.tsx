import { useState } from 'react';
import { Link } from 'react-router-dom';

import { Button } from '../../components/Button';

import { lookbooks } from '../../data/lookbooks';

import { lookbookPath } from '../../router/paths';

import '../scss/LookbookPage.scss';


// 한 번에 출력할 룩북 개수
const PAGE_SIZE = 12;


// 룩북 목록 페이지
export const LookbookPage = () => {

    const [visibleCount, setVisibleCount] =
        useState(PAGE_SIZE);

    const visibleLookbooks =
        lookbooks.slice(0, visibleCount);

    return (
        <div className="lookbook-page">

            <div className="lookbook-inner">

                {/* 페이지 제목 */}
                <div className="lookbook-title">

                    <h1>Lookbook</h1>

                    <span>
                        {lookbooks.length} Collections
                    </span>

                </div>


                {/* 룩북 목록 */}
                <section className="lookbook-list">

                    {visibleLookbooks.map((item) => (

                        <Link
                            key={item.id}
                            to={lookbookPath(item.id)}
                            className="lookbook-card"
                        >

                            <div className="lookbook-card-image">

                                {item.cover ? (

                                    <img
                                        src={item.cover}
                                        alt={item.title}
                                        loading="lazy"
                                    />

                                ) : (

                                    <span className="lookbook-empty-image">
                                        이미지 준비 중
                                    </span>

                                )}

                            </div>

                            <div className="lookbook-card-info">

                                <h2>{item.title}</h2>

                                {item.subtitle && (
                                    <p>{item.subtitle}</p>
                                )}

                            </div>

                        </Link>

                    ))}

                </section>


                {/* 더 보기 */}
                <div className="lookbook-more">

                    <p>
                        {visibleLookbooks.length}
                        {' / '}
                        {lookbooks.length}
                    </p>

                    {visibleCount < lookbooks.length && (

                        <Button
                            variant="outline"
                            width={248}
                            onClick={() =>
                                setVisibleCount((prev) =>
                                    Math.min(
                                        prev + PAGE_SIZE,
                                        lookbooks.length
                                    )
                                )
                            }
                        >
                            더 보기 +
                        </Button>

                    )}

                </div>

            </div>

        </div>
    );

};
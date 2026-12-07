import { Link } from 'react-router-dom';

import { categoryPath } from '../../router/paths';

import productData from '../../data/products.json';
import type { Product } from '../../types/product';

import '../scss/AboutPage.scss';


// 전체 상품 데이터
const products = productData as Product[];

// Toy 카테고리 대표 상품 이미지
const toyProduct = products.find(
    (item) => item.categoryIds.includes('toy')
);

const toyImage =
    toyProduct?.variants[0]?.images.representative;


// 브랜드 컬렉션
const collections = [
    {
        id: 'home',
        name: 'Furniture',
        image: '/images/home/category-home.png',
    },
    {
        id: 'clothing',
        name: 'Clothing',
        image: '/images/home/category-clothing.jpg',
    },
    {
        id: 'bag',
        name: 'Bag',
        image: '/images/home/category-bag.jpg',
    },
    {
        id: 'toy',
        name: 'Toy',
        image:
            toyImage?.localPath ||
            toyImage?.sourceUrl ||
            '',
    },
];


export const AboutPage = () => {

    return (
        <div className="about-page">

            {/* 페이지 제목 */}
            <div className="about-title">
                <h1>About us</h1>
            </div>


            {/* 브랜드 이미지 */}
            <section className="about-visual">

                <img
                    src="/images/home/main-banner.png"
                    alt="Small stuff"
                />

            </section>


            <div className="inner about-content">

                {/* 브랜드 소개 */}
                <section className="about-intro">

                    {/* 한글 브랜드 소개 */}
                    <div className="about-description">

                        <p>
                            스몰스터프는 우리보다 작은 반려동물을
                            위한 라이프스타일 디자인 브랜드입니다.
                            반려동물에게 편안함을 제공하면서
                            공간을 아름답게 채우는 제품을 디자인합니다.
                        </p>

                        <p>
                            반려동물을 향한 애정을 바탕으로
                            좋은 소재와 숙련된 제작 기술을 활용하며,
                            간결한 형태에 다양한 색상을 담습니다.
                        </p>

                        <p>
                            불필요한 요소를 덜어낸 디자인과
                            세심한 디테일을 통해 반려동물과 보호자가
                            함께하는 공간에 자연스럽게 어울리는
                            물건을 만들어 갑니다.
                        </p>

                    </div>


                    {/* 영문 브랜드 소개 */}
                    <div
                        className="about-english"
                        lang="en"
                    >

                        <p>
                            Small stuff creates lifestyle
                            products for our little companions,
                            bringing comfort to pets and
                            thoughtful design to shared spaces.
                            Inspired by Scandinavian design,
                            we value simplicity, functionality
                            and craftsmanship.
                        </p>

                        <p>
                            Our products combine carefully
                            selected materials, skilled
                            craftsmanship and a variety of
                            colours. With attention to detail,
                            we create everyday objects designed
                            to be enjoyed for years.
                        </p>

                    </div>

                </section>


                {/* 브랜드 컬렉션 */}
                <section className="about-collections">

                    <div className="collections-header">
                        <h2>Collections</h2>
                    </div>

                    <div className="about-collection-list">

                        {collections.map((item) => (

                            <Link
                                key={item.id}
                                to={categoryPath(item.id)}
                                className="about-collection-card"
                            >

                                <div className="collection-image">

                                    {item.image && (
                                        <img
                                            src={item.image}
                                            alt={item.name}
                                            loading="lazy"
                                        />
                                    )}

                                </div>

                                <span>{item.name}</span>

                            </Link>

                        ))}

                    </div>

                </section>


                {/* 쇼룸 정보 */}
                <section className="about-information">

                    <div className="about-info-section">

                        <h2>Showroom info</h2>

                        <div className="about-info-item">

                            <h3>Open Hours</h3>

                            <p>Tue–Sat 12:00–16:00</p>

                            <p>
                                Closed on Sundays,
                                Mondays & Public Holidays
                            </p>

                        </div>

                        <div className="about-info-item">

                            <h3>Address</h3>

                            <p>
                                서울특별시 용산구 회나무로26길 12
                            </p>

                            <p>
                                12, Hoenamu-ro 26-gil,
                                Yongsan-gu, Seoul, South Korea
                            </p>

                        </div>

                    </div>

                </section>


                {/* 브랜드 연락처 */}
                <section className="about-information">

                    <div className="about-info-section">

                        <h2>Contact us</h2>

                        <div className="about-contact-list">

                            <p>
                                프로젝트, 입점, 도매 문의 :
                                {' '}
                                <a href="mailto:info@smallstuff.kr">
                                    info@smallstuff.kr
                                </a>
                            </p>

                            <p>
                                해외(Global Partnership) :
                                {' '}
                                <a href="mailto:global@smallstuff.kr">
                                    global@smallstuff.kr
                                </a>
                            </p>

                            <p>
                                B2B mall :
                                {' '}
                                <a
                                    href="https://b2bsmallstuff.imweb.me"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    b2bsmallstuff.imweb.me
                                </a>
                            </p>

                        </div>

                    </div>

                </section>

            </div>

        </div>
    );
};
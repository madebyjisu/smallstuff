import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { Input } from '../../components/Input';
import { Select } from '../../components/Select';
import { Button } from '../../components/Button';

import { usePetStore } from '../../store/petStore';

import productData from '../../data/products.json';
import categoryData from '../../data/categories.json';

import type { Product } from '../../types/product';
import type { PetInfo } from '../../types/pet';

import { StairFitResults } from '../../components/StairFitResults';

import { getStairRecommendations } from '../../utils/fitUtils';

import type { StairDogMeasurements, StairFitResult, } from '../../utils/fitUtils';

import { getClothingRecommendations, toPositiveNumber, formatDifference, } from '../../utils/fitUtils';

import type { DogMeasurements, ClothingFitResult, } from '../../utils/fitUtils';

import { WishlistButton } from '../../components/WishlistButton';

import { CartAddButton } from '../../components/CartAddButton';

import { paths, productPath } from '../../router/paths';

import '../scss/FitPage.scss';

// 상품 데이터
const products = productData as Product[];

// 제품군 선택 목록
const clothingOptions = [
    { value: 'all', label: '전체 의류' },

    ...categoryData
        .filter((item) => item.parentId === 'clothing')
        .map((item) => ({
            value: item.id,
            label: item.name,
        })),

    { value: 'step', label: 'Step' },
];

// 반려견 치수 입력 항목
const measurementFields = [
    { key: 'chest', label: '가슴둘레', unit: 'cm' },
    { key: 'backLength', label: '등길이', unit: 'cm' },
    { key: 'neck', label: '목둘레', unit: 'cm' },
    { key: 'weight', label: '몸무게', unit: 'kg' },
] as const;

// 계단 치수 입력 항목
const stairFields = [
    {
        key: 'legLength',
        label: '앞다리 길이',
        unit: 'cm',
    },
    {
        key: 'furnitureHeight',
        label: '침대·소파 높이',
        unit: 'cm',
    },
] as const;

// 추천 결과 타입
interface FitResult {
    dog: DogMeasurements;
    items: ClothingFitResult[];
}

// 반려견 정보 불러오기
export const FitPage = () => {

    const pet = usePetStore((state) => state.pet);
    const uid = usePetStore((state) => state.uid);
    const loading = usePetStore((state) => state.loading);
    const error = usePetStore((state) => state.error);

    return (
        <FitContent
            key={JSON.stringify([uid, pet])}
            pet={pet}
            loading={loading}
            loadError={error}
        />
    );
};

// 맞춤 상품 페이지 타입
interface FitContentProps {
    pet: PetInfo | null;
    loading: boolean;
    loadError: string;
}

const FitContent = ({
    pet,
    loading,
    loadError,
}: FitContentProps) => {

    // 선택한 제품군
    const [category, setCategory] = useState('');

    // 계단 상품 선택 여부
    const isStairs = category === 'step';

    // 선택한 제품군에 따른 입력 항목
    const fields = isStairs
        ? stairFields
        : measurementFields;

    // 치수 재는 방법 표시 여부
    const [showGuide, setShowGuide] = useState(false);

    // 반려견 정보 자동 입력
    const [measurements, setMeasurements] = useState({
        chest: pet?.chest || '',
        backLength: pet?.backLength || '',
        neck: pet?.neck || '',
        weight: pet?.weight || '',
        legLength: pet?.legLength || '',
        furnitureHeight: '',
    });

    // 상품 추천 결과
    const [result, setResult] =
        useState<FitResult | null>(null);

    // 계단 추천 결과
    const [stairResult, setStairResult] = useState<{
        dog: StairDogMeasurements;
        items: StairFitResult[];
    } | null>(null);

    // 의류 비교 치수
    const chest = toPositiveNumber(measurements.chest);

    const backLength =
        toPositiveNumber(measurements.backLength);

    const neck = toPositiveNumber(measurements.neck);

    // 계단 비교 치수
    const legLength =
        toPositiveNumber(measurements.legLength);

    const furnitureHeight =
        toPositiveNumber(measurements.furnitureHeight);

    // 의류 입력 완료 여부
    const isClothingValid =
        chest !== null &&
        backLength !== null &&
        neck !== null &&
        (
            measurements.weight.trim() === '' ||
            toPositiveNumber(measurements.weight) !== null
        );

    // 계단 입력 완료 여부
    const isStairsValid =
        legLength !== null &&
        furnitureHeight !== null;

    // 제품군에 따른 입력 완료 여부
    const isValid =
        category !== '' &&
        (isStairs ? isStairsValid : isClothingValid);

    // 맞춤 상품 찾기
    const handleRecommend = () => {

        if (loading || !isValid) return;

        // 이전 추천 결과 초기화
        setResult(null);
        setStairResult(null);

        // 계단 상품 추천
        if (isStairs) {

            if (
                legLength === null ||
                furnitureHeight === null
            ) return;

            const dog = {
                legLength,
                furnitureHeight,
            };

            const items = getStairRecommendations(
                products,
                dog
            );

            setStairResult({
                dog,
                items,
            });

            return;
        }

        // 의류 상품 추천
        if (
            chest === null ||
            backLength === null ||
            neck === null
        ) return;

        const dog = {
            chest,
            backLength,
            neck,
        };

        const items = getClothingRecommendations(
            products,
            category,
            dog
        );

        setResult({
            dog,
            items,
        });
    };

    return (
        <div className="fit-page inner">

            {/* 현재 페이지 위치 */}
            <div className="fit-breadcrumb">
                <Link to={paths.home}>Home</Link>

                <span>/</span>

                <span>우리 강아지 맞춤 상품 찾기</span>
            </div>

            {/* 맞춤 상품 입력 영역 */}
            <section className="fit-search">

                <div className="fit-section-title">
                    <h2>
                        우리 강아지에게 맞는 제품 찾기
                    </h2>

                    <p>
                        {isStairs
                            ? '다리 길이와 침대·소파 높이를 입력하고, 계단의 한 단 높이와 전체 높이를 비교해요.'
                            : '제품군을 고르고 치수를 입력하면 맞는 제품을 찾아볼 수 있어요.'}
                    </p>
                </div>

                <div className={`fit-panel ${isStairs ? 'fit-panel--stairs' : ''
                    }`}>

                    {/* 1. 제품군 선택 */}
                    <div className="fit-category">

                        <label htmlFor="fit-category">
                            1 제품 선택
                        </label>

                        <Select
                            id="fit-category"
                            variant="measurement"
                            options={clothingOptions}
                            value={category}
                            placeholder="제품군 선택"
                            onChange={(e) => {

                                setCategory(e.target.value);

                                setResult(null);
                                setStairResult(null);
                                setShowGuide(false);

                            }}
                        />

                    </div>

                    {/* 2. 반려견 치수 입력 */}
                    <div className="fit-measurements">

                        <div className="fit-measurement-header">

                            <h3>
                                {isStairs
                                    ? '2 우리 강아지와 가구의 높이'
                                    : '2 우리 강아지 치수'}
                            </h3>

                            {!isStairs && (
                                <button
                                    type="button"
                                    className="guide-button"
                                    aria-expanded={showGuide}
                                    onClick={() => setShowGuide(!showGuide)}
                                >
                                    줄자 위치가 헷갈리나요?
                                    {' '}치수 재는 방법 보기
                                </button>
                            )}

                        </div>

                        {/* 치수 측정 안내 */}
                        {showGuide && !isStairs && (
                            <div className="fit-guide">

                                <p>
                                    가슴둘레 : 가슴에서 가장
                                    넓은 부분의 둘레를 측정해 주세요.
                                </p>

                                <p>
                                    등길이 : 목 뒤쪽부터
                                    꼬리 시작 부분까지 측정해 주세요.
                                </p>

                                <p>
                                    목둘레 : 목의 아래쪽 둘레를
                                    너무 조이지 않게 측정해 주세요.
                                </p>

                            </div>
                        )}

                        {/* 등록된 반려견 정보 안내 */}
                        {loading ? (
                            <p className="fit-pet-notice">
                                반려견 정보를 불러오는 중입니다.
                            </p>
                        ) : loadError ? (
                            <p className="fit-pet-notice">
                                정보를 불러오지 못했습니다.
                                치수를 직접 입력해 주세요.
                            </p>
                        ) : pet && (
                            <p className="fit-pet-notice">
                                등록된 {pet.name}의 치수를
                                불러왔어요.
                            </p>
                        )}

                        {/* 반려견 치수 입력창 */}
                        <div className="fit-fields">

                            {fields.map((item) => (

                                <div
                                    className="fit-field"
                                    key={item.key}
                                >

                                    <label
                                        htmlFor={`fit-${item.key}`}
                                    >
                                        {item.label}
                                    </label>

                                    <div className="fit-input">

                                        <Input
                                            id={`fit-${item.key}`}
                                            type="number"
                                            variant="measurement"
                                            placeholder="치수 입력"
                                            value={measurements[item.key]}
                                            disabled={loading}
                                            onChange={(e) => {

                                                setMeasurements((prev) => ({
                                                    ...prev,
                                                    [item.key]: e.target.value,
                                                }));

                                                setResult(null);
                                                setStairResult(null);

                                            }}
                                        />

                                        <span>{item.unit}</span>

                                    </div>

                                </div>

                            ))}

                        </div>

                    </div>

                    {/* 맞는 제품 보기 */}
                    <div className="fit-submit">

                        <Button
                            width={340}
                            disabled={loading || !isValid}
                            onClick={handleRecommend}
                        >
                            맞는 제품 보기
                        </Button>

                    </div>

                </div>

            </section>

            {/* 추천 상품 결과 */}
            {result && (
                <section className="fit-results">

                    <div className="fit-section-title">

                        <h2>입력한 치수에 맞는 제품</h2>

                        <p>
                            가슴둘레 {result.dog.chest}cm
                            {' · '}
                            등길이 {result.dog.backLength}cm
                            {' · '}
                            목둘레 {result.dog.neck}cm를
                            기준으로 비교했어요.
                        </p>

                    </div>

                    {result.items.length > 0 ? (

                        <div className="fit-result-list">

                            {result.items.map((item) => (

                                <FitResultCard
                                    key={item.product.id}
                                    item={item}
                                    dog={result.dog}
                                />

                            ))}

                        </div>

                    ) : (

                        <div className="fit-empty">

                            <h3>
                                비교 가능한 추천 상품이 없습니다.
                            </h3>

                            <p>
                                입력한 치수 또는 제품군을
                                다시 확인해 주세요.
                            </p>

                            <p>
                                실측 정보가 부족하거나
                                판매 가능한 사이즈가 없는
                                상품은 제외됩니다.
                            </p>

                        </div>

                    )}

                    <p className="fit-result-notice">
                        추천은 입력한 치수와 상품 실측값을
                        비교한 참고 정보예요.
                        원단 신축성과 제품별 핏을
                        함께 확인해 주세요.
                    </p>

                </section>
            )}

            {/* 계단 추천 결과 */}
            {isStairs && stairResult && (
                <StairFitResults
                    dog={stairResult.dog}
                    items={stairResult.items}
                />
            )}

        </div>
    );
};

// 추천 상품 카드 타입
interface FitResultCardProps {
    item: ClothingFitResult;
    dog: DogMeasurements;
}

// 추천 상품 카드
const FitResultCard = ({
    item,
    dog,
}: FitResultCardProps) => {

    const navigate = useNavigate();

    const {
        product,
        variant,
        size,
        measurements,
    } = item;

    // 상품 대표 이미지
    const image = variant.images.representative;

    const imageUrl =
        image.localPath || image.sourceUrl;

    // 상품 상세 페이지 경로
    const detailPath =
        `${productPath(product.id)}?variant=${encodeURIComponent(variant.id)
        }`;

    // 치수 비교 항목
    const rows = [
        { key: 'chest', label: '가슴둘레' },
        { key: 'backLength', label: '등길이' },
        { key: 'neck', label: '목둘레' },
    ] as const;

    return (
        <article className="fit-result-card">

            {/* 상품 이미지 */}
            <Link
                to={detailPath}
                className="fit-product-image"
            >

                {imageUrl ? (
                    <img
                        src={imageUrl}
                        alt={variant.sourceName}
                        loading="lazy"
                    />
                ) : (
                    <span>상품 이미지</span>
                )}

            </Link>

            {/* 추천 정보 및 실측 비교 */}
            <div className="fit-product-info">

                <h3>{variant.sourceName}</h3>

                <div className="fit-recommendation">

                    <h4>추천 사이즈 {size.label}</h4>

                    <p>
                        목둘레와 가슴둘레에 여유가 있는
                        사이즈 중 치수 차이가 가장
                        가까운 후보예요.
                    </p>

                </div>

                {/* 실측 비교표 */}
                <div className="fit-compare">

                    <table>

                        <thead>
                            <tr>
                                <th>항목</th>
                                <th>우리 강아지</th>
                                <th>옷 {size.label} 사이즈</th>
                                <th>치수 차이</th>
                            </tr>
                        </thead>

                        <tbody>

                            {rows.map((row) => (

                                <tr key={row.key}>

                                    <th>{row.label}</th>

                                    <td>
                                        {dog[row.key]}cm
                                    </td>

                                    <td>
                                        {measurements[row.key]}cm
                                    </td>

                                    <td>
                                        {formatDifference(
                                            measurements[row.key],
                                            dog[row.key]
                                        )}
                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                    <p>
                        우리 강아지 치수와 추천 사이즈의
                        옷 치수를 비교했어요.
                    </p>

                </div>

            </div>

            {/* 상품 구매 관련 버튼 */}
            <div className="fit-product-actions">

                <h4>이 제품이 마음에 든다면</h4>

                <WishlistButton
                    productId={product.id}
                    variantId={variant.id}
                />

                <CartAddButton
                    productId={product.id}
                    variantId={variant.id}
                    sizeOptionId={size.id}
                    shippingOptionId={null}
                    allowOptionLink
                />

                <Button
                    variant="outline"
                    width="100%"
                    disabled
                >
                    선물하기
                </Button>

                <Button
                    width="100%"
                    onClick={() => navigate(detailPath)}
                >
                    제품 상세 보기
                </Button>

            </div>

        </article>
    );
};
import { Link, useNavigate } from 'react-router-dom';

import { Button } from './Button';
import { productPath } from '../router/paths';

import { formatDifference, getAverageStepHeight, } from '../utils/fitUtils';

import { WishlistButton } from './WishlistButton';

import { CartAddButton } from './CartAddButton';

import type { StairDogMeasurements, StairFitResult, } from '../utils/fitUtils';

interface StairFitResultsProps {
    dog: StairDogMeasurements;
    items: StairFitResult[];
}

// 계단 추천 결과
export const StairFitResults = ({
    dog,
    items,
}: StairFitResultsProps) => {

    // 입력 조건에 해당하는 상품 확인
    const hasCandidate = items.some(
        (item) => item.isCandidate
    );

    return (
        <section className="fit-results">

            <div className="fit-section-title">

                <h2>입력한 높이와 비교한 계단</h2>

                <p>
                    앞다리 길이 {dog.legLength}cm
                    {' · '}
                    침대·소파 높이 {dog.furnitureHeight}cm를
                    기준으로 비교했어요.
                </p>

            </div>

            {/* 조건에 해당하는 상품이 없는 경우 */}
            {!hasCandidate && (
                <div className="fit-stair-notice">

                    <p>
                        현재 확인된 실측 정보 중
                        입력한 높이 조건을 모두 충족하는
                        상품이 없습니다.
                    </p>

                    <p>
                        아래 상품들의 높이 차이를
                        확인해 주세요.
                    </p>

                </div>
            )}

            {/* 계단 비교 상품 목록 */}
            {items.length > 0 && (
                <div className="fit-result-list">

                    {items.map((item) => (
                        <StairFitCard
                            key={item.product.id}
                            item={item}
                            dog={dog}
                        />
                    ))}

                </div>
            )}

            {/* 계단 상품이 없는 경우 */}
            {items.length === 0 && (
                <div className="fit-empty">
                    현재 비교할 수 있는 계단 상품이 없습니다.
                </div>
            )}

            <p className="fit-result-notice">
                추천은 입력한 높이와 상품 실측을 비교한
                참고 정보예요. 계단의 폭과 미끄럼 방지 여부,
                반려견의 보행 상태도 확인해 주세요.
            </p>

        </section>
    );
};

interface StairFitCardProps {
    item: StairFitResult;
    dog: StairDogMeasurements;
}

// 계단 추천 상품 카드
const StairFitCard = ({
    item,
    dog,
}: StairFitCardProps) => {

    const navigate = useNavigate();

    const {
        product,
        variant,
        stepCount,
        maxStepHeight,
        totalHeight,
        isComplete,
        isCandidate,
    } = item;

    // 실제 단 높이가 없는 경우 평균 단 높이 계산
    const averageStepHeight =
        maxStepHeight === null
            ? getAverageStepHeight(totalHeight, stepCount)
            : null;

    // 평균값 사용 여부
    const isAverage =
        maxStepHeight === null &&
        averageStepHeight !== null;

    // 비교표에 표시할 단 높이
    const displayStepHeight =
        maxStepHeight ?? averageStepHeight;

    // 상품 대표 이미지
    const image = variant.images.representative;

    const imageUrl =
        image?.localPath || image?.sourceUrl;

    // 해당 색상의 상세 페이지 경로
    const detailPath =
        `${productPath(product.id)}?variant=${encodeURIComponent(variant.id)
        }`;

    // 비교표 데이터
    const rows = [
        {
            label: isAverage
                ? '앞다리 / 평균 단 높이'
                : '앞다리 / 최대 단 높이',

            dogValue: dog.legLength,
            productValue: displayStepHeight,
            estimated: isAverage,
        },
        {
            label: '가구 / 전체 높이',
            dogValue: dog.furnitureHeight,
            productValue: totalHeight,
            estimated: false,
        },
    ];

    // 입력한 높이 조건에 따른 비교 결과
    const resultTitle = !isComplete
        ? '정확한 단 높이 확인 필요'
        : isCandidate
            ? '입력한 높이 조건 충족'
            : '입력한 높이 조건 초과';

    // 비교 결과 안내 문구
    const messages: string[] = [];

    // 앞다리 길이와 최대 단 높이 비교
    if (maxStepHeight !== null) {

        if (maxStepHeight > dog.legLength) {

            const difference = Number(
                (maxStepHeight - dog.legLength).toFixed(1)
            );

            messages.push(
                `최대 단 높이가 우리 강아지의 앞다리 길이보다 ${difference}cm 높아요.`
            );

        } else {

            messages.push(
                '최대 단 높이가 우리 강아지의 앞다리 길이 이하예요.'
            );

        }

    } else {

        messages.push(
            '각 단의 정확한 높이는 확인되지 않았어요.'
        );

    }

    // 가구 높이와 계단 전체 높이 비교
    if (totalHeight !== null) {

        const difference = Number(
            (totalHeight - dog.furnitureHeight).toFixed(1)
        );

        if (difference > 0) {

            messages.push(
                `계단이 가구보다 ${difference}cm 높아요.`
            );

        } else if (difference < 0) {

            messages.push(
                `계단이 가구보다 ${Math.abs(difference)}cm 낮아요.`
            );

        } else {

            messages.push(
                '계단과 가구의 전체 높이가 같아요.'
            );

        }

    } else {

        messages.push(
            '계단 전체 높이를 확인해 주세요.'
        );

    }

    const description = messages.join(' ');

    return (
        <article className="fit-result-card">

            {/* 계단 상품 이미지 */}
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

            {/* 상품 정보 및 높이 비교 */}
            <div className="fit-product-info">

                <h3>{variant.sourceName}</h3>

                <div className="fit-recommendation">

                    <h4>
                        {resultTitle}

                        {stepCount !== null &&
                            ` · ${stepCount}단 계단`}
                    </h4>

                    <p>{description}</p>

                    <span className="fit-measurement-source">
                        {isAverage
                            ? '평균 단 높이 사용 · 계산된 참고값'
                            : isComplete
                                ? '상품 실측 치수 기준'
                                : '일부 실측 정보 미확인'}
                    </span>

                </div>

                {/* 계단 높이 비교표 */}
                <div className="fit-compare">

                    <table>

                        <thead>
                            <tr>
                                <th>비교 항목</th>
                                <th>우리 강아지·집</th>
                                <th>계단</th>
                                <th>비교 결과</th>
                            </tr>
                        </thead>

                        <tbody>

                            {rows.map((row) => (

                                <tr key={row.label}>

                                    <th>{row.label}</th>

                                    <td>
                                        {row.dogValue}cm
                                    </td>

                                    <td>
                                        {row.productValue !== null
                                            ? `${row.estimated ? '약 ' : ''}${row.productValue}cm`
                                            : '미확인'}
                                    </td>

                                    <td>
                                        {row.productValue !== null
                                            ? `${row.estimated ? '약 ' : ''}${formatDifference(
                                                row.productValue,
                                                row.dogValue
                                            )}`
                                            : '-'}
                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                    <p>
                        {isAverage
                            ? '평균 단 높이는 전체 높이와 단수를 기준으로 계산한 참고값이며, 실제 단 높이와 다를 수 있어요.'
                            : '우리 강아지와 집의 높이를 계단 치수와 비교했어요.'}
                    </p>

                </div>

            </div>

            {/* 구매 관련 버튼 */}
            <div className="fit-product-actions">

                <h4>이 제품이 마음에 든다면</h4>

                <WishlistButton
                    productId={product.id}
                    variantId={variant.id}
                />

                <CartAddButton
                    productId={product.id}
                    variantId={variant.id}
                    sizeOptionId={null}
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
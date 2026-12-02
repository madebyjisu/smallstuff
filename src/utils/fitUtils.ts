import type {
    Product,
    ProductVariant,
    SizeOption,
} from '../types/product';

// 비교에 사용할 반려견 치수
export interface DogMeasurements {
    chest: number;
    backLength: number;
    neck: number;
}

// 추천 상품 데이터 타입
export interface ClothingFitResult {
    product: Product;
    variant: ProductVariant;
    size: SizeOption;
    measurements: DogMeasurements;
    score: number;
}

// 문자열을 유효한 숫자로 변환
export const toPositiveNumber = (value: string) => {

    const number = Number(value);

    return value.trim() !== '' &&
        Number.isFinite(number) &&
        number > 0
        ? number
        : null;
};

// 치수 차이 계산
export const formatDifference = (
    productValue: number,
    dogValue: number
) => {

    const difference = Number(
        (productValue - dogValue).toFixed(1)
    );

    return `${difference > 0 ? '+' : ''}${difference}cm`;
};

// 계단 비교에 사용할 치수
export interface StairDogMeasurements {
    legLength: number;
    furnitureHeight: number;
}

// 계단 추천 결과 타입
export interface StairFitResult {
    product: Product;
    variant: ProductVariant;
    stepCount: number | null;
    maxStepHeight: number | null;
    totalHeight: number | null;
    isComplete: boolean;
    isCandidate: boolean;
    score: number;
}

// 계단 실측값 확인
const isPositiveMeasurement = (
    value: number | null | undefined
): value is number => {

    return typeof value === 'number' &&
        Number.isFinite(value) &&
        value > 0;
};

// 반려견과 가구 높이에 따른 계단 비교
export const getStairRecommendations = (
    products: Product[],
    dog: StairDogMeasurements
): StairFitResult[] => {

    const results: StairFitResult[] = [];

    products.forEach((product) => {

        // 계단 상품만 비교
        if (product.type !== 'stairs') return;

        const candidates: StairFitResult[] = [];

        product.variants.forEach((variant) => {

            // 품절 및 판매 예정 상품 제외
            if (
                variant.soldOut === true ||
                variant.saleStatus !== 'listed'
            ) return;

            const stairs = variant.stairs;

            if (!stairs) return;

            // 각 단 높이
            const stepHeights =
                stairs.stepHeightsCm || [];

            // 모든 단 높이가 확인된 경우만 계산
            const hasStepHeights =
                stairs.stepCount !== null &&
                stepHeights.length > 0 &&
                stepHeights.length === stairs.stepCount &&
                stepHeights.every(isPositiveMeasurement);

            // 가장 높은 단 높이
            const maxStepHeight = hasStepHeights
                ? Math.max(
                    ...stepHeights.filter(
                        isPositiveMeasurement
                    )
                )
                : null;

            // 계단 전체 높이
            const totalHeight =
                isPositiveMeasurement(stairs.totalHeightCm)
                    ? stairs.totalHeightCm
                    : null;

            // 비교에 필요한 실측값 존재 여부
            const isComplete =
                maxStepHeight !== null &&
                totalHeight !== null;

            // 입력 치수 기준 비교 후보
            const isCandidate =
                maxStepHeight !== null &&
                totalHeight !== null &&
                maxStepHeight <= dog.legLength &&
                totalHeight <= dog.furnitureHeight;

            // 전체 높이 차이 계산
            const score = totalHeight !== null
                ? Math.abs(
                    totalHeight - dog.furnitureHeight
                )
                : Infinity;

            candidates.push({
                product,
                variant,
                stepCount: stairs.stepCount,
                maxStepHeight,
                totalHeight,
                isComplete,
                isCandidate,
                score,
            });

        });

        // 동일 상품의 색상 중복 방지
        candidates.sort(compareStairResults);

        if (candidates.length > 0) {
            results.push(candidates[0]);
        }

    });

    return results.sort(compareStairResults);
};

// 계단 비교 결과 정렬
const compareStairResults = (
    a: StairFitResult,
    b: StairFitResult
) => {

    // 실측값이 모두 있는 상품 우선
    if (a.isComplete !== b.isComplete) {
        return Number(b.isComplete) -
            Number(a.isComplete);
    }

    // 입력 조건에 해당하는 상품 우선
    if (a.isCandidate !== b.isCandidate) {
        return Number(b.isCandidate) -
            Number(a.isCandidate);
    }

    // 가구 높이와 가까운 상품 우선
    if (a.score !== b.score) {
        return a.score < b.score ? -1 : 1;
    }

    // 높이 차이가 같다면 단 높이가 낮은 상품 우선
    return (
        (a.maxStepHeight ?? Infinity) <
        (b.maxStepHeight ?? Infinity)
    ) ? -1 : (
        (a.maxStepHeight ?? Infinity) >
        (b.maxStepHeight ?? Infinity)
    ) ? 1 : 0;
};

// 반려견 치수에 맞는 의류 상품 찾기
export const getClothingRecommendations = (
    products: Product[],
    categoryId: string,
    dog: DogMeasurements
): ClothingFitResult[] => {

    const results: ClothingFitResult[] = [];

    // 전체 상품 반복
    products.forEach((product) => {

        // 의류 상품만 비교
        if (product.type !== 'clothing') return;

        // 해당 상품의 사이즈 비교 후보
        const candidates: ClothingFitResult[] = [];

        // 상품의 모든 색상 확인
        product.variants.forEach((variant) => {

            // 선택한 카테고리에 해당하는지 확인
            if (
                categoryId !== 'all' &&
                !variant.categoryIds.includes(categoryId)
            ) return;

            // 판매 중인 상품만 비교
            if (
                variant.soldOut === true ||
                variant.saleStatus !== 'listed'
            ) return;

            // 색상별 사이즈 반복
            variant.sizeOptions?.forEach((size) => {

                const m = size.measurementsCm;

                // 품절 사이즈 제외
                if (size.soldOut === true) return;

                // 실측 정보가 없는 사이즈 제외
                if (
                    !m ||
                    m.chest === null ||
                    m.backLength === null ||
                    m.neck === null
                ) return;

                // 목둘레와 가슴둘레에 여유가 있는지 확인
                if (
                    m.chest <= dog.chest ||
                    m.neck <= dog.neck
                ) return;

                // 치수 차이에 따른 점수 계산
                // 가슴둘레 차이에 가중치 2 적용
                const score =
                    Math.abs(m.chest - dog.chest)
                    / dog.chest * 2 +

                    Math.abs(m.backLength - dog.backLength)
                    / dog.backLength +

                    Math.abs(m.neck - dog.neck)
                    / dog.neck;

                candidates.push({
                    product,
                    variant,
                    size,
                    measurements: {
                        chest: m.chest,
                        backLength: m.backLength,
                        neck: m.neck,
                    },
                    score,
                });

            });

        });

        // 치수 차이가 작은 사이즈부터 정렬
        candidates.sort((a, b) => a.score - b.score);

        // 상품별 가장 가까운 사이즈 하나만 추가
        if (candidates.length > 0) {
            results.push(candidates[0]);
        }

    });



    // 전체 추천 상품 정렬
    return results.sort((a, b) => a.score - b.score);

};

// 계단 평균 단 높이 계산
// 실제 단 높이가 확인되지 않은 경우 참고용으로 사용
export const getAverageStepHeight = (
    totalHeight: number | null | undefined,
    stepCount: number | null | undefined
): number | null => {

    // 전체 높이와 단수가 올바른 값인지 확인
    if (
        totalHeight == null ||
        stepCount == null ||
        !Number.isFinite(totalHeight) ||
        !Number.isInteger(stepCount) ||
        totalHeight <= 0 ||
        stepCount <= 0
    ) {
        return null;
    }

    // 전체 높이를 단수로 나누어 평균 계산
    return Number(
        (totalHeight / stepCount).toFixed(1)
    );
};
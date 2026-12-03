import type {
    Product,
    ClothingMeasurementsCm,
} from '../types/product';

import type { OrderRecord } from '../types/order';
import type { RequestRecord } from '../types/request';

import productData from '../data/products.json';

const products = productData as Product[];

// 참고 사이즈 상품 정보
export interface ReferenceSize {
    id: string;
    productId: string;
    variantId: string;
    sizeOptionId: string;

    productName: string;
    optionLabel: string;
    sizeLabel: string;
    imageUrl: string | null;

    measurements: ClothingMeasurementsCm;
}

// 유효한 실측값 확인
const getValidMeasurement = (
    value: number | null | undefined
): number | null => {

    return typeof value === 'number' &&
        Number.isFinite(value) &&
        value > 0
        ? value
        : null;

};

// 이전 구매 상품에서 참고 사이즈 가져오기
export const getReferenceSizes = (
    orders: OrderRecord[],
    requests: RequestRecord[]
): ReferenceSize[] => {

    const results: ReferenceSize[] = [];

    // 동일 상품 및 옵션 중복 등록 방지
    const usedIds = new Set<string>();

    orders.forEach((order) => {

        // 일반 결제 완료 주문만 사용
        if (
            order.status !== 'paid' ||
            order.mode !== 'normal'
        ) return;

        order.items.forEach((item, index) => {

            // 교환 및 반품을 신청한 상품 제외
            const hasRequest = requests.some(
                (request) =>
                    request.orderId === order.id &&
                    request.itemIndex === index
            );

            if (hasRequest) return;

            // 구매했던 상품 찾기
            const product = products.find(
                (product) =>
                    product.id === item.productId
            );

            // 의류 상품만 사용
            if (product?.type !== 'clothing') return;

            // 구매했던 색상 찾기
            const variant = product.variants.find(
                (variant) =>
                    variant.id === item.variantId
            );

            // 구매했던 사이즈 찾기
            const size = variant?.sizeOptions?.find(
                (size) =>
                    size.id === item.sizeOptionId
            );

            // 실측 정보가 없는 상품 제외
            if (!variant || !size?.measurementsCm) {
                return;
            }

            const measurements: ClothingMeasurementsCm = {

                neck: getValidMeasurement(
                    size.measurementsCm.neck
                ),

                chest: getValidMeasurement(
                    size.measurementsCm.chest
                ),

                backLength: getValidMeasurement(
                    size.measurementsCm.backLength
                ),

            };

            // 확인된 실측값이 하나도 없는 경우 제외
            if (
                Object.values(measurements).every(
                    (value) => value === null
                )
            ) return;

            // 상품, 색상, 사이즈 기준 고유 ID
            const id = JSON.stringify([
                product.id,
                variant.id,
                size.id,
            ]);

            // 이미 등록된 동일 옵션 제외
            if (usedIds.has(id)) return;

            usedIds.add(id);

            results.push({

                id,

                productId: product.id,
                variantId: variant.id,
                sizeOptionId: size.id,

                productName: item.productName,

                optionLabel: item.optionLabel ||
                    [
                        variant.color,
                        size.label,
                    ].filter(Boolean).join(' / '),

                sizeLabel: size.label,

                imageUrl:
                    item.imageUrl ||
                    variant.images.representative.localPath ||
                    variant.images.representative.sourceUrl,

                measurements,

            });

        });

    });

    return results;

};
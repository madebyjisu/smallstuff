import { useState } from 'react';
import { Input } from './Input';
import { Button } from './Button';
import { SectionTitle } from './SectionTitle';
import type { Product, ProductVariant, } from '../types/product';
import { usePetStore } from '../store/petStore';
import type { PetInfo } from '../types/pet';
import { getAverageStepHeight, } from '../utils/fitUtils';
import { Select } from './Select';
import { auth } from '../firebase/config';
import { useOrderHistoryStore, } from '../store/orderHistoryStore';
import { useRequestStore, } from '../store/requestStore';
import { getReferenceSizes, } from '../utils/referenceSizeUtils';
import type { ClothingMeasurementsCm, } from '../types/product';

import './scss/ProductSizeInfo.scss';

interface ProductSizeInfoProps {
    productType: Product['type'];
    selectedVariant: ProductVariant;
    sizeId: string;
}

// 등록된 반려견 정보 가져오기
export const ProductSizeInfo = (
    props: ProductSizeInfoProps
) => {

    // Zustand에 저장된 반려견 정보
    const pet = usePetStore((state) => state.pet);
    const uid = usePetStore((state) => state.uid);
    const loading = usePetStore((state) => state.loading);
    const error = usePetStore((state) => state.error);

    return (
        <ProductSizeContent
            key={JSON.stringify([uid, pet])}
            {...props}
            pet={pet}
            petLoading={loading}
            petError={error}
        />
    );
};

// 사이즈 비교 컴포넌트 타입
interface ProductSizeContentProps
    extends ProductSizeInfoProps {

    pet: PetInfo | null;
    petLoading: boolean;
    petError: string;
}

// 상품별로 크롭한 측정 안내 이미지를 표시합니다.
const MeasurementGuide = ({ variant, isClothing }: {
    variant: ProductVariant;
    isClothing: boolean;
}) => {
    const [failed, setFailed] = useState(false);
    const src = variant.measurementGuideImage || null;
    const alt = isClothing
        ? '의류 측정 안내: 목둘레, 가슴둘레, 등길이'
        : '계단 측정 안내: 한 단 높이, 전체 높이, 폭';

    return (
        <div className="measurement-guide">
            {src && !failed ? (
                <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
            ) : (
                <p>{alt}</p>
            )}
        </div>
    );
};

// 상품 실측표 및 반려견 치수 비교
const ProductSizeContent = ({
    productType,
    selectedVariant,
    sizeId,
    pet,
    petLoading,
    petError,
}: ProductSizeContentProps) => {

    // 등록된 반려견 치수를 입력창 초기값으로 설정
    const [measurements, setMeasurements] = useState({
        neck: pet?.neck || '',
        chest: pet?.chest || '',
        backLength: pet?.backLength || '',
        legLength: pet?.legLength || '',
        furnitureHeight: '',
    });

    // 입력창 수정 상태
    const [isEditing, setIsEditing] = useState(true);

    // 이전 구매 상품 정보
    const orderState = useOrderHistoryStore();

    // 교환 및 반품 신청 정보
    const requestState = useRequestStore();

    // 선택한 참고 사이즈
    const [referenceId, setReferenceId] =
        useState('');

    // 상품 종류 확인
    const isClothing = productType === 'clothing';
    const isStairs = productType === 'stairs';

    // 현재 로그인한 회원
    const currentUid = auth.currentUser?.uid;

    // 현재 회원의 주문 및 신청 정보인지 확인
    const referenceOwner =
        !!currentUid &&
        orderState.uid === currentUid &&
        requestState.uid === currentUid;

    // 참고 사이즈 불러오는 상태
    const referenceLoading =
        !!currentUid &&
        (
            !referenceOwner ||
            orderState.loading ||
            requestState.loading
        );

    // 주문 및 신청 정보 조회 오류
    const referenceError = referenceOwner
        ? orderState.error || requestState.error
        : '';

    // 참고 사이즈로 사용할 수 있는 상품 목록
    const referenceSizes =
        isClothing &&
            referenceOwner &&
            !referenceLoading &&
            !referenceError

            ? getReferenceSizes(
                orderState.orders,
                requestState.requests
            )

            : [];

    // 현재 선택한 참고 상품
    const referenceSize = referenceSizes.find(
        (item) => item.id === referenceId
    );

    // 의류와 계단이 아닌 상품은 출력하지 않음
    if (!isClothing && !isStairs) return null;

    // 상품 사이즈 정보
    const sizes = selectedVariant.sizeOptions || [];

    // 현재 선택한 사이즈
    const selectedSize = sizes.find(
        (item) => item.id === sizeId
    );

    // 계단 실측값
    const stairs = selectedVariant.stairs;

    // 치수 출력
    const formatCm = (value: number | null | undefined) => {
        return value == null ? '-' : `${value}cm`;
    };

    // 참고 사이즈와 가장 가까운 치수의 차이 계산
    const getReferenceDifference = (
        key: keyof ClothingMeasurementsCm,
        value: number | null | undefined
    ): number | null => {

        const referenceValue =
            referenceSize?.measurements[key];

        if (referenceValue == null || value == null) {
            return null;
        }

        // 현재 상품의 유효한 실측값 가져오기
        const values = sizes
            .map((size) => size.measurementsCm?.[key])
            .filter(
                (value): value is number =>
                    typeof value === 'number' &&
                    Number.isFinite(value) &&
                    value > 0
            );

        if (values.length === 0) return null;

        // 참고 치수와 가장 작은 차이 찾기
        const minDifference = Math.min(
            ...values.map(
                (value) =>
                    Math.abs(value - referenceValue)
            )
        );

        const difference = value - referenceValue;

        // 가장 가까운 치수가 아닌 경우 제외
        if (
            Math.abs(
                Math.abs(difference) - minDifference
            ) > 0.000001
        ) {
            return null;
        }

        return Number(difference.toFixed(2));
    };

    // 상품 사이즈 선택 및 추천 상태 표시
    const getSizeLabel = (id: string) => {

        const isSelected =
            selectedSize?.id === id;

        const isRecommended =
            recommendedSize?.id === id;

        if (isSelected && isRecommended) {
            return '선택 · 추천';
        }

        if (isRecommended) return '추천';

        if (isSelected) return '선택';

        return '';
    };

    // 입력된 문자열을 숫자로 변환
    const toNumber = (value: string) => {
        const number = Number(value);

        return value.trim() !== '' &&
            Number.isFinite(number) &&
            number > 0
            ? number
            : null;
    };

    // 반려견 치수에 가까운 사이즈 찾기
    const getRecommendedSize = () => {

        const neck = toNumber(measurements.neck);
        const chest = toNumber(measurements.chest);
        const back = toNumber(measurements.backLength);

        // 치수가 모두 입력되지 않은 경우
        if (neck === null || chest === null || back === null) {
            return undefined;
        }

        // 목둘레와 가슴둘레에 여유가 있는 사이즈 찾기
        const candidates = sizes.flatMap((item) => {

            const m = item.measurementsCm;

            // 실측 데이터가 없는 사이즈 제외
            if (
                !m ||
                m.neck === null ||
                m.chest === null ||
                m.backLength === null
            ) {
                return [];
            }

            // 목둘레 또는 가슴둘레에 여유가 없는 사이즈 제외
            if (m.neck <= neck || m.chest <= chest) {
                return [];
            }

            // 치수 차이가 작을수록 높은 적합도
            // 가슴둘레 차이에 가중치 2 적용
            const score =
                Math.abs(m.neck - neck) / neck +
                Math.abs(m.chest - chest) / chest * 2 +
                Math.abs(m.backLength - back) / back;

            return [{ size: item, score }];
        });

        // 치수 차이가 가장 적은 사이즈 반환
        candidates.sort((a, b) => a.score - b.score);

        return candidates[0]?.size;
    };

    // 추천 사이즈 가져오기
    const recommendedSize = isClothing && !isEditing
        ? getRecommendedSize()
        : undefined;

    // 비교하기 전에는 기존 선택 사이즈 표시
    // 비교하기를 누르면 추천 사이즈로 비교
    const comparisonSize = isEditing
        ? selectedSize
        : recommendedSize;

    // 비교할 옷의 실측값
    const clothing = comparisonSize?.measurementsCm;


    // 상품 치수와 반려견 치수의 차이 계산
    const getDifference = (
        productValue: number | null | undefined,
        dogValue: string
    ) => {
        const value = toNumber(dogValue);

        if (productValue == null || value == null) {
            return '-';
        }

        const difference = Number(
            (productValue - value).toFixed(1)
        );

        return `${difference > 0 ? '+' : ''}${difference}cm`;
    };

    // 계단 중 가장 높은 단 높이
    const stepHeights = stairs?.stepHeightsCm || [];

    const maxStepHeight =
        stepHeights.length > 0 &&
            stepHeights.every((item) => item !== null)
            ? Math.max(
                ...stepHeights.map((item) => item ?? 0)
            )
            : null;

    // 실제 단 높이가 없는 경우 평균 계산
    const averageStepHeight =
        maxStepHeight === null
            ? getAverageStepHeight(
                stairs?.totalHeightCm,
                stairs?.stepCount
            )
            : null;

    // 평균 단 높이 사용 여부
    const isAverageStep =
        maxStepHeight === null &&
        averageStepHeight !== null;

    // 비교할 단 높이
    const displayStepHeight =
        maxStepHeight ?? averageStepHeight;

    // 의류 상품 비교 항목
    const clothingRows = [
        {
            label: '목둘레',
            myValue: measurements.neck,
            productValue: clothing?.neck,
        },
        {
            label: '가슴둘레',
            myValue: measurements.chest,
            productValue: clothing?.chest,
        },
        {
            label: '등길이',
            myValue: measurements.backLength,
            productValue: clothing?.backLength,
        },
    ];

    // 계단 상품 비교 항목
    const stairsRows = [
        {
            label: isAverageStep
                ? '앞다리 / 평균 단 높이'
                : '앞다리 / 최대 단 높이',

            myValue: measurements.legLength,
            productValue: displayStepHeight,
        },
        {
            label: '소파·침대 / 전체 높이',
            myValue: measurements.furnitureHeight,
            productValue: stairs?.totalHeightCm,
        },
    ];

    // 상품 종류에 따른 비교 항목
    const compareRows = isClothing
        ? clothingRows
        : stairsRows;

    // 상품 종류에 따른 입력 항목
    const clothingFields = [
        { key: 'neck', label: '목둘레' },
        { key: 'chest', label: '가슴둘레' },
        { key: 'backLength', label: '등길이' },
    ] as const;

    const stairsFields = [
        { key: 'legLength', label: '앞다리 길이' },
        { key: 'furnitureHeight', label: '소파·침대 높이' },
    ] as const;

    const fields = isClothing
        ? clothingFields
        : stairsFields;

    // 치수 입력 완료 여부
    const isValid = fields.every(
        (item) => toNumber(measurements[item.key]) !== null
    );

    return (
        <section
            className="product-size-info"
            id="detail-size-section"
        >

            <div className="size-info-content">
                {/* 두 제목과 두 콘텐츠 영역의 시작선을 맞춤 */}
                <div className="size-guide-title">
                    <SectionTitle title={isClothing ? 'size' : 'size info'} />
                </div>
                <h3 className="size-table-title">상품 실측표</h3>

                <MeasurementGuide
                    key={selectedVariant.id}
                    variant={selectedVariant}
                    isClothing={isClothing}
                />

                {/* 실측표 영역 */}
                <div className="size-table-area">

                    {/* 이전 구매 상품 참고 사이즈 */}
                    {isClothing && (
                        <div className="reference-size">

                            <div className="reference-size-heading">

                                <h4>참고 사이즈</h4>

                                {referenceSize && (

                                    <Button
                                        variant="outline"
                                        size="small"
                                        width={67}
                                        onClick={() =>
                                            setReferenceId('')
                                        }
                                    >
                                        해제
                                    </Button>

                                )}

                            </div>

                            {!currentUid ? (

                                <p className="reference-size-notice">
                                    로그인하면 이전에 구매한 상품의
                                    사이즈와 비교할 수 있습니다.
                                </p>

                            ) : referenceLoading ? (

                                <p className="reference-size-notice">
                                    구매 상품을 불러오는 중입니다.
                                </p>

                            ) : referenceError ? (

                                <p
                                    className="reference-size-notice"
                                    role="alert"
                                >
                                    참고 사이즈 정보를 불러오지 못했습니다.
                                </p>

                            ) : referenceSizes.length === 0 ? (

                                <p className="reference-size-notice">
                                    비교할 수 있는 이전 구매 상품이 없습니다.
                                </p>

                            ) : (

                                <>

                                    {/* 구매했던 상품 선택 */}
                                    <Select
                                        id="reference-size-select"
                                        value={referenceSize?.id || ''}
                                        width="100%"
                                        placeholder="구매했던 상품을 선택해 주세요."
                                        options={referenceSizes.map(
                                            (item) => ({

                                                value: item.id,

                                                label:
                                                    `${item.productName} / ${item.optionLabel}`,

                                            })
                                        )}
                                        onChange={(e) =>
                                            setReferenceId(
                                                e.target.value
                                            )
                                        }
                                    />

                                    {/* 선택한 참고 상품 */}
                                    {referenceSize && (

                                        <div className="reference-product">

                                            <div className="reference-product-image">

                                                {referenceSize.imageUrl && (
                                                    <img
                                                        src={referenceSize.imageUrl}
                                                        alt={referenceSize.productName}
                                                    />
                                                )}

                                            </div>

                                            <div className="reference-product-info">

                                                <h5>
                                                    {referenceSize.productName}
                                                </h5>

                                                <p>
                                                    {referenceSize.optionLabel}
                                                </p>

                                                <div className="reference-measurements">

                                                    <span>
                                                        목둘레{' '}
                                                        {formatCm(
                                                            referenceSize.measurements.neck
                                                        )}
                                                    </span>

                                                    <span>
                                                        가슴둘레{' '}
                                                        {formatCm(
                                                            referenceSize.measurements.chest
                                                        )}
                                                    </span>

                                                    <span>
                                                        등길이{' '}
                                                        {formatCm(
                                                            referenceSize.measurements.backLength
                                                        )}
                                                    </span>

                                                </div>

                                            </div>

                                        </div>

                                    )}

                                </>

                            )}

                        </div>
                    )}

                    {isClothing ? (
                        sizes.length > 0 ? (
                            <div className="table-scroll">
                                <table className="size-table">

                                    <thead>

                                        <tr>

                                            <th>사이즈</th>

                                            {/* 참고 사이즈 */}
                                            {referenceSize && (

                                                <th className="reference-column">

                                                    <span>참고 사이즈</span>

                                                    <small>
                                                        {referenceSize.sizeLabel}
                                                    </small>

                                                </th>

                                            )}

                                            {/* 현재 상품 사이즈 */}
                                            {sizes.map((item) => {

                                                const label = getSizeLabel(item.id);

                                                return (
                                                    <th
                                                        key={item.id}
                                                        className={
                                                            label
                                                                ? 'active-size'
                                                                : ''
                                                        }
                                                    >

                                                        <span>{item.label}</span>

                                                        {label && (
                                                            <small className="size-state-label">
                                                                {label}
                                                            </small>
                                                        )}

                                                    </th>
                                                );

                                            })}

                                        </tr>

                                    </thead>


                                    <tbody>

                                        {([
                                            { key: 'neck', label: '목둘레' },
                                            { key: 'chest', label: '가슴둘레' },
                                            { key: 'backLength', label: '등길이' },
                                        ] as const).map((row) => (

                                            <tr key={row.key}>

                                                <th>{row.label}</th>

                                                {/* 이전 구매 상품의 실측값 */}
                                                {referenceSize && (

                                                    <td className="reference-column">

                                                        {formatCm(
                                                            referenceSize.measurements[
                                                            row.key
                                                            ]
                                                        )}

                                                    </td>

                                                )}

                                                {/* 현재 상품의 실측값 */}
                                                {sizes.map((item) => {

                                                    const value =
                                                        item.measurementsCm?.[row.key];

                                                    const difference =
                                                        getReferenceDifference(
                                                            row.key,
                                                            value
                                                        );

                                                    const isClosest =
                                                        difference !== null;

                                                    return (
                                                        <td
                                                            key={item.id}
                                                            className={
                                                                isClosest
                                                                    ? 'reference-closest'
                                                                    : ''
                                                            }
                                                        >

                                                            <span className="measurement-value">

                                                                {formatCm(value)}

                                                            </span>

                                                            {/* 가장 가까운 치수의 차이 */}
                                                            {difference !== null && (

                                                                <small className="reference-difference">

                                                                    {difference === 0

                                                                        ? '일치'

                                                                        : `${difference > 0
                                                                            ? '+'
                                                                            : ''
                                                                        }${difference}cm`
                                                                    }

                                                                </small>

                                                            )}

                                                        </td>
                                                    );

                                                })}

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>
                            </div>
                        ) : (
                            <p>등록된 사이즈 정보가 없습니다.</p>
                        )
                    ) : (
                        <div className="table-scroll">
                            <table className="size-table">
                                <thead>
                                    <tr>
                                        <th>가로 (W)</th>
                                        <th>깊이 (D)</th>
                                        <th>전체 높이 (H)</th>
                                        <th>
                                            {isAverageStep
                                                ? '평균 단 높이 (참고)'
                                                : '최대 단 높이'}
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    <tr>
                                        <td>{formatCm(stairs?.widthCm)}</td>
                                        <td>{formatCm(stairs?.depthCm)}</td>
                                        <td>{formatCm(stairs?.totalHeightCm)}</td>
                                        <td>
                                            {isAverageStep ? '약 ' : ''}
                                            {formatCm(displayStepHeight)}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* 사이즈 비교 안내 */}
                    {isClothing && (
                        referenceSize ||
                        selectedSize ||
                        recommendedSize
                    ) && (

                            <div className="reference-legend">

                                <div className="reference-legend-items">

                                    {referenceSize && (
                                        <span>
                                            <i className="legend-reference" />
                                            참고 사이즈와 가장 가까운 치수
                                        </span>
                                    )}

                                    {(selectedSize || recommendedSize) && (
                                        <span>
                                            <i className="legend-selected" />
                                            선택 또는 추천 사이즈
                                        </span>
                                    )}

                                </div>

                                {referenceSize && (

                                    <p>
                                        치수 차이는 참고 상품을 기준으로
                                        표시됩니다.
                                        소재와 신축성에 따라 실제 착용감은
                                        달라질 수 있습니다.
                                    </p>

                                )}

                            </div>

                        )}

                    {isStairs && isAverageStep && (
                        <p className="size-notice">
                            평균 단 높이는 전체 높이를 단수로 나눈 참고값입니다.
                        </p>
                    )}
                </div>
            </div>

            {/* 반려견 치수 비교 */}
            <section className="measurement-section">

                <SectionTitle
                    title={isClothing
                        ? '우리 강아지 실측과 비교하기'
                        : '우리 강아지와 집의 높이 비교'
                    }
                />

                <div className="measurement-box">

                    {/* 반려견 정보 불러오기 안내 */}
                    {petLoading ? (
                        <p className="pet-load-notice">
                            반려견 정보를 불러오는 중입니다.
                        </p>
                    ) : petError ? (
                        <p className="pet-load-notice">
                            등록된 정보를 불러오지 못했습니다.
                            치수를 직접 입력해 주세요.
                        </p>
                    ) : pet ? (
                        <p className="pet-load-notice">
                            등록된 {pet.name}의 정보를 불러왔어요.
                            필요한 경우 치수를 수정해 주세요.
                        </p>
                    ) : (
                        <p className="pet-load-notice">
                            우리 강아지의 치수를 입력해 주세요.
                        </p>
                    )}

                    {/* 입력한 반려견 정보 */}
                    <div className="measurement-header">
                        <div className="measurement-summary">
                            {fields.map((item) => (
                                <span key={item.key}>
                                    {item.label}{' '}
                                    {formatCm(
                                        toNumber(measurements[item.key])
                                    )}
                                </span>
                            ))}
                        </div>

                        {!isEditing && (
                            <Button
                                variant="outline"
                                width={248}
                                onClick={() => setIsEditing(true)}
                            >
                                치수 수정
                            </Button>
                        )}
                    </div>

                    {/* 반려견 치수 입력 */}
                    {isEditing && (
                        <div className="measurement-form">

                            <div className="measurement-fields">
                                {fields.map((item) => (
                                    <div
                                        className="measurement-field"
                                        key={item.key}
                                    >
                                        <label htmlFor={`pet-${item.key}`}>
                                            {item.label}
                                        </label>

                                        <div className="measurement-input">
                                            <Input
                                                id={`pet-${item.key}`}
                                                type="number"
                                                variant="measurement"
                                                placeholder="치수 입력"
                                                value={measurements[item.key]}
                                                disabled={petLoading}
                                                onChange={(e) =>
                                                    setMeasurements((prev) => ({
                                                        ...prev,
                                                        [item.key]: e.target.value,
                                                    }))
                                                }
                                            />

                                            <span>cm</span>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <Button
                                width={248}
                                disabled={petLoading || !isValid}
                                onClick={() => setIsEditing(false)}
                            >
                                비교하기
                            </Button>
                        </div>
                    )}

                    {/* 추천 사이즈 안내 */}
                    {isClothing && !isEditing && (
                        <div className="size-recommendation">
                            {recommendedSize ? (
                                <>
                                    <h3>
                                        추천 사이즈 {recommendedSize.label}
                                    </h3>

                                    <p>
                                        입력한 치수와 가장 가까운 비교 후보입니다.
                                    </p>

                                    {recommendedSize.soldOut === true && (
                                        <p className="size-sold-out">
                                            현재 해당 사이즈는 품절입니다.
                                        </p>
                                    )}
                                </>
                            ) : (
                                <p>
                                    입력한 치수에 해당하는 사이즈를
                                    확인하기 어렵습니다.
                                </p>
                            )}
                        </div>
                    )}

                    {/* 실측 비교 결과 */}
                    <div
                        className="table-scroll"
                        hidden={isEditing || (isClothing && !comparisonSize)}
                    >
                        <table className="compare-table">
                            <thead>
                                <tr>
                                    <th>비교 항목</th>
                                    <th>
                                        {isClothing
                                            ? '우리 강아지'
                                            : '우리 강아지·집'}
                                    </th>
                                    <th>
                                        {isClothing
                                            ? `옷 ${comparisonSize?.label || ''} 사이즈`
                                            : '계단'}
                                    </th>
                                    <th>차이</th>
                                </tr>
                            </thead>

                            <tbody>
                                {compareRows.map((item, index) => (

                                    <tr key={item.label}>

                                        <th>{item.label}</th>

                                        <td>
                                            {formatCm(
                                                toNumber(item.myValue)
                                            )}
                                        </td>

                                        <td>
                                            {isStairs &&
                                                isAverageStep &&
                                                index === 0
                                                ? '약 '
                                                : ''}

                                            {formatCm(item.productValue)}
                                        </td>

                                        <td>
                                            {isStairs &&
                                                isAverageStep &&
                                                index === 0 &&
                                                toNumber(item.myValue) !== null
                                                ? '약 '
                                                : ''}

                                            {getDifference(
                                                item.productValue,
                                                item.myValue
                                            )}
                                        </td>

                                    </tr>

                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* 비교 안내 */}
                    <p className="compare-notice">
                        {isClothing
                            ? '소재와 신축성에 따라 실제 착용감은 달라질 수 있습니다.'
                            : isAverageStep
                                ? '평균 단 높이는 계산된 참고값이며, 실제 단 높이와 다를 수 있습니다. 구매 전 정확한 치수를 확인해 주세요.'
                                : '계단과 반려견·생활 공간의 높이 차이를 확인해 주세요.'}
                    </p>
                </div>
            </section>
        </section>
    );
};
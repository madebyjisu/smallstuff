import { Link } from 'react-router-dom';

import { ICONS } from '../constants/icons';

import {
    getProductSelection,
    getProductLink,
} from '../utils/productContext';

import type { ProductRef } from '../utils/productContext';


interface AiProductCardProps {

    reference: ProductRef;

    onSelect?: () => void;

}


export const AiProductCard = ({

    reference,

    onSelect,

}: AiProductCardProps) => {


    const selection = getProductSelection(

        reference.productId,

        reference.variantId

    );


    if (!selection) return null;


    const { product, variant } = selection;


    // 대표 이미지
    const image =

        variant.images.representative?.localPath ||

        variant.images.representative?.sourceUrl;


    const price = variant.displayPrice;


    return (

        <Link

            to={getProductLink(reference)}

            className="ai-product-card"

            onClick={onSelect}

        >

            {/* 상품 이미지 */}
            <div className="ai-product-image">

                {image ? (

                    <img

                        src={image}

                        alt={variant.sourceName}

                        loading="lazy"

                        decoding="async"

                    />

                ) : (

                    <span>상품 이미지</span>

                )}

            </div>


            {/* 상품 정보 */}
            <div className="ai-product-info">

                <strong>

                    {product.name}

                </strong>

                {variant.color && (

                    <span>{variant.color}</span>

                )}

                <p>

                    {price !== null

                        ? `${price.toLocaleString()}원`

                        : '가격 확인 필요'}

                </p>

            </div>


            {/* 상세 이동 아이콘 */}
            <img

                className="ai-product-arrow"

                src={ICONS.chevronRight}

                alt=""

            />

        </Link>

    );
};
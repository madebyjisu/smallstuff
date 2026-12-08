import { useState, useEffect, useRef, } from 'react';

import type { FormEvent, ChangeEvent, } from 'react';

import { Link, useParams, useSearchParams, useNavigate, } from 'react-router-dom';

import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Select } from '../../components/Select';
import { Checkbox } from '../../components/Checkbox';
import { Modal } from '../../components/Modal';

import { auth } from '../../firebase/config';

import {
  useOrderHistoryStore,
} from '../../store/orderHistoryStore';

import { createRequest, getRequestId, useRequestStore, } from '../../store/requestStore';

import { subscribeGiftAddress } from '../../store/giftService';

import { getCartDetails, formatCartPrice, } from '../../utils/cartUtils';

import { paths, orderPath, requestCompletePath, } from '../../router/paths';

import { calculateRefundAmount, } from '../../utils/refundUtils';

import { BackLink } from '../../components/BackLink';

import type { OrderRecord, OrderItem, } from '../../types/order';

import type { Product, } from '../../types/product';

import type { RequestType, PickupInfo, } from '../../types/request';

import productData from '../../data/products.json';

import '../scss/RequestPage.scss';

const products = productData as Product[];


// 신청 사유 목록
const reasons = [
  '사이즈가 맞지 않아요',
  '상품이 마음에 들지 않아요',
  '상품에 하자가 있어요',
  '다른 상품이 배송됐어요',
  '주문 옵션을 변경하고 싶어요',
  '기타',
];


// 첨부 사진 크기 줄이기
const preparePhoto = async (
  file: File
): Promise<string> => {

  if (
    !['image/jpeg', 'image/png', 'image/webp']
      .includes(file.type)
  ) {
    throw new Error(
      'JPG, PNG, WEBP 사진만 첨부할 수 있습니다.'
    );
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error(
      '10MB 이하의 사진을 선택해 주세요.'
    );
  }

  const bitmap = await createImageBitmap(file);

  try {

    const ratio = Math.min(
      1,
      1000 / Math.max(
        bitmap.width,
        bitmap.height
      )
    );

    const canvas =
      document.createElement('canvas');

    canvas.width = Math.max(
      1,
      Math.round(bitmap.width * ratio)
    );

    canvas.height = Math.max(
      1,
      Math.round(bitmap.height * ratio)
    );

    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error(
        '사진을 처리하지 못했습니다.'
      );
    }

    context.fillStyle = '#ffffff';

    context.fillRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    context.drawImage(
      bitmap,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const result =
      canvas.toDataURL('image/jpeg', 0.65);

    if (result.length > 300000) {
      throw new Error(
        '더 작은 용량의 사진을 선택해 주세요.'
      );
    }

    return result;

  } finally {

    bitmap.close();

  }

};


// 신청 페이지
export default function RequestApplicationPage() {

  const navigate = useNavigate();

  const { orderId, requestType } = useParams();

  const [params] = useSearchParams();

  const rawIndex = params.get('item');

  const itemIndex =
    rawIndex !== null &&
      /^\d+$/.test(rawIndex)
      ? Number(rawIndex)
      : -1;

  const {
    uid,
    orders,
    loading,
    error,
  } = useOrderHistoryStore();

  const requestState = useRequestStore();

  const isCurrentUser =
    !!uid &&
    uid === auth.currentUser?.uid;

  const order = isCurrentUser
    ? orders.find(
      (item) => item.id === orderId
    )
    : undefined;

  const item = order?.items[itemIndex];

  const validType =
    requestType === 'exchange' ||
    requestType === 'return';

  const isRequestOwner =
    requestState.uid === uid;

  const existingRequest =
    isCurrentUser &&
      isRequestOwner
      ? requestState.requests.find(
        (request) =>
          request.id === getRequestId(
            orderId || '',
            itemIndex
          )
      )
      : undefined;

  if (
    loading ||
    requestState.loading ||
    !isCurrentUser ||
    !isRequestOwner
  ) {

    return (
      <div className="request-page inner">
        주문 정보를 불러오는 중입니다.
      </div>
    );

  }

  if (
    error ||
    requestState.error ||
    !order ||
    !item ||
    !validType
  ) {

    return (
      <div className="request-page inner">

        <p role="alert">
          {error ||
            requestState.error ||
            '신청 상품을 확인할 수 없습니다.'}
        </p>

        <Button
          variant="outline"
          width={170}
          onClick={() =>
            navigate(paths.orders)
          }
        >
          주문내역으로 이동
        </Button>

      </div>
    );

  }

  if (existingRequest) {

    return (
      <div className="request-page inner">

        <p>이미 신청한 상품입니다.</p>

        <Button
          width={170}
          onClick={() =>
            navigate(
              requestCompletePath(
                existingRequest.id
              )
            )
          }
        >
          신청 내역 확인
        </Button>

      </div>
    );

  }

  return (
    <RequestForm
      key={`${uid}:${order.id}:${itemIndex}:${requestType}`}
      order={order}
      item={item}
      itemIndex={itemIndex}
      requestType={requestType}
    />
  );

}


interface RequestFormProps {
  order: OrderRecord;
  item: OrderItem;
  itemIndex: number;
  requestType: RequestType;
}


// 실제 신청 화면
const RequestForm = ({
  order,
  item,
  itemIndex,
  requestType,
}: RequestFormProps) => {

  const navigate = useNavigate();

  const isExchange =
    requestType === 'exchange';

  const title =
    isExchange ? '교환' : '반품';

  // 신청 내용
  const [quantity, setQuantity] =
    useState(1);

  const [reason, setReason] =
    useState('');

  const [description, setDescription] =
    useState('');

  // 첨부 사진
  const [photo, setPhoto] =
    useState<string | null>(null);

  const [photoLoading, setPhotoLoading] =
    useState(false);

  const photoInput =
    useRef<HTMLInputElement>(null);

  // 교환 옵션
  const [variantId, setVariantId] =
    useState(item.variantId);

  const [sizeId, setSizeId] =
    useState(item.sizeOptionId || '');

  const [shippingId, setShippingId] =
    useState(item.shippingOptionId || '');

  // 기존 주문 배송지
  const [pickup, setPickup] =
    useState<PickupInfo>({

      name: order.shipping.recipient,

      phone: order.shipping.phone,

      address: [
        order.shipping.postcode
          ? `(${order.shipping.postcode})`
          : '',
        order.shipping.address,
        order.shipping.detailAddress,
      ].filter(Boolean).join(' '),

    });

  // 신청 진행 상태
  const [agreed, setAgreed] =
    useState(false);

  const [showConfirm, setShowConfirm] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState('');

  const lock = useRef(false);

  const recipientEnters = order.mode === 'gift' && order.gift?.deliveryMethod === 'recipient';
  const [giftAddressStatus, setGiftAddressStatus] = useState<
    'loading' | 'pending' | 'registered' | 'error'
  >(recipientEnters ? 'loading' : 'registered');


  // 수령인 배송지 등록 여부를 서버에서 실시간 확인
  useEffect(() => {
    if (!recipientEnters) return;

    return subscribeGiftAddress(
      order.uid,
      order.id,
      (address) => {
        if (!address) {
          setGiftAddressStatus('pending');
          return;
        }

        setPickup((prev) => ({
          name: prev.name || address.recipient,
          phone: prev.phone || address.phone,
          address: prev.address ||
            `(${address.postcode}) ${address.address} ${address.detailAddress}`,
        }));

        setGiftAddressStatus('registered');
      },
      () => setGiftAddressStatus('error')
    );
  }, [order.uid, order.id, recipientEnters]);


  // 교환할 상품 정보
  const product = products.find(
    (product) =>
      product.id === item.productId
  );

  const variant = product?.variants.find(
    (variant) =>
      variant.id === variantId
  );

  const sizes =
    variant?.sizeOptions || [];

  const shippingOptions =
    variant?.otherOptionGroups?.find(
      (group) =>
        group.label === 'Shipping'
    )?.values || [];

  // 교환 옵션 유효성 확인
  const exchangeDetails = getCartDetails({

    productId: item.productId,

    variantId,

    sizeOptionId: sizeId || null,

    shippingOptionId: shippingId || null,

  });

  // 쿠폰 및 적립금 사용 내역을 반영한
  // 반품 환불 검토 금액
  const refundAmount = calculateRefundAmount(
    order,
    item,
    quantity
  );


  // 사진 첨부
  const handlePhoto = async (
    e: ChangeEvent<HTMLInputElement>
  ) => {

    const file = e.target.files?.[0];

    e.target.value = '';

    if (!file || photoLoading) return;

    setPhotoLoading(true);
    setError('');

    try {

      const result =
        await preparePhoto(file);

      setPhoto(result);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : '사진을 첨부하지 못했습니다.'
      );

    } finally {

      setPhotoLoading(false);

    }

  };


  // 수거지 수정
  const changePickup = (
    key: keyof PickupInfo,
    value: string
  ) => {

    setPickup((prev) => ({
      ...prev,
      [key]: value,
    }));

  };


  // 신청 전 입력 정보 확인
  const handleSubmit = (
    e: FormEvent<HTMLFormElement>
  ) => {

    e.preventDefault();

    setError('');

    if (!reason) {

      setError(
        '신청 사유를 선택해 주세요.'
      );

      return;
    }

    if (
      reason === '기타' &&
      !description.trim()
    ) {

      setError(
        '상세 내용을 입력해 주세요.'
      );

      return;
    }

    if (
      isExchange &&
      !exchangeDetails?.canPurchase
    ) {

      setError(
        '교환할 상품 옵션을 확인해 주세요.'
      );

      return;
    }

    if (
      !pickup.name.trim() ||
      !/^\d{9,11}$/.test(
        pickup.phone.replace(/[\s-]/g, '')
      ) ||
      !pickup.address.trim()
    ) {

      setError(
        '수거지 정보를 확인해 주세요.'
      );

      return;
    }

    if (!agreed || photoLoading || giftAddressStatus !== 'registered') return;

    setShowConfirm(true);

  };


  // 신청 최종 저장
  const handleConfirm = async () => {

    if (lock.current || !agreed || giftAddressStatus !== 'registered') return;

    lock.current = true;

    setSaving(true);
    setError('');

    try {

      const requestId =
        await createRequest({

          orderId: order.id,
          itemIndex,
          requestType,

          quantity,
          reason,
          description,

          photoData: photo,

          exchangeOption: isExchange
            ? {
              variantId,
              sizeOptionId:
                sizeId || null,
              shippingOptionId:
                shippingId || null,
              optionLabel:
                exchangeDetails?.optionLabel ||
                '',
            }
            : null,

          pickup,

        });

      // 신청 완료 페이지 이동
      navigate(
        requestCompletePath(requestId),
        { replace: true }
      );

    } catch (err) {

      console.error(err);

      setShowConfirm(false);

      setError(
        err instanceof Error
          ? err.message
          : '신청을 접수하지 못했습니다.'
      );

    } finally {

      setSaving(false);

      lock.current = false;

    }

  };


  // 직접 URL로 접근해도 배송지 미등록 선물은 신청 폼을 표시하지 않음
  if (giftAddressStatus !== 'registered') {
    return (
      <div className="request-page inner">
        <BackLink
          to={orderPath(order.id)}
          label="주문 상세로 돌아가기"
        />
        <p role={giftAddressStatus === 'error' ? 'alert' : 'status'}>
          {giftAddressStatus === 'loading'
            ? '선물 배송지를 확인하고 있습니다.'
            : giftAddressStatus === 'pending'
              ? '받는 분의 배송지 등록 후 교환·반품을 신청할 수 있습니다.'
              : '배송지 정보를 확인하지 못했습니다. 주문 상세에서 다시 확인해 주세요.'}
        </p>
      </div>
    );
  }

  return (
    <div className="request-page inner">

      {/* 페이지 상단 경로 및 돌아가기 */}
      <div className="request-page-navigation">

        <nav className="request-breadcrumb">

          <Link to={paths.home}>Home</Link>

          <span>/</span>

          <Link to={paths.my}>My page</Link>

          <span>/</span>

          <Link to={orderPath(order.id)}>
            Order
          </Link>

          <span>/</span>

          <span>{title} 신청</span>

        </nav>

        <BackLink
          to={orderPath(order.id)}
          label="주문 상세로 돌아가기"
          disabled={saving || photoLoading}
        />

      </div>

      <form
        className="request-form"
        onSubmit={handleSubmit}
        noValidate
      >

        {/* 신청 상품 */}
        <section className="request-section">

          <h2>신청 상품</h2>

          <div className="request-product">

            <div className="request-product-image">

              {item.imageUrl && (
                <img
                  src={item.imageUrl}
                  alt={item.productName}
                />
              )}

            </div>

            <div className="request-product-info">

              <h3>{item.productName}</h3>

              <p>
                {item.optionLabel ||
                  '기본 상품'}
                {' - '}
                {item.quantity}개
              </p>

              <span>
                주문번호 {order.id}
              </span>

            </div>

          </div>

        </section>


        {/* 신청 수량 */}
        <section className="request-section">

          <h2>신청 수량</h2>

          <Select
            variant="reason"
            width="100%"
            value={String(quantity)}
            options={Array.from(
              { length: item.quantity },
              (_, index) => ({
                value: String(index + 1),
                label: `${index + 1}개`,
              })
            )}
            onChange={(e) =>
              setQuantity(
                Number(e.target.value)
              )
            }
          />

        </section>


        {/* 신청 사유 */}
        <section className="request-section">

          <h2>신청 사유</h2>

          <Select
            variant="reason"
            width="100%"
            value={reason}
            placeholder="신청 사유를 선택해 주세요."
            options={reasons.map(
              (reason) => ({
                value: reason,
                label: reason,
              })
            )}
            onChange={(e) =>
              setReason(e.target.value)
            }
          />

        </section>


        {/* 상세 내용 */}
        <section className="request-section">

          <h2>상세 내용</h2>

          <textarea
            className="request-description"
            aria-label="신청 상세 내용"
            placeholder="상품 상태와 요청 내용을 적어 주세요."
            maxLength={1000}
            value={description}
            onChange={(e) =>
              setDescription(
                e.target.value
              )
            }
          />

          <p className="request-text-count">
            {description.length} / 1000
          </p>

        </section>


        {/* 사진 첨부 */}
        <section className="request-section request-photo-section">

          <h2>
            사진 첨부
            <span>(선택)</span>
          </h2>

          {/* 실제 파일 선택 입력창 */}
          <input
            ref={photoInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={handlePhoto}
          />

          <div className="request-photo-list">

            {photo ? (

              // 사진 첨부 완료
              <div className="request-photo-preview">

                <img
                  src={photo}
                  alt="첨부한 상품 사진"
                />

                {/* 첨부 사진 삭제 */}
                <button
                  type="button"
                  className="request-photo-remove"
                  aria-label="첨부 사진 삭제"
                  onClick={() => setPhoto(null)}
                >
                  ×
                </button>

              </div>

            ) : (

              // 사진 추가 버튼
              <button
                type="button"
                className="request-photo-add"
                disabled={photoLoading}
                onClick={() =>
                  photoInput.current?.click()
                }
              >

                <span className="request-photo-plus">
                  +
                </span>

                <span>
                  {photoLoading
                    ? '처리 중...'
                    : '사진 추가'}
                </span>

                <span className="request-photo-count">
                  0 / 1
                </span>

              </button>

            )}

          </div>

          {/* 첨부 안내 */}
          <div className="request-photo-guide">

            <p>
              상품 상태를 확인할 수 있는
              사진을 첨부해 주세요.
            </p>

            <span>
              JPG, PNG, WEBP / 최대 10MB / 1장
            </span>

          </div>

        </section>


        {/* 교환할 옵션 */}
        {isExchange ? (

          <section className="request-section">

            <h2>교환할 옵션</h2>

            <div className="request-panel request-fields">

              <div className="request-field-row">

                <div className="request-field">

                  <label htmlFor="exchange-color">
                    Color
                  </label>

                  <Select
                    id="exchange-color"
                    value={variantId}
                    options={
                      product?.variants.map(
                        (variant) => ({
                          value: variant.id,
                          label:
                            variant.color ||
                            variant.sourceName,
                          disabled:
                            variant.soldOut === true ||
                            variant.saleStatus !== 'listed',
                        })
                      ) || []
                    }
                    onChange={(e) => {

                      setVariantId(
                        e.target.value
                      );

                      setSizeId('');
                      setShippingId('');

                    }}
                  />

                </div>

                {sizes.length > 0 && (

                  <div className="request-field">

                    <label htmlFor="exchange-size">
                      Size
                    </label>

                    <Select
                      id="exchange-size"
                      value={sizeId}
                      placeholder="사이즈 선택"
                      options={sizes.map(
                        (size) => ({
                          value: size.id,
                          label: size.label,
                          disabled:
                            size.soldOut === true,
                        })
                      )}
                      onChange={(e) =>
                        setSizeId(
                          e.target.value
                        )
                      }
                    />

                  </div>

                )}

              </div>

              {/* 계단 등의 배송 옵션 */}
              {shippingOptions.length > 0 && (

                <div className="request-field">

                  <label htmlFor="exchange-shipping">
                    배송 옵션
                  </label>

                  <Select
                    id="exchange-shipping"
                    value={shippingId}
                    placeholder="배송 옵션 선택"
                    options={shippingOptions.map(
                      (option) => ({
                        value: option.id,
                        label: option.label,
                        disabled:
                          option.soldOut === true,
                      })
                    )}
                    onChange={(e) =>
                      setShippingId(
                        e.target.value
                      )
                    }
                  />

                </div>

              )}

              <p className="request-notice">
                쿠폰 할인 및 적립금 사용 금액을
                반영한 환불 검토 금액입니다.
                <br />
                배송비 및 반품 비용은 포함되지 않습니다.
              </p>

            </div>

          </section>

        ) : (

          /* 반품 환불 안내 */
          <section className="request-section">

            <h2>환불 안내</h2>

            <div className="request-panel">

              <div className="request-refund">

                <span>환불 검토 금액</span>

                <strong>
                  {formatCartPrice(
                    refundAmount
                  )}
                </strong>

              </div>

              <p className="request-notice">
                주문 당시 상품 가격 기준이며,
                배송비 및 반품 비용은
                상품 확인 후 결정됩니다.
              </p>

            </div>

          </section>

        )}


        {/* 수거지 */}
        <section className="request-section">

          <h2>수거지</h2>

          <div className="request-panel request-fields">

            <div className="request-field-row">

              <div className="request-field">

                <label htmlFor="pickup-name">
                  받는 사람
                </label>

                <Input
                  id="pickup-name"
                  placeholder="이름 입력"
                  value={pickup.name}
                  onChange={(e) =>
                    changePickup(
                      'name',
                      e.target.value
                    )
                  }
                />

              </div>

              <div className="request-field">

                <label htmlFor="pickup-phone">
                  연락처
                </label>

                <Input
                  id="pickup-phone"
                  type="tel"
                  placeholder="휴대전화 번호 입력"
                  value={pickup.phone}
                  onChange={(e) =>
                    changePickup(
                      'phone',
                      e.target.value
                    )
                  }
                />

              </div>

            </div>

            <div className="request-field">

              <label htmlFor="pickup-address">
                수거 주소
              </label>

              <Input
                id="pickup-address"
                placeholder="주문 배송지 사용 또는 다른 주소 입력"
                value={pickup.address}
                onChange={(e) =>
                  changePickup(
                    'address',
                    e.target.value
                  )
                }
              />

            </div>

          </div>

        </section>


        {/* 신청 동의 및 접수 */}
        <div className="request-submit">

          <Checkbox
            shape="circle"
            checked={agreed}
            label={`상품 상태와 ${title} 안내를 확인했습니다.`}
            onChange={(e) =>
              setAgreed(e.target.checked)
            }
          />

          {error && (
            <p
              className="request-error"
              role="alert"
            >
              {error}
            </p>
          )}

          <Button
            type="submit"
            width={380}
            disabled={
              !agreed ||
              saving ||
              photoLoading
            }
          >
            {title} 신청 접수하기
          </Button>

        </div>

      </form>


      {/* 최종 신청 확인 팝업 */}
      <Modal
        open={showConfirm}
        title={`${title} 신청 확인`}
        width={500}
        onClose={() => {

          if (!saving) {
            setShowConfirm(false);
          }

        }}
      >

        <div className="request-confirm">

          <p>
            {item.productName}
          </p>

          <p>
            {quantity}개 상품의 {title} 신청을 접수하시겠습니까?
          </p>

          <p className="request-notice">
            신청 접수 후에는 직접 수정하거나
            취소할 수 없습니다.
            <br />
            실제 수거 및 환불은 진행되지 않습니다.
          </p>

          <div className="request-confirm-actions">

            <Button
              variant="outline"
              width="100%"
              disabled={saving}
              onClick={() =>
                setShowConfirm(false)
              }
            >
              취소
            </Button>

            <Button
              width="100%"
              disabled={saving}
              onClick={() =>
                void handleConfirm()
              }
            >
              {saving
                ? '접수 중...'
                : '접수하기'}
            </Button>

          </div>

        </div>

      </Modal>

    </div>
  );
};
import {
    Link,
    useNavigate,
    useParams,
} from 'react-router-dom';

import { Button } from '../../components/Button';

import { auth } from '../../firebase/config';

import {
    useRequestStore,
} from '../../store/requestStore';

import {
    useOrderHistoryStore,
} from '../../store/orderHistoryStore';

import {
    REQUEST_LABELS,
    REQUEST_STATUS_LABELS,
} from '../../types/request';

import {
    paths,
    orderPath,
} from '../../router/paths';

import {
    formatCartPrice,
} from '../../utils/cartUtils';

import '../scss/RequestPage.scss';


export const RequestCompletePage = () => {

    const { requestId } = useParams();

    const navigate = useNavigate();

    const requestState = useRequestStore();

    const orderState = useOrderHistoryStore();

    // 현재 로그인한 회원 확인
    const uid = auth.currentUser?.uid;

    const isCurrentUser =
        !!uid &&
        requestState.uid === uid &&
        orderState.uid === uid;

    const request = isCurrentUser
        ? requestState.requests.find(
            (item) => item.id === requestId
        )
        : undefined;

    const order = isCurrentUser
        ? orderState.orders.find(
            (item) => item.id === request?.orderId
        )
        : undefined;

    const item = request
        ? order?.items[request.itemIndex]
        : undefined;


    if (
        !isCurrentUser ||
        requestState.loading ||
        orderState.loading
    ) {

        return (
            <div className="request-page inner">
                신청 정보를 불러오는 중입니다.
            </div>
        );

    }

    if (
        requestState.error ||
        orderState.error ||
        !request ||
        !order ||
        !item
    ) {

        return (
            <div className="request-page inner">

                <p role="alert">
                    {requestState.error ||
                        orderState.error ||
                        '신청 정보를 찾을 수 없습니다.'}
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

    const title =
        REQUEST_LABELS[request.requestType];

    const stages = [

        {
            label: '접수 완료',
            value: 'received',
        },

        {
            label: '수거 예정',
            value: 'pickup',
        },

        {
            label: '상품 확인',
            value: 'checking',
        },

        {
            label:
                request.requestType === 'return'
                    ? '환불 처리'
                    : '교환품 발송',

            value: 'completed',
        },

    ];

    return (
        <div className="request-page inner request-complete">

            <nav className="request-breadcrumb">

                <Link to={paths.home}>Home</Link>

                <span>/</span>

                <Link to={paths.my}>My page</Link>

                <span>/</span>

                <span>Request</span>

            </nav>


            <section className="request-section">

                <h1>신청이 접수됐어요</h1>

                <div className="request-complete-summary">

                    <div className="request-complete-header">

                        <h2>
                            주문번호 {order.id}
                        </h2>

                        <strong>
                            {REQUEST_STATUS_LABELS[
                                request.status
                            ]}
                        </strong>

                    </div>

                    <dl>

                        <div>

                            <dt>신청 상품</dt>

                            <dd>
                                {item.productName}
                                {' / '}
                                {item.optionLabel}
                                {' / '}
                                {request.quantity}개
                            </dd>

                        </div>

                        <div>

                            <dt>신청 유형</dt>

                            <dd>{title}</dd>

                        </div>

                        {request.exchangeOption && (

                            <div>

                                <dt>교환 옵션</dt>

                                <dd>
                                    {request.exchangeOption.optionLabel ||
                                        '기본 상품'}
                                </dd>

                            </div>

                        )}

                        {request.refundAmount !== null && (

                            <div>

                                <dt>환불 검토 금액</dt>

                                <dd>
                                    {formatCartPrice(
                                        request.refundAmount
                                    )}
                                </dd>

                            </div>

                        )}

                        <div>

                            <dt>신청 사유</dt>

                            <dd>{request.reason}</dd>

                        </div>

                    </dl>

                </div>

            </section>


            {/* 처리 진행 단계 */}
            <section className="request-section">

                <h2>{title} 진행 단계</h2>

                <div className="request-stages">

                    {stages.map((stage) => (

                        <div
                            className="request-stage"
                            key={stage.value}
                        >

                            <span>{stage.label}</span>

                            <strong>
                                {request.status === stage.value
                                    ? 1
                                    : 0}
                            </strong>

                        </div>

                    ))}

                </div>

            </section>


            {/* 하단 버튼 */}
            <div className="request-complete-actions">

                <Button
                    width={354}
                    onClick={() =>
                        navigate(orderPath(order.id))
                    }
                >
                    주문내역으로 돌아가기
                </Button>

                <Button
                    variant="outline"
                    width={354}
                    onClick={() =>
                        navigate(paths.shop)
                    }
                >
                    계속 쇼핑하기
                </Button>

            </div>

        </div>
    );
};
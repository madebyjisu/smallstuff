import { useNavigate } from 'react-router-dom';

import { Button } from '../../components/Button';
import { MemberProfile } from '../../components/MemberProfile';
import { OrderHistory } from '../../components/OrderHistory';

import { paths } from '../../router/paths';

import '../scss/MyPage.scss';

export const OrdersPage = () => {

    const navigate = useNavigate();

    return (
        <div className="mypage-main">

            {/* 회원 프로필 */}
            <section className="mypage-profile">

                <MemberProfile />

            </section>

            {/* 전체 주문내역 */}
            <OrderHistory recentOnly={false} />

            {/* 마이페이지 이동 */}
            <div className="order-history-back">

                <Button
                    variant="outline"
                    width={170}
                    onClick={() =>
                        navigate(paths.my)
                    }
                >
                    마이페이지
                </Button>

            </div>

        </div>
    );
};
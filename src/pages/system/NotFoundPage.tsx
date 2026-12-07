import { Link } from 'react-router-dom';
import { paths } from '../../router/paths';

export default function NotFoundPage() {

    return (
        <div className="system-page inner">

            <div className="system-content">

                {/* 오류 코드 */}
                <span className="system-code">
                    404
                </span>

                <h1>
                    페이지를 찾을 수 없습니다.
                </h1>

                <p>
                    요청하신 페이지가 존재하지 않거나
                    이동 또는 삭제되었을 수 있습니다.
                    <br />
                    입력하신 주소를 다시 확인해 주세요.
                </p>

                {/* 페이지 이동 */}
                <div className="system-actions">

                    <Link
                        to={paths.shop}
                        className="button button--outline"
                    >
                        상품 둘러보기
                    </Link>

                    <Link
                        to={paths.home}
                        className="button"
                    >
                        홈으로 이동
                    </Link>

                </div>

            </div>

        </div>
    );
}
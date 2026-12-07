// 공지사항 데이터 타입
export interface Notice {
    id: string;
    title: string;
    date: string;
    pinned?: boolean;
    sourceUrl: string;
    sections: {
        title?: string;
        lines: string[];
    }[];
}

const noticeUrl = 'https://smallstuff.kr/Notice';

export const notices: Notice[] = [
    {
        id: 'step-price',
        title: '📢2026 스텝 가격 인상 안내',
        date: '2026-04-15',
        pinned: true,
        sourceUrl: noticeUrl,
        sections: [],
    },
    {
        id: 'password',
        title: '비밀번호 재설정 안내',
        date: '2025-08-03',
        pinned: true,
        sourceUrl: `${noticeUrl}/?bmode=view&idx=167159963`,
        sections: [
            {
                lines: [
                    '온라인 스토어 리뉴얼에 따른 기존 회원의 비밀번호 재설정 안내입니다.',
                ],
            },
        ],
    },
    {
        id: 'anniversary',
        title: '9th anniversary Special Benefits',
        date: '2026-05-29',
        sourceUrl: noticeUrl,
        sections: [],
    },
    {
        id: 'global-shipping',
        title: 'Worldwide Shipping',
        date: '2025-10-01',
        sourceUrl: `${noticeUrl}/?bmode=view&idx=168036554`,
        sections: [
            {
                title: 'International Shipping',
                lines: [
                    '스몰스터프 공식몰에서 해외 배송을 이용할 수 있습니다.',
                    '배송 서비스: EMS',
                    '배송비는 배송 지역 및 부피 중량에 따라 달라집니다.',
                ],
            },
        ],
    },
    {
        id: 'renewal',
        title: '스몰스터프 공식 온라인 스토어 리뉴얼 오픈',
        date: '2025-08-06',
        sourceUrl: `${noticeUrl}/?bmode=view&idx=167205554`,
        sections: [
            {
                lines: [
                    '2025년 8월 온라인 스토어가 리뉴얼되었습니다.',
                    '회원 등급 및 기존 계정 이용 방식이 변경되었습니다.',
                    '당시 진행된 이벤트의 세부 내용은 공식 공지에서 확인하실 수 있습니다.',
                ],
            },
        ],
    },
    {
        id: 'membership',
        title: '회원 혜택 안내',
        date: '2025-08-03',
        sourceUrl: `${noticeUrl}/?bmode=view&idx=167163707`,
        sections: [
            {
                title: 'Smallstuff Membership',
                lines: [
                    '회원 등급에 따라 할인 및 적립 혜택이 제공됩니다.',
                ],
            },
            {
                title: 'White',
                lines: [
                    '신규 회원',
                    '2,000원 할인 쿠폰 / 1% 적립',
                ],
            },
            {
                title: 'Gray',
                lines: [
                    '최근 6개월 결제 금액 20만원 이상',
                    '5,000원 할인 쿠폰 / 2% 적립 / 2% 할인',
                ],
            },
            {
                title: 'Black',
                lines: [
                    '최근 6개월 결제 금액 50만원 이상',
                    '10,000원 쿠폰팩 / 5% 적립 / 5% 할인 / 무료 배송',
                ],
            },
        ],
    },
    {
        id: 'b2b',
        title: 'B2B몰 이용 가이드',
        date: '2025-08-03',
        sourceUrl: `${noticeUrl}/?bmode=view&idx=167163270`,
        sections: [
            {
                title: 'B2B 이용 절차',
                lines: [
                    'B2B몰 회원가입 후 사업자 승인을 신청해 주세요.',
                    '승인에 필요한 서류 및 매장 정보를 제출해야 합니다.',
                    '승인 이후 도매 상품을 구매할 수 있습니다.',
                ],
            },
        ],
    },
    {
        id: 'shipping',
        title: '배송 및 교환 · 반품 안내',
        date: '2025-08-03',
        sourceUrl: `${noticeUrl}/?bmode=view&idx=167160251`,
        sections: [
            {
                title: '배송비',
                lines: [
                    '기본 배송비: 4,000원',
                    '70,000원 이상 구매 시 무료 배송',
                ],
            },
            {
                title: '교환 및 반품',
                lines: [
                    '미사용 상품은 수령 후 7일 이내 접수해 주세요.',
                    '의류 및 일반 소품의 기본 교환·반품 배송비는 8,000원입니다.',
                    '상품 종류 및 개봉 여부에 따라 추가 비용이 발생할 수 있습니다.',
                ],
            },
            {
                title: '교환 및 반품 제한',
                lines: [
                    '사용 여부와 상품 상태에 따라 교환 및 반품이 제한될 수 있습니다.',
                    '세부 조건은 공식 배송 및 교환·반품 안내를 확인해 주세요.',
                ],
            },
        ],
    },
];
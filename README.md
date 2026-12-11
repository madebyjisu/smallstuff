# SMALLSTUFF | 반려동물 라이프스타일 쇼핑몰 리디자인

**좋은 점은 지키고, 고르는 과정은 보완하다.**

기존 브랜드의 이미지 중심 레이아웃과 미니멀한 디자인을 유지하면서, 반려견의 신체 치수를 기반으로 상품을 비교하고 탐색할 수 있도록 개선한 반응형 웹 프로젝트입니다. 상품 선택부터 주문, 선물하기, 구매 후 관리까지 연결되는 쇼핑 경험을 구현했습니다.

[**LIVE DEMO ↗**](https://smallstuff-five.vercel.app/) · [GITHUB ↗](https://github.com/madebyjisu/smallstuff)

![스몰스터프 메인 배너](./public/images/home/main-banner.png)

> 교육 및 포트폴리오 목적으로 제작한 비공식 리디자인 프로젝트입니다. 실제 결제, 배송, 환불, 알림 발송 및 회원탈퇴 처리는 진행되지 않습니다. 시연 시 실제 개인정보 대신 가상의 정보를 사용해 주세요.

## 01. PROJECT OVERVIEW | 프로젝트 개요

| 구분 | 내용 |
| --- | --- |
| 프로젝트 | SMALLSTUFF 웹사이트 리디자인 및 구현 |
| 제작 기간 | 2026.11.16 ~ 2026.12.11 (최종 피드백 반영 기준) |
| 프로젝트 유형 | 개인 프로젝트 · 기여도 100% |
| 담당 역할 | 기획, UI 디자인, 웹퍼블리싱, 프런트엔드 구현, Firebase 연동, 배포 |
| 반응형 기준 | Desktop 1280px 이상 / Tablet 768–1279px / Mobile 767px 이하 |

### 기획 배경 및 개선 방향

반려견 의류는 보호자가 신체 치수와 상품 실측을 직접 대조해야 하며, 계단은 반려견의 체형과 단 높이를 함께 고려해야 합니다. 상품 정보가 제공되더라도 우리 반려견에게 적합한 제품인지 판단하는 과정에는 어려움이 있습니다.

| 문제 정의 | 개선 방향 |
| --- | --- |
| 의류 사이즈 선택에 필요한 비교 근거 부족 | 반려견 치수와 상품 실측을 비교하고 적합한 사이즈 안내 |
| 계단 높이 및 규격 선택의 어려움 | 반려견 체형과 계단의 높이·규격을 비교할 수 있는 정보 제공 |
| 반복되는 주문 정보 입력 및 구매 후 관리 동선 | 기본 배송지 자동 입력, 상품별 교환·반품 신청, 주문상세 배송지 변경 |

보호자가 더 확신을 갖고 상품을 선택할 수 있도록 판단 근거를 제공하는 것을 목표로 하였습니다. 반품 감소 등 실제 서비스 성과를 측정한 프로젝트는 아닙니다.

## 02. TECH STACK | 기술 스택

![Figma](https://img.shields.io/badge/Figma-303030?style=flat-square&logo=figma&logoColor=white)
![React](https://img.shields.io/badge/React-E7E7E7?style=flat-square&logo=react&logoColor=303030)
![TypeScript](https://img.shields.io/badge/TypeScript-E7E7E7?style=flat-square&logo=typescript&logoColor=303030)
![SCSS](https://img.shields.io/badge/SCSS-E7E7E7?style=flat-square&logo=sass&logoColor=303030)
![Firebase](https://img.shields.io/badge/Firebase-303030?style=flat-square&logo=firebase&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-303030?style=flat-square&logo=vercel&logoColor=white)

| 구분 | 사용 기술 |
| --- | --- |
| Design | Figma |
| Frontend | React, TypeScript, Vite |
| Styling | SCSS, Pretendard |
| Routing | React Router DOM |
| State Management | Zustand |
| Authentication & Database | Firebase Authentication, Cloud Firestore |
| AI & App Protection | Firebase AI Logic (Gemini), Firebase App Check |
| UI Library | Swiper |
| Version Control & Deployment | Git, GitHub, Vercel |

## 03. KEY FEATURES | 주요 기능

### 01 — 반려견 맞춤 상품 탐색

- 마이페이지에서 반려견 이름 및 신체 치수 등록·수정
- 목둘레, 가슴둘레, 등길이와 의류 실측 데이터 비교 및 사이즈 추천
- 반려견 체형과 계단 단 높이 등 상품 규격을 활용한 비교 및 추천
- 상품별 치수 측정 안내 이미지와 실측표 제공
- 확인되지 않은 실측 데이터는 임의로 생성하지 않고 구분하여 처리

### 02 — 상품 탐색 및 주문

- 카테고리 탐색, 검색, 상품 상세 및 색상·사이즈별 옵션 선택
- 옵션별 가격, 추가 금액, 수량 및 품절 상태 반영
- 위시리스트 등록·해제와 선택·전체 삭제
- 장바구니 옵션·수량 변경, 선택 주문 및 수량 배지 표시
- 기본 주문자 정보 및 기본 배송지 저장, 일반 주문서 자동 입력
- 전화번호 숫자 11자리 제한 및 자동 하이픈 표시
- 쿠폰 및 적립금 적용, 가상 결제, 주문내역 연동

### 03 — 선물하기

보내는 사람이 수령인의 주소를 알고 있는 경우와 모르는 경우를 구분하여 두 가지 배송지 입력 방식을 구현했습니다.

```mermaid
flowchart TD
    A[상품 선택 및 선물 주문서] --> B{배송지 입력 방식}
    B -->|직접 입력| C[수령인 주소 입력 및 가상 결제]
    B -->|받는 분이 입력| D[수령인 정보 입력 및 가상 결제]
    D --> E[배송지 입력 링크 생성]
    E --> F[링크 직접 공유]
    F --> G[수령인 로그인 및 배송지 등록]
    G --> H[보낸 선물 상태 갱신 및 받은 선물 확인]
    C --> I[주문내역에서 보낸 선물 확인]
```

- 고유 공유 토큰을 이용한 배송지 입력 링크 생성
- 링크를 복사하여 직접 전달하는 방식 (자동 문자·카카오톡 발송 미구현)
- 수령인의 로그인 후 배송지 등록 및 Firestore 실시간 상태 반영
- 수령인이 직접 주소를 등록한 선물의 받은 선물 목록 연동
- 선물 수령인에게 제공하는 상품 요약에서 결제금액 제외
- 배송지 미등록 선물의 교환·반품 신청 제한

### 04 — 쿠폰 및 적립금

| 혜택 | 구현 내용 |
| --- | --- |
| 웰컴 쿠폰 | 신규 회원 2,000원 할인 쿠폰, 사용 후 사용완료 처리 |
| 선물 쿠폰 | 시연용 코드 `1234567` 입력 시 30,000원 할인 쿠폰 등록 (계정당 1회) |
| 쿠폰 잔액 | 선물 쿠폰 사용 후 남은 금액을 결제 완료 시 적립금으로 전환 |
| 구매 적립금 | 할인 및 적립금 사용 후 상품 결제금액의 1% 적립 (원 단위 버림) |

예를 들어 20,000원 상품에 선물 쿠폰을 적용하면 상품금액 20,000원이 할인되고, 결제 완료 후 잔액 10,000원이 적립금으로 지급됩니다. 배송비는 기존 배송비 정책에 따라 별도 계산됩니다. 쿠폰의 중복 등록 및 사용을 제한하며, 잔액 적립은 적립금 내역에서 별도로 확인할 수 있습니다.

### 05 — 주문 및 마이페이지 관리

- 전체 주문, 보낸 선물, 받은 선물 구분 및 배송 상태 확인
- 주문내역에서 상품별 교환·반품 신청 및 신청 상태 조회
- 주문상세에서 수령인·배송지 정보 확인 및 변경
- 배송지 변경 가능 조건 검증 (결제완료, 기존 교환·반품 신청 없음 등)
- 구매평 작성·수정·삭제, 배송지 목록 관리
- 1:1 문의, 재입고 알림 신청, 회원탈퇴 신청 및 취소

배송지 변경은 일반 주문 또는 보내는 사람이 주소를 직접 입력한 선물 주문 중 조건을 충족하는 경우에만 가능합니다. 현재 보안 규칙의 문서 조회 한도를 고려해 상품 종류가 10개 이하인 주문으로 제한합니다.

### 06 — AI 쇼핑 도우미

- Firebase AI Logic을 이용한 Gemini 기반 상품 안내
- 현재 상품 및 관련 상품 데이터에 기반한 답변과 추천 카드 연결
- 추천 후보에서 판매 중이 아닌 상품 및 품절 옵션 제외
- 실제 상품 ID와 옵션 ID 검증 후 상세 페이지 연결
- 개인정보 입력 주의 및 AI 답변 참고 안내

## 04. DEVELOPMENT | 구현 포인트

### 공통 디자인 시스템 및 컴포넌트

SCSS 변수와 Mixin을 활용해 컬러, 타이포그래피, 여백, 입력창 및 버튼 규격을 관리했습니다. `Button`, `Input`, `Select`, `Radio`, `Checkbox`, `Modal`, `ProductCard` 등의 공통 컴포넌트를 재사용하여 화면별 스타일의 일관성을 유지했습니다. 전화번호 표시 형식과 배송지 입력 UI도 공통 로직 및 컴포넌트로 분리했습니다.

### 반응형 웹퍼블리싱

PC에서는 브랜드의 기존 레이아웃과 마이페이지 사이드바를 유지했습니다. 태블릿·모바일에서는 주요 마이페이지 메뉴를 아이콘형으로 구성하고, 상품 카드·장바구니·주문서·주문내역의 레이아웃을 화면 너비에 맞게 조정했습니다. 메인 배너는 Swiper를 활용하여 이미지 중심의 탐색 흐름을 구현했습니다.

### 상태 관리 및 데이터 일관성

Zustand와 Firebase를 활용해 회원별 반려견 정보, 위시리스트, 장바구니, 주문 및 혜택 데이터를 연결했습니다. Firestore 실시간 구독으로 변경된 상태를 화면에 반영하고, 구독 해제와 현재 사용자 확인을 통해 계정 변경 시 상태가 혼용되지 않도록 처리했습니다.

가상 주문 생성과 장바구니 정리, 쿠폰 사용, 구매 적립금 및 쿠폰 잔액 지급은 Firestore 트랜잭션으로 함께 처리합니다. 배송지 변경 시 주문 상태와 신청 내역을 다시 확인하고, 고유 ID 및 실행 잠금을 통해 중복 요청을 제한합니다.

### 성능 및 접근성 고려

- `lazy`와 `Suspense`를 활용한 페이지별 코드 분할
- AI 상담 모듈의 동적 로딩
- 네이티브 `dialog` 모달, 키보드 포커스 표시, 메뉴의 `aria-expanded`
- 모션 감소 설정 대응 및 반응형 레이아웃
- 사용하지 않는 설치용 파일과 중복 SCSS 정리

전체 접근성 인증, 성능 벤치마크 및 종합 자동화 테스트를 완료한 것은 아닙니다.

## 05. DEMO GUIDE | 주요 기능 시연 순서

1. 회원가입 또는 테스트 계정 로그인 후 반려견 정보를 등록합니다.
2. 맞춤 상품 찾기 또는 상품 상세에서 의류 실측과 반려견 치수를 비교합니다.
3. 마이페이지 **정보 수정**에서 기본 주문자 정보와 배송지를 저장합니다.
4. 마이페이지 **쿠폰함**에서 `1234567`을 등록하고, 상품을 주문하여 기본 배송지 자동 입력과 쿠폰 적용을 확인합니다.
5. 30,000원 미만 상품을 가상 결제한 경우 쿠폰 잔액 적립 내역을 확인합니다.
6. 별도 주문에서 주문내역의 상품별 교환·반품 신청 및 주문상세 배송지 변경을 확인합니다. 신청 이후에는 배송지 변경이 제한됩니다.
7. 선물 주문을 생성한 후 배송지 입력 링크를 다른 테스트 계정에서 열어 주소를 등록하고, 보낸 선물과 받은 선물의 상태를 확인합니다.

## 06. PROJECT STRUCTURE | 폴더 구조

```text
src/
├── components/       # 공통 UI 및 기능 컴포넌트
│   └── scss/         # 컴포넌트 스타일
├── constants/        # 공통 상수
├── data/             # 상품·카테고리·예시 구매평 데이터
├── firebase/         # Firebase 설정 및 AI 상담
├── layouts/          # 공통 레이아웃
├── pages/            # 페이지별 화면 및 스타일
├── router/           # 라우팅 및 접근 제한
├── store/            # 상태 관리 및 Firestore 연동
├── styles/           # SCSS 디자인 시스템
├── types/            # TypeScript 데이터 타입
└── utils/            # 상품 비교·가격·혜택 계산 및 공통 처리
```

## 07. GETTING STARTED | 실행 방법

```bash
git clone https://github.com/madebyjisu/smallstuff.git
cd smallstuff
npm ci
npm run dev
```

프로젝트 루트에 `.env.local` 파일을 생성한 후 본인의 Firebase 웹 앱 설정값을 입력합니다.

```dotenv
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_RECAPTCHA_SITE_KEY=
```

Firebase Authentication (이메일/비밀번호 및 Google 로그인), Cloud Firestore 보안 규칙과 필요한 인덱스, App Check (reCAPTCHA Enterprise), Firebase AI Logic 설정이 필요합니다. 현재 최종 Firestore 규칙은 Firebase Console에서 별도로 관리하므로 로컬 실행 환경에도 최신 규칙을 적용해야 합니다. `.env.local`은 커밋하지 않으며, `VITE_` 환경변수는 클라이언트에 포함되므로 서버 비밀값을 저장하지 않습니다.

```bash
npm run build   # TypeScript 검사 및 프로덕션 빌드
npm run lint    # ESLint 코드 검사
npm run preview # 빌드 결과 로컬 확인
```

## 08. RETROSPECTIVE | 프로젝트 회고 및 향후 개선

기존 브랜드의 디자인을 유지하면서 실제 사용자 흐름에 필요한 기능을 추가하는 과정에서, 화면 구현뿐 아니라 상태 변경과 데이터 저장 구조까지 함께 고려하는 경험을 쌓았습니다. 최종 피드백을 반영하여 기본 배송지 자동 입력, 주문내역 중심의 신청 동선, 공통 전화번호 입력 처리 등 반복적인 이용 과정의 편의성을 개선했습니다.

### 구현 범위 및 향후 개선 과제

- 실제 결제·배송·환불·알림 발송 및 계정 삭제는 구현 범위에 포함하지 않았습니다.
- 실제 환불에 따른 쿠폰 잔액 적립금 회수 및 정산 기능은 구현하지 않았습니다.
- 예시 구매평은 화면 시연용 가상 데이터로 회원 구매평과 구분합니다.
- 맞춤 추천 및 AI 응답은 참고용이며 제품의 안전성과 적합성을 보장하지 않습니다.
- 향후 상품 이미지 및 번들 경량화, Firestore 구독 최적화, 보안 규칙 검증과 자동화 테스트를 보완할 수 있습니다.

브랜드 로고, 상품 이미지 및 상품 정보의 권리는 각 권리자에게 있으며, 공개 포트폴리오에서의 사용 권한은 별도로 확인해야 합니다.

---

**강지수 | Web Publisher · Frontend Development**

[GitHub — madebyjisu](https://github.com/madebyjisu)

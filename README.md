# SMALLSTUFF — 반려동물 라이프스타일 쇼핑몰 리디자인

기존 브랜드의 이미지 중심 레이아웃과 미니멀한 디자인을 유지하면서, 반려견의 신체 치수에 맞는 상품 탐색부터 주문 및 구매 후 관리까지 연결한 반응형 웹 프로젝트입니다.

**[배포 사이트](https://smallstuff-five.vercel.app/)** · **[GitHub](https://github.com/madebyjisu/smallstuff)**

> 교육 및 포트폴리오 목적으로 제작한 비공식 리디자인 프로젝트입니다. 실제 결제, 배송, 환불, 회원탈퇴 처리는 진행되지 않습니다. 테스트 시 실제 개인정보 대신 가상의 정보를 사용해 주세요.

## 01. 프로젝트 개요

| 항목 | 내용 |
| --- | --- |
| 프로젝트 | SMALLSTUFF 웹사이트 리디자인 및 구현 |
| 기간 | 2026.11.16 ~ 2026.12.08 (구현 및 배포 기준) |
| 구성 | 개인 프로젝트 |
| 담당 | 기획, UI 디자인, 웹퍼블리싱, 프런트엔드 구현, Firebase 연동, 배포 |
| 반응형 | Desktop ≥ 1280px / Tablet 768–1279px / Mobile ≤ 767px |

### 기획 배경

반려견 의류는 보호자가 직접 신체 치수와 상품 실측을 비교해야 하고, 계단 역시 반려견의 체형과 단 높이를 함께 고려해야 합니다. 기존 쇼핑 과정에서 상품의 적합성을 판단하기 어려운 부분을 발견하여, 보호자가 비교 근거를 확인하고 상품을 선택할 수 있도록 개선했습니다.

기존 브랜드의 시각적 정체성은 유지하고, 상품 선택 과정과 구매 후 관리 기능을 보완하는 데 중점을 두었습니다.

## 02. 기술 스택

| 구분 | 기술 |
| --- | --- |
| Design | Figma |
| Frontend | React, TypeScript, Vite |
| Styling | SCSS (변수, Mixin, 공통 컴포넌트), Pretendard |
| Routing | React Router DOM |
| State Management | Zustand |
| Data & Auth | Firebase Authentication, Cloud Firestore, Firebase App Check |
| AI | Firebase AI Logic, Gemini |
| UI Library | Swiper |
| Version Control & Deployment | Git, GitHub, Vercel |

## 03. 주요 기능

### 반려견 맞춤 상품 탐색

- 반려견 이름 및 신체 치수 등록·수정
- 의류의 목둘레, 가슴둘레, 등길이와 상품 실측 비교 및 사이즈 추천
- 반려견 체형과 계단 단 높이 등을 기준으로 상품 추천 및 비교
- 마이페이지에 등록한 반려견 정보를 상품 탐색에 활용
- 확인되지 않은 상품 치수는 임의로 생성하지 않고 데이터에서 구분

### 상품 탐색 및 구매 흐름

- 상품 카테고리, 검색, 색상·사이즈·옵션별 상품 정보 표시
- 상품 옵션 및 수량에 따른 가격 계산과 품절 상태 처리
- 위시리스트 등록·해제, 선택 및 전체 삭제
- 장바구니 상품 추가·옵션 변경·수량 변경·선택 주문
- 쿠폰 등록 및 사용, 적립금 사용과 적립 계산
- 가상 결제 및 주문 완료, 주문내역 연동

### 선물하기 및 구매 후 관리

- 배송지 직접 입력 또는 수령인 배송지 입력 방식 선택
- 선물 공유 링크를 통한 배송지 등록과 받은 선물 확인
- Firestore 실시간 조회를 통한 배송지 등록 상태 및 주문 상태 집계
- 주문 상세, 교환·반품 신청 및 환불 검토 금액 계산
- 구매평 작성·수정·삭제, 배송지 관리, 1:1 문의 접수, 재입고 알림 신청
- 회원탈퇴 신청 및 취소 (실제 계정 삭제 미구현)

### AI 쇼핑 도우미

- 현재 상품 및 상품 데이터에 기반한 상품 안내와 추천 카드 연결
- 최근 상담 메시지와 관련 상품 정보만 전달하여 요청 범위 제한
- Firebase AI Logic을 통한 Gemini 응답 생성
- 실제 데이터에 존재하는 상품 ID와 옵션 ID를 검증하여 상품 연결
- 개인정보 입력 주의 및 AI 답변 참고 안내

## 04. 구현 및 웹퍼블리싱 포인트

### 공통 디자인 시스템

SCSS 변수와 Mixin으로 색상, 타이포그래피, 입력창 및 버튼 규격, 반응형 기준을 관리했습니다. `Button`, `Input`, `Select`, `Checkbox`, `Radio`, `Modal`, `ProductCard`, `BackLink` 등의 공통 컴포넌트를 재사용하여 페이지별 스타일의 일관성을 유지했습니다.

### 반응형 UI 설계

PC에서는 기존 쇼핑몰과 유사한 사이드바와 다열 상품 레이아웃을 유지했습니다. 태블릿 및 모바일에서는 마이페이지 주요 메뉴를 아이콘형 메뉴로 구성하고 나머지 메뉴를 접을 수 있도록 개선했습니다. 상품 카드, 장바구니, 결제 화면과 모달의 레이아웃도 화면 너비에 맞게 조정했습니다.

### 상태 관리와 데이터 연동

Zustand로 회원별 장바구니, 위시리스트, 반려견 정보, 주문내역 및 혜택 상태를 관리했습니다. Firebase Authentication을 통해 로그인 상태를 확인하고, Firestore 실시간 구독을 이용해 데이터 변경을 화면에 반영했습니다. 구독 해제와 현재 사용자 확인을 통해 회원 변경 시 상태가 혼용되지 않도록 처리했습니다.

### 주문 및 데이터 일관성

Firestore 트랜잭션을 이용해 가상 주문 생성, 장바구니 정리, 쿠폰 사용 및 적립금 변경을 함께 처리했습니다. 주문 및 신청 데이터는 저장 전에 수량·옵션·금액을 검증하며, 고유 ID와 실행 잠금으로 중복 요청을 방지하도록 구성했습니다.

### 성능 및 접근성

React의 `lazy`와 `Suspense`로 페이지별 코드 분할을 적용하고, AI 상담 모듈은 질문 전송 시 동적으로 불러오도록 구성했습니다. 모달의 네이티브 `dialog`, 키보드 포커스 표시, 메뉴의 `aria-expanded`, 모션 감소 설정 등 기본 접근성도 고려했습니다. 전체 접근성 인증이나 성능 벤치마크를 완료한 것은 아닙니다.

## 05. 프로젝트 구조

```text
src/
├── components/       # 공통 UI 및 기능 컴포넌트
│   └── scss/         # 컴포넌트별 스타일
├── constants/        # 아이콘 경로 등 공통 상수
├── data/             # 상품·카테고리·예시 구매평 데이터
├── firebase/         # Firebase 설정 및 AI 상담
├── layouts/          # 공통 레이아웃
├── pages/            # 페이지별 화면 및 스타일
├── router/           # 페이지 경로 및 접근 제한
├── store/            # Zustand 상태 및 데이터 연동
├── styles/           # 공통 디자인 시스템
├── types/            # TypeScript 데이터 타입
└── utils/            # 상품 비교 및 가격 계산 등 공통 로직
```

## 06. 실행 방법

```bash
npm ci
npm run dev
```

```bash
npm run build
npm run lint
```

Firebase 프로젝트 및 활성화된 서비스가 필요합니다. 프로젝트 루트에 `.env.local`을 생성하여 본인의 Firebase 웹 앱 설정을 입력합니다.

```dotenv
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_RECAPTCHA_SITE_KEY=
```

Firebase Authentication의 이메일/비밀번호 및 Google 로그인, Cloud Firestore의 보안 규칙·필요 인덱스, App Check와 Firebase AI Logic을 별도로 설정해야 모든 기능을 실행할 수 있습니다. `.env.local`은 Git에 커밋하지 않습니다. Vite의 `VITE_` 환경변수는 클라이언트에 포함되므로 서버 비밀값을 저장하지 않습니다.

## 07. 프로젝트 범위 및 개선 방향

- 실제 결제·배송·환불·재입고 알림 발송은 구현 범위에 포함하지 않았습니다.
- 예시 구매평은 화면 시연용 가상 데이터로 사이트 회원 구매평과 구분하여 표시합니다.
- 맞춤 상품 추천 및 AI 안내는 참고용이며 제품의 안전성이나 적합성을 보장하지 않습니다.
- 상품 데이터와 초기 JavaScript 번들 경량화, 페이지별 Firestore 구독 최적화, 자동화 테스트 및 보안 규칙 검증을 향후 개선 과제로 남겼습니다.
- 브랜드 로고, 상품 사진 및 상품 정보의 권리는 각 권리자에게 있습니다. 공개 포트폴리오에서의 사용 권한은 별도로 확인해야 합니다.

## 08. 제작자

**강지수 · Web Publisher / Frontend Portfolio**

[GitHub — madebyjisu](https://github.com/madebyjisu)

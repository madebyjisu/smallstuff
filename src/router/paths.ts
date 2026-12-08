export const paths = {
  home: '/',
  about: '/about',
  shop: '/shop',
  category: '/shop/:categoryId',
  product: '/product/:productId',
  lookbook: '/lookbook',
  lookbookDetail: '/lookbook/:lookbookId',
  board: '/board',
  search: '/search',
  fit: '/fit',
  login: '/login',
  signup: '/signup',
  findAccount: '/account/find',
  cart: '/cart',
  checkout: '/checkout',
  orderComplete: '/order/complete',
  giftReceive: '/gift/receive',
  wishlist: '/wishlist',
  my: '/my',
  pets: '/my/pets',
  myWishlist: '/my/wishlist',
  addresses: '/my/addresses',
  profile: '/my/profile',
  orders: '/my/orders',
  order: '/my/orders/:orderId',
  requests: '/my/requests',
  requestApplication: '/my/orders/:orderId/:requestType/apply',
  requestComplete: '/my/requests/:requestId/complete',
  inquiries: '/my/inquiries',
  reviews: '/my/reviews',
  restock: '/my/restock',
  withdrawal: '/my/withdrawal',
  coupons: '/my/coupons',
  points: '/my/points',
} as const;

// 상품 상세 페이지 이동 경로
export const productPath = (productId: string) =>
  paths.product.replace(
    ':productId',
    () => encodeURIComponent(productId)
  );

// 카테고리 페이지 이동 경로
export const categoryPath = (categoryId: string) =>
  paths.category.replace(
    ':categoryId',
    () => encodeURIComponent(categoryId)
  );

// 주문 상세 페이지 이동 경로
export const orderPath = (orderId: string) =>
  paths.order.replace(
    ':orderId',
    () => encodeURIComponent(orderId)
  );

// 상품별 교환 및 반품 신청 경로
export const requestApplicationPath = (
  orderId: string,
  requestType: 'exchange' | 'return',
  itemIndex: number
) =>

  paths.requestApplication

    .replace(
      ':orderId',
      () => encodeURIComponent(orderId)
    )

    .replace(
      ':requestType',
      () => requestType
    )

  + `?item=${itemIndex}`;


// 신청 완료 페이지 경로
export const requestCompletePath = (
  requestId: string
) =>

  paths.requestComplete.replace(
    ':requestId',
    () => encodeURIComponent(requestId)
  );

  // 룩북 상세 페이지 이동 경로
export const lookbookPath = (
    lookbookId: string
) =>

    paths.lookbookDetail.replace(
        ':lookbookId',
        () => encodeURIComponent(lookbookId)
    );
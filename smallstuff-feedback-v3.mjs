import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
const root=process.cwd(), check=process.argv.includes('--check'), changes=new Map();
const marker='SMALLSTUFF_FEEDBACK_V3_20261211';
function replace(s,a,b){if(s.split(a).length!==2)throw Error('Expected one anchor: '+a.slice(0,120));return s.replace(a,()=>b);}
function rx(s,re,b){if(!re.test(s))throw Error('Missing anchor: '+re);return s.replace(re,b);}
function edit(file,fn){const original=fs.readFileSync(path.join(root,file),'utf8');if(original.includes(marker)){console.log('SKIP:',file);return;}const normalized=original.replace(/\r\n/g,'\n');const next=fn(normalized);if(next===normalized)throw Error('No change: '+file);changes.set(file,{original,next:next+'\n// '+marker+'\n'});}
if(JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).name!=='smallstuff')throw Error('Run from smallstuff project root.');
for(const f of ['src/components/OrderHistory.tsx','src/pages/checkout/CheckoutPage.tsx','src/pages/mypage/CouponsPage.tsx'])if(!fs.readFileSync(path.join(root,f),'utf8').includes('SMALLSTUFF_FEEDBACK_V2_20261211'))throw Error('Apply feedback v2 first: '+f);
// Use one shared width for all three order card buttons on desktop/tablet.
edit('src/components/OrderHistory.tsx',s=>rx(s,/<Button\s+variant="outline"\s+width=\{141\}\s+onClick=\{\(\) =>\s*navigate\(orderPath\(order\.id\)\)\s*\}\s*>/,`<Button
                    width={180}
                    onClick={() => navigate(orderPath(order.id))}
                >`));
edit('src/components/scss/OrderHistory.scss',s=>s+`
@media (min-width: 768px) {
  .order-history {
    --history-action-width: 180px;
    .history-product:has(> .history-request-actions) {
      grid-template-columns: 100px minmax(0, 1fr) var(--history-action-width);
    }
    .history-request-actions { width: var(--history-action-width); justify-self: end; }
    .history-card-footer > .button { width: var(--history-action-width) !important; flex: 0 0 var(--history-action-width); }
  }
}
`);
// Match the security-rule limit and avoid a permission error for oversized orders.
edit('src/store/orderShippingService.ts',s=>replace(s,'        const requests = await Promise.all(order.items.map',`        if (order.items.length > 10) throw new Error('상품 종류가 10개를 초과하는 주문은 배송지를 직접 변경할 수 없습니다.');
        const requests = await Promise.all(order.items.map`));
edit('src/pages/orders/OrderDetailPage.tsx',s=>{
 s=replace(s,'allowed={requestsReady && orderRequests.length === 0 &&','allowed={requestsReady && order.items.length <= 10 && orderRequests.length === 0 &&');
 s=replace(s,'                    <OrderShippingEditor orderId=',`                    {order.items.length > 10 && (!isGift || order.gift?.deliveryMethod === 'direct') && <p role="status">상품 종류가 10개를 초과하는 주문은 배송지 변경이 제한됩니다.</p>}
                    <OrderShippingEditor orderId=`);
 return s;
});
// Keep the canonical event coupon ID for existing registrations and used records.
edit('src/utils/benefitUtils.ts',s=>{
 s=replace(s,'export const EVENT_COUPON_AMOUNT = 1000;','export const EVENT_COUPON_AMOUNT = 30000;');
 s=replace(s,"name: '선물 할인 쿠폰 (시연용)',\n        amount: EVENT_COUPON_AMOUNT,\n        description: '회원당 1회 사용 가능',","name: '선물 할인 쿠폰 (시연용)',\n        amount: EVENT_COUPON_AMOUNT,\n        description: '회원당 1회 사용 · 남은 금액은 결제 후 적립금으로 지급',");
 s=replace(s,'// 쿠폰 및 적립금 계산',`// 선물 쿠폰만 상품금액 미만 주문에도 사용 가능 (배송비 제외).
export const canUseCoupon = (coupon: { code: CouponCode; amount: number }, totalPrice: number) =>
    coupon.code === EVENT_COUPON_CODE ? totalPrice > 0 : totalPrice >= coupon.amount;

// 쿠폰 및 적립금 계산`);
 s=replace(s,'totalPrice >= coupon.amount\n    );','canUseCoupon(coupon, totalPrice)\n    );');
 s=replace(s,'    const couponDiscount =\n        selectedCoupon?.amount ?? 0;',`    const couponDiscount = selectedCoupon ? Math.min(totalPrice, selectedCoupon.amount) : 0;
    const couponRemainderPoints = selectedCoupon?.code === EVENT_COUPON_CODE
        ? selectedCoupon.amount - couponDiscount : 0;`);
 s=replace(s,'        couponDiscount,\n        maxUsablePoints,','        couponDiscount,\n        couponRemainderPoints,\n        maxUsablePoints,');return s;
});
edit('src/types/order.ts',s=>replace(s,'    earnedPoints: number;\n}', '    earnedPoints: number;\n    // 선물 쿠폰의 미사용 잔액 (기존 주문에는 없음)\n    couponRemainderPoints?: number;\n}'));
edit('src/store/orderStore.ts',s=>{
 s=replace(s,'                earnedPoints: calculation.earnedPoints,','                earnedPoints: calculation.earnedPoints,\n                couponRemainderPoints: calculation.couponRemainderPoints,');
 s=replace(s,'                calculation.earnedPoints,\n\n            // 신규 회원 쿠폰','                calculation.earnedPoints +\n                calculation.couponRemainderPoints,\n\n            // 신규 회원 쿠폰');return s;
});
edit('src/pages/checkout/CheckoutPage.tsx',s=>{
 s=replace(s,'calculateBenefits, DEFAULT_BENEFITS, getMemberCoupons,','calculateBenefits, DEFAULT_BENEFITS, getMemberCoupons, canUseCoupon, EVENT_COUPON_CODE,');
 s=replace(s,'(coupon) => totalPrice >= coupon.amount','(coupon) => canUseCoupon(coupon, totalPrice)');
 s=replace(s,'        couponDiscount,\n        maxUsablePoints,','        couponDiscount,\n        couponRemainderPoints,\n        maxUsablePoints,');
 s=replace(s,'totalPrice < coupon.amount;','!canUseCoupon(coupon, totalPrice);');
 s=replace(s,`                                                {formatCartPrice(coupon.amount)}
                                                {' '}이상 상품 구매 시`,`                                                {coupon.code === EVENT_COUPON_CODE
                                                    ? '남은 금액은 결제 후 적립금으로 지급'
                                                    : \`\${formatCartPrice(coupon.amount)} 이상 상품 구매 시\`}`);
 s=replace(s,'                                            ? formatCartPrice(earnedPoints)','                                            ? formatCartPrice(earnedPoints + couponRemainderPoints)');
 s=replace(s,'                                        {formatCartPrice(couponDiscount)} 할인 적용','                                        {formatCartPrice(couponDiscount)} 할인 적용'); // confirmed anchor
 s=replace(s,`                                        {formatCartPrice(couponDiscount)} 할인 적용
                                    </span>`,`                                        {formatCartPrice(couponDiscount)} 할인 적용
                                        {couponRemainderPoints > 0 && (
                                            <small className="coupon-remainder-notice">결제 후 잔액 {formatCartPrice(couponRemainderPoints)} 적립</small>
                                        )}
                                    </span>`);
 return s;
});
edit('src/pages/scss/CheckoutPage.scss',s=>s+'\n.coupon-remainder-notice { display: block; margin-top: 6px; color: #555; font-size: 13px; line-height: 1.5; overflow-wrap: anywhere; }\n');
edit('src/pages/mypage/CouponsPage.tsx',s=>{
 s=replace(s,'                    <p className="benefit-demo-code">시연용 쿠폰 코드: 1234567 (회원당 1회 등록)</p>\n\n','');
 s=replace(s,`                                            {formatCartPrice(coupon.amount)}
                                            {' '}이상 상품 구매 시`,`                                            {coupon.code === EVENT_COUPON_CODE
                                                ? '상품금액에 사용 · 잔액은 적립금으로 지급'
                                                : \`\${formatCartPrice(coupon.amount)} 이상 상품 구매 시\`}`);
 return s;
});
edit('src/pages/scss/BenefitsPage.scss',s=>replace(s,'.benefit-demo-code { font-size: 14px; color: #666; }\n',''));
edit('src/pages/mypage/PointsPage.tsx',s=>{
 s=replace(s,'sum + (order.benefits?.earnedPoints ?? 0),','sum + (order.benefits?.earnedPoints ?? 0) + (order.benefits?.couponRemainderPoints ?? 0),');
 s=replace(s,'        const used =\n            order.benefits.usedPoints;', '        const used =\n            order.benefits.usedPoints;\n        const remainder = order.benefits.couponRemainderPoints ?? 0;');
 s=replace(s,'            ...(used > 0 ? [{',`            ...(remainder > 0 ? [{
                id: \`\${order.id}-coupon-remainder\`,
                type: 'earn' as const,
                date,
                description: '선물 쿠폰 잔액 적립',
                amount: remainder,
            }] : []),

            ...(used > 0 ? [{`);
 return s;
});
// Check that the local copy of rules shipped with this patch exists, without publishing anything.
const rules=path.join(path.dirname(fileURLToPath(import.meta.url)),'firestore_rules_feedback_v3.txt');
if(!fs.existsSync(rules))console.warn('Rules file not next to script. Use the separate rules download.');
console.log(`${check?'CHECK':'APPLY'}: ${changes.size} files`); for(const f of changes.keys())console.log('  '+f);
if(check){console.log('No files changed. Anchor checks passed.');process.exit(0);}
if(!changes.size){console.log('Already applied.');process.exit(0);}
const backup=fs.mkdtempSync(path.join(os.tmpdir(),'smallstuff-feedback-v3-backup-'));
for(const [f,{original}] of changes){const p=path.join(backup,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,original);}
const written=[];try{for(const [f,{next}] of changes){fs.writeFileSync(path.join(root,f),next);written.push(f);}}catch(e){for(const f of written.reverse())fs.writeFileSync(path.join(root,f),changes.get(f).original);throw e;}
console.log('Applied. Backups:',backup);console.log('Next: publish matching Firestore rules, then npm run build && npm run lint.');

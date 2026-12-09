import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.cwd();
const pack = path.dirname(fileURLToPath(import.meta.url));
const tsxPath = path.join(root, 'src/components/ProductSizeInfo.tsx');
const scssPath = path.join(root, 'src/components/scss/ProductSizeInfo.scss');
const dataPath = path.join(root, 'src/data/products.json');
const typePath = path.join(root, 'src/types/product.ts');
const originals = new Map([tsxPath, scssPath, dataPath, typePath].map(f => [f, fs.readFileSync(f, 'utf8')]));
const norm = f => originals.get(f).replace(/\r\n/g, '\n');
const mapping = JSON.parse(fs.readFileSync(path.join(pack,'guide-map.json'),'utf8'));
function layoutPatch(tsx, scss) {
function replaceOnce(source, before, after, name) {
  const index = source.indexOf(before);
  if (index < 0 || source.indexOf(before, index + before.length) >= 0) {
    throw new Error('Could not uniquely match ' + name + '. No changes written.');
  }
  return source.slice(0, index) + after + source.slice(index + before.length);
}
const before = `            {/* 상품 실측표 */}
            <SectionTitle
                title={isClothing ? 'size' : 'size info'}
            />

            <div className="size-info-content">

                {/* 치수 측정 안내 */}
                <div className="measurement-guide">
                    <p>
                        {isClothing
                            ? '가슴둘레 / 등길이 / 목둘레'
                            : '한 단 높이 / 전체 높이 / 폭'}
                    </p>
                </div>

                {/* 실측표 영역 */}
                <div className="size-table-area">
                    <h3>상품 실측표</h3>`;
const after = `            <div className="size-info-content">
                {/* 두 제목과 두 콘텐츠 영역의 시작선을 맞춤 */}
                <div className="size-guide-title">
                    <SectionTitle title={isClothing ? 'size' : 'size info'} />
                </div>
                <h3 className="size-table-title">상품 실측표</h3>

                <MeasurementGuide
                    key={selectedVariant.id}
                    variant={selectedVariant}
                    isClothing={isClothing}
                />

                {/* 실측표 영역 */}
                <div className="size-table-area">`;
let newTsx = replaceOnce(tsx, before, after, 'size guide markup');
const component = `// 상품별로 이미 등록된 실측 출처 이미지를 표시합니다.
// 원본에 표와 그림이 함께 있는 경우 원본 전체가 표시됩니다.
const MeasurementGuide = ({ variant, isClothing }: {
    variant: ProductVariant;
    isClothing: boolean;
}) => {
    const [failed, setFailed] = useState(false);
    const source = variant.measurementSourceUrl;
    const image = variant.images.detail.find((item) => item.sourceUrl === source);
    const src = source ? (image?.localPath || image?.sourceUrl || source) : null;
    const alt = isClothing
        ? '의류 측정 안내: 목둘레, 가슴둘레, 등길이'
        : '계단 측정 안내: 한 단 높이, 전체 높이, 폭';

    return (
        <div className="measurement-guide">
            {src && !failed ? (
                <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
            ) : (
                <p>{alt}</p>
            )}
        </div>
    );
};

`;
newTsx = replaceOnce(newTsx, '// 상품 실측표 및 반려견 치수 비교\nconst ProductSizeContent', component + '// 상품 실측표 및 반려견 치수 비교\nconst ProductSizeContent', 'measurement component insertion');
let newScss = replaceOnce(scss, `        gap: 45px;\n\n        margin-top: 22px;\n        align-items: start;`, `        grid-template-areas:\n            'guide-title table-title'\n            'guide table';\n        column-gap: 45px;\n        row-gap: 22px;\n        align-items: start;`, 'desktop grid');
newScss = replaceOnce(newScss, `    // 치수 측정 안내 이미지 영역\n    .measurement-guide {`, `    .size-guide-title {\n        grid-area: guide-title;\n        align-self: center;\n        min-width: 0;\n    }\n\n    .size-table-title {\n        grid-area: table-title;\n        align-self: center;\n        @include ds.text-style(detail-title-semibold);\n        margin: 0;\n    }\n\n    // 치수 측정 안내 이미지 영역\n    .measurement-guide {\n        grid-area: guide;`, 'guide title');
newScss = replaceOnce(newScss, `        background-color: ds.$color-disabled-surface;\n        border: 1px solid ds.$color-field-border;\n\n        p {`, `        background-color: #fff;\n        border: 1px solid ds.$color-field-border;\n        overflow: hidden;\n\n        img {\n            display: block;\n            width: 100%;\n            height: 100%;\n            object-fit: contain;\n        }\n\n        p {\n            padding: 16px;\n            text-align: center;`, 'image styling');
newScss = replaceOnce(newScss, `    .size-table-area {\n        min-width: 0;\n        padding-top: 28px;\n\n        h3 {\n            @include ds.text-style(detail-title-semibold);\n            margin-bottom: 27px;\n        }\n    }`, `    .size-table-area {\n        grid-area: table;\n        min-width: 0;\n    }`, 'table padding');
newScss = replaceOnce(newScss, `            gap: 24px;\n\n            margin-top: 20px;`, `            column-gap: 24px;\n            row-gap: 20px;`, 'tablet gap');
newScss = replaceOnce(newScss, `        .size-table-area {\n            padding-top: 0;\n\n            h3 {\n                margin-bottom: 20px;\n            }\n        }`, `        .size-table-title {\n            margin: 0;\n        }`, 'tablet title');
newScss = replaceOnce(newScss, `            grid-template-columns: 1fr;\n\n            gap: 24px;\n\n            margin-top: 16px;`, `            grid-template-columns: 1fr;\n            grid-template-areas:\n                'guide-title'\n                'guide'\n                'table-title'\n                'table';\n            gap: 16px;`, 'mobile grid');
newScss = replaceOnce(newScss, `        .size-table-area {\n\n            h3 {\n                @include ds.text-style(info-semibold);\n\n                margin-bottom: 16px;\n            }\n        }`, `        .size-table-title {\n            @include ds.text-style(info-semibold);\n            margin: 0;\n        }`, 'mobile title');
newScss = replaceOnce(newScss, `        .size-info-content {\n            grid-template-columns: 1fr;\n        }`, `        .size-info-content {\n            grid-template-columns: 1fr;\n            grid-template-areas:\n                'guide-title'\n                'guide'\n                'table-title'\n                'table';\n        }`, 'small tablet grid');


return [newTsx, newScss];

}
let tsx = norm(tsxPath), scss = norm(scssPath), types = norm(typePath);
if (!tsx.includes('className="size-guide-title"')) {
    [tsx, scss] = layoutPatch(tsx, scss);
}
if (!scss.includes("'guide-title table-title'") || !tsx.includes('const MeasurementGuide =')) {
    throw new Error('Layout patch is incomplete. No changes written.');
}
const oldSrc = `    const source = variant.measurementSourceUrl;
    const image = variant.images.detail.find((item) => item.sourceUrl === source);
    const src = source ? (image?.localPath || image?.sourceUrl || source) : null;`;
const newSrc = `    const src = variant.measurementGuideImage || null;`;
if (tsx.includes(oldSrc)) {
    tsx = tsx.replace(oldSrc, newSrc);
} else if (!tsx.includes(newSrc)) {
    throw new Error('MeasurementGuide source code has changed. No changes written.');
}
tsx = tsx.replace('// 상품별로 이미 등록된 실측 출처 이미지를 표시합니다.\n// 원본에 표와 그림이 함께 있는 경우 원본 전체가 표시됩니다.',
    '// 상품별로 크롭한 측정 안내 이미지를 표시합니다.');
if (!types.includes('measurementGuideImage?:')) {
    const needle = '  measurementSourceUrl: string | null';
    if (!types.includes(needle)) throw new Error('ProductVariant type has changed.');
    types = types.replace(needle, needle + '\n  measurementGuideImage?: string | null');
}
const data = JSON.parse(originals.get(dataPath));
const products = Array.isArray(data) ? data : data.products;
if (!Array.isArray(products)) throw new Error('Unexpected product data.');
let count = 0;
const used = new Set();
for (const p of products) {
    if (!['clothing', 'stairs'].includes(p.type)) continue;
    for (const v of p.variants) {
        const entry = mapping[v.id];
        if (!entry || entry.productId !== p.id) {
            throw new Error(`Unmatched product option: ${p.name} / ${v.id}. No changes written.`);
        }
        const local = path.join(pack, entry.path.replace('/images/',''));
        if (!fs.existsSync(local)) throw new Error(`Missing asset: ${local}`);
        v.measurementGuideImage = entry.path;
        used.add(v.id);
        count++;
    }
}
if (used.size !== Object.keys(mapping).length || count !== used.size) {
    throw new Error('Product data differs from the uploaded manifest. No changes written.');
}
const assets = [...new Set(Object.values(mapping).map(x => x.path))];
for (const asset of assets) {
    const src = path.join(pack, asset.replace('/images/',''));
    const dest = path.join(root, 'public', asset.replace(/^\//,''));
    if (fs.existsSync(dest) && !fs.readFileSync(dest).equals(fs.readFileSync(src))) {
        throw new Error(`Conflicting asset: ${dest}. No changes written.`);
    }
}
const backup = fs.mkdtempSync(path.join((await import('node:os')).tmpdir(), 'smallstuff-guide-backup-'));
for (const [file, original] of originals) {
    const dest = path.join(backup, path.relative(root,file));
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest, original);
}
for (const asset of assets) {
    const src = path.join(pack, asset.replace('/images/',''));
    const dest = path.join(root, 'public', asset.replace(/^\//,''));
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.copyFileSync(src,dest);
}
const indent = originals.get(dataPath).match(/\n([ \t]+)\S/)?.[1] || '  ';
for (const [file, updated] of [[tsxPath,tsx],[scssPath,scss],[typePath,types],[dataPath,JSON.stringify(data,null,indent)+'\n']]) {
    fs.writeFileSync(file, originals.get(file).includes('\r\n') ? updated.replace(/\n/g,'\r\n') : updated);
}
console.log(`OK: ${count} variants, ${assets.length} guide images.`);
console.log(`Backup: ${backup}`);
console.log('Next: npm run build, then npm run dev.');

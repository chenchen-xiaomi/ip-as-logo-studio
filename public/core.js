export const BACKGROUNDS = [
  { id: 'mist', name: '雾蓝', hex: '#bfd0d2', ink: '#34474a' },
  { id: 'cream', name: '奶油白', hex: '#e7ddc9', ink: '#524a3d' },
  { id: 'sage', name: '鼠尾草', hex: '#b9c9b3', ink: '#3d4c3c' },
  { id: 'lilac', name: '淡藤紫', hex: '#cbc3d2', ink: '#51485b' },
  { id: 'peach', name: '杏子粉', hex: '#dfb4a1', ink: '#63483e' },
  { id: 'butter', name: '浅麦黄', hex: '#d9ce9c', ink: '#524c31' },
  { id: 'teal', name: '海盐绿', hex: '#9fc2b6', ink: '#324d46' }
];

const ANIMAL_SETS = [
  [
    { subject: '小熊', promise: '稳稳陪伴每一步', silhouette: '圆润的大脑袋与短短的圆耳朵，像一团可靠的软糯陪伴', colors: ['#f2d5a1', '#a66d49'] },
    { subject: '海獭', promise: '把复杂事情变得轻松', silhouette: '宽脸颊与贴着身侧的小爪子，松弛又聪明', colors: ['#e8c5a6', '#60877f'] },
    { subject: '小狗', promise: '热情回应每个新点子', silhouette: '一对饱满垂耳和亲切的短口鼻，友好而有行动力', colors: ['#f4d393', '#b97952'] }
  ],
  [
    { subject: '小狐狸', promise: '让信息变清晰', silhouette: '饱满的圆脸和宽大的钝圆耳朵，灵巧但不尖锐', colors: ['#e89768', '#f1dcbd'] },
    { subject: '小企鹅', promise: '让流程简单可靠', silhouette: '紧凑的梨形身体和宽阔的浅色脸颊，稳重又亲和', colors: ['#596b7c', '#f0e8d7'] },
    { subject: '小海豹', promise: '带来安静的安心感', silhouette: '一整块柔软水滴形身体和短圆鳍，平静又可爱', colors: ['#c7d8d9', '#668790'] }
  ],
  [
    { subject: '小兔子', promise: '让每天多一点好奇', silhouette: '两只短而宽的圆耳朵配上蓬松脸颊，轻快不脆弱', colors: ['#eee3d7', '#b98e8b'] },
    { subject: '小水豚', promise: '让协作节奏更从容', silhouette: '宽宽的方圆鼻口与低重心轮廓，淡定又可信', colors: ['#c9946e', '#526d64'] },
    { subject: '小猫', promise: '用聪明好奇打开新可能', silhouette: '软圆脸与钝圆短耳，专注但没有锋利的尖角', colors: ['#e5d6bd', '#727f91'] }
  ]
];

const TREATMENTS = [
  { title: '软团子', personality: '温柔、让人安心', modifier: '把头脸融合成一个低重心的连续圆润轮廓，表情安静友好' },
  { title: '招牌脸颊', personality: '亲切、记忆点鲜明', modifier: '放大宽阔的脸颊与关键特征，保留更紧凑有辨识度的外轮廓' },
  { title: '侧探伙伴', personality: '好奇、灵动有陪伴感', modifier: '让角色从左下方轻轻探出，身体与脸连成简单饱满的形状' }
];

function selectAnimals(context = '') {
  const text = context.toLowerCase();
  if (/医疗|健康|护理|心理|保险|安全|health|care|medical|wellness/.test(text)) return ANIMAL_SETS[0];
  if (/知识|学习|教育|数据|效率|协作|工具|开发|ai|智能|科研|learn|education|data|productivity|team/.test(text)) return ANIMAL_SETS[1];
  return ANIMAL_SETS[2];
}

export function buildDirections({ productName, productDesc, audience, personality = '温暖亲和', subject = '', backgroundId = 'mist' }) {
  const context = [productName, productDesc, audience, personality].filter(Boolean).join('，').slice(0, 500);
  const background = BACKGROUNDS.find((item) => item.id === backgroundId) || BACKGROUNDS[0];
  const selected = subject.trim()
    ? [
        { subject: subject.trim(), promise: '把产品承诺变成亲切的陪伴', silhouette: '用一个柔软的大轮廓和一个清晰的识别特征表现角色', colors: ['#f1d4a2', '#657d77'] },
        { subject: subject.trim(), promise: '让品牌印象更容易记住', silhouette: '把脸颊和核心特征放大，形成紧凑、醒目的轮廓', colors: ['#e7c3b0', '#687c91'] },
        { subject: subject.trim(), promise: '让角色更有探索感', silhouette: '以更灵动的侧探姿态保留完整、钝圆的关键特征', colors: ['#d6c9e5', '#ba805e'] }
      ]
    : selectAnimals(context);

  return selected.map((animal, index) => ({
    id: String.fromCharCode(65 + index),
    subject: animal.subject,
    title: TREATMENTS[index].title,
    promise: animal.promise,
    silhouette: `${animal.silhouette}；${TREATMENTS[index].modifier}`,
    personality: TREATMENTS[index].personality,
    colors: animal.colors,
    background,
    rationale: `${animal.subject}用${animal.promise}回应「${productName.trim() || '你的品牌'}」的气质，${TREATMENTS[index].personality}。`,
    context
  }));
}

export function assignCandidates(directions, total = 6) {
  const chosen = directions.filter((direction) => direction.selected !== false);
  if (!chosen.length) return [];
  const quotient = Math.floor(total / chosen.length);
  const remainder = total % chosen.length;
  const variants = ['更宽的脸颊与更低重心', '更紧凑的头身比例', '更轻柔的表情与更开阔留白', '更明显的左下探出裁切', '更大的主体轮廓与更少的内部形状', '更饱满的侧脸与平静表情'];
  const candidateCounts = chosen.map((_, index) => quotient + (index < remainder ? 1 : 0));
  const candidates = [];
  for (const [directionIndex, direction] of chosen.entries()) {
    const count = candidateCounts[directionIndex];
    for (let variantIndex = 0; variantIndex < count; variantIndex += 1) {
      const serial = candidates.length + 1;
      const treatmentIndex = Math.min(variants.length - 1, variantIndex + directionIndex);
      candidates.push({
        id: `${direction.id}${variantIndex + 1}`,
        direction,
        variant: variants[treatmentIndex],
        prompt: buildImagePrompt(direction, variantIndex, variants[treatmentIndex]),
        serial
      });
    }
  }
  return candidates;
}

export function buildImagePrompt(direction, variantIndex = 0, variant = 'slightly vary the expression and silhouette') {
  const productContext = direction.context ? `Brand context for visual inspiration only: ${direction.context}.` : '';
  return [
    'Create one complete full-bleed 1:1 square image.',
    `Background: fill the entire square with solid ${direction.background.name} (${direction.background.hex}). Keep this color uniform in every open area and corner.`,
    `Subject: one extremely simplified, cute, endearing ${direction.subject} character; design treatment: ${direction.title}. ${direction.silhouette}.`,
    productContext,
    `Character colors: use exactly two purposeful character color families, ${direction.colors[0]} and ${direction.colors[1]}, plus the background color. Organize them into no more than two broad internal color regions and reuse a character color for the simple face.`,
    `Variant ${variantIndex + 1}: ${variant}. Keep the same character direction while making this an independent, recognizable variation.`,
    'Composition: upright and emerging from the lower-left corner, visually dominant and filling about 85–95% of the square. Cropping at the bottom or left is welcome. Never center the character. Keep both paired identifying features visible.',
    'Shape and expression: one soft rounded continuous outer silhouette made from roughly 4–7 large basic shapes; thick rounded forms, compact proportions, soft cheeks, two simple eyes, and only a tiny mouth if needed. Keep the character readable at 32 × 32. Make it lovable, calm, and baby-like.',
    'Add an extremely subtle, almost imperceptible sense of depth with clean graphic surfaces. Keep the named background solid and uniform.',
    'Constraints: no text, watermark, borders, frames, cards, presentation masks, extra characters, scenery, thin fragile lines, sharp tips, unnecessary outlines, tiny details, decorative marks, photorealistic materials, dramatic bevels, glossy hotspots, deep shadows, or strong three-dimensional rendering.'
  ].filter(Boolean).join('\n');
}

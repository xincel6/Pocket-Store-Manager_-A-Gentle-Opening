/**
 * 参考图视觉语言 → CompositionPlan 的受控投影。
 *
 * 模型返回的 `requirement.visual` 是截图里的“配色/尺寸/疏密”摘要，不是任意 CSS。
 * 这里只做两件事：
 * - 把 7 个白名单颜色 token 覆盖到 Plan.themeTokens；
 * - 把 homeHero/productCard 尺寸档位覆盖到 Plan.presentationTokens。
 *
 * 不改变 Plan 的结构、页面、能力或候选 overlay；未知/非法值一律忽略，
 * 确保视觉增强不会绕过 Composer 的契约校验。
 */

const THEME_KEYS = Object.freeze([
  'pageBackground',
  'primaryColor',
  'accentColor',
  'textColor',
  'tabBarBackground',
  'tabBarColor',
  'tabBarSelectedColor',
]);

const SIZE_STEPS = Object.freeze(['sm', 'md', 'lg']);
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function normalizeTheme(theme) {
  const out = {};
  if (!isPlainObject(theme)) return out;
  for (const key of THEME_KEYS) {
    const value = theme[key];
    if (typeof value === 'string' && HEX_COLOR.test(value)) out[key] = value.toUpperCase();
  }
  return out;
}

function normalizeSizes(sizes) {
  const out = {};
  if (!isPlainObject(sizes)) return out;
  if (SIZE_STEPS.includes(sizes.homeHero)) out.homeHeroSize = sizes.homeHero;
  if (SIZE_STEPS.includes(sizes.productCard)) out.productCardSize = sizes.productCard;
  return out;
}

/**
 * 只读地投影 visual；不触碰传入对象。
 * @param {{theme?: object, sizes?: object, density?: string}} [visual]
 * @returns {{theme: object, presentationTokens: object, density: 'compact'|'comfortable'}}
 */
export function buildFrontendVisualPlanPatch(visual) {
  const source = isPlainObject(visual) ? visual : {};
  return {
    theme: normalizeTheme(source.theme),
    presentationTokens: normalizeSizes(source.sizes),
    density: source.density === 'compact' ? 'compact' : 'comfortable',
  };
}

/**
 * 在候选构建前把视觉摘要合并进 Plan；无有效字段时原样返回。
 * @param {object} plan
 * @param {object} [visual]
 * @returns {object}
 */
export function applyFrontendVisualToPlan(plan, visual) {
  if (!isPlainObject(plan)) return plan;
  const patch = buildFrontendVisualPlanPatch(visual);
  const hasTheme = Object.keys(patch.theme).length > 0;
  const hasSizes = Object.keys(patch.presentationTokens).length > 0;
  if (!hasTheme && !hasSizes) return plan;
  return {
    ...plan,
    themeTokens: hasTheme ? { ...(isPlainObject(plan.themeTokens) ? plan.themeTokens : {}), ...patch.theme } : plan.themeTokens,
    ...(hasSizes
      ? {
        presentationTokens: {
          ...(isPlainObject(plan.presentationTokens) ? plan.presentationTokens : {}),
          ...patch.presentationTokens,
        },
      }
      : {}),
  };
}

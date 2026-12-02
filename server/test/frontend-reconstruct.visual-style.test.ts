import { describe, expect, it } from 'vitest';
import { getFrontendKeyActions, loadFrontendFacts, projectFrontendCapabilities } from '../src/agent/frontend-reconstruct/capabilities';
import { loadFrontendPageFacts } from '../src/agent/frontend-reconstruct/page-facts';
import { FRONTEND_RECONSTRUCT_SYSTEM_PROMPT } from '../src/agent/frontend-reconstruct/prompt';
import { validateFrontendPackDraftForP1 } from '../src/agent/frontend-reconstruct/schema';

/**
 * 视觉表达字段必须保持“有界、可渲染、可校验”：
 * 新增 shadow/wrap/borderWidth 等档位只能出现在契约白名单里，
 * 任意 CSS 值必须继续整包拒绝。
 */

const FACTS = loadFrontendFacts();
const PAGE_FACTS = loadFrontendPageFacts();

function visualDraft(style: Record<string, unknown> = {}, textStyle: Record<string, unknown> = {}) {
  const dataPath = PAGE_FACTS.home.dataPaths[0];
  return {
    schemaVersion: 'frontend-pack-draft.v1',
    displayName: '视觉表达用例',
    pages: [{
      pageId: 'home',
      nodes: [{
        type: 'container',
        style: {
          direction: 'row',
          wrap: 'wrap',
          gap: 'md',
          padding: 'lg',
          radius: 'lg',
          shadow: 'card',
          borderWidth: 'hairline',
          alignSelf: 'center',
          overflow: 'hidden',
          backgroundColorToken: 'pageBackground',
          borderColorToken: 'textColor',
          ...style,
        },
        children: [
          { type: 'text', textToken: dataPath, style: { size: 'md', align: 'center', lineHeight: 'normal', letterSpacing: 'wide', ...textStyle } },
          ...getFrontendKeyActions(FACTS, 'home').map((action, index) => ({
            type: 'button',
            label: `操作${index + 1}`,
            action,
            style: { size: 'md', weight: 600, align: 'center' },
          })),
        ],
      }],
      styles: [],
      pageJson: {},
    }],
  };
}

describe('frontend-pack-draft.v1 视觉表达字段', () => {
  it('接受白名单内的视觉档位并保留为结构化字段', () => {
    const draft = validateFrontendPackDraftForP1(visualDraft(), FACTS, PAGE_FACTS);
    const container = draft.pages[0].nodes[0];
    expect(container).toMatchObject({
      type: 'container',
      style: {
        wrap: 'wrap',
        shadow: 'card',
        borderWidth: 'hairline',
        alignSelf: 'center',
        overflow: 'hidden',
      },
    });
    const text = (container as { children: Array<Record<string, unknown>> }).children[0];
    expect(text.style).toMatchObject({ align: 'center', lineHeight: 'normal', letterSpacing: 'wide' });
  });

  it('拒绝未知 style 键，模型不能夹带任意 CSS', () => {
    expect(() => validateFrontendPackDraftForP1(visualDraft({ boxShadow: '0 0 1px red' }), FACTS, PAGE_FACTS))
      .toThrow();
  });

  it('拒绝未知枚举值，视觉档位不是自由字符串', () => {
    expect(() => validateFrontendPackDraftForP1(visualDraft({ shadow: 'glow' }), FACTS, PAGE_FACTS))
      .toThrow();
    expect(() => validateFrontendPackDraftForP1(visualDraft({}, { lineHeight: '3' }), FACTS, PAGE_FACTS))
      .toThrow();
  });

  it('能力投影带 Base 页面蓝图，且蓝图引用不出事实集', () => {
    const projection = projectFrontendCapabilities(FACTS, PAGE_FACTS, ['home', 'menu']);
    const home = projection.pageBlueprints.home;
    const menu = projection.pageBlueprints.menu;
    expect(home.archetype).toContain('门店身份');
    expect(home.sections.some((section) => section.component === 'store-header')).toBe(true);
    expect(menu.sections.some((section) => section.component === 'cart-bar')).toBe(true);
    for (const [pageId, blueprint] of Object.entries(projection.pageBlueprints)) {
      for (const section of blueprint.sections) {
        expect(section.order).toBeGreaterThan(0);
        if (section.component !== undefined) expect(PAGE_FACTS[pageId as 'home' | 'menu'].components).toContain(section.component);
        if (section.slot !== undefined) expect(PAGE_FACTS[pageId as 'home' | 'menu'].slots).toContain(section.slot);
        if (section.action !== undefined) expect(getFrontendKeyActions(FACTS, pageId as 'home' | 'menu')).toContain(section.action);
      }
    }
  });

  it('系统提示包含视觉质量基线与新档位，模型不会靠猜', () => {
    expect(FRONTEND_RECONSTRUCT_SYSTEM_PROMPT).toContain('视觉质量基线');
    expect(FRONTEND_RECONSTRUCT_SYSTEM_PROMPT).toContain('shadow=none|soft|card|float');
    expect(FRONTEND_RECONSTRUCT_SYSTEM_PROMPT).toContain('lineHeight=tight|normal|loose');
    expect(FRONTEND_RECONSTRUCT_SYSTEM_PROMPT).toContain('style.wrap="wrap"');
  });
});

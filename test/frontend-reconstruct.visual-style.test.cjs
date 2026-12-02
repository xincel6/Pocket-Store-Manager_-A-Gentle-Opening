'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const schema = require('../desktop/frontend-reconstruct/schema.cjs');
const render = require('../desktop/frontend-reconstruct/render.cjs');
const { loadPackagedFacts } = require('../desktop/frontend-reconstruct/materialize.cjs');

const PACKAGED = loadPackagedFacts();
if (!PACKAGED.ok) throw new Error('能力快照不可用：' + JSON.stringify(PACKAGED));
const FACTS = PACKAGED.facts;
const PAGE_FACTS = PACKAGED.pageFacts;

function buildDraft() {
  const dataPath = PAGE_FACTS.home.dataPaths[0];
  return {
    schemaVersion: 'frontend-pack-draft.v1',
    displayName: '视觉样式渲染',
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
        },
        children: [{
          type: 'text',
          textToken: dataPath,
          style: { size: 'md', weight: 600, align: 'center', lineHeight: 'normal', letterSpacing: 'wide' },
        }, {
          type: 'button',
          label: '开始点餐',
          action: 'home.goMenu',
          style: { size: 'lg', weight: 600, align: 'center' },
        }],
      }],
      styles: [],
      pageJson: {},
    }],
  };
}

test('renderer 把视觉档位映射为固定 WXSS，不接受任意 CSS', () => {
  const draft = buildDraft();
  const validated = schema.validateDraft(draft, FACTS, PAGE_FACTS);
  assert.equal(validated.ok, true, JSON.stringify(validated));
  const rendered = render.renderFrontendPack(draft, { facts: FACTS, pageFacts: PAGE_FACTS });
  assert.equal(rendered.ok, true, JSON.stringify(rendered));
  const wxss = rendered.files.get('src/pages/home/index.wxss');
  assert.ok(wxss.includes('flex-wrap: wrap;'));
  assert.ok(wxss.includes('box-shadow: 0 4rpx 16rpx rgba(31, 26, 20, 0.10);'));
  assert.ok(wxss.includes('border: 1rpx solid var(--store-text-color);'));
  assert.ok(wxss.includes('align-self: center;'));
  assert.ok(wxss.includes('overflow: hidden;'));
  assert.ok(wxss.includes('text-align: center;'));
  assert.ok(wxss.includes('line-height: 1.5;'));
  assert.ok(wxss.includes('letter-spacing: 2rpx;'));
});

test('桌面校验器拒绝视觉字段的未知键与非法枚举', () => {
  const draft = buildDraft();
  draft.pages[0].nodes[0].style.boxShadow = '0 0 1px red';
  const unknown = schema.validateDraft(draft, FACTS, PAGE_FACTS);
  assert.equal(unknown.ok, false);

  const bad = buildDraft();
  bad.pages[0].nodes[0].style.shadow = 'glow';
  const invalid = schema.validateDraft(bad, FACTS, PAGE_FACTS);
  assert.equal(invalid.ok, false);
});

test('borderWidth=none 会覆盖 borderColorToken，不留下隐式 1rpx 边框', () => {
  const draft = buildDraft();
  draft.pages[0].nodes[0].style.borderWidth = 'none';
  const rendered = render.renderFrontendPack(draft, { facts: FACTS, pageFacts: PAGE_FACTS });
  assert.equal(rendered.ok, true);
  const wxss = rendered.files.get('src/pages/home/index.wxss');
  assert.ok(!wxss.includes('border: 1rpx solid var(--store-text-color);'));
});

test('样式字段渲染是确定性的', () => {
  const draft = buildDraft();
  const a = render.renderFrontendPack(draft, { facts: FACTS, pageFacts: PAGE_FACTS });
  const b = render.renderFrontendPack(draft, { facts: FACTS, pageFacts: PAGE_FACTS });
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  assert.deepEqual([...a.files.entries()], [...b.files.entries()]);
  assert.equal(a.digest, b.digest);
});

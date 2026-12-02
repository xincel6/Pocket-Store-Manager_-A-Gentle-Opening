'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { applyFrontendVisualToPlan, buildFrontendVisualPlanPatch } = require('../src/domain/frontendVisualPlan.mjs');

const PLAN = Object.freeze({
  schemaVersion: 'composition.v1',
  themeTokens: Object.freeze({
    pageBackground: '#FFFFFF',
    primaryColor: '#111111',
    accentColor: '#222222',
    textColor: '#333333',
    tabBarBackground: '#444444',
    tabBarColor: '#555555',
    tabBarSelectedColor: '#666666',
  }),
  presentationTokens: Object.freeze({ homeHeroSize: 'md', productCardSize: 'sm' }),
});

test('visual patch only accepts whitelisted theme tokens and size steps', () => {
  const patch = buildFrontendVisualPlanPatch({
    theme: {
      primaryColor: '#b34a0f',
      textColor: '#1f1a14',
      evil: '#000000',
      pageBackground: 'red',
    },
    sizes: { homeHero: 'lg', productCard: 'xl', carousel: 'md' },
    density: 'compact',
  });
  assert.deepEqual(patch.theme, { primaryColor: '#B34A0F', textColor: '#1F1A14' });
  assert.deepEqual(patch.presentationTokens, { homeHeroSize: 'lg' });
  assert.equal(patch.density, 'compact');
});

test('apply merges visual without mutating the existing plan', () => {
  const next = applyFrontendVisualToPlan(PLAN, {
    theme: { primaryColor: '#B34A0F' },
    sizes: { homeHero: 'lg', productCard: 'lg' },
    density: 'comfortable',
  });
  assert.notEqual(next, PLAN);
  assert.equal(next.themeTokens.primaryColor, '#B34A0F');
  assert.equal(next.themeTokens.accentColor, '#222222');
  assert.equal(next.presentationTokens.homeHeroSize, 'lg');
  assert.equal(next.presentationTokens.productCardSize, 'lg');
  assert.equal(PLAN.themeTokens.primaryColor, '#111111');
  assert.equal(PLAN.presentationTokens.homeHeroSize, 'md');
});

test('apply is a no-op when visual has no usable token or size', () => {
  assert.equal(applyFrontendVisualToPlan(PLAN, null), PLAN);
  assert.equal(applyFrontendVisualToPlan(PLAN, { theme: {}, sizes: {} }), PLAN);
  assert.equal(applyFrontendVisualToPlan(PLAN, { theme: { primaryColor: 'blue' } }), PLAN);
  assert.equal(applyFrontendVisualToPlan(PLAN, { sizes: { homeHero: 'huge' } }), PLAN);
});

test('apply creates presentationTokens when plan never had them', () => {
  const next = applyFrontendVisualToPlan({ ...PLAN, presentationTokens: undefined }, {
    sizes: { productCard: 'md' },
  });
  assert.deepEqual(next.presentationTokens, { productCardSize: 'md' });
});

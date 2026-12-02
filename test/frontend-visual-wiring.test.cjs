'use strict';

/**
 * App 构建候选前必须把参考图 visual 投影进 Plan；
 * 这里只做源码接线断言，真正的投影算法由 frontend-visual-plan.test.cjs 覆盖。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REPO = path.resolve(__dirname, '..');
const APP = fs.readFileSync(path.join(REPO, 'src', 'App.jsx'), 'utf8');

test('候选构建入口把 analysis.visual 交给 Plan 投影，而不是只展示在面板里', () => {
  assert.match(APP, /import \{ applyFrontendVisualToPlan \} from '\.\/domain\/frontendVisualPlan\.mjs';/);
  assert.match(APP, /applyFrontendVisualToPlan\(buildPlanFromSession\(projectState\)\.plan, visual\)/);
  assert.match(APP, /visual: frontendState\.analysis \? frontendState\.analysis\.visual : null/);
  assert.match(APP, /visual: analyzed\.response\.requirement \? analyzed\.response\.requirement\.visual : null/);
});

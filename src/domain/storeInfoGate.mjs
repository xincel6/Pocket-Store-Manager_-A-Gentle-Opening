import { validateAgentDraft } from './agentDraft.mjs';
import { MAX_DISHES, MIN_DISHES } from './storeLimits.mjs';

export const MENU_RECOGNITION_STATUS = Object.freeze({
  IDLE: 'idle',
  RECOGNIZING: 'recognizing',
  WRITTEN_BACK: 'written_back',
  FAILED: 'failed',
  SKIPPED: 'skipped',
  NEEDS_INPUT: 'needs_input',
  REPLACED: 'replaced',
});

export function createInitialMenuRecognition() {
  return {
    status: MENU_RECOGNITION_STATUS.IDLE,
    fingerprint: '',
    requestId: null,
    draftRevision: null,
    imageCount: 0,
    message: '',
  };
}

/** 菜单图片以有序本地 id 作为轻量身份；不把 base64 或文件名写进会话状态。 */
export function menuImageFingerprint(images) {
  const ids = (Array.isArray(images) ? images : [])
    .map((item) => (typeof item === 'string' ? item : item?.id))
    .filter((id) => typeof id === 'string' && id);
  return ids.length ? `menu:${ids.join(',')}` : '';
}

function blocker(code, message) {
  return { code, message };
}

function pendingDraftMessage(missingCount, errorCount) {
  if (errorCount > 0) return `还有 ${errorCount} 项资料格式需要修正。`;
  if (missingCount > 0) return `还有 ${missingCount} 项开店资料待补充。`;
  return '开店资料尚未完整。';
}

/**
 * 「资料无误，继续」的唯一门禁。
 *
 * 页面按钮与 reducer 都调用这里，避免一边显示可继续、另一边拒绝，
 * 也避免上传菜单后尚未真正回写就误判资料齐全。
 */
export function evaluateStoreInfoGate({
  draft,
  validation = null,
  agent = {},
  menuRecognition = null,
  menuImageCount,
  menuImageFingerprint: currentMenuFingerprint,
} = {}) {
  const checked = validation ?? validateAgentDraft(draft);
  const missingFields = Array.isArray(checked.missingFields) ? checked.missingFields : [];
  const errors = Array.isArray(checked.errors) ? checked.errors : [];
  const blockers = [];
  const dishes = Array.isArray(draft?.dishes) ? draft.dishes : [];

  if (agent?.status === 'requesting') {
    blockers.push(blocker('AGENT_REQUESTING', '正在整理资料，请等这一轮完成后再确认。'));
  }

  if (dishes.length < MIN_DISHES) {
    blockers.push(blocker(
      'NO_DISHES',
      `请先补充至少 ${MIN_DISHES} 道带菜名和价格的菜，再继续。`,
    ));
  } else if (dishes.length > MAX_DISHES) {
    blockers.push(blocker(
      'TOO_MANY_DISHES',
      `菜品最多 ${MAX_DISHES} 道，请先删减多余菜品。`,
    ));
  }

  const nonDishMissing = missingFields.filter((item) => item?.field !== 'dishes');
  const nonDishErrors = errors.filter((item) => item?.field !== 'dishes');
  const invalidDish = errors.some((item) => (
    item?.field === 'dishes'
    || String(item?.field || '').startsWith('dishes[')
  )) || missingFields.some((item) => String(item?.field || '').startsWith('dishes['));
  if (invalidDish) {
    blockers.push(blocker('INVALID_DISH', '有菜品资料不完整或格式不正确，请逐项核对。'));
  }
  if (nonDishMissing.length > 0 || nonDishErrors.length > 0) {
    blockers.push(blocker(
      'DRAFT_INCOMPLETE',
      pendingDraftMessage(nonDishMissing.length, nonDishErrors.length),
    ));
  }

  const recognition = menuRecognition && typeof menuRecognition === 'object'
    ? menuRecognition
    : createInitialMenuRecognition();
  const imageCount = Number.isInteger(menuImageCount)
    ? menuImageCount
    : (Number.isInteger(recognition.imageCount) ? recognition.imageCount : 0);
  const fingerprint = typeof currentMenuFingerprint === 'string'
    ? currentMenuFingerprint
    : String(recognition.fingerprint || '');
  let recognitionStatus = imageCount > 0 ? recognition.status : 'not_required';

  if (imageCount > 0) {
    const identityMatches = Number(recognition.imageCount) === imageCount
      && String(recognition.fingerprint || '') === fingerprint;
    if (!identityMatches) {
      recognitionStatus = 'stale';
      blockers.push(blocker(
        'MENU_RECOGNITION_STALE',
        '菜单图片已更换，旧识别结果没有对应当前图片；请重新识别，或选择跳过识别。',
      ));
    } else if (recognition.status === MENU_RECOGNITION_STATUS.RECOGNIZING) {
      blockers.push(blocker('MENU_RECOGNIZING', '正在识别菜单图片并回写，请稍候。'));
    } else if (recognition.status === MENU_RECOGNITION_STATUS.FAILED) {
      blockers.push(blocker(
        'MENU_RECOGNITION_FAILED',
        '菜单识别失败，图片已保留；请重试，或选择不使用该菜单图继续。',
      ));
    } else if (recognition.status === MENU_RECOGNITION_STATUS.NEEDS_INPUT) {
      blockers.push(blocker(
        'MENU_RECOGNITION_STALE',
        '识别期间资料发生了改动，识别结果没有覆盖你的当前菜品；请重新识别，或选择跳过识别。',
      ));
    } else if (
      recognition.status !== MENU_RECOGNITION_STATUS.WRITTEN_BACK
      && recognition.status !== MENU_RECOGNITION_STATUS.SKIPPED
    ) {
      blockers.push(blocker(
        'MENU_RESULT_PENDING',
        '菜单图片尚未识别回写；请等待自动识别完成，或选择跳过识别后再继续。',
      ));
    }
  }

  const validationReady = checked.readyForReview === true;
  const canConfirm = validationReady && blockers.length === 0;
  const missingCount = nonDishMissing.length;
  const errorCount = nonDishErrors.length;
  return {
    canConfirm,
    pendingCount: missingCount + errorCount + (blockers.length > 0 ? 1 : 0),
    blockers,
    blockingCodes: blockers.map((item) => item.code),
    blockingMessage: canConfirm ? '' : (blockers[0]?.message || '开店资料尚未完整。'),
    recognitionStatus,
  };
}

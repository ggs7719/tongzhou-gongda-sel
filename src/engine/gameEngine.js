import { GAME_CONFIG } from '../config/gameConfig.js';

/**
 * 建立新對局狀態
 */
export function createGameState({
  players,
  questions,
  packName,
  modeId = 'semi_coop',
  bossMaxHp = GAME_CONFIG.BOSS_MAX_HP,
  teamMaxStability = GAME_CONFIG.TEAM_MAX_STABILITY,
  rng = Math.random,
}) {
  if (!players || players.length < 2 || players.length > 4) {
    throw new Error('玩家人數必須為 2 至 4 人');
  }
  if (!players.some((p) => !p.isAI)) {
    throw new Error('至少需要 1 位真人玩家');
  }
  if (!questions || questions.length === 0) {
    throw new Error('題目不可為空');
  }

  const mode = GAME_CONFIG.GAME_MODES[modeId] || GAME_CONFIG.GAME_MODES.semi_coop;
  const startPlayerIndex = Math.floor(rng() * players.length);

  const normalizedPlayers = players.map((p, idx) => ({
    id: p.id || `p-${idx + 1}`,
    name: (p.name || `玩家 ${idx + 1}`).trim(),
    isAI: Boolean(p.isAI),
    aiPersonality: p.aiPersonality || 'team',
    color: p.color || GAME_CONFIG.PLAYER_COLORS[idx % GAME_CONFIG.PLAYER_COLORS.length].hex,
    avatar: p.avatar || GAME_CONFIG.PLAYER_AVATARS[idx % GAME_CONFIG.PLAYER_AVATARS.length].id,
    score: 0,
    energy: 0,
    turnsPlayed: 0,
    correctCount: 0,
    rescueSuccessCount: 0,
    rescueAttemptCount: 0,
    splitCounts: { team: 0, support: 0, solo: 0 },
    categoryStats: {},
    isMvp: false,
  }));

  return {
    modeId: mode.id,
    mode,
    packName: packName || '未命名題庫',
    startedAt: new Date().toISOString(),
    players: normalizedPlayers,
    questions,
    totalQuestions: questions.length,
    currentQuestionIndex: 0,
    startPlayerIndex,
    currentPlayerIndex: startPlayerIndex,
    bossHp: bossMaxHp,
    bossMaxHp,
    teamStability: teamMaxStability,
    teamMaxStability,
    rescueCardsRemaining: GAME_CONFIG.RESCUE_CARDS_TOTAL,
    phase: 'question', // 'question' | 'coop_split' | 'rescue_prompt' | 'explanation' | 'finished'
    outcome: null, // 'win' | 'lose_stability' | 'lose_timeout'
    turnState: createTurnState(questions[0], startPlayerIndex),
    history: [],
  };
}

function createTurnState(question, playerIndex) {
  return {
    questionId: question.id,
    mainPlayerIndex: playerIndex,
    eliminatedIndices: [],
    hintUsed: false,
    answeredIndex: null,
    isCorrect: null,
    elapsedSec: 0,
    speedBonus: 0,
    splitChoice: null,
    supportTargetId: null,
    rescueOffered: false,
    rescuerIndex: null,
    rescueSuccess: null,
    damageDealt: 0,
    stabilityDelta: 0,
    triggeredSkill: null,
  };
}

export function getCurrentQuestion(state) {
  return state.questions[state.currentQuestionIndex] || null;
}

export function getCurrentPlayer(state) {
  return state.players[state.currentPlayerIndex] || null;
}

export function getRescuerPlayer(state) {
  const rescuerIdx = (state.currentPlayerIndex + 1) % state.players.length;
  return { player: state.players[rescuerIdx], index: rescuerIdx };
}

/**
 * 記錄分類答題統計
 */
function recordCategoryStat(player, category, isCorrect) {
  if (!player.categoryStats[category]) {
    player.categoryStats[category] = { total: 0, correct: 0 };
  }
  player.categoryStats[category].total += 1;
  if (isCorrect) {
    player.categoryStats[category].correct += 1;
  }
}

/**
 * 花費 2 點覺察能量刪去 1 個錯誤選項（是非題不可用）
 */
export function useAwarenessEnergyHint(state, rng = Math.random) {
  if (state.phase !== 'question') {
    return { ok: false, reason: '非作答階段不可使用能量' };
  }
  const question = getCurrentQuestion(state);
  const player = getCurrentPlayer(state);

  if (question.type === 'true_false') {
    return { ok: false, reason: '是非題不可使用覺察能量' };
  }
  if (state.turnState.hintUsed) {
    return { ok: false, reason: '本題已使用過覺察能量' };
  }
  if (player.energy < GAME_CONFIG.ENERGY_HINT_COST) {
    return { ok: false, reason: '覺察能量不足（需 2 點）' };
  }

  const wrongIndices = question.options
    .map((_, idx) => idx)
    .filter((idx) => idx !== question.correct_index && !state.turnState.eliminatedIndices.includes(idx));

  if (wrongIndices.length === 0) {
    return { ok: false, reason: '沒有可刪除的錯誤選項' };
  }

  const pickedWrong = wrongIndices[Math.floor(rng() * wrongIndices.length)];
  player.energy -= GAME_CONFIG.ENERGY_HINT_COST;
  state.turnState.eliminatedIndices.push(pickedWrong);
  state.turnState.hintUsed = true;

  return { ok: true, eliminatedIndex: pickedWrong };
}

/**
 * 計算速度獎勵（5 秒內 +2，10 秒內 +1）
 */
export function calculateSpeedBonus(elapsedSec) {
  for (const tier of GAME_CONFIG.SPEED_BONUS) {
    if (elapsedSec <= tier.maxElapsedSec) {
      return tier.points;
    }
  }
  return 0;
}

/**
 * 主答者送出答案（optionIndex === null 代表超時）
 */
export function submitMainAnswer(state, optionIndex, elapsedSec = 0) {
  if (state.phase !== 'question') {
    throw new Error('目前不是作答階段');
  }

  const question = getCurrentQuestion(state);
  const player = getCurrentPlayer(state);
  const isTimeout = optionIndex === null || optionIndex === undefined;
  const isCorrect = !isTimeout && optionIndex === question.correct_index;

  player.turnsPlayed += 1;
  recordCategoryStat(player, question.category, isCorrect);

  state.turnState.answeredIndex = isTimeout ? null : optionIndex;
  state.turnState.isCorrect = isCorrect;
  state.turnState.elapsedSec = elapsedSec;

  if (isCorrect) {
    player.correctCount += 1;
    player.energy = Math.min(GAME_CONFIG.ENERGY_MAX, player.energy + GAME_CONFIG.ENERGY_GAIN_ON_CORRECT);

    const speedBonus = state.mode.enablePersonalScore ? calculateSpeedBonus(elapsedSec) : 0;
    state.turnState.speedBonus = speedBonus;
    player.score += speedBonus;

    if (state.mode.enableSplit) {
      state.phase = 'coop_split';
    } else {
      const baseDmg = GAME_CONFIG.DIFFICULTY_DAMAGE[question.difficulty] || 10;
      state.bossHp = Math.max(0, state.bossHp - baseDmg);
      state.turnState.damageDealt = baseDmg;
      state.phase = 'explanation';
      checkEndCondition(state);
    }
    return state;
  }

  // 答錯：檢查是否有救援卡
  if (!isTimeout && !state.turnState.eliminatedIndices.includes(optionIndex)) {
    state.turnState.eliminatedIndices.push(optionIndex);
  }

  if (state.mode.enableRescue && state.rescueCardsRemaining > 0) {
    state.turnState.rescueOffered = true;
    state.phase = 'rescue_prompt';
    return state;
  }

  // 無救援卡：直接反擊
  applyCounterattack(state);
  state.phase = 'explanation';
  checkEndCondition(state);
  return state;
}

/**
 * 答對後選擇共好分潤（team / support / solo）
 */
export function submitCoOpSplit(state, splitId, supportTargetId = null) {
  if (state.phase !== 'coop_split') {
    throw new Error('目前不是共好分潤選擇階段');
  }

  const split = GAME_CONFIG.COOP_SPLITS[splitId];
  if (!split) {
    throw new Error(`未知的分潤選項：${splitId}`);
  }

  const question = getCurrentQuestion(state);
  const player = getCurrentPlayer(state);
  const baseDmg = GAME_CONFIG.DIFFICULTY_DAMAGE[question.difficulty] || 10;
  const damage = Math.round(baseDmg * split.damageMultiplier);

  state.bossHp = Math.max(0, state.bossHp - damage);
  state.turnState.damageDealt = damage;
  state.turnState.splitChoice = splitId;

  if (state.mode.enablePersonalScore) {
    player.score += split.selfPoints;
  }
  player.splitCounts[splitId] += 1;

  if (splitId === 'support') {
    const allies = state.players.filter((p) => p.id !== player.id);
    let target = allies.find((p) => p.id === supportTargetId);
    if (!target && allies.length === 1) {
      target = allies[0];
    }
    if (!target) {
      throw new Error('支援隊友必須指定一位其他隊友');
    }
    const prevStability = state.teamStability;
    state.teamStability = Math.min(state.teamMaxStability, state.teamStability + split.stabilityDelta);
    state.turnState.stabilityDelta = state.teamStability - prevStability;
    state.turnState.supportTargetId = target.id;
    if (state.mode.enablePersonalScore) {
      target.score += split.allyPoints;
    }
  }

  state.phase = 'explanation';
  checkEndCondition(state);
  return state;
}

/**
 * 救援卡階段：下一位玩家選擇補答或放棄（optionIndex === null 為放棄救援）
 */
export function submitRescueAction(state, optionIndex = null) {
  if (state.phase !== 'rescue_prompt') {
    throw new Error('目前不是救援階段');
  }

  const question = getCurrentQuestion(state);
  const { player: rescuer, index: rescuerIdx } = getRescuerPlayer(state);
  state.turnState.rescuerIndex = rescuerIdx;

  // 放棄救援：不消耗救援卡，照常扣團隊穩定度
  if (optionIndex === null || optionIndex === undefined) {
    state.turnState.rescueSuccess = false;
    applyCounterattack(state);
    state.phase = 'explanation';
    checkEndCondition(state);
    return state;
  }

  // 使用救援卡作答
  state.rescueCardsRemaining = Math.max(0, state.rescueCardsRemaining - 1);
  rescuer.rescueAttemptCount += 1;
  const isSuccess = optionIndex === question.correct_index;
  recordCategoryStat(rescuer, question.category, isSuccess);
  state.turnState.rescueSuccess = isSuccess;

  if (isSuccess) {
    const baseDmg = GAME_CONFIG.DIFFICULTY_DAMAGE[question.difficulty] || 10;
    const damage = Math.round(baseDmg * GAME_CONFIG.RESCUE_DAMAGE_MULTIPLIER);
    state.bossHp = Math.max(0, state.bossHp - damage);
    state.turnState.damageDealt = damage;
    rescuer.rescueSuccessCount += 1;
    if (state.mode.enablePersonalScore) {
      rescuer.score += GAME_CONFIG.RESCUE_POINTS;
    }
  } else {
    applyCounterattack(state);
  }

  state.phase = 'explanation';
  checkEndCondition(state);
  return state;
}

/**
 * 守門獸反擊（答錯 -10，第 3/6/9 題額外 -6 並觸發技能名稱）
 */
function applyCounterattack(state) {
  const qNum = state.currentQuestionIndex + 1;
  let totalLoss = GAME_CONFIG.COUNTERATTACK_DAMAGE;

  if (GAME_CONFIG.BOSS_SKILL_QUESTIONS.includes(qNum)) {
    totalLoss += GAME_CONFIG.BOSS_SKILL_EXTRA_DAMAGE;
    state.turnState.triggeredSkill = GAME_CONFIG.BOSS_SKILLS[qNum] || null;
  }

  state.teamStability = Math.max(0, state.teamStability - totalLoss);
  state.turnState.stabilityDelta = -totalLoss;
}

/**
 * 檢查是否已達即時勝敗條件（Boss 歸零 / 穩定度歸零）
 */
function checkEndCondition(state) {
  if (state.bossHp <= 0) {
    finalizeGame(state, 'win');
  } else if (state.teamStability <= 0) {
    finalizeGame(state, 'lose_stability');
  }
}

/**
 * 進入下一題，或第 10 題結束後判定落敗
 */
export function advanceToNextQuestion(state) {
  if (state.outcome) {
    state.phase = 'finished';
    return state;
  }

  state.history.push({ ...state.turnState });

  if (state.currentQuestionIndex >= state.totalQuestions - 1) {
    finalizeGame(state, state.bossHp <= 0 ? 'win' : 'lose_timeout');
    state.phase = 'finished';
    return state;
  }

  state.currentQuestionIndex += 1;
  state.currentPlayerIndex = (state.startPlayerIndex + state.currentQuestionIndex) % state.players.length;
  state.turnState = createTurnState(getCurrentQuestion(state), state.currentPlayerIndex);
  state.phase = 'question';
  return state;
}

/**
 * 結束解析畫面時若遊戲已達結局則切至 finished
 */
export function finishExplanation(state) {
  if (state.outcome) {
    state.history.push({ ...state.turnState });
    state.phase = 'finished';
    return state;
  }
  return advanceToNextQuestion(state);
}

/**
 * 結算勝敗與 MVP（團隊獲勝才頒 MVP，平手並列）
 */
function finalizeGame(state, outcome) {
  state.outcome = outcome;
  if (outcome === 'win' && state.mode.enableMVP) {
    const maxScore = Math.max(...state.players.map((p) => p.score));
    for (const p of state.players) {
      p.isMvp = p.score === maxScore;
    }
  } else {
    for (const p of state.players) {
      p.isMvp = false;
    }
  }
}

/**
 * 取得排名與特殊稱號（衝分王、最佳隊友、救援王）
 */
export function getResultSummary(state) {
  const ranked = [...state.players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.correctCount - a.correctCount;
  });

  const maxSolo = Math.max(...state.players.map((p) => p.splitCounts.solo));
  const maxSupport = Math.max(...state.players.map((p) => p.splitCounts.support + p.splitCounts.team));
  const maxRescue = Math.max(...state.players.map((p) => p.rescueSuccessCount));

  return {
    outcome: state.outcome,
    isWin: state.outcome === 'win',
    rankedPlayers: ranked,
    mvps: state.players.filter((p) => p.isMvp),
    badges: {
      soloKingIds: maxSolo > 0 ? state.players.filter((p) => p.splitCounts.solo === maxSolo).map((p) => p.id) : [],
      bestTeammateIds:
        maxSupport > 0
          ? state.players.filter((p) => p.splitCounts.support + p.splitCounts.team === maxSupport).map((p) => p.id)
          : [],
      rescueKingIds:
        maxRescue > 0 ? state.players.filter((p) => p.rescueSuccessCount === maxRescue).map((p) => p.id) : [],
    },
  };
}

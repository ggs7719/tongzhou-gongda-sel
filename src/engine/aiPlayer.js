import { GAME_CONFIG } from '../config/gameConfig.js';

/**
 * 計算 AI 思考延遲（1–3 秒）
 */
export function getAIThinkDelayMs(rng = Math.random) {
  const min = GAME_CONFIG.AI_THINK_MIN_MS;
  const max = GAME_CONFIG.AI_THINK_MAX_MS;
  return Math.floor(min + rng() * (max - min));
}

/**
 * 決定 AI 是否使用覺察能量（低答對率時較常使用）
 */
export function shouldAIUseEnergy(player, question, state, rng = Math.random) {
  if (question.type === 'true_false') return false;
  if (state.turnState.hintUsed) return false;
  if (player.energy < GAME_CONFIG.ENERGY_HINT_COST) return false;

  const persona = GAME_CONFIG.AI_PERSONALITIES[player.aiPersonality] || GAME_CONFIG.AI_PERSONALITIES.team;
  const difficultyFactor = question.difficulty === 3 ? 1.3 : question.difficulty === 2 ? 1.0 : 0.6;
  return rng() < persona.energyUseProb * difficultyFactor;
}

/**
 * 決定 AI 作答結果與作答時間（秒）
 */
export function decideAIAnswer(player, question, eliminatedIndices = [], rng = Math.random) {
  const persona = GAME_CONFIG.AI_PERSONALITIES[player.aiPersonality] || GAME_CONFIG.AI_PERSONALITIES.team;
  const baseAcc = GAME_CONFIG.AI_BASE_ACCURACY[question.difficulty] || 0.65;
  const finalAcc = Math.min(0.95, Math.max(0.15, baseAcc + persona.accuracyOffset));

  const willCorrect = rng() < finalAcc;
  let chosenIndex = question.correct_index;

  if (!willCorrect) {
    const wrongChoices = question.options
      .map((_, i) => i)
      .filter((i) => i !== question.correct_index && !eliminatedIndices.includes(i));
    if (wrongChoices.length > 0) {
      chosenIndex = wrongChoices[Math.floor(rng() * wrongChoices.length)];
    }
  }

  const elapsedSec = Math.round((1.5 + rng() * 6.5) * 10) / 10;
  return { optionIndex: chosenIndex, elapsedSec };
}

/**
 * 依 AI 個性權重決定共好分潤選擇
 */
export function decideAICoOpSplit(player, allPlayers, teamStability, maxStability, rng = Math.random) {
  const persona = GAME_CONFIG.AI_PERSONALITIES[player.aiPersonality] || GAME_CONFIG.AI_PERSONALITIES.team;
  const weights = { ...persona.splitWeights };

  // 若團隊穩定度偏低（<= 25），團隊型與支援型提高彼此扶持機率
  if (teamStability <= 25 && player.aiPersonality !== 'solo') {
    weights.support += 0.25;
  }
  // 若團隊穩定度已滿，降低 support 權重
  if (teamStability >= maxStability) {
    weights.team += weights.support * 0.8;
    weights.support *= 0.2;
  }

  const total = weights.team + weights.support + weights.solo;
  const r = rng() * total;
  let splitId = 'team';
  if (r < weights.team) {
    splitId = 'team';
  } else if (r < weights.team + weights.support) {
    splitId = 'support';
  } else {
    splitId = 'solo';
  }

  let supportTargetId = null;
  if (splitId === 'support') {
    const allies = allPlayers.filter((p) => p.id !== player.id);
    if (allies.length > 0) {
      // 支援分數較低或隨機選一位隊友
      const sorted = [...allies].sort((a, b) => a.score - b.score);
      supportTargetId = sorted[0].id;
    } else {
      splitId = 'team';
    }
  }

  return { splitId, supportTargetId };
}

/**
 * 決定 AI 是否願意使用救援卡（團隊穩定度危急或非衝分型更常救援）
 */
export function decideAIRescue(player, question, eliminatedIndices = [], rng = Math.random) {
  const skipProb = player.aiPersonality === 'solo' ? 0.35 : 0.1;
  if (rng() < skipProb) {
    return null; // 放棄救援
  }
  const { optionIndex } = decideAIAnswer(player, question, eliminatedIndices, rng);
  return optionIndex;
}

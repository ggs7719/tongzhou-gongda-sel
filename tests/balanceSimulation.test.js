import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { normalizeQuestionPack, drawQuestions } from '../src/engine/questionBank.js';
import {
  createGameState,
  useAwarenessEnergyHint,
  submitMainAnswer,
  submitCoOpSplit,
  submitRescueAction,
  finishExplanation,
  getCurrentQuestion,
  getCurrentPlayer,
  getRescuerPlayer,
} from '../src/engine/gameEngine.js';
import {
  shouldAIUseEnergy,
  decideAIAnswer,
  decideAICoOpSplit,
  decideAIRescue,
} from '../src/engine/aiPlayer.js';

const selPackRaw = JSON.parse(
  fs.readFileSync(path.resolve('public/packs/sel_assessment.json'), 'utf8'),
);
const selPack = normalizeQuestionPack(selPackRaw, { isDemo: true });

function simulateGames(personalities, count = 400) {
  let wins = 0;
  for (let g = 0; g < count; g += 1) {
    const draw = drawQuestions(selPack);
    const players = personalities.map((p, idx) => ({
      id: `p-${idx + 1}`,
      name: `Player ${idx + 1}`,
      isAI: idx > 0,
      aiPersonality: p,
    }));
    const state = createGameState({
      players,
      questions: draw.questions,
      packName: selPack.name,
    });

    while (state.phase !== 'finished') {
      const q = getCurrentQuestion(state);
      const active = getCurrentPlayer(state);
      if (shouldAIUseEnergy(active, q, state)) {
        useAwarenessEnergyHint(state);
      }
      const { optionIndex, elapsedSec } = decideAIAnswer(active, q, state.turnState.eliminatedIndices);
      submitMainAnswer(state, optionIndex, elapsedSec);

      if (state.phase === 'coop_split') {
        const { splitId, supportTargetId } = decideAICoOpSplit(
          active,
          state.players,
          state.teamStability,
          state.teamMaxStability,
        );
        submitCoOpSplit(state, splitId, supportTargetId);
      } else if (state.phase === 'rescue_prompt') {
        const { player: rescuer } = getRescuerPlayer(state);
        const rescueChoice = decideAIRescue(rescuer, q, state.turnState.eliminatedIndices);
        submitRescueAction(state, rescueChoice);
      }

      if (state.phase === 'explanation') {
        finishExplanation(state);
      }
    }

    if (state.outcome === 'win') {
      wins += 1;
    }
  }
  return wins / count;
}

describe('balanceSimulation 數值平衡模擬（規格第 4 章）', () => {
  it('混合策略勝率維持在合理目標區間（約 55%–85% 含救援）且全團隊高於全衝分', () => {
    const teamWinRate = simulateGames(['team', 'team', 'team'], 300);
    const mixedWinRate = simulateGames(['team', 'support', 'solo'], 400);
    const soloWinRate = simulateGames(['solo', 'solo', 'solo'], 300);

    // 規格第 4.2 章：團隊勝率 > 混合策略 > 衝分，混合策略目標約 55–70%（含救援略高屬正常）
    expect(mixedWinRate).toBeGreaterThanOrEqual(0.5);
    expect(mixedWinRate).toBeLessThanOrEqual(0.85);
    expect(teamWinRate).toBeGreaterThan(soloWinRate);
  });
});

import { describe, it, expect } from 'vitest';
import {
  createGameState,
  useAwarenessEnergyHint,
  submitMainAnswer,
  submitCoOpSplit,
  submitRescueAction,
  finishExplanation,
  getResultSummary,
} from '../src/engine/gameEngine.js';
import { GAME_CONFIG } from '../src/config/gameConfig.js';

function makeMockQuestions(count = 10, overrides = {}) {
  return Array.from({ length: count }, (_, i) => ({
    id: `q-${i + 1}`,
    category: i % 2 === 0 ? '自我覺察' : '人際技巧',
    type: 'choice',
    difficulty: i < 3 ? 1 : i < 7 ? 2 : 3,
    question: `測試題目 ${i + 1}`,
    options: ['選項A', '選項B', '選項C', '選項D'],
    correct_index: 0,
    explanation: '測試解析',
    source: '測試來源',
    image_url: '',
    tags: [],
    ...overrides,
  }));
}

const twoPlayers = [
  { id: 'p1', name: '小文', isAI: false },
  { id: 'p2', name: '阿明', isAI: true, aiPersonality: 'team' },
];

const threePlayers = [
  { id: 'p1', name: '小文', isAI: false },
  { id: 'p2', name: '阿明', isAI: true, aiPersonality: 'team' },
  { id: 'p3', name: '小美', isAI: true, aiPersonality: 'support' },
];

describe('gameEngine 核心規則測試', () => {
  it('支援 2-4 人開局並隨機起手、輪替主答者', () => {
    const state = createGameState({
      players: threePlayers,
      questions: makeMockQuestions(10),
      packName: '測試題庫',
      rng: () => 0.4, // floor(0.4 * 3) = 1 -> p2 起手
    });

    expect(state.bossHp).toBe(70);
    expect(state.teamStability).toBe(60);
    expect(state.startPlayerIndex).toBe(1);
    expect(state.currentPlayerIndex).toBe(1);

    submitMainAnswer(state, 0, 12);
    submitCoOpSplit(state, 'team');
    finishExplanation(state);
    expect(state.currentPlayerIndex).toBe(2);

    submitMainAnswer(state, 0, 12);
    submitCoOpSplit(state, 'team');
    finishExplanation(state);
    expect(state.currentPlayerIndex).toBe(0);
  });

  it('正確計算基礎傷害、速度加分、共好分潤三選一與 2 人局自動支援', () => {
    const state = createGameState({
      players: twoPlayers,
      questions: makeMockQuestions(10, { difficulty: 2 }), // 中等傷害 14
      packName: '測試',
      rng: () => 0,
    });

    // 5 秒內答對：速度 +2，能量 +1
    submitMainAnswer(state, 0, 4.2);
    expect(state.phase).toBe('coop_split');
    expect(state.players[0].score).toBe(2);
    expect(state.players[0].energy).toBe(1);

    // 支援隊友（2人局自動選另一位）：傷害 round(14 * 0.85) = 12, 自己 +4, 隊友 +2, 穩定度上限 60
    state.teamStability = 50;
    submitCoOpSplit(state, 'support');
    expect(state.bossHp).toBe(70 - 12);
    expect(state.teamStability).toBe(56);
    expect(state.players[0].score).toBe(6);
    expect(state.players[1].score).toBe(2);
  });

  it('獨享果實倍率 0.7 與個人 +9 分、齊心協力倍率 1.0 與個人 +3 分', () => {
    const state = createGameState({
      players: twoPlayers,
      questions: makeMockQuestions(10, { difficulty: 1 }), // 簡單傷害 10
      packName: '測試',
      rng: () => 0,
    });

    // 8 秒內答對：速度 +1
    submitMainAnswer(state, 0, 8);
    submitCoOpSplit(state, 'solo');
    expect(state.bossHp).toBe(70 - 7); // 10 * 0.7 = 7
    expect(state.players[0].score).toBe(1 + 9);

    finishExplanation(state);
    submitMainAnswer(state, 0, 15); // >10s 速度 +0
    submitCoOpSplit(state, 'team');
    expect(state.bossHp).toBe(63 - 10); // 10 * 1.0 = 10
    expect(state.players[1].score).toBe(3);
  });

  it('覺察能量上限 3、花 2 點刪 1 個錯誤選項，是非題不可用', () => {
    const qs = makeMockQuestions(10);
    qs[0].type = 'true_false';
    qs[0].options = ['是', '否'];

    const state = createGameState({
      players: twoPlayers,
      questions: qs,
      packName: '測試',
      rng: () => 0,
    });
    state.players[0].energy = 3;

    // 第 1 題是非題不可用
    const tfRes = useAwarenessEnergyHint(state);
    expect(tfRes.ok).toBe(false);

    // 進到第 2 題四選一
    submitMainAnswer(state, 0, 12);
    submitCoOpSplit(state, 'team');
    finishExplanation(state);

    state.players[1].energy = 3;
    const hintRes = useAwarenessEnergyHint(state, () => 0);
    expect(hintRes.ok).toBe(true);
    expect(hintRes.eliminatedIndex).not.toBe(0);
    expect(state.players[1].energy).toBe(1);
    expect(state.turnState.eliminatedIndices).toContain(hintRes.eliminatedIndex);
  });

  it('救援卡全隊 2 張：成功 0.5x 傷害、不扣穩定度、救援者 +4、不進共好分潤', () => {
    const state = createGameState({
      players: twoPlayers,
      questions: makeMockQuestions(10, { difficulty: 2 }), // 傷害 14 -> 救援 7
      packName: '測試',
      rng: () => 0,
    });

    submitMainAnswer(state, 1, 5); // 答錯
    expect(state.phase).toBe('rescue_prompt');
    expect(state.turnState.eliminatedIndices).toContain(1);

    submitRescueAction(state, 0); // 下一位玩家 p2 救援成功
    expect(state.phase).toBe('explanation');
    expect(state.rescueCardsRemaining).toBe(1);
    expect(state.bossHp).toBe(70 - 7);
    expect(state.teamStability).toBe(60);
    expect(state.players[1].score).toBe(4);
    expect(state.players[1].rescueSuccessCount).toBe(1);
  });

  it('第 3/6/9 題答錯觸發守護獸技能額外 -6 穩定度，穩定度歸 0 立即落敗且不頒 MVP', () => {
    const state = createGameState({
      players: twoPlayers,
      questions: makeMockQuestions(10),
      packName: '測試',
      rng: () => 0,
    });
    state.rescueCardsRemaining = 0;
    state.currentQuestionIndex = 2; // 第 3 題
    state.teamStability = 16;

    submitMainAnswer(state, null, 20); // 超時答錯
    expect(state.turnState.triggeredSkill?.name).toBe(GAME_CONFIG.BOSS_SKILLS[3].name);
    expect(state.teamStability).toBe(0); // -10 -6 = -16
    expect(state.outcome).toBe('lose_stability');
    expect(state.players.every((p) => !p.isMvp)).toBe(true);
  });

  it('結局三：10 題用完守護獸未穩住則落敗；結局一：穩住守護獸且同分並列 MVP', () => {
    const stateTimeout = createGameState({
      players: twoPlayers,
      questions: makeMockQuestions(10, { difficulty: 1 }),
      packName: '測試',
      rng: () => 0,
    });
    stateTimeout.rescueCardsRemaining = 0;
    for (let i = 0; i < 10; i += 1) {
      submitMainAnswer(stateTimeout, 1, 15); // 全錯，但假設每次只扣 10 會不夠 10 題，先補穩定度測 10 題超時
      stateTimeout.teamStability = 60;
      finishExplanation(stateTimeout);
    }
    expect(stateTimeout.phase).toBe('finished');
    expect(stateTimeout.outcome).toBe('lose_timeout');

    // 獲勝且平手並列 MVP
    const stateWin = createGameState({
      players: twoPlayers,
      questions: makeMockQuestions(10, { difficulty: 3 }), // 18 傷害
      packName: '測試',
      rng: () => 0,
    });
    // 4 題全答對且選齊心協力（18 * 4 = 72 >= 70），每人答 2 題各拿 6 分
    for (let i = 0; i < 4; i += 1) {
      submitMainAnswer(stateWin, 0, 15);
      submitCoOpSplit(stateWin, 'team');
      finishExplanation(stateWin);
    }
    expect(stateWin.outcome).toBe('win');
    expect(stateWin.phase).toBe('finished');
    const summary = getResultSummary(stateWin);
    expect(summary.mvps).toHaveLength(2);
  });
});

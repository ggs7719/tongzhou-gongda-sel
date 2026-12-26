import { describe, it, expect } from 'vitest';
import { createGameState, submitMainAnswer, submitCoOpSplit, finishExplanation } from '../src/engine/gameEngine.js';
import { buildResultReportCSV } from '../src/engine/reportExport.js';

describe('reportExport 結算報表 CSV 測試', () => {
  it('輸出含 UTF-8 BOM 且包含所有規格必要欄位', () => {
    const players = [
      { id: 'p1', name: '小文', isAI: false },
      { id: 'p2', name: '阿明', isAI: true, aiPersonality: 'team' },
    ];
    const questions = Array.from({ length: 5 }, (_, i) => ({
      id: `q-${i + 1}`,
      category: i % 2 === 0 ? '自我覺察' : '人際技巧',
      type: 'choice',
      difficulty: 3,
      question: `Q${i + 1}`,
      options: ['A', 'B', 'C', 'D'],
      correct_index: 0,
      explanation: 'exp',
      source: 'src',
    }));

    const state = createGameState({
      players,
      questions,
      packName: '社會情緒學習驗收（示範題庫）',
      rng: () => 0,
    });

    for (let i = 0; i < 5; i += 1) {
      submitMainAnswer(state, 0, 4);
      submitCoOpSplit(state, i % 2 === 0 ? 'team' : 'solo');
      finishExplanation(state);
    }

    const csv = buildResultReportCSV(state);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('玩家,類型,個人總分,主答題數,答對數');
    expect(csv).toContain('自我覺察_答對率');
    expect(csv).toContain('人際技巧_答對率');
    expect(csv).toContain('共好_齊心協力次數,共好_彼此扶持次數,共好_獨享果實次數,救援成功次數,是否MVP,團隊勝敗,題庫包名稱,日期');
    expect(csv).toContain('社會情緒學習驗收（示範題庫）');
    expect(csv).toContain('獲勝（已穩住守護獸）');
  });
});

import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  normalizeQuestionPack,
  parseAndValidateCSVPack,
  drawQuestions,
} from '../src/engine/questionBank.js';

const selPackRaw = JSON.parse(
  fs.readFileSync(path.resolve('public/packs/sel_assessment.json'), 'utf8'),
);
const twPackRaw = JSON.parse(
  fs.readFileSync(path.resolve('public/packs/taiwan_knowledge.json'), 'utf8'),
);

describe('questionBank 題庫載入、CSV 匯入與抽題測試', () => {
  it('SEL 示範包與臺灣常識備用包皆含 60 題且可正常抽 10 題不重複', () => {
    const selPack = normalizeQuestionPack(selPackRaw, { isDemo: true });
    const twPack = normalizeQuestionPack(twPackRaw, { isDemo: true });
    expect(selPack.questions).toHaveLength(60);
    expect(twPack.questions).toHaveLength(60);

    const drawRes = drawQuestions(selPack);
    expect(drawRes.ok).toBe(true);
    expect(drawRes.questions).toHaveLength(10);
    const ids = new Set(drawRes.questions.map((q) => q.id));
    expect(ids.size).toBe(10);

    // 驗證難度配比 3 / 4 / 3
    expect(drawRes.questions.filter((q) => q.difficulty === 1)).toHaveLength(3);
    expect(drawRes.questions.filter((q) => q.difficulty === 2)).toHaveLength(4);
    expect(drawRes.questions.filter((q) => q.difficulty === 3)).toHaveLength(3);
  });

  it('篩選後某難度題數不足時明確回報缺幾題，不私自替補', () => {
    const selPack = normalizeQuestionPack(selPackRaw, { isDemo: true });
    // 單選一個分類通常僅 10 題（困難約 2-3 題），要求 5 題困難應明確報錯
    const drawRes = drawQuestions(selPack, {
      categories: ['自我覺察'],
      distribution: { 1: 2, 2: 3, 3: 5 },
    });
    expect(drawRes.ok).toBe(false);
    expect(drawRes.missing[3]).toBeGreaterThan(0);
    expect(drawRes.error).toContain('困難缺');
  });

  it('正確匯入含 UTF-8 BOM、引號內逗號、A-D 與 1-4 答案的 CSV', () => {
    const header = 'id,category,type,difficulty,question,option_a,option_b,option_c,option_d,correct,explanation,source,image_url,tags';
    const rows = Array.from({ length: 10 }, (_, i) => {
      if (i === 0) {
        return `c-${i + 1},自我覺察,true_false,1,"情緒沒有對錯，只有真實的感受。",是,否,,,1,"包含逗號, 的解析",工具箱,,覺察`;
      }
      const ans = i % 2 === 0 ? 'B' : '3';
      return `c-${i + 1},人際技巧,choice,${(i % 3) + 1},"題目 ${i + 1} ""引號測試""",甲,乙,丙,丁,${ans},解析,來源,,`;
    });
    const csvWithBom = `\uFEFF${header}\r\n${rows.join('\r\n')}`;
    const res = parseAndValidateCSVPack(csvWithBom, '測試匯入包');
    expect(res.ok).toBe(true);
    expect(res.pack.questions).toHaveLength(10);
    expect(res.pack.questions[0].correct_index).toBe(0);
    expect(res.pack.questions[1].correct_index).toBe(2); // '3' -> index 2
    expect(res.pack.questions[2].correct_index).toBe(1); // 'B' -> index 1
  });

  it('錯誤 CSV 逐列指出錯誤原因（缺欄位、答案超範圍、難度錯誤、選項重複、是非題不合法、少於 10 題）', () => {
    const header = 'id,category,type,difficulty,question,option_a,option_b,option_c,option_d,correct,explanation,source,image_url,tags';
    const badRows = [
      'bad-1,自我覺察,choice,4,難度錯誤題,A,B,C,D,A,,,',
      'bad-2,自我覺察,choice,1,選項重複題,相同,相同,C,D,E,,,',
      'bad-3,,true_false,1,是非題多填選項與缺分類,是,否,多餘,,2,,,',
    ];
    const res = parseAndValidateCSVPack(`${header}\n${badRows.join('\n')}`);
    expect(res.ok).toBe(false);
    expect(res.pack).toBeNull();
    expect(res.errors.some((e) => e.includes('第 2 列') && e.includes('difficulty'))).toBe(true);
    expect(res.errors.some((e) => e.includes('第 3 列') && e.includes('重複'))).toBe(true);
    expect(res.errors.some((e) => e.includes('第 3 列') && e.includes('超出範圍'))).toBe(true);
    expect(res.errors.some((e) => e.includes('第 4 列') && e.includes('是非題不可填寫'))).toBe(true);
    expect(res.errors.some((e) => e.includes('少於開局所需的 10 題'))).toBe(true);
  });
});

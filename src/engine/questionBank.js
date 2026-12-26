import { GAME_CONFIG } from '../config/gameConfig.js';

const STORAGE_KEY_CUSTOM_PACKS = 'tongzhou_custom_packs_v1';

/**
 * 標準化題庫包格式（相容 name / pack_name 與 choice / choice4）
 */
export function normalizeQuestionPack(raw, { isDemo = false, idOverride = null } = {}) {
  const packId = idOverride || raw.pack_id || `pack-${Date.now()}`;
  const packName = (raw.name || raw.pack_name || '未命名題庫').trim();
  const version = String(raw.version || '1.0');
  const questions = (raw.questions || []).map((q) => ({
    id: String(q.id || '').trim(),
    category: String(q.category || '').trim(),
    type: q.type === 'choice4' ? 'choice' : String(q.type || 'choice').trim(),
    difficulty: Number(q.difficulty),
    question: String(q.question || '').trim(),
    options: Array.isArray(q.options) ? q.options.map((o) => String(o).trim()) : [],
    correct_index: Number(q.correct_index),
    explanation: String(q.explanation || '').trim(),
    source: String(q.source || '').trim(),
    image_url: String(q.image_url || '').trim(),
    tags: Array.isArray(q.tags) ? q.tags : [],
  }));

  return {
    pack_id: packId,
    name: packName,
    version,
    isDemo,
    questions,
  };
}

/**
 * 解析 CSV 文字（支援 UTF-8 BOM、引號內逗號與換行、"" 跳脫）
 */
export function parseCSVRows(csvText) {
  const text = csvText.replace(/^\uFEFF/, '');
  const rows = [];
  let currentRow = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

/**
 * 解析與逐列驗證 CSV 題庫（不可默默丟棄錯誤列）
 */
export function parseAndValidateCSVPack(csvText, packName = '自訂匯入題庫') {
  const rows = parseCSVRows(csvText);
  if (rows.length < 2) {
    return {
      ok: false,
      errors: ['CSV 檔案沒有資料列（至少需含標題列與 10 題）。'],
      pack: null,
    };
  }

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const requiredHeaders = [
    'id',
    'category',
    'type',
    'difficulty',
    'question',
    'option_a',
    'option_b',
    'option_c',
    'option_d',
    'correct',
  ];
  const missingHeaders = requiredHeaders.filter((h) => !headers.includes(h));
  if (missingHeaders.length > 0) {
    return {
      ok: false,
      errors: [`標題列缺少必要欄位：${missingHeaders.join(', ')}`],
      pack: null,
    };
  }

  const idx = (name) => headers.indexOf(name);
  const errors = [];
  const questions = [];
  const seenIds = new Set();

  for (let r = 1; r < rows.length; r += 1) {
    const row = rows[r];
    const rowNum = r + 1; // 1-based CSV row number
    const get = (col) => {
      const i = idx(col);
      return i >= 0 && i < row.length ? row[i].trim() : '';
    };

    const id = get('id');
    const category = get('category');
    const rawType = get('type');
    const type = rawType === 'choice4' ? 'choice' : rawType;
    const diffRaw = get('difficulty');
    const difficulty = Number(diffRaw);
    const question = get('question');
    const optA = get('option_a');
    const optB = get('option_b');
    const optC = get('option_c');
    const optD = get('option_d');
    const correctRaw = get('correct').toUpperCase();
    const explanation = get('explanation');
    const source = get('source');
    const imageUrl = get('image_url');
    const tagsRaw = get('tags');

    const label = `第 ${rowNum} 列${id ? `（${id}）` : ''}`;

    if (!id) errors.push(`${label}：缺少 id`);
    else if (seenIds.has(id)) errors.push(`${label}：id「${id}」重複`);
    seenIds.add(id);

    if (!category) errors.push(`${label}：缺少 category（分類）`);
    if (!question) errors.push(`${label}：缺少 question（題目）`);

    if (!['choice', 'true_false', 'image_choice'].includes(type)) {
      errors.push(`${label}：type「${rawType}」不合法（僅支援 choice / choice4 / true_false / image_choice）`);
    }

    if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 3) {
      errors.push(`${label}：difficulty「${diffRaw}」必須為 1、2 或 3`);
    }

    let options = [];
    if (type === 'true_false') {
      if (!optA || !optB) {
        errors.push(`${label}：是非題必須填寫 option_a 與 option_b`);
      } else if (optC || optD) {
        errors.push(`${label}：是非題不可填寫 option_c 或 option_d`);
      } else {
        options = [optA, optB];
      }
    } else {
      options = [optA, optB, optC, optD];
      if (options.some((o) => !o)) {
        errors.push(`${label}：四選一題型必須填滿 option_a 至 option_d`);
      }
    }

    // 檢查選項重複
    if (options.length > 0 && options.every(Boolean)) {
      const normalizedOpts = options.map((o) => o.toLowerCase());
      if (new Set(normalizedOpts).size !== normalizedOpts.length) {
        errors.push(`${label}：選項內容有重複`);
      }
    }

    // 檢查正確答案（支援 A-D 或 1-4）
    const letterMap = { A: 0, B: 1, C: 2, D: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
    const correctIndex = letterMap[correctRaw];
    const maxIndex = type === 'true_false' ? 1 : 3;
    if (correctIndex === undefined || correctIndex > maxIndex) {
      errors.push(`${label}：correct「${get('correct')}」超出範圍（${type === 'true_false' ? '僅支援 A/B 或 1/2' : '僅支援 A-D 或 1-4'}）`);
    }

    questions.push({
      id,
      category,
      type,
      difficulty,
      question,
      options,
      correct_index: correctIndex ?? 0,
      explanation,
      source,
      image_url: imageUrl,
      tags: tagsRaw ? tagsRaw.split(/[;,|]/).map((t) => t.trim()).filter(Boolean) : [],
    });
  }

  if (questions.length < GAME_CONFIG.QUESTIONS_PER_GAME) {
    errors.push(`題庫總題數為 ${questions.length} 題，少於開局所需的 ${GAME_CONFIG.QUESTIONS_PER_GAME} 題。`);
  }

  if (errors.length > 0) {
    return { ok: false, errors, pack: null };
  }

  return {
    ok: true,
    errors: [],
    pack: normalizeQuestionPack(
      {
        pack_id: `custom-${Date.now()}`,
        name: packName.trim() || '自訂匯入題庫',
        version: '1.0',
        questions,
      },
      { isDemo: false },
    ),
  };
}

/**
 * 取得題庫中的所有分類與各難度題數統計
 */
export function getPackStats(pack, selectedCategories = []) {
  const categories = [...new Set(pack.questions.map((q) => q.category))];
  const pool =
    selectedCategories.length > 0
      ? pack.questions.filter((q) => selectedCategories.includes(q.category))
      : pack.questions;

  const byDifficulty = { 1: 0, 2: 0, 3: 0 };
  for (const q of pool) {
    if (byDifficulty[q.difficulty] !== undefined) {
      byDifficulty[q.difficulty] += 1;
    }
  }
  return { categories, totalInPool: pool.length, byDifficulty };
}

/**
 * Fisher-Yates 洗牌
 */
export function shuffleArray(arr, rng = Math.random) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 洗牌單題選項並同步更新 correct_index
 */
export function shuffleQuestionOptions(question, rng = Math.random) {
  if (question.type === 'true_false') {
    return { ...question, options: [...question.options] };
  }
  const indexed = question.options.map((text, idx) => ({ text, isCorrect: idx === question.correct_index }));
  const shuffled = shuffleArray(indexed, rng);
  return {
    ...question,
    options: shuffled.map((o) => o.text),
    correct_index: shuffled.findIndex((o) => o.isCorrect),
  };
}

/**
 * 依分類與難度配比抽 10 題（不重複、選項洗牌；不足時明確回報缺幾題）
 */
export function drawQuestions(
  pack,
  {
    categories = [],
    distribution = GAME_CONFIG.DEFAULT_DIFFICULTY_DISTRIBUTION,
    rng = Math.random,
  } = {},
) {
  const pool =
    categories.length > 0
      ? pack.questions.filter((q) => categories.includes(q.category))
      : pack.questions;

  const byDiff = {
    1: pool.filter((q) => q.difficulty === 1),
    2: pool.filter((q) => q.difficulty === 2),
    3: pool.filter((q) => q.difficulty === 3),
  };

  const missing = {};
  for (const diff of [1, 2, 3]) {
    const needed = Number(distribution[diff] || 0);
    if (byDiff[diff].length < needed) {
      missing[diff] = needed - byDiff[diff].length;
    }
  }

  if (Object.keys(missing).length > 0) {
    const details = Object.entries(missing)
      .map(([d, count]) => `${GAME_CONFIG.DIFFICULTY_LABELS[d]}缺 ${count} 題`)
      .join('、');
    return {
      ok: false,
      error: `篩選後題數不足（${details}），請調整分類或難度配比。`,
      missing,
      questions: [],
    };
  }

  const picked = [];
  for (const diff of [1, 2, 3]) {
    const needed = Number(distribution[diff] || 0);
    const chosen = shuffleArray(byDiff[diff], rng).slice(0, needed);
    picked.push(...chosen);
  }

  const finalQuestions = shuffleArray(picked, rng).map((q) => shuffleQuestionOptions(q, rng));
  return { ok: true, error: null, missing: {}, questions: finalQuestions };
}

/**
 * localStorage 自訂題庫存取
 */
export function loadCustomPacks(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY_CUSTOM_PACKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((p) => normalizeQuestionPack(p, { isDemo: false })) : [];
  } catch {
    return [];
  }
}

export function saveCustomPacks(packs, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return;
  storage.setItem(STORAGE_KEY_CUSTOM_PACKS, JSON.stringify(packs.filter((p) => !p.isDemo)));
}

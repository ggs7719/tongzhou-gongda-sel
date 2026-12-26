import './styles/theme.css';
import { GAME_CONFIG } from './config/gameConfig.js';
import {
  normalizeQuestionPack,
  parseAndValidateCSVPack,
  getPackStats,
  drawQuestions,
  loadCustomPacks,
  saveCustomPacks,
} from './engine/questionBank.js';
import {
  createGameState,
  getCurrentQuestion,
  getCurrentPlayer,
  getRescuerPlayer,
  useAwarenessEnergyHint,
  submitMainAnswer,
  submitCoOpSplit,
  submitRescueAction,
  finishExplanation,
  getResultSummary,
} from './engine/gameEngine.js';
import {
  getAIThinkDelayMs,
  shouldAIUseEnergy,
  decideAIAnswer,
  decideAICoOpSplit,
  decideAIRescue,
} from './engine/aiPlayer.js';
import { downloadReportCSV } from './engine/reportExport.js';
import { soundManager } from './audio/soundManager.js';
import { AVATAR_SVGS, SPLIT_ICONS, IMAGE_PLACEHOLDER_SVG } from './ui/icons.js';

const STORAGE_KEY_PREFS = 'tongzhou_prefs_v1';

const appEl = document.getElementById('app');

const defaultPlayers = [
  { id: 'p1', name: '玩家 1', isAI: false, aiPersonality: 'team', color: '#14b8a6', avatar: 'leaf' },
  { id: 'p2', name: '小綠 AI', isAI: true, aiPersonality: 'team', color: '#f472b6', avatar: 'tea' },
  { id: 'p3', name: '暖暖 AI', isAI: true, aiPersonality: 'support', color: '#f59e0b', avatar: 'book' },
];

const ui = {
  screen: 'menu', // 'menu' | 'tutorial' | 'setup' | 'battle' | 'result'
  versionText: '',
  demoPacks: [],
  customPacks: loadCustomPacks(),
  prefs: loadPrefs(),
  gameState: null,
  timerId: null,
  aiTimerId: null,
  remainingSec: GAME_CONFIG.ANSWER_TIME_LIMIT_SEC,
  guardianAnim: 'float', // 'float' | 'shake'
  tutorialStep: 0,
  setupError: '',
  modal: null, // null | 'settings' | 'banks' | 'confirm_exit'
  bankErrors: [],
  bankSuccess: '',
  supportSelectPending: false,
};

function loadPrefs() {
  const fallback = {
    players: defaultPlayers,
    selectedPackId: 'sel-assessment-demo',
    selectedCategories: [],
    distribution: { ...GAME_CONFIG.DEFAULT_DIFFICULTY_DISTRIBUTION },
    bossMaxHp: GAME_CONFIG.BOSS_MAX_HP,
    largeText: false,
    reducedMotion: false,
    tutorialSeen: false,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PREFS);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function savePrefs() {
  try {
    localStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify(ui.prefs));
  } catch {
    // ignore
  }
}

function applyBodyPrefs() {
  document.documentElement.classList.toggle('large-text', Boolean(ui.prefs.largeText));
  document.documentElement.classList.toggle('reduced-motion', Boolean(ui.prefs.reducedMotion));
}

function getAllPacks() {
  return [...ui.demoPacks, ...ui.customPacks];
}

function getSelectedPack() {
  const packs = getAllPacks();
  return packs.find((p) => p.pack_id === ui.prefs.selectedPackId) || packs[0] || null;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function clearTimers() {
  if (ui.timerId) {
    clearInterval(ui.timerId);
    ui.timerId = null;
  }
  if (ui.aiTimerId) {
    clearTimeout(ui.aiTimerId);
    ui.aiTimerId = null;
  }
}

async function init() {
  applyBodyPrefs();
  try {
    const [verRes, selRes, twRes] = await Promise.allSettled([
      fetch('./version.json', { cache: 'no-store' }),
      fetch('./packs/sel_assessment.json'),
      fetch('./packs/taiwan_knowledge.json'),
    ]);

    if (verRes.status === 'fulfilled' && verRes.value.ok) {
      const vData = await verRes.value.json();
      ui.versionText = vData.version || '';
    }
    const demos = [];
    if (selRes.status === 'fulfilled' && selRes.value.ok) {
      demos.push(normalizeQuestionPack(await selRes.value.json(), { isDemo: true, idOverride: 'sel-assessment-demo' }));
    }
    if (twRes.status === 'fulfilled' && twRes.value.ok) {
      demos.push(normalizeQuestionPack(await twRes.value.json(), { isDemo: true, idOverride: 'taiwan-common-knowledge-demo' }));
    }
    ui.demoPacks = demos;
  } catch {
    // ignore fetch failures
  }
  render();
}

function startTurnTimer() {
  clearTimers();
  const state = ui.gameState;
  if (!state || state.phase !== 'question') return;

  ui.remainingSec = GAME_CONFIG.ANSWER_TIME_LIMIT_SEC;
  const activePlayer = getCurrentPlayer(state);
  const question = getCurrentQuestion(state);

  ui.timerId = setInterval(() => {
    ui.remainingSec = Math.max(0, ui.remainingSec - 1);
    const badge = document.getElementById('timer-badge');
    if (badge) {
      badge.textContent = `${ui.remainingSec}s`;
      badge.classList.toggle('warning', ui.remainingSec <= GAME_CONFIG.TIMER_WARNING_SEC);
    }
    if (ui.remainingSec <= 0) {
      clearTimers();
      handleMainAnswer(null);
    }
  }, 1000);

  if (activePlayer.isAI) {
    const delay = getAIThinkDelayMs();
    ui.aiTimerId = setTimeout(() => {
      if (!ui.gameState || ui.gameState.phase !== 'question') return;
      if (shouldAIUseEnergy(activePlayer, question, state)) {
        useAwarenessEnergyHint(state);
        render();
      }
      const { optionIndex, elapsedSec } = decideAIAnswer(
        activePlayer,
        question,
        state.turnState.eliminatedIndices,
      );
      clearTimers();
      handleMainAnswer(optionIndex, elapsedSec);
    }, delay);
  }
}

function handleMainAnswer(optionIndex, forcedElapsed = null) {
  clearTimers();
  const state = ui.gameState;
  if (!state || state.phase !== 'question') return;

  const elapsed =
    forcedElapsed !== null ? forcedElapsed : Math.max(0.5, GAME_CONFIG.ANSWER_TIME_LIMIT_SEC - ui.remainingSec);

  submitMainAnswer(state, optionIndex, elapsed);

  if (state.turnState.isCorrect) {
    soundManager.playCorrect();
    ui.guardianAnim = 'shake';
    setTimeout(() => {
      ui.guardianAnim = 'float';
      render();
    }, 450);

    if (state.phase === 'coop_split' && getCurrentPlayer(state).isAI) {
      ui.aiTimerId = setTimeout(() => {
        if (!ui.gameState || ui.gameState.phase !== 'coop_split') return;
        const active = getCurrentPlayer(state);
        const { splitId, supportTargetId } = decideAICoOpSplit(
          active,
          state.players,
          state.teamStability,
          state.teamMaxStability,
        );
        handleSplitChoice(splitId, supportTargetId);
      }, GAME_CONFIG.AI_SPLIT_DELAY_MS);
    }
  } else {
    soundManager.playWrong();
    if (state.turnState.triggeredSkill) {
      soundManager.playSkill();
    }
    if (state.phase === 'rescue_prompt') {
      const { player: rescuer } = getRescuerPlayer(state);
      if (rescuer.isAI) {
        ui.aiTimerId = setTimeout(() => {
          if (!ui.gameState || ui.gameState.phase !== 'rescue_prompt') return;
          const choice = decideAIRescue(
            rescuer,
            getCurrentQuestion(state),
            state.turnState.eliminatedIndices,
          );
          handleRescueChoice(choice);
        }, GAME_CONFIG.AI_SPLIT_DELAY_MS + 400);
      }
    }
  }

  render();
}

function handleSplitChoice(splitId, supportTargetId = null) {
  clearTimers();
  const state = ui.gameState;
  if (!state || state.phase !== 'coop_split') return;

  if (splitId === 'support' && !supportTargetId && state.players.length > 2) {
    ui.supportSelectPending = true;
    render();
    return;
  }

  ui.supportSelectPending = false;
  submitCoOpSplit(state, splitId, supportTargetId);
  soundManager.playSplit();
  render();
}

function handleRescueChoice(optionIndex) {
  clearTimers();
  const state = ui.gameState;
  if (!state || state.phase !== 'rescue_prompt') return;
  submitRescueAction(state, optionIndex);
  if (state.turnState.rescueSuccess) {
    soundManager.playRescue();
  } else {
    soundManager.playWrong();
    if (state.turnState.triggeredSkill) {
      soundManager.playSkill();
    }
  }
  render();
}

function handleFinishExplanation() {
  clearTimers();
  const state = ui.gameState;
  if (!state) return;
  finishExplanation(state);
  if (state.phase === 'finished') {
    if (state.outcome === 'win') {
      soundManager.playWin();
    } else {
      soundManager.playLose();
    }
    ui.screen = 'result';
    render();
  } else {
    render();
    startTurnTimer();
  }
}

function startGameFromSetup() {
  const pack = getSelectedPack();
  if (!pack) {
    ui.setupError = '找不到可用的題庫包。';
    render();
    return;
  }
  if (!ui.prefs.players.some((p) => !p.isAI)) {
    ui.setupError = '至少需要 1 位真人玩家才能開局。';
    render();
    return;
  }

  const draw = drawQuestions(pack, {
    categories: ui.prefs.selectedCategories,
    distribution: ui.prefs.distribution,
  });
  if (!draw.ok) {
    ui.setupError = draw.error;
    render();
    return;
  }

  ui.setupError = '';
  savePrefs();
  ui.gameState = createGameState({
    players: ui.prefs.players,
    questions: draw.questions,
    packName: pack.name,
    bossMaxHp: Number(ui.prefs.bossMaxHp) || GAME_CONFIG.BOSS_MAX_HP,
  });
  ui.screen = 'battle';
  ui.supportSelectPending = false;
  render();
  startTurnTimer();
}

function renderTopControls(showExit = false) {
  return `
    <div class="top-bar">
      <div style="display:flex;gap:8px;align-items:center;">
        ${showExit ? `<button class="btn btn-secondary" data-action="ask-exit">離開對局</button>` : `<span class="tag-pill">溫柔共學森林</span>`}
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-secondary" data-action="toggle-mute" aria-label="靜音切換">
          ${soundManager.muted ? '🔇 靜音' : '🔊 音效'}
        </button>
        <button class="btn btn-secondary" data-action="open-settings">⚙️ 設定</button>
      </div>
    </div>
  `;
}

function renderVersionFooter() {
  if (!ui.versionText) return '';
  return `<div class="version-tag">版本 ${escapeHtml(ui.versionText)}</div>`;
}

function renderMenu() {
  return `
    ${renderTopControls(false)}
    <div class="card" style="text-align:center;padding:24px 18px;">
      <img src="./assets/guardian-normal-v1.webp" alt="情緒守護獸" class="guardian-img hero anim-float" />
      <h1 style="margin:8px 0 4px;font-size:28px;">同舟共答</h1>
      <p style="margin:0 0 14px;color:var(--text-muted);font-size:var(--font-body);">
        2–4 人半合作共學問答｜穩住情緒守護獸，贏了再比共學之星
      </p>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <button class="btn btn-primary btn-block" data-action="go-start">開始遊戲</button>
        <button class="btn btn-secondary btn-block" data-action="open-banks">📚 題庫管理（SEL 驗收 / 匯入 CSV）</button>
        <button class="btn btn-secondary btn-block" data-action="open-tutorial">📖 查看 30 秒玩法教學</button>
      </div>
      <div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;">
        <span class="tag-pill">A 半合作共好分潤（已上線）</span>
        <span class="tag-pill" style="background:#f1f5f9;color:#64748b;">B 純合作打王（預計）</span>
        <span class="tag-pill" style="background:#f1f5f9;color:#64748b;">C 純競爭搶答（預計）</span>
      </div>
    </div>
    ${renderVersionFooter()}
  `;
}

function renderTutorial() {
  const cards = [
    {
      title: '1. 一起穩住情緒守護獸',
      desc: '2–4 人輪流作答 10 題。答對減少守護獸情緒強度，答錯會扣減「團隊穩定度」。穩定度歸 0 全員落敗！',
      img: './assets/guardian-normal-v1.webp',
    },
    {
      title: '2. 答對後選擇「共好分潤」',
      desc: '齊心協力（高傷害）、彼此扶持（補團隊穩定度＋隊友加分）、獨享果實（自己高分但傷害較低）。合作還是衝分？',
      img: './assets/guardian-hit-v1.webp',
    },
    {
      title: '3. 團隊贏了才頒「共學之星」',
      desc: '先安撫守護獸取得團隊勝利，個人總分最高者才獲得 MVP！別忘了善用「覺察能量」與 2 張「救援卡」。',
      img: './assets/guardian-calm-v1.webp',
    },
  ];
  const card = cards[ui.tutorialStep] || cards[0];
  return `
    ${renderTopControls(false)}
    <div class="card" style="text-align:center;padding:22px 18px;">
      <div class="tag-pill">玩法教學 ${ui.tutorialStep + 1} / 3</div>
      <img src="${card.img}" alt="${escapeHtml(card.title)}" class="guardian-img hero" style="margin:12px auto;" />
      <h2 style="margin:4px 0 8px;">${escapeHtml(card.title)}</h2>
      <p style="margin:0 0 18px;line-height:1.6;color:var(--text-muted);">${escapeHtml(card.desc)}</p>
      <div style="display:flex;gap:10px;">
        <button class="btn btn-secondary" style="flex:1;" data-action="skip-tutorial">跳過教學</button>
        <button class="btn btn-primary" style="flex:2;" data-action="next-tutorial">
          ${ui.tutorialStep < 2 ? '下一張' : '前往開局設定'}
        </button>
      </div>
    </div>
    ${renderVersionFooter()}
  `;
}

function renderSetup() {
  const packs = getAllPacks();
  const pack = getSelectedPack();
  const stats = pack ? getPackStats(pack, ui.prefs.selectedCategories) : { categories: [], byDifficulty: { 1: 0, 2: 0, 3: 0 } };
  const totalDraw =
    Number(ui.prefs.distribution[1]) + Number(ui.prefs.distribution[2]) + Number(ui.prefs.distribution[3]);

  return `
    ${renderTopControls(false)}
    <div class="card" style="display:flex;flex-direction:column;gap:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h2 style="margin:0;font-size:20px;">開局設定</h2>
        <button class="btn btn-secondary" data-action="back-menu">回主選單</button>
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong>玩家人數（${ui.prefs.players.length} 人）</strong>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-secondary" data-action="set-player-count" data-count="2" ${ui.prefs.players.length === 2 ? 'style="border-color:var(--teal-primary);background:#f0fdfa;"' : ''}>2人</button>
            <button class="btn btn-secondary" data-action="set-player-count" data-count="3" ${ui.prefs.players.length === 3 ? 'style="border-color:var(--teal-primary);background:#f0fdfa;"' : ''}>3人</button>
            <button class="btn btn-secondary" data-action="set-player-count" data-count="4" ${ui.prefs.players.length === 4 ? 'style="border-color:var(--teal-primary);background:#f0fdfa;"' : ''}>4人</button>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${ui.prefs.players
            .map(
              (p, idx) => `
            <div style="display:flex;gap:8px;align-items:center;background:#f8fafc;padding:8px;border-radius:12px;">
              <button class="avatar-circle" style="background:${p.color};border:none;cursor:pointer;" data-action="cycle-avatar" data-idx="${idx}" title="點擊更換頭像與顏色">
                ${AVATAR_SVGS[p.avatar] || AVATAR_SVGS.leaf}
              </button>
              <input type="text" value="${escapeHtml(p.name)}" maxlength="12" data-player-name="${idx}"
                style="flex:1;min-height:44px;padding:6px 10px;border-radius:10px;border:1px solid #cbd5e1;font-size:15px;" />
              <select data-player-role="${idx}" style="min-height:44px;padding:6px;border-radius:10px;border:1px solid #cbd5e1;font-size:14px;">
                <option value="human" ${!p.isAI ? 'selected' : ''}>真人</option>
                <option value="ai-team" ${p.isAI && p.aiPersonality === 'team' ? 'selected' : ''}>AI 團隊型</option>
                <option value="ai-support" ${p.isAI && p.aiPersonality === 'support' ? 'selected' : ''}>AI 支援型</option>
                <option value="ai-solo" ${p.isAI && p.aiPersonality === 'solo' ? 'selected' : ''}>AI 衝分型</option>
              </select>
            </div>
          `,
            )
            .join('')}
        </div>
      </div>

      <div>
        <label style="font-weight:700;display:block;margin-bottom:6px;">題庫包</label>
        <select id="pack-select" style="width:100%;min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid #cbd5e1;font-size:15px;">
          ${packs.map((pk) => `<option value="${escapeHtml(pk.pack_id)}" ${pack?.pack_id === pk.pack_id ? 'selected' : ''}>${escapeHtml(pk.name)}（${pk.questions.length} 題）</option>`).join('')}
        </select>
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong>分類篩選（不選＝全部分類）</strong>
          <button class="btn btn-secondary" style="min-height:36px;padding:4px 10px;font-size:13px;" data-action="clear-categories">全選</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${stats.categories
            .map((cat) => {
              const checked = ui.prefs.selectedCategories.includes(cat);
              return `<button class="btn ${checked ? 'btn-primary' : 'btn-secondary'}" style="min-height:38px;padding:6px 12px;font-size:13px;" data-action="toggle-cat" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`;
            })
            .join('')}
        </div>
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
          <strong>難度配比（合計 ${totalDraw} 題）</strong>
          <span style="font-size:12px;color:var(--text-muted);">池中可用：簡${stats.byDifficulty[1]} / 中${stats.byDifficulty[2]} / 難${stats.byDifficulty[3]}</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
          ${[1, 2, 3]
            .map(
              (d) => `
            <label style="background:#f8fafc;padding:8px;border-radius:12px;text-align:center;font-size:13px;">
              ${GAME_CONFIG.DIFFICULTY_LABELS[d]}
              <input type="number" min="0" max="10" value="${ui.prefs.distribution[d]}" data-diff-input="${d}"
                style="width:100%;margin-top:4px;min-height:40px;text-align:center;border-radius:8px;border:1px solid #cbd5e1;font-size:16px;font-weight:700;" />
            </label>
          `,
            )
            .join('')}
        </div>
      </div>

      <div>
        <strong style="display:block;margin-bottom:6px;">守護獸情緒強度（平衡校準）</strong>
        <div style="display:flex;gap:8px;">
          ${[65, 70, 75]
            .map(
              (hp) => `
            <button class="btn ${Number(ui.prefs.bossMaxHp) === hp ? 'btn-primary' : 'btn-secondary'}" style="flex:1;" data-action="set-boss-hp" data-hp="${hp}">${hp}</button>
          `,
            )
            .join('')}
        </div>
      </div>

      ${ui.setupError ? `<div class="error-box">⚠️ ${escapeHtml(ui.setupError)}</div>` : ''}

      <button class="btn btn-primary btn-block" data-action="start-battle" ${totalDraw !== 10 ? 'disabled' : ''}>
        ${totalDraw !== 10 ? `請將難度總題數設為 10 題（目前 ${totalDraw} 題）` : '出發！進入共學森林'}
      </button>
    </div>
    ${renderVersionFooter()}
  `;
}

function getGuardianImageForState(state) {
  if (state.outcome === 'win') return './assets/guardian-calm-v1.webp';
  if (state.turnState.triggeredSkill) return './assets/guardian-skill-v1.webp';
  if (state.turnState.isCorrect || state.turnState.rescueSuccess) return './assets/guardian-hit-v1.webp';
  return './assets/guardian-normal-v1.webp';
}

function renderBattle() {
  const state = ui.gameState;
  const q = getCurrentQuestion(state);
  const active = getCurrentPlayer(state);
  const bossPct = Math.max(0, Math.round((state.bossHp / state.bossMaxHp) * 100));
  const stabPct = Math.max(0, Math.round((state.teamStability / state.teamMaxStability) * 100));

  const optionLabels = q.type === 'true_false' ? ['○', '✕'] : ['A', 'B', 'C', 'D'];
  const canUseEnergy =
    state.phase === 'question' &&
    !active.isAI &&
    q.type !== 'true_false' &&
    !state.turnState.hintUsed &&
    active.energy >= GAME_CONFIG.ENERGY_HINT_COST;

  return `
    ${renderTopControls(true)}

    <!-- 1. 題目（資訊優先序最高） -->
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <span class="tag-pill">第 ${state.currentQuestionIndex + 1} / ${state.totalQuestions} 題｜${escapeHtml(q.category)}</span>
        <span class="tag-pill" style="background:#fef3c7;color:#92400e;">${GAME_CONFIG.DIFFICULTY_LABELS[q.difficulty]}（基礎傷害 ${GAME_CONFIG.DIFFICULTY_DAMAGE[q.difficulty]}）</span>
      </div>
      <p class="question-text">${escapeHtml(q.question)}</p>
      ${
        q.image_url
          ? `<div id="q-img-wrap" style="margin-top:10px;text-align:center;">
               <img src="${escapeHtml(q.image_url)}" alt="題目附圖" style="max-width:100%;max-height:180px;border-radius:12px;"
                 onerror="this.parentElement.innerHTML='${IMAGE_PLACEHOLDER_SVG.replace(/'/g, "\\'")}';" />
             </div>`
          : ''
      }
    </div>

    ${
      active.isAI && state.phase === 'question'
        ? `<div class="ai-banner">🤖 輪到 ${escapeHtml(active.name)}（${GAME_CONFIG.AI_PERSONALITIES[active.aiPersonality]?.label}）思考作答中，請勿代點</div>`
        : `<div style="text-align:center;font-weight:800;font-size:15px;color:var(--teal-dark);">輪到：${escapeHtml(active.name)} 作答</div>`
    }

    <!-- 2. 選項 -->
    <div class="options-list">
      ${q.options
        .map((opt, idx) => {
          const isEliminated = state.turnState.eliminatedIndices.includes(idx);
          const disabled = state.phase !== 'question' || active.isAI || isEliminated;
          return `
            <button class="option-btn ${isEliminated ? 'eliminated' : ''}" data-action="answer-option" data-idx="${idx}" ${disabled ? 'disabled' : ''}>
              <span class="option-badge badge-${idx}">${optionLabels[idx] || idx + 1}</span>
              <span>${escapeHtml(opt)}</span>
            </button>
          `;
        })
        .join('')}
    </div>

    <!-- 3. 倒數與覺察能量 -->
    <div class="card" style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;">
      <div style="display:flex;align-items:center;gap:10px;">
        <span id="timer-badge" class="timer-badge ${ui.remainingSec <= GAME_CONFIG.TIMER_WARNING_SEC ? 'warning' : ''}">${ui.remainingSec}s</span>
        <span style="font-size:13px;color:var(--text-muted);">救援卡：<strong>${state.rescueCardsRemaining}</strong> 張</span>
      </div>
      <button class="btn btn-secondary" style="min-height:44px;font-size:13px;" data-action="use-energy" ${canUseEnergy ? '' : 'disabled'}>
        ✨ 覺察能量刪選項（${active.energy}/3）
      </button>
    </div>

    <!-- 4. 守護獸情緒強度 & 團隊穩定度 -->
    <div class="card" style="display:flex;align-items:center;gap:12px;padding:12px 14px;">
      <img src="${getGuardianImageForState(state)}" alt="情緒守護獸" class="guardian-img ${ui.guardianAnim === 'shake' ? 'anim-shake' : 'anim-float'}" style="width:76px;height:76px;" />
      <div style="flex:1;display:flex;flex-direction:column;gap:8px;">
        <div>
          <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:3px;">
            <span>情緒守護獸強度</span>
            <span>${state.bossHp} / ${state.bossMaxHp}</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${bossPct}%;background:var(--boss-coral);"></div></div>
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:3px;">
            <span>團隊穩定度</span>
            <span>${state.teamStability} / ${state.teamMaxStability}</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${stabPct}%;background:var(--stability-green);"></div></div>
        </div>
      </div>
    </div>

    <!-- 5. 玩家列 -->
    <div class="players-strip">
      ${state.players
        .map(
          (p, idx) => `
        <div class="player-chip ${idx === state.currentPlayerIndex ? 'active' : ''}">
          <span class="avatar-circle" style="background:${p.color};color:${p.color};">${AVATAR_SVGS[p.avatar] || AVATAR_SVGS.leaf}</span>
          <div style="min-width:0;">
            <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(p.name)}</div>
            <div style="color:var(--text-muted);">⭐ ${p.score} ｜ ⚡ ${p.energy}</div>
          </div>
        </div>
      `,
        )
        .join('')}
    </div>

    ${renderBattleOverlay(state)}
    ${renderVersionFooter()}
  `;
}

function renderBattleOverlay(state) {
  if (state.phase === 'coop_split') {
    const active = getCurrentPlayer(state);
    const allies = state.players.filter((p) => p.id !== active.id);

    if (ui.supportSelectPending && allies.length > 1) {
      return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-header">選擇要扶持的隊友（隊友 +2 分）</div>
            <div class="modal-body">
              ${allies
                .map(
                  (ally) => `
                <button class="btn btn-secondary btn-block" data-action="choose-support-target" data-id="${escapeHtml(ally.id)}">
                  扶持 ${escapeHtml(ally.name)}（目前 ${ally.score} 分）
                </button>
              `,
                )
                .join('')}
              <button class="btn btn-danger btn-block" data-action="cancel-support-target">返回重選分潤</button>
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">✅ 答對了！請選擇「共好分潤」</div>
          <div class="modal-body">
            <div style="font-size:14px;color:var(--text-muted);">
              ${escapeHtml(active.name)} 獲得覺察能量 +1${state.turnState.speedBonus > 0 ? `、速度獎勵 +${state.turnState.speedBonus} 分` : ''}。
              ${active.isAI ? '（AI 正在選擇分潤策略…）' : ''}
            </div>
            ${Object.values(GAME_CONFIG.COOP_SPLITS)
              .map(
                (sp) => `
              <button class="split-card" data-action="choose-split" data-split="${sp.id}" ${active.isAI ? 'disabled' : ''}>
                <div style="width:44px;height:44px;flex-shrink:0;">${SPLIT_ICONS[sp.id]}</div>
                <div>
                  <div style="font-weight:800;font-size:16px;">${sp.name}（${sp.subtitle}）</div>
                  <div style="font-size:13px;color:var(--text-muted);margin-top:2px;">${sp.summary}</div>
                </div>
              </button>
            `,
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  if (state.phase === 'rescue_prompt') {
    const q = getCurrentQuestion(state);
    const { player: rescuer } = getRescuerPlayer(state);
    const optionLabels = q.type === 'true_false' ? ['○', '✕'] : ['A', 'B', 'C', 'D'];
    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">🛟 啟動救援卡（剩餘 ${state.rescueCardsRemaining} 張）</div>
          <div class="modal-body">
            <div style="font-size:14px;">
              主答者未答對，輪到 <strong>${escapeHtml(rescuer.name)}</strong> 決定是否補答！
              <br/><span style="color:var(--text-muted);">救援成功：傷害 ×0.5、不扣穩定度、個人 +4 分（不進分潤）。</span>
            </div>
            <div style="font-weight:700;">${escapeHtml(q.question)}</div>
            <div class="options-list">
              ${q.options
                .map((opt, idx) => {
                  const excluded = state.turnState.eliminatedIndices.includes(idx);
                  return `
                    <button class="option-btn ${excluded ? 'eliminated' : ''}" data-action="rescue-answer" data-idx="${idx}" ${rescuer.isAI || excluded ? 'disabled' : ''}>
                      <span class="option-badge badge-${idx}">${optionLabels[idx] || idx + 1}</span>
                      <span>${escapeHtml(opt)}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>
            <button class="btn btn-danger btn-block" data-action="rescue-skip" ${rescuer.isAI ? 'disabled' : ''}>
              放棄救援（不耗卡，照常扣團隊穩定度）
            </button>
          </div>
        </div>
      </div>
    `;
  }

  if (state.phase === 'explanation') {
    const q = getCurrentQuestion(state);
    const ts = state.turnState;
    const ok = ts.isCorrect || ts.rescueSuccess;
    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <span>${ok ? '✅ 穩住進度！' : '❌ 守護獸反擊'}</span>
          </div>
          <div class="modal-body">
            ${
              ts.triggeredSkill
                ? `<div class="error-box">⚡ 守護獸技能發動：<strong>${escapeHtml(ts.triggeredSkill.name)}</strong>（${escapeHtml(ts.triggeredSkill.desc)}）</div>`
                : ''
            }
            <div style="background:#f0fdfa;padding:12px;border-radius:14px;">
              <div style="font-weight:800;color:var(--teal-dark);margin-bottom:4px;">正確答案：${escapeHtml(q.options[q.correct_index])}</div>
              <div style="font-size:14px;line-height:1.55;">${escapeHtml(q.explanation || '（無額外解析）')}</div>
              ${q.source ? `<div style="font-size:12px;color:var(--text-muted);margin-top:6px;">來源：${escapeHtml(q.source)}</div>` : ''}
            </div>
            <div style="font-size:14px;color:var(--text-muted);">
              本題傷害：<strong>${ts.damageDealt}</strong>｜團隊穩定度變化：<strong>${ts.stabilityDelta >= 0 ? `+${ts.stabilityDelta}` : ts.stabilityDelta}</strong>
            </div>
            <button class="btn btn-primary btn-block" data-action="next-question">
              ${state.outcome ? '查看結算結果' : '下一題'}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  return '';
}

function renderResult() {
  const state = ui.gameState;
  const summary = getResultSummary(state);
  const title = summary.isWin
    ? '🎉 成功穩住情緒守護獸！'
    : state.outcome === 'lose_stability'
      ? '💧 團隊穩定度歸零，下次再一起練習'
      : '⏳ 10 題結束尚未穩住，下次再一起練習';

  return `
    ${renderTopControls(false)}
    <div class="card" style="text-align:center;">
      <img src="${summary.isWin ? './assets/guardian-calm-v1.webp' : './assets/guardian-normal-v1.webp'}" alt="結算守護獸" class="guardian-img" />
      <h2 style="margin:6px 0 4px;">${title}</h2>
      <p style="margin:0 0 10px;color:var(--text-muted);font-size:14px;">
        題庫：${escapeHtml(state.packName)}｜剩餘情緒強度 ${state.bossHp}｜剩餘穩定度 ${state.teamStability}
      </p>
      ${
        summary.isWin && summary.mvps.length > 0
          ? `<div style="background:#fef3c7;color:#92400e;padding:10px;border-radius:14px;font-weight:800;margin-bottom:12px;">
               👑 共學之星（MVP）：${summary.mvps.map((m) => escapeHtml(m.name)).join('、')}（${summary.mvps[0].score} 分）
             </div>`
          : `<div style="background:#f1f5f9;color:#475569;padding:8px;border-radius:12px;font-size:13px;margin-bottom:12px;">
               團隊未獲勝，本局不頒發共學之星（MVP）
             </div>`
      }

      <div style="display:flex;flex-direction:column;gap:8px;text-align:left;">
        ${summary.rankedPlayers
          .map((p, idx) => {
            const tags = [];
            if (p.isMvp) tags.push('👑 共學之星');
            if (summary.badges.soloKingIds.includes(p.id)) tags.push('🍎 衝分王');
            if (summary.badges.bestTeammateIds.includes(p.id)) tags.push('🤝 最佳隊友');
            if (summary.badges.rescueKingIds.includes(p.id)) tags.push('🛟 救援王');
            return `
              <div style="background:#f8fafc;padding:10px 12px;border-radius:14px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div>
                  <div style="font-weight:800;">#${idx + 1} ${escapeHtml(p.name)} ${p.isAI ? '(AI)' : ''}</div>
                  <div style="font-size:12px;color:var(--text-muted);">
                    主答 ${p.turnsPlayed} 題｜答對 ${p.correctCount} 題｜齊心 ${p.splitCounts.team} / 扶持 ${p.splitCounts.support} / 獨享 ${p.splitCounts.solo}｜救援 ${p.rescueSuccessCount}
                  </div>
                  ${tags.length ? `<div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:4px;">${tags.map((t) => `<span class="tag-pill">${t}</span>`).join('')}</div>` : ''}
                </div>
                <div style="font-size:20px;font-weight:800;color:var(--teal-dark);">${p.score}分</div>
              </div>
            `;
          })
          .join('')}
      </div>

      <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px;">
        <button class="btn btn-primary btn-block" data-action="export-report">📥 下載結算報表 CSV（Excel 不亂碼）</button>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-secondary" style="flex:1;" data-action="play-again">再來一局</button>
          <button class="btn btn-secondary" style="flex:1;" data-action="back-menu">回主選單</button>
        </div>
      </div>
    </div>
    ${renderVersionFooter()}
  `;
}

function renderModal() {
  if (!ui.modal) return '';

  if (ui.modal === 'confirm_exit') {
    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">確認離開對局？</div>
          <div class="modal-body">
            <p style="margin:0;">目前對局進度將不會保存（題庫與設定會保留）。確定要結束本局嗎？</p>
            <div style="display:flex;gap:10px;">
              <button class="btn btn-secondary" style="flex:1;" data-action="close-modal">繼續作答</button>
              <button class="btn btn-danger" style="flex:1;" data-action="confirm-exit">確定離開</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  if (ui.modal === 'settings') {
    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <span>⚙️ 偏好設定</span>
            <button class="btn btn-secondary" style="min-height:38px;" data-action="close-modal">關閉</button>
          </div>
          <div class="modal-body">
            <button class="btn btn-secondary btn-block" data-action="toggle-large-text">
              樂齡大字模式：${ui.prefs.largeText ? '✅ 開啟' : '⬜ 關閉'}
            </button>
            <button class="btn btn-secondary btn-block" data-action="toggle-reduced-motion">
              減少動態（關閉抖動）：${ui.prefs.reducedMotion ? '✅ 開啟' : '⬜ 關閉'}
            </button>
            <button class="btn btn-secondary btn-block" data-action="toggle-mute">
              遊戲音效：${soundManager.muted ? '🔇 靜音' : '🔊 開啟'}
            </button>
            <button class="btn btn-secondary btn-block" data-action="toggle-bgm">
              背景輕音樂（預設關）：${soundManager.bgmEnabled ? '🎵 開啟' : '⬜ 關閉'}
            </button>
            <button class="btn btn-secondary btn-block" data-action="open-tutorial">
              📖 重看玩法教學圖卡
            </button>
          </div>
        </div>
      </div>
    `;
  }

  if (ui.modal === 'banks') {
    const packs = getAllPacks();
    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <span>📚 題庫管理</span>
            <button class="btn btn-secondary" style="min-height:38px;" data-action="close-modal">關閉</button>
          </div>
          <div class="modal-body">
            <div style="background:#f0fdfa;padding:10px 12px;border-radius:12px;font-size:13px;color:var(--teal-dark);">
              💡 重要題庫請記得點擊「匯出 JSON」自行備份；自訂題庫圖片版權由題庫提供者負責。
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;border:1px solid #e2e8f0;padding:12px;border-radius:14px;">
              <strong>匯入 CSV 題庫</strong>
              <input id="csv-pack-name" type="text" placeholder="輸入題庫名稱（例如：竹北社大期末驗收）"
                style="min-height:44px;padding:8px 10px;border-radius:10px;border:1px solid #cbd5e1;" />
              <input id="csv-file-input" type="file" accept=".csv,text/csv" style="min-height:44px;" />
              ${ui.bankSuccess ? `<div class="tag-pill">${escapeHtml(ui.bankSuccess)}</div>` : ''}
              ${
                ui.bankErrors.length > 0
                  ? `<div class="error-box">
                       <strong>匯入失敗（原題庫已保留）：</strong>
                       <ul style="margin:6px 0 0;padding-left:18px;">
                         ${ui.bankErrors.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}
                       </ul>
                     </div>`
                  : ''
              }
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${packs
                .map(
                  (pk) => `
                <div style="background:#f8fafc;padding:10px 12px;border-radius:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <div>
                    <div style="font-weight:700;">${escapeHtml(pk.name)}</div>
                    <div style="font-size:12px;color:var(--text-muted);">${pk.questions.length} 題｜${pk.isDemo ? '內建示範包（不可刪除）' : '自訂匯入包'}</div>
                  </div>
                  <div style="display:flex;gap:6px;">
                    <button class="btn btn-secondary" style="min-height:38px;padding:4px 10px;font-size:12px;" data-action="export-pack-json" data-id="${escapeHtml(pk.pack_id)}">匯出 JSON</button>
                    ${
                      pk.isDemo
                        ? ''
                        : `<button class="btn btn-danger" style="min-height:38px;padding:4px 10px;font-size:12px;" data-action="delete-pack" data-id="${escapeHtml(pk.pack_id)}">刪除</button>`
                    }
                  </div>
                </div>
              `,
                )
                .join('')}
            </div>
            <button class="btn btn-secondary btn-block" data-action="reset-custom-packs">清除所有自訂題庫（重置回示範包）</button>
          </div>
        </div>
      </div>
    `;
  }

  return '';
}

function render() {
  let content = '';
  if (ui.screen === 'menu') content = renderMenu();
  else if (ui.screen === 'tutorial') content = renderTutorial();
  else if (ui.screen === 'setup') content = renderSetup();
  else if (ui.screen === 'battle') content = renderBattle();
  else if (ui.screen === 'result') content = renderResult();

  appEl.innerHTML = `${content}${renderModal()}`;
}

// 事件委派
appEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === 'go-start') {
    if (!ui.prefs.tutorialSeen) {
      ui.tutorialStep = 0;
      ui.screen = 'tutorial';
    } else {
      ui.screen = 'setup';
    }
    render();
  } else if (action === 'open-tutorial') {
    ui.modal = null;
    ui.tutorialStep = 0;
    ui.screen = 'tutorial';
    render();
  } else if (action === 'skip-tutorial') {
    ui.prefs.tutorialSeen = true;
    savePrefs();
    ui.screen = 'setup';
    render();
  } else if (action === 'next-tutorial') {
    if (ui.tutorialStep < 2) {
      ui.tutorialStep += 1;
    } else {
      ui.prefs.tutorialSeen = true;
      savePrefs();
      ui.screen = 'setup';
    }
    render();
  } else if (action === 'back-menu') {
    clearTimers();
    ui.gameState = null;
    ui.screen = 'menu';
    render();
  } else if (action === 'set-player-count') {
    const count = Number(btn.dataset.count);
    while (ui.prefs.players.length < count) {
      const idx = ui.prefs.players.length;
      const personalities = ['team', 'support', 'solo'];
      ui.prefs.players.push({
        id: `p${idx + 1}`,
        name: `夥伴 ${idx + 1}`,
        isAI: true,
        aiPersonality: personalities[idx % 3],
        color: GAME_CONFIG.PLAYER_COLORS[idx % GAME_CONFIG.PLAYER_COLORS.length].hex,
        avatar: GAME_CONFIG.PLAYER_AVATARS[idx % GAME_CONFIG.PLAYER_AVATARS.length].id,
      });
    }
    if (ui.prefs.players.length > count) {
      ui.prefs.players = ui.prefs.players.slice(0, count);
    }
    savePrefs();
    render();
  } else if (action === 'cycle-avatar') {
    const idx = Number(btn.dataset.idx);
    const p = ui.prefs.players[idx];
    const avIdx = GAME_CONFIG.PLAYER_AVATARS.findIndex((a) => a.id === p.avatar);
    const colIdx = GAME_CONFIG.PLAYER_COLORS.findIndex((c) => c.hex === p.color);
    p.avatar = GAME_CONFIG.PLAYER_AVATARS[(avIdx + 1) % GAME_CONFIG.PLAYER_AVATARS.length].id;
    p.color = GAME_CONFIG.PLAYER_COLORS[(colIdx + 1) % GAME_CONFIG.PLAYER_COLORS.length].hex;
    savePrefs();
    render();
  } else if (action === 'toggle-cat') {
    const cat = btn.dataset.cat;
    if (ui.prefs.selectedCategories.includes(cat)) {
      ui.prefs.selectedCategories = ui.prefs.selectedCategories.filter((c) => c !== cat);
    } else {
      ui.prefs.selectedCategories = [...ui.prefs.selectedCategories, cat];
    }
    savePrefs();
    render();
  } else if (action === 'clear-categories') {
    ui.prefs.selectedCategories = [];
    savePrefs();
    render();
  } else if (action === 'set-boss-hp') {
    ui.prefs.bossMaxHp = Number(btn.dataset.hp);
    savePrefs();
    render();
  } else if (action === 'start-battle') {
    startGameFromSetup();
  } else if (action === 'answer-option') {
    handleMainAnswer(Number(btn.dataset.idx));
  } else if (action === 'use-energy') {
    const res = useAwarenessEnergyHint(ui.gameState);
    if (res.ok) render();
  } else if (action === 'choose-split') {
    handleSplitChoice(btn.dataset.split);
  } else if (action === 'choose-support-target') {
    handleSplitChoice('support', btn.dataset.id);
  } else if (action === 'cancel-support-target') {
    ui.supportSelectPending = false;
    render();
  } else if (action === 'rescue-answer') {
    handleRescueChoice(Number(btn.dataset.idx));
  } else if (action === 'rescue-skip') {
    handleRescueChoice(null);
  } else if (action === 'next-question') {
    handleFinishExplanation();
  } else if (action === 'export-report') {
    downloadReportCSV(ui.gameState);
  } else if (action === 'play-again') {
    ui.screen = 'setup';
    render();
  } else if (action === 'ask-exit') {
    ui.modal = 'confirm_exit';
    render();
  } else if (action === 'confirm-exit') {
    clearTimers();
    ui.modal = null;
    ui.gameState = null;
    ui.screen = 'menu';
    render();
  } else if (action === 'open-settings') {
    ui.modal = 'settings';
    render();
  } else if (action === 'open-banks') {
    ui.bankErrors = [];
    ui.bankSuccess = '';
    ui.modal = 'banks';
    render();
  } else if (action === 'close-modal') {
    ui.modal = null;
    render();
  } else if (action === 'toggle-mute') {
    soundManager.toggleMute();
    render();
  } else if (action === 'toggle-bgm') {
    soundManager.toggleBgm();
    render();
  } else if (action === 'toggle-large-text') {
    ui.prefs.largeText = !ui.prefs.largeText;
    applyBodyPrefs();
    savePrefs();
    render();
  } else if (action === 'toggle-reduced-motion') {
    ui.prefs.reducedMotion = !ui.prefs.reducedMotion;
    applyBodyPrefs();
    savePrefs();
    render();
  } else if (action === 'export-pack-json') {
    const pk = getAllPacks().find((p) => p.pack_id === btn.dataset.id);
    if (pk) {
      const blob = new Blob([JSON.stringify(pk, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${pk.pack_id}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  } else if (action === 'delete-pack') {
    ui.customPacks = ui.customPacks.filter((p) => p.pack_id !== btn.dataset.id);
    saveCustomPacks(ui.customPacks);
    if (ui.prefs.selectedPackId === btn.dataset.id) {
      ui.prefs.selectedPackId = 'sel-assessment-demo';
      savePrefs();
    }
    render();
  } else if (action === 'reset-custom-packs') {
    ui.customPacks = [];
    saveCustomPacks([]);
    ui.prefs.selectedPackId = 'sel-assessment-demo';
    savePrefs();
    ui.bankSuccess = '已重置，僅保留內建示範題庫包。';
    render();
  }
});

appEl.addEventListener('change', (e) => {
  const target = e.target;
  if (target.id === 'pack-select') {
    ui.prefs.selectedPackId = target.value;
    ui.prefs.selectedCategories = [];
    savePrefs();
    render();
  } else if (target.dataset.playerRole !== undefined) {
    const idx = Number(target.dataset.playerRole);
    const val = target.value;
    if (val === 'human') {
      ui.prefs.players[idx].isAI = false;
    } else {
      ui.prefs.players[idx].isAI = true;
      ui.prefs.players[idx].aiPersonality = val.replace('ai-', '');
    }
    savePrefs();
    render();
  } else if (target.dataset.diffInput !== undefined) {
    const d = Number(target.dataset.diffInput);
    ui.prefs.distribution[d] = Math.max(0, Math.min(10, Number(target.value) || 0));
    savePrefs();
    render();
  } else if (target.id === 'csv-file-input') {
    const file = target.files?.[0];
    if (!file) return;
    const nameInput = document.getElementById('csv-pack-name');
    const packName = nameInput?.value.trim() || file.name.replace(/\.csv$/i, '');
    const reader = new FileReader();
    reader.onload = () => {
      const res = parseAndValidateCSVPack(String(reader.result || ''), packName);
      if (res.ok) {
        ui.customPacks = [...ui.customPacks, res.pack];
        saveCustomPacks(ui.customPacks);
        ui.prefs.selectedPackId = res.pack.pack_id;
        ui.prefs.selectedCategories = [];
        savePrefs();
        ui.bankErrors = [];
        ui.bankSuccess = `✅ 成功匯入「${res.pack.name}」（共 ${res.pack.questions.length} 題）！`;
      } else {
        ui.bankSuccess = '';
        ui.bankErrors = res.errors;
      }
      render();
    };
    reader.readAsText(file, 'utf-8');
  }
});

appEl.addEventListener('input', (e) => {
  const target = e.target;
  if (target.dataset.playerName !== undefined) {
    const idx = Number(target.dataset.playerName);
    ui.prefs.players[idx].name = target.value;
    savePrefs();
  }
});

init();

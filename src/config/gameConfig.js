/**
 * 《同舟共答》單一數值與規則設定檔（規格第 3、4、7、9 章唯一真相）
 */
export const GAME_CONFIG = {
  // 基礎數值（校準時僅調 BOSS_MAX_HP：65 / 70 / 75 與 TEAM_MAX_STABILITY）
  BOSS_MAX_HP: 70,
  TEAM_MAX_STABILITY: 60,
  QUESTIONS_PER_GAME: 10,

  // 難度基礎傷害
  DIFFICULTY_DAMAGE: {
    1: 10, // 簡單
    2: 14, // 中等
    3: 18, // 困難
  },
  DIFFICULTY_LABELS: {
    1: '簡單',
    2: '中等',
    3: '困難',
  },
  DEFAULT_DIFFICULTY_DISTRIBUTION: {
    1: 3,
    2: 4,
    3: 3,
  },

  // 計時與速度獎勵
  ANSWER_TIME_LIMIT_SEC: 20,
  TIMER_WARNING_SEC: 5,
  SPEED_BONUS: [
    { maxElapsedSec: 5, points: 2 },
    { maxElapsedSec: 10, points: 1 },
  ],

  // 覺察能量
  ENERGY_MAX: 3,
  ENERGY_GAIN_ON_CORRECT: 1,
  ENERGY_HINT_COST: 2,

  // 救援卡
  RESCUE_CARDS_TOTAL: 2,
  RESCUE_DAMAGE_MULTIPLIER: 0.5,
  RESCUE_POINTS: 4,

  // 答錯反擊與守護獸技能（第 3、6、9 題額外 -6）
  COUNTERATTACK_DAMAGE: 10,
  BOSS_SKILL_QUESTIONS: [3, 6, 9],
  BOSS_SKILL_EXTRA_DAMAGE: 6,
  BOSS_SKILLS: {
    3: { name: '情緒風暴', desc: '情緒波動加劇，額外扣減 6 點團隊穩定度！' },
    6: { name: '衝突升溫', desc: '緊張氣氛升高，額外扣減 6 點團隊穩定度！' },
    9: { name: '壓力累積', desc: '臨界壓力來襲，額外扣減 6 點團隊穩定度！' },
  },

  // 共好分潤三選一（倍率與個人分不可擅改）
  COOP_SPLITS: {
    team: {
      id: 'team',
      name: '齊心協力',
      subtitle: '團隊攻擊',
      damageMultiplier: 1.0,
      selfPoints: 3,
      stabilityDelta: 0,
      allyPoints: 0,
      summary: '傷害 ×1.0｜自己 +3 分',
    },
    support: {
      id: 'support',
      name: '彼此扶持',
      subtitle: '支援隊友',
      damageMultiplier: 0.85,
      selfPoints: 4,
      stabilityDelta: 6,
      allyPoints: 2,
      summary: '傷害 ×0.85｜穩定度 +6｜自己 +4 分｜隊友 +2 分',
    },
    solo: {
      id: 'solo',
      name: '獨享果實',
      subtitle: '獨享分潤',
      damageMultiplier: 0.7,
      selfPoints: 9,
      stabilityDelta: 0,
      allyPoints: 0,
      summary: '傷害 ×0.7｜自己 +9 分',
    },
  },

  // AI 參數（基準答對率 80% / 65% / 50%）
  AI_BASE_ACCURACY: {
    1: 0.8,
    2: 0.65,
    3: 0.5,
  },
  AI_PERSONALITIES: {
    team: {
      id: 'team',
      label: '團隊型',
      desc: '優先選擇齊心協力，穩步安撫守護獸',
      accuracyOffset: 0.02,
      splitWeights: { team: 0.72, support: 0.23, solo: 0.05 },
      energyUseProb: 0.35,
    },
    support: {
      id: 'support',
      label: '支援型',
      desc: '擅長彼此扶持，替隊友補穩定度與分數',
      accuracyOffset: 0.0,
      splitWeights: { team: 0.23, support: 0.72, solo: 0.05 },
      energyUseProb: 0.4,
    },
    solo: {
      id: 'solo',
      label: '衝分型',
      desc: '偏好獨享果實，全力角逐共學之星 MVP',
      accuracyOffset: 0.03,
      splitWeights: { team: 0.12, support: 0.06, solo: 0.82 },
      energyUseProb: 0.5,
    },
  },
  AI_THINK_MIN_MS: 1000,
  AI_THINK_MAX_MS: 2800,
  AI_SPLIT_DELAY_MS: 900,

  // 玩家代表色與頭像圖示（8 組）
  PLAYER_COLORS: [
    { id: 'mint', name: '薄荷青', hex: '#14b8a6' },
    { id: 'coral', name: '珊瑚粉', hex: '#f472b6' },
    { id: 'amber', name: '暖陽黃', hex: '#f59e0b' },
    { id: 'lavender', name: '薰衣紫', hex: '#8b5cf6' },
    { id: 'sky', name: '晴空藍', hex: '#38bdf8' },
    { id: 'sage', name: '鼠尾草', hex: '#4ade80' },
  ],
  PLAYER_AVATARS: [
    { id: 'leaf', label: '葉子' },
    { id: 'tea', label: '茶杯' },
    { id: 'book', label: '書本' },
    { id: 'music', label: '音符' },
    { id: 'brush', label: '畫筆' },
    { id: 'taichi', label: '太極' },
    { id: 'dice', label: '骰子' },
    { id: 'backpack', label: '背包' },
  ],

  // 模式旗標（M1 僅啟用 semi_coop，預留 B / C 不重寫引擎）
  GAME_MODES: {
    semi_coop: {
      id: 'semi_coop',
      name: 'A 半合作共好分潤',
      enabled: true,
      enableSplit: true,
      enablePersonalScore: true,
      enableMVP: true,
      enableRescue: true,
    },
    coop: {
      id: 'coop',
      name: 'B 純合作打王（預計）',
      enabled: false,
      enableSplit: false,
      enablePersonalScore: false,
      enableMVP: false,
      enableRescue: true,
    },
    versus: {
      id: 'versus',
      name: 'C 純競爭搶答（預計）',
      enabled: false,
      enableSplit: false,
      enablePersonalScore: true,
      enableMVP: true,
      enableRescue: false,
    },
  },
};

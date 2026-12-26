/**
 * CSV 欄位跳脫
 */
function escapeCSV(val) {
  const str = String(val ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * 產出結算報表 CSV 字串（含 UTF-8 BOM，Excel 直接開啟不亂碼）
 * 規格第 5.7 章欄位：玩家、主答題數、答對數、各分類答對率、共好分潤次數（團隊／支援／獨享）、救援次數、是否 MVP、團隊勝敗、題庫包名稱、日期
 */
export function buildResultReportCSV(state) {
  const allCategories = [...new Set(state.questions.map((q) => q.category))];
  const teamResultLabel =
    state.outcome === 'win'
      ? '獲勝（已穩住守護獸）'
      : state.outcome === 'lose_stability'
        ? '落敗（團隊穩定度歸零）'
        : '落敗（10題未穩住守護獸）';
  const dateStr = new Date(state.startedAt || Date.now()).toLocaleString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  const headers = [
    '玩家',
    '類型',
    '個人總分',
    '主答題數',
    '答對數',
    ...allCategories.map((c) => `${c}_答對率`),
    '共好_齊心協力次數',
    '共好_彼此扶持次數',
    '共好_獨享果實次數',
    '救援成功次數',
    '是否MVP',
    '團隊勝敗',
    '題庫包名稱',
    '日期',
  ];

  const rows = state.players.map((p) => {
    const catRates = allCategories.map((cat) => {
      const stat = p.categoryStats[cat];
      if (!stat || stat.total === 0) return '—';
      return `${Math.round((stat.correct / stat.total) * 100)}% (${stat.correct}/${stat.total})`;
    });

    return [
      p.name,
      p.isAI ? 'AI' : '真人',
      p.score,
      p.turnsPlayed,
      p.correctCount,
      ...catRates,
      p.splitCounts.team,
      p.splitCounts.support,
      p.splitCounts.solo,
      p.rescueSuccessCount,
      p.isMvp ? '是' : '否',
      teamResultLabel,
      state.packName,
      dateStr,
    ];
  });

  const lines = [headers, ...rows].map((row) => row.map(escapeCSV).join(','));
  return `\uFEFF${lines.join('\r\n')}`;
}

/**
 * 觸發瀏覽器下載 CSV 報表
 */
export function downloadReportCSV(state) {
  const csv = buildResultReportCSV(state);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `同舟共答_結算報表_${dateTag}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

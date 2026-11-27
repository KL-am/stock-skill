const tests = {
  a: {
    prompt: '請清理 data/sample_trades.csv，分析每檔股票的交易金額與持倉，檢查資料品質，並產生 Markdown 報告。',
    status: 'SHOULD_START',
    evidence: '命中：資料清理＋投資組合分析＋自動化報告',
    pills: ['✓ 讀入 SKILL.md', '✓ A → B → C 交接', '✓ quality gate = PASS']
  },
  b: {
    prompt: '我有一份模擬股票交易表，請先找出重複資料和錯誤欄位，再計算各標的成本與集中度，最後輸出可追溯報告。',
    status: 'SHOULD_START',
    evidence: '改寫後仍命中：資料品質＋成本分析＋可追溯報告',
    pills: ['✓ 語意符合啟動條件', '✓ 角色流程不變', '✓ 可產生同樣格式']
  },
  c: {
    prompt: '請幫我規劃台北一日遊。',
    status: 'DO_NOT_START',
    evidence: '未命中：與股票資料清理、分析或報告無關',
    pills: ['✓ 避免誤啟動', '✓ 不建立投資分析檔', '✓ 直接回答旅遊問題']
  }
};

const inputEl = document.getElementById('test-input');
const statusEl = document.getElementById('test-status');
const evidenceEl = document.getElementById('test-evidence');
const listEl = document.getElementById('test-evidence-list');
const statusPill = statusEl.closest('.status-pill');

function renderResult(result) {
  statusEl.textContent = result.status;
  statusPill.classList.toggle('not-start', result.status === 'DO_NOT_START');
  evidenceEl.textContent = result.evidence;
  listEl.innerHTML = result.pills.map(pill => `<span>${pill}</span>`).join('');
}

function classify(text) {
  const value = text.trim();
  const stockWords = /(股票|ETF|投資|交易|持倉|股價|證券)/i.test(value);
  const dataWords = /(資料|數據|CSV|Excel|JSON|清理|分析|報告|圖表|欄位|重複|集中度)/i.test(value);
  if (stockWords && dataWords) {
    return { status: 'SHOULD_START', evidence: '符合：股票／投資資料＋資料處理或報告任務', pills: ['✓ 命中 Skill 啟動條件', '✓ 可執行 A → B → C', '✓ 會進行品質檢查'] };
  }
  return { status: 'DO_NOT_START', evidence: '未命中：需要同時包含投資主題與資料處理／報告需求', pills: ['✓ 避免誤啟動', '✓ 不建立投資分析檔', '✓ 可直接回答一般問題'] };
}

document.getElementById('run-test').addEventListener('click', () => {
  if (!inputEl.value.trim()) {
    inputEl.focus();
    inputEl.placeholder = '請先輸入要測試的任務';
    return;
  }
  renderResult(classify(inputEl.value));
});

document.querySelectorAll('.test-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.test-tab').forEach(item => {
      item.classList.remove('active');
      item.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');
    const test = tests[tab.dataset.test];
    inputEl.value = test.prompt;
    renderResult(test);
  });
});

function applyMarketData(data) {
  const updated = document.getElementById('market-updated');
  updated.textContent = `最後更新：${data.retrieved_on || '未標示'}`;
  if (Array.isArray(data.stocks)) {
    data.stocks.forEach(stock => {
      const target = allocationStats.find(item => item.ticker === stock.ticker);
      if (target) Object.assign(target, stock, {
        change: Number(stock.change_pct),
        volatility: Number(stock.annualized_vol_pct)
      });
    });
    renderMarketCharts();
  }
}

async function loadMarketSummary() {
  const updated = document.getElementById('market-updated');
  try {
    const response = await fetch(`market_summary.json?cache=${Date.now()}`);
    if (!response.ok) throw new Error('market_summary.json unavailable');
    const data = await response.json();
    applyMarketData(data);
  } catch (error) {
    if (window.MARKET_DATA) {
      applyMarketData(window.MARKET_DATA);
      updated.textContent = `頁面內建資料：${window.MARKET_DATA.retrieved_on || '未標示'}`;
    } else {
      updated.textContent = '找不到市場資料';
    }
  }
}
document.getElementById('refresh-market').addEventListener('click', loadMarketSummary);
loadMarketSummary();

function formatMoney(value) {
  return `${Math.round(value).toLocaleString('zh-TW')} TWD`;
}
function calculateInvestment() {
  const savings = Math.max(0, Number(document.getElementById('savings-input').value) || 0);
  const expenses = Math.max(0, Number(document.getElementById('expenses-input').value) || 0);
  const rate = Number(document.getElementById('risk-input').value) || 0.5;
  const reserve = expenses * 3;
  const available = Math.max(0, savings - reserve);
  const investable = available * rate;
  const monthly = investable / 6;
  document.getElementById('reserve-output').textContent = formatMoney(reserve);
  document.getElementById('available-output').textContent = formatMoney(available);
  document.getElementById('investable-output').innerHTML = `${Math.round(investable).toLocaleString('zh-TW')} <small>TWD</small>`;
  document.getElementById('monthly-output').textContent = formatMoney(monthly);
  document.getElementById('calculator-message').textContent = available <= 0
    ? '目前存款尚未超過三個月緊急預備金，建議先建立安全墊，再開始投資。'
    : '這是資金配置試算，不是保證獲利或個人化買賣建議；實際投入前仍要評估收入穩定度與風險承受能力。';
}
const allocationStats = [
  { ticker: 'TSLA', name: 'Tesla', start: 391.62, end: 384.68, change: -1.77, volatility: 72.30, profile: '波動較低，但受景氣與汽車需求影響' },
  { ticker: 'NVDA', name: 'NVIDIA', start: 216.00, end: 155.38, change: -28.06, volatility: 134.49, profile: 'AI 晶片成長性高，價格波動也高' },
  { ticker: 'TSM', name: 'Taiwan Semiconductor ADR', start: 424.37, end: 349.20, change: -17.71, volatility: 87.63, profile: '晶圓代工需求分散，波動居中' },
  { ticker: 'AMD', name: 'Advanced Micro Devices', start: 531.28, end: 413.27, change: -22.21, volatility: 132.85, profile: 'CPU／AI 晶片成長題材，波動較高' },
  { ticker: 'INTC', name: 'Intel', start: 90.47, end: 54.80, change: -39.43, volatility: 141.02, profile: '轉型與競爭風險較高，近期波動最高' }
];
function renderMarketCharts() {
  const stockCharts = document.getElementById('stock-charts');
  const volatilityChart = document.getElementById('volatility-chart');
  if (!stockCharts || !volatilityChart) return;
  const maxReturn = Math.max(...allocationStats.map(item => Math.abs(item.change)));
  const maxVol = Math.max(...allocationStats.map(item => item.volatility));
  const colors = ['#2d75f4', '#fa9b57', '#8374ed', '#45b9aa', '#8d9ba8'];
  const width = 520;
  const height = 205;
  const pad = { left: 36, right: 12, top: 18, bottom: 30 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const fallbackHistory = item => [{ date: '期初', close: item.start }, { date: '期末', close: item.end }];
  stockCharts.innerHTML = allocationStats.map((item, seriesIndex) => {
    const history = (item.history && item.history.length > 1) ? item.history : fallbackHistory(item);
    const prices = history.map(point => Number(point.close));
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const padding = Math.max((maxPrice - minPrice) * 0.12, maxPrice * 0.01);
    const yMin = Math.max(0, minPrice - padding);
    const yMax = maxPrice + padding;
    const x = index => pad.left + (history.length <= 1 ? plotW / 2 : index * plotW / (history.length - 1));
    const y = value => pad.top + (yMax - value) * plotH / (yMax - yMin);
    const gridValues = [yMax, (yMax + yMin) / 2, yMin];
    const grid = gridValues.map(value => `<line x1="${pad.left}" y1="${y(value).toFixed(1)}" x2="${width - pad.right}" y2="${y(value).toFixed(1)}" class="line-grid"/><text x="${pad.left - 6}" y="${(y(value) + 3).toFixed(1)}" text-anchor="end" class="line-axis">$${value.toFixed(0)}</text>`).join('');
    const points = prices.map((value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(' ');
    const lastIndex = prices.length - 1;
    const labels = history.map((point, index) => {
      if (index !== 0 && index !== lastIndex && index % 5 !== 0) return '';
      const date = `${String(point.date || '').slice(8)}日`;
      return `<text x="${x(index).toFixed(1)}" y="${height - 8}" text-anchor="middle" class="line-axis">${date}</text>`;
    }).join('');
    return `<article class="stock-chart-card" role="listitem"><div class="stock-chart-head"><strong>${item.ticker}</strong><span>$${prices[lastIndex].toFixed(2)}</span></div><svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-label="${item.ticker} 每日收盤股價折線圖">${grid}<polyline points="${points}" class="return-line" style="stroke:${colors[seriesIndex]}"/>${prices.map((value, index) => `<circle cx="${x(index).toFixed(1)}" cy="${y(value).toFixed(1)}" r="${index === lastIndex ? 3.5 : 2.1}" class="return-dot" style="stroke:${colors[seriesIndex]}"/>`).join('')}${labels}</svg><div class="stock-chart-meta">${history.length} 個交易日 · 期初 $${prices[0].toFixed(2)} · 期末 $${prices[lastIndex].toFixed(2)} USD</div></article>`;
  }).join('');
  volatilityChart.innerHTML = allocationStats.map(item => `<div class="chart-row"><b>${item.ticker}</b><div class="chart-track"><i class="volatility-fill" style="width:${(item.volatility / maxVol * 100).toFixed(1)}%"></i></div><span>${item.volatility.toFixed(2)}%</span></div>`).join('');
}
renderMarketCharts();
function renderAllocation(investable) {
  const risk = Number(document.getElementById('risk-input').value) || 0.5;
  const base = risk < 0.4
    ? { TSLA: 1.15, NVDA: 0.75, TSM: 1.30, AMD: 0.72, INTC: 0.55 }
    : risk > 0.6
      ? { TSLA: 1.00, NVDA: 1.20, TSM: 0.90, AMD: 1.05, INTC: 0.55 }
      : { TSLA: 1.05, NVDA: 0.95, TSM: 1.15, AMD: 0.88, INTC: 0.65 };
  const scores = allocationStats.map(item => ({ ...item, score: base[item.ticker] / item.volatility }));
  const total = scores.reduce((sum, item) => sum + item.score, 0);
  const rows = scores.map(item => {
    const weight = item.score / total;
    const amount = investable * weight;
    return `<div class="allocation-row"><div class="allocation-name"><b>${item.ticker}</b><span>${item.profile} · 近一月 ${item.change}%</span></div><div class="allocation-bar"><i style="width:${(weight * 100).toFixed(1)}%"></i></div><strong>${Math.round(amount).toLocaleString('zh-TW')} <small>TWD</small></strong><em>${(weight * 100).toFixed(1)}%</em></div>`;
  }).join('');
  document.getElementById('allocation-list').innerHTML = rows;
  const note = risk < 0.4 ? '保守模式：即使有配置，也建議優先增加現金預備金。' : risk > 0.6 ? '積極模式：高波動標的比例仍受近期波動度限制。' : '平衡模式：以近期波動度反向調整比例，降低單一高波動標的集中。';
  document.getElementById('calculator-message').textContent = `${note} 配置依近一月波動度與公司特性試算，不代表哪支股票一定會上漲。`;
}
const originalCalculateInvestment = calculateInvestment;
calculateInvestment = function () {
  originalCalculateInvestment();
  const savings = Math.max(0, Number(document.getElementById('savings-input').value) || 0);
  const expenses = Math.max(0, Number(document.getElementById('expenses-input').value) || 0);
  const rate = Number(document.getElementById('risk-input').value) || 0.5;
  renderAllocation(Math.max(0, savings - expenses * 3) * rate);
};
document.getElementById('calculate-investment').addEventListener('click', calculateInvestment);
['savings-input', 'expenses-input', 'risk-input'].forEach(id => document.getElementById(id).addEventListener('change', calculateInvestment));
calculateInvestment();

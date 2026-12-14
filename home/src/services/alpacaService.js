const STORAGE_KEY = 'tradernow_alpaca_credentials';
const SCANNER_CONFIG_KEY = 'tradernow_scanner_config';

export const DEFAULT_SCANNER_CONFIG = {
  // Filtros de Premarket
  minChangePct: 3.0,
  minVolume: 300000,
  minRelVolume: 1.5,
  onlyOptionable: true,
  feed: 'iex',

  // Horarios e intervalos (ET)
  scanStartTime: '09:15',
  fastIntervalStart: '09:25',
  freezeTime: '09:30',
  initialIntervalMin: 3,
  finalIntervalMin: 1,

  // Criterios Técnicos (6 criterios activos, sin Spread)
  useVwap: true,
  emaFastPeriod: 20,
  emaSlowPeriod: 50,
  rsiPeriod: 14,
  rsiBullMin: 50,
  rsiBullMax: 75,
  rsiBearMin: 25,
  rsiBearMax: 50,
  momentumBars: 3,

  // Monitor de Volatilidad en Apertura (>= 09:30 ET)
  volatilityEnabled: true,
  volatilityAtrPeriod: 14,
  volatilityAtrMinPct: 0.5,
  volatilitySurgePct: 0.8,
  volatilityTestAlwaysOn: false,
};

const NASDAQ_100_CORE = [
  'AAPL', 'MSFT', 'NVDA', 'AMZN', 'META', 'GOOGL', 'AVGO', 'TSLA', 'COST', 'NFLX',
  'AMD', 'PEP', 'LIN', 'CSCO', 'ADBE', 'TMUS', 'QCOM', 'INTU', 'TXN', 'AMAT',
  'AMGN', 'ISRG', 'HON', 'BKNG', 'VRTX', 'LRCX', 'MU', 'ADI', 'KLAC', 'PANW',
  'SNPS', 'CDNS', 'MELI', 'CRWD', 'MAR', 'PYPL', 'ORLY', 'CTAS', 'REGN', 'ABNB',
  'FTNT', 'DASH', 'MRVL', 'WDAY', 'ADSK', 'PCAR', 'NXPI', 'CPRT', 'PAYX', 'ROST',
  'AEP', 'KDP', 'FAST', 'ODFL', 'MNST', 'DXCM', 'LULU', 'EA', 'VRSK', 'GEHC',
  'TEAM', 'DDOG', 'ZS', 'TTD', 'BIIB', 'ON', 'FANG', 'MCHP', 'ARM', 'PLTR',
  'SMCI', 'APP', 'COIN', 'MSTR', 'HOOD', 'RIVN', 'SOFI', 'INTC', 'GILD', 'SBUX',
];

const SP500_EXTRA = [
  'JPM', 'V', 'UNH', 'XOM', 'MA', 'JNJ', 'PG', 'HD', 'ORCL', 'BAC',
  'ABBV', 'CRM', 'CVX', 'KO', 'WMT', 'MRK', 'LLY', 'ACN', 'MCD', 'ABT',
  'TMO', 'DHR', 'DIS', 'WFC', 'PM', 'VZ', 'IBM', 'GE', 'CAT', 'GS',
  'MS', 'RTX', 'SPGI', 'BLK', 'NOW', 'UBER', 'AXP', 'SYK', 'LOW', 'UNP',
  'BA', 'NEE', 'PFE', 'COP', 'C', 'SCHW', 'DE', 'LMT', 'TJX', 'UPS',
  'BMY', 'T', 'NKE', 'MDT', 'ELV', 'CVS', 'SLB', 'EOG', 'FCX', 'NEM',
  'DAL', 'UAL', 'AAL', 'CCL', 'RCL', 'F', 'GM', 'TGT', 'KR', 'SQ',
];

let cachedOptionableSet = null;

export function saveAlpacaCredentials(apiKey, apiSecret, environment = 'Paper') {
  const payload = {
    apiKey: apiKey.trim(),
    apiSecret: apiSecret.trim(),
    environment,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  return payload;
}

export function loadAlpacaCredentials() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function parseTimeToMinutes(hhmm, fallbackMinutes) {
  if (typeof hhmm !== 'string' || !hhmm.includes(':')) return fallbackMinutes;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return fallbackMinutes;
  return h * 60 + m;
}

export function saveScannerConfig(config) {
  const clean = {
    minChangePct: Math.max(0, Number(config.minChangePct) ?? DEFAULT_SCANNER_CONFIG.minChangePct),
    minVolume: Math.max(0, Number(config.minVolume) ?? DEFAULT_SCANNER_CONFIG.minVolume),
    minRelVolume: Math.max(0, Number(config.minRelVolume) ?? DEFAULT_SCANNER_CONFIG.minRelVolume),
    onlyOptionable: config.onlyOptionable !== false,
    feed: config.feed === 'sip' ? 'sip' : 'iex',

    scanStartTime: config.scanStartTime || DEFAULT_SCANNER_CONFIG.scanStartTime,
    fastIntervalStart: config.fastIntervalStart || DEFAULT_SCANNER_CONFIG.fastIntervalStart,
    freezeTime: config.freezeTime || DEFAULT_SCANNER_CONFIG.freezeTime,
    initialIntervalMin: Math.max(1, Number(config.initialIntervalMin) || 3),
    finalIntervalMin: Math.max(1, Number(config.finalIntervalMin) || 1),

    useVwap: config.useVwap !== false,
    emaFastPeriod: Math.max(2, Number(config.emaFastPeriod) || 20),
    emaSlowPeriod: Math.max(5, Number(config.emaSlowPeriod) || 50),
    rsiPeriod: Math.max(2, Number(config.rsiPeriod) || 14),
    rsiBullMin: Number(config.rsiBullMin) || 50,
    rsiBullMax: Number(config.rsiBullMax) || 75,
    rsiBearMin: Number(config.rsiBearMin) || 25,
    rsiBearMax: Number(config.rsiBearMax) || 50,
    momentumBars: Math.max(1, Number(config.momentumBars) || 3),

    volatilityEnabled: config.volatilityEnabled !== false,
    volatilityAtrPeriod: Math.max(2, Number(config.volatilityAtrPeriod) || 14),
    volatilityAtrMinPct: Math.max(0.05, Number(config.volatilityAtrMinPct) || 0.5),
    volatilitySurgePct: Math.max(0.05, Number(config.volatilitySurgePct) || 0.8),
    volatilityTestAlwaysOn: Boolean(config.volatilityTestAlwaysOn),
  };
  localStorage.setItem(SCANNER_CONFIG_KEY, JSON.stringify(clean));
  return clean;
}

export function loadScannerConfig() {
  const raw = localStorage.getItem(SCANNER_CONFIG_KEY);
  if (!raw) return { ...DEFAULT_SCANNER_CONFIG };
  try {
    return { ...DEFAULT_SCANNER_CONFIG, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SCANNER_CONFIG };
  }
}

export function getEasternTimeInfo(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(now);

  const get = (type) => Number(parts.find((p) => p.type === type)?.value || 0);
  const hour = get('hour') === 24 ? 0 : get('hour');
  const minute = get('minute');
  const second = get('second');
  const totalMinutes = hour * 60 + minute;
  const label = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} ET`;

  return { hour, minute, second, totalMinutes, label };
}

function buildHeaders(apiKey, apiSecret) {
  return {
    'APCA-API-KEY-ID': apiKey.trim(),
    'APCA-API-SECRET-KEY': apiSecret.trim(),
    Accept: 'application/json',
  };
}

function getTradingBaseUrl(environment) {
  return environment === 'Live'
    ? 'https://api.alpaca.markets'
    : 'https://paper-api.alpaca.markets';
}

export async function getAlpacaAccount({ apiKey, apiSecret, environment }) {
  const res = await fetch(`${getTradingBaseUrl(environment)}/v2/account`, {
    headers: buildHeaders(apiKey, apiSecret),
  });
  if (!res.ok) {
    throw new Error(`Error Alpaca (${res.status})`);
  }
  return res.json();
}

export async function getOptionableSymbolsSet({ apiKey, apiSecret, environment }) {
  if (cachedOptionableSet) return cachedOptionableSet;

  try {
    const res = await fetch(
      `${getTradingBaseUrl(environment)}/v2/assets?status=active&asset_class=us_equity`,
      { headers: buildHeaders(apiKey, apiSecret) }
    );
    if (!res.ok) return null;

    const assets = await res.json();
    const set = new Set();
    for (const a of assets) {
      if (a.tradable && Array.isArray(a.attributes) && a.attributes.includes('options_enabled')) {
        set.add(a.symbol);
      }
    }
    if (set.size > 0) {
      cachedOptionableSet = set;
      return set;
    }
    return null;
  } catch {
    return null;
  }
}

export function getUniverseSymbols(universe) {
  if (universe === 'Nasdaq-100') return [...new Set(NASDAQ_100_CORE)];
  if (universe === 'S&P 500') return [...new Set([...SP500_EXTRA, ...NASDAQ_100_CORE.slice(0, 45)])];
  return [...new Set([...NASDAQ_100_CORE, ...SP500_EXTRA])];
}

export async function getAlpacaSnapshots({ apiKey, apiSecret }, symbols, feed = 'iex') {
  const cleanSymbols = [...new Set(symbols.map((s) => s.trim().toUpperCase()).filter(Boolean))];
  if (cleanSymbols.length === 0) return {};

  const chunks = [];
  for (let i = 0; i < cleanSymbols.length; i += 80) {
    chunks.push(cleanSymbols.slice(i, i + 80));
  }

  const et = getEasternTimeInfo();
  const expectedDayFraction =
    et.totalMinutes < 9 * 60 + 30
      ? 0.05
      : Math.min(1, Math.max(0.05, (et.totalMinutes - (9 * 60 + 30)) / 390));

  const responses = await Promise.all(
    chunks.map(async (chunk) => {
      const joined = encodeURIComponent(chunk.join(','));
      const url = `https://data.alpaca.markets/v2/stocks/snapshots?symbols=${joined}&feed=${feed}`;
      const res = await fetch(url, { headers: buildHeaders(apiKey, apiSecret) });
      if (!res.ok) {
        throw new Error(`Error Market Data (${res.status})`);
      }
      return res.json();
    })
  );

  const result = {};

  for (const data of responses) {
    for (const [ticker, node] of Object.entries(data)) {
      if (!node) continue;
      const latestPrice = Number(node?.latestTrade?.p || node?.dailyBar?.c || 0);
      const prevClose = Number(node?.prevDailyBar?.c || 0);
      const dailyHigh = Number(node?.dailyBar?.h || latestPrice);
      const dailyLow = Number(node?.dailyBar?.l || latestPrice);
      const vwap = Number(node?.dailyBar?.vw || latestPrice);
      const volume = Number(node?.dailyBar?.v || 0);
      const prevVolume = Number(node?.prevDailyBar?.v || 0);

      const changePercent =
        prevClose > 0 ? Number((((latestPrice - prevClose) / prevClose) * 100).toFixed(2)) : 0;

      const expectedVol = prevVolume > 0 ? prevVolume * expectedDayFraction : 0;
      const relVolume = expectedVol > 0 ? Number((volume / expectedVol).toFixed(2)) : 0;

      result[ticker] = {
        symbol: ticker,
        currentPrice: latestPrice,
        previousClose: prevClose,
        dailyHigh,
        dailyLow,
        vwap,
        volume,
        prevVolume,
        relVolume,
        changePercent,
      };
    }
  }

  return result;
}

export async function getAlpacaIntradayBars({ apiKey, apiSecret }, symbols, feed = 'iex') {
  const cleanSymbols = [...new Set(symbols.map((s) => s.trim().toUpperCase()).filter(Boolean))];
  if (cleanSymbols.length === 0) return {};

  // 5 días hacia atrás garantiza suficientes velas de 5m incluso a las 09:15 ET para EMA 50 y RSI 14
  const startDate = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();

  const chunks = [];
  for (let i = 0; i < cleanSymbols.length; i += 15) {
    chunks.push(cleanSymbols.slice(i, i + 15));
  }

  const responses = await Promise.all(
    chunks.map(async (chunk) => {
      const joined = encodeURIComponent(chunk.join(','));
      const url = `https://data.alpaca.markets/v2/stocks/bars?symbols=${joined}&timeframe=5Min&start=${encodeURIComponent(startDate)}&limit=10000&feed=${feed}`;
      const res = await fetch(url, { headers: buildHeaders(apiKey, apiSecret) });
      if (!res.ok) return { bars: {} };
      return res.json();
    })
  );

  const mergedBars = {};
  for (const data of responses) {
    const barsMap = data?.bars || {};
    for (const [ticker, list] of Object.entries(barsMap)) {
      if (Array.isArray(list)) {
        mergedBars[ticker] = list;
      }
    }
  }
  return mergedBars;
}

// --- MOTOR DE INDICADORES TÉCNICOS (Mismo núcleo para Web y TradingNow.Core) ---

export function calculateEMA(closes, period) {
  if (!Array.isArray(closes) || closes.length === 0) return null;
  if (closes.length < period) {
    const sum = closes.reduce((acc, v) => acc + v, 0);
    return sum / closes.length;
  }
  const k = 2 / (period + 1);
  let ema = closes.slice(0, period).reduce((acc, v) => acc + v, 0) / period;
  for (let i = period; i < closes.length; i++) {
    ema = closes[i] * k + ema * (1 - k);
  }
  return ema;
}

export function calculateRSI(closes, period = 14) {
  if (!Array.isArray(closes) || closes.length <= period) return 50;
  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }

  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export function calculateATR(bars, period = 14) {
  if (!Array.isArray(bars) || bars.length < 2) return 0;
  const trueRanges = [];
  for (let i = 1; i < bars.length; i++) {
    const high = Number(bars[i].h || 0);
    const low = Number(bars[i].l || 0);
    const prevClose = Number(bars[i - 1].c || 0);
    const tr = Math.max(high - low, Math.abs(high - prevClose), Math.abs(low - prevClose));
    trueRanges.push(tr);
  }
  const slice = trueRanges.slice(-period);
  if (slice.length === 0) return 0;
  return slice.reduce((acc, v) => acc + v, 0) / slice.length;
}

export function evaluateSignalCriteria(snap, bars, config, isOptionable = true) {
  const cfg = { ...DEFAULT_SCANNER_CONFIG, ...config };
  const isUp = snap.changePercent >= 0;
  const price = snap.currentPrice;

  const closes = Array.isArray(bars) && bars.length > 0
    ? bars.map((b) => Number(b.c || price))
    : [price];

  if (closes[closes.length - 1] !== price && price > 0) {
    closes.push(price);
  }

  const vwap = snap.vwap > 0 ? snap.vwap : price;
  const emaFast = calculateEMA(closes, cfg.emaFastPeriod) ?? price;
  const emaSlow = calculateEMA(closes, cfg.emaSlowPeriod) ?? price;
  const rsi = calculateRSI(closes, cfg.rsiPeriod);

  const momIdx = Math.max(0, closes.length - 1 - cfg.momentumBars);
  const baseMomPrice = closes[momIdx] || price;
  const momentumPct = baseMomPrice > 0 ? ((price - baseMomPrice) / baseMomPrice) * 100 : 0;

  // Evaluación de los 5 criterios técnicos (sin Spread; opcionables ya filtradas)
  const c2Vwap = !cfg.useVwap || (isUp ? price >= vwap : price <= vwap);
  const c3EmaFast = isUp ? price >= emaFast : price <= emaFast;
  const c4EmaSlow = isUp ? (emaFast >= emaSlow || price >= emaSlow) : (emaFast <= emaSlow || price <= emaSlow);
  const c5Rsi = isUp
    ? rsi >= cfg.rsiBullMin && rsi <= cfg.rsiBullMax
    : rsi >= cfg.rsiBearMin && rsi <= cfg.rsiBearMax;
  const c6Momentum = isUp ? momentumPct > 0 : momentumPct < 0;

  const criteriaList = [
    {
      id: 'vwap',
      label: 'VWAP',
      passed: c2Vwap,
      actualText: `$${vwap.toFixed(2)}`,
      targetText: isUp ? `Precio > $${vwap.toFixed(2)}` : `Precio < $${vwap.toFixed(2)}`,
    },
    {
      id: 'emaFast',
      label: `EMA rápida (${cfg.emaFastPeriod})`,
      passed: c3EmaFast,
      actualText: `$${emaFast.toFixed(2)}`,
      targetText: isUp ? `Precio > $${emaFast.toFixed(2)}` : `Precio < $${emaFast.toFixed(2)}`,
    },
    {
      id: 'emaSlow',
      label: `EMA lenta (${cfg.emaSlowPeriod})`,
      passed: c4EmaSlow,
      actualText: `$${emaSlow.toFixed(2)}`,
      targetText: isUp ? `EMA ${cfg.emaFastPeriod} > ${cfg.emaSlowPeriod}` : `EMA ${cfg.emaFastPeriod} < ${cfg.emaSlowPeriod}`,
    },
    {
      id: 'rsi',
      label: `RSI (${cfg.rsiPeriod})`,
      passed: c5Rsi,
      actualText: rsi.toFixed(1),
      targetText: isUp ? `${cfg.rsiBullMin}–${cfg.rsiBullMax}` : `${cfg.rsiBearMin}–${cfg.rsiBearMax}`,
    },
    {
      id: 'momentum',
      label: `Momentum (${cfg.momentumBars} velas)`,
      passed: c6Momentum,
      actualText: `${momentumPct >= 0 ? '+' : ''}${momentumPct.toFixed(2)}%`,
      targetText: isUp ? '> 0.00%' : '< 0.00%',
    },
  ];

  const passedCount = criteriaList.filter((c) => c.passed).length;
  const meetsGrowthThreshold = Math.abs(snap.changePercent) > cfg.minChangePct;

  // Regla definitiva del Semáforo:
  // Verde ('ok'): cumple TODOS los criterios (6/6) y crecimiento > umbral (3%)
  // Amarillo ('warn'): cumple algunos criterios (4 o 5, o 6 sin superar el % de crecimiento)
  // Rojo ('fail'): cumple 3 o menos criterios
  let badgeStatus = 'fail';
  if (passedCount === criteriaList.length && meetsGrowthThreshold) {
    badgeStatus = 'ok';
  } else if (passedCount >= 3) {
    badgeStatus = 'warn';
  } else {
    badgeStatus = 'fail';
  }

  // Detector de Volatilidad en Apertura (>= 09:30 ET)
  const atr = calculateATR(bars, cfg.volatilityAtrPeriod);
  const atrPct = price > 0 ? (atr / price) * 100 : 0;
  const et = getEasternTimeInfo();
  const freezeMin = parseTimeToMinutes(cfg.freezeTime, 9 * 60 + 30);
  const isMarketOpenWindow = et.totalMinutes >= freezeMin || cfg.volatilityTestAlwaysOn;

  let volatilityAlert = 'none';
  if (
    cfg.volatilityEnabled &&
    isMarketOpenWindow &&
    atrPct >= cfg.volatilityAtrMinPct &&
    Math.abs(momentumPct) >= cfg.volatilitySurgePct
  ) {
    volatilityAlert = momentumPct >= 0 ? 'up' : 'down';
  }

  return {
    criteriaList,
    passedCount,
    totalCount: criteriaList.length,
    badgeStatus,
    volatilityAlert,
    indicators: {
      vwap,
      emaFast,
      emaSlow,
      rsi,
      momentumPct,
      atrPct,
    },
  };
}

export async function scanPremarketSignals(creds, universe, config) {
  const cfg = { ...DEFAULT_SCANNER_CONFIG, ...config };
  const universeSymbols = getUniverseSymbols(universe);
  const optionableSet = await getOptionableSymbolsSet(creds);

  // Regla excluyente: si la acción no es opcionable, se omite del escáner
  const candidates =
    cfg.onlyOptionable && optionableSet
      ? universeSymbols.filter((sym) => optionableSet.has(sym))
      : universeSymbols;

  const snapshots = await getAlpacaSnapshots(creds, candidates, cfg.feed);

  const rawMatches = Object.values(snapshots)
    .filter(
      (s) =>
        s.currentPrice > 0 &&
        Math.abs(s.changePercent) >= cfg.minChangePct &&
        s.volume >= cfg.minVolume &&
        s.relVolume > cfg.minRelVolume
    )
    .sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent));

  if (rawMatches.length === 0) {
    return { scannedCount: candidates.length, evaluatedSignals: [] };
  }

  const matchedSymbols = rawMatches.map((m) => m.symbol);
  const barsBySymbol = await getAlpacaIntradayBars(creds, matchedSymbols, cfg.feed);

  const evaluatedSignals = rawMatches.map((snap) => {
    const isOpt = optionableSet ? optionableSet.has(snap.symbol) : true;
    const evaluation = evaluateSignalCriteria(snap, barsBySymbol[snap.symbol] || [], cfg, isOpt);
    return {
      snapshot: snap,
      evaluation,
    };
  });

  return {
    scannedCount: candidates.length,
    evaluatedSignals,
  };
}

export async function refreshFrozenVolatilitySignals(creds, symbols, config) {
  const cfg = { ...DEFAULT_SCANNER_CONFIG, ...config };
  const cleanSymbols = [...new Set(symbols.filter(Boolean))];
  if (cleanSymbols.length === 0) return [];

  const [snapshots, barsBySymbol, optionableSet] = await Promise.all([
    getAlpacaSnapshots(creds, cleanSymbols, cfg.feed),
    getAlpacaIntradayBars(creds, cleanSymbols, cfg.feed),
    getOptionableSymbolsSet(creds),
  ]);

  return cleanSymbols
    .map((sym) => {
      const snap = snapshots[sym];
      if (!snap) return null;
      const isOpt = optionableSet ? optionableSet.has(sym) : true;
      const evaluation = evaluateSignalCriteria(snap, barsBySymbol[sym] || [], cfg, isOpt);
      return { snapshot: snap, evaluation };
    })
    .filter(Boolean);
}


export async function getSingleSymbolIntradayBars({ apiKey, apiSecret }, symbol, feed = 'iex') {
  const cleanSymbol = (symbol || '').trim().toUpperCase();
  if (!cleanSymbol) return [];

  const startDate = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();
  const url = `https://data.alpaca.markets/v2/stocks/bars?symbols=${encodeURIComponent(cleanSymbol)}&timeframe=5Min&start=${encodeURIComponent(startDate)}&limit=1000&feed=${feed}`;

  const res = await fetch(url, { headers: buildHeaders(apiKey, apiSecret) });
  if (!res.ok) return [];

  const data = await res.json();
  const list = data?.bars?.[cleanSymbol];
  if (!Array.isArray(list) || list.length === 0) return [];

  const recent = list.slice(-48);
  const etFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  });

  return recent.map((b) => ({
    timestamp: b.t,
    etLabel: etFormatter.format(new Date(b.t)),
    open: Number(b.o || 0),
    high: Number(b.h || 0),
    low: Number(b.l || 0),
    close: Number(b.c || 0),
    volume: Number(b.v || 0),
  }));
}


const FINNHUB_KEY_STORAGE = 'tradernow_finnhub_api_key';
const NEWS_SOURCES_STORAGE = 'tradernow_news_sources';

export const DEFAULT_NEWS_SOURCES = {
  enabled: true,
  useAlpaca: true,
  useYahooRss: true,
  useFinnhub: true,
};

export function saveFinnhubApiKey(apiKey) {
  const clean = (apiKey || '').trim();
  localStorage.setItem(FINNHUB_KEY_STORAGE, clean);
  return clean;
}

export function loadFinnhubApiKey() {
  return localStorage.getItem(FINNHUB_KEY_STORAGE) || '';
}

export function saveNewsSourcesConfig(cfg) {
  const clean = {
    enabled: cfg?.enabled !== false,
    useAlpaca: cfg?.useAlpaca !== false,
    useYahooRss: cfg?.useYahooRss !== false,
    useFinnhub: cfg?.useFinnhub !== false,
  };
  localStorage.setItem(NEWS_SOURCES_STORAGE, JSON.stringify(clean));
  return clean;
}

export function loadNewsSourcesConfig() {
  const raw = localStorage.getItem(NEWS_SOURCES_STORAGE);
  if (!raw) return { ...DEFAULT_NEWS_SOURCES };
  try {
    return { ...DEFAULT_NEWS_SOURCES, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_NEWS_SOURCES };
  }
}

function formatEtTime(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '--:--';
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

async function fetchAlpacaSingleTickerNews(creds, ticker) {
  if (!creds?.apiKey || !creds?.apiSecret) return [];
  const startIso = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
  const url = `https://data.alpaca.markets/v1beta1/news?symbols=${encodeURIComponent(ticker)}&start=${encodeURIComponent(startIso)}&limit=15&sort=desc`;

  const res = await fetch(url, { headers: buildHeaders(creds.apiKey, creds.apiSecret) });
  if (!res.ok) return [];

  const data = await res.json();
  const articles = Array.isArray(data?.news) ? data.news : [];

  return articles
    .filter((item) => {
      const syms = Array.isArray(item.symbols) ? item.symbols.map((s) => s.toUpperCase()) : [];
      return syms.includes(ticker);
    })
    .map((item) => {
      const headline = (item.headline || '').trim();
      const { bias, barColor } = classifyNewsSentiment(headline, item.summary || '');
      const ts = item.created_at ? new Date(item.created_at).getTime() : 0;
      return {
        id: `alpaca-${item.id || headline}`,
        ticker,
        barColor,
        headline,
        time: formatEtTime(item.created_at),
        timestamp: ts,
        bias,
        url: item.url || '',
        source: item.source ? String(item.source).toUpperCase() : 'Benzinga',
      };
    });
}

async function fetchYahooRssTickerNews(ticker) {
  const rssUrl = `https://feeds.finance.yahoo.com/rss/2.0/headline?s=${encodeURIComponent(ticker)}&region=US&lang=en-US`;
  const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`;

  const res = await fetch(apiUrl);
  if (!res.ok) return [];

  const data = await res.json();
  const items = Array.isArray(data?.items) ? data.items : [];

  return items.map((item, idx) => {
    const headline = (item.title || '').trim();
    const { bias, barColor } = classifyNewsSentiment(headline, item.description || '');
    const isoDate = item.pubDate ? item.pubDate.replace(' ', 'T') + 'Z' : '';
    const ts = isoDate ? new Date(isoDate).getTime() : 0;
    return {
      id: `yahoo-${ticker}-${idx}-${ts}`,
      ticker,
      barColor,
      headline,
      time: formatEtTime(isoDate),
      timestamp: Number.isFinite(ts) ? ts : 0,
      bias,
      url: item.link || '',
      source: 'Yahoo Finance',
    };
  });
}

async function fetchFinnhubTickerNews(finnhubApiKey, ticker) {
  const key = (finnhubApiKey || '').trim();
  if (!key) return [];

  const now = new Date();
  const from = new Date(now.getTime() - 48 * 60 * 60 * 1000);
  const toStr = now.toISOString().slice(0, 10);
  const fromStr = from.toISOString().slice(0, 10);

  const url = `https://finnhub.io/api/v1/company-news?symbol=${encodeURIComponent(ticker)}&from=${fromStr}&to=${toStr}&token=${encodeURIComponent(key)}`;
  const res = await fetch(url);
  if (!res.ok) return [];

  const items = await res.json();
  if (!Array.isArray(items)) return [];

  return items.slice(0, 15).map((item, idx) => {
    const headline = (item.headline || '').trim();
    const { bias, barColor } = classifyNewsSentiment(headline, item.summary || '');
    const ts = item.datetime ? Number(item.datetime) * 1000 : 0;
    return {
      id: `finnhub-${item.id || idx}-${ts}`,
      ticker,
      barColor,
      headline,
      time: formatEtTime(ts),
      timestamp: ts,
      bias,
      url: item.url || '',
      source: item.source || 'Finnhub',
    };
  });
}

export async function getMultiSourceTickerNews(
  { alpacaCreds, finnhubApiKey, sourcesConfig },
  ticker
) {
  const cleanTicker = String(ticker || '').trim().toUpperCase();
  if (!cleanTicker) return [];

  const cfg = { ...DEFAULT_NEWS_SOURCES, ...sourcesConfig };
  if (cfg.enabled === false) return [];
  const tasks = [];

  if (cfg.useAlpaca && alpacaCreds?.apiKey && alpacaCreds?.apiSecret) {
    tasks.push(fetchAlpacaSingleTickerNews(alpacaCreds, cleanTicker));
  }
  if (cfg.useYahooRss) {
    tasks.push(fetchYahooRssTickerNews(cleanTicker));
  }
  if (cfg.useFinnhub && finnhubApiKey) {
    tasks.push(fetchFinnhubTickerNews(finnhubApiKey, cleanTicker));
  }

  if (tasks.length === 0) return [];

  const settled = await Promise.allSettled(tasks);
  const combined = [];
  for (const res of settled) {
    if (res.status === 'fulfilled' && Array.isArray(res.value)) {
      combined.push(...res.value);
    }
  }

  // Ordenar de más reciente a más antigua y deduplicar titulares similares
  combined.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  const seen = new Set();
  const unique = [];
  for (const item of combined) {
    if (!item.headline) continue;
    const normKey = item.headline.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 55);
    if (seen.has(normKey)) continue;
    seen.add(normKey);
    unique.push(item);
    if (unique.length >= 15) break;
  }

  return unique;
}


export async function validateFinnhubApiKey(apiKey) {
  const key = (apiKey || '').trim();
  if (!key) return { ok: false, message: 'Sin clave' };
  try {
    const url = `https://finnhub.io/api/v1/quote?symbol=AAPL&token=${encodeURIComponent(key)}`;
    const res = await fetch(url);
    if (!res.ok) {
      return { ok: false, message: `Error Finnhub (${res.status})` };
    }
    const data = await res.json();
    if (data?.error) {
      return { ok: false, message: data.error };
    }
    return { ok: true, message: 'Conectada' };
  } catch {
    return { ok: false, message: 'Error de red' };
  }
}


const INSTITUTION_DEFS = [
  { pattern: 'goldman sachs', code: 'GS', name: 'Goldman Sachs', badgeBg: '#1D63ED' },
  { pattern: 'jpmorgan', code: 'JPM', name: 'JPMorgan', badgeBg: '#78350F' },
  { pattern: 'jp morgan', code: 'JPM', name: 'JPMorgan', badgeBg: '#78350F' },
  { pattern: 'morgan stanley', code: 'MS', name: 'Morgan Stanley', badgeBg: '#1D63ED' },
  { pattern: 'bank of america', code: 'BAC', name: 'Bank of America', badgeBg: '#B91C1C' },
  { pattern: 'bofa', code: 'BAC', name: 'Bank of America', badgeBg: '#B91C1C' },
  { pattern: 'blackrock', code: 'BR', name: 'BlackRock', badgeBg: '#0F172A' },
  { pattern: 'citigroup', code: 'C', name: 'Citigroup', badgeBg: '#0369A1' },
  { pattern: 'citibank', code: 'C', name: 'Citigroup', badgeBg: '#0369A1' },
  { pattern: 'wells fargo', code: 'WFC', name: 'Wells Fargo', badgeBg: '#B91C1C' },
  { pattern: 'ubs', code: 'UBS', name: 'UBS', badgeBg: '#991B1B' },
  { pattern: 'barclays', code: 'BARC', name: 'Barclays', badgeBg: '#0284C7' },
  { pattern: 'wedbush', code: 'WED', name: 'Wedbush', badgeBg: '#4338CA' },
  { pattern: 'jefferies', code: 'JEF', name: 'Jefferies', badgeBg: '#1E293B' },
];

const INST_BULL_TERMS = [
  'upgrade', 'upgrades', 'raised', 'raises', 'buy', 'outperform', 'overweight',
  'bullish', 'boost', 'boosts', 'positive', 'top pick', 'target to', 'hikes', 'upside'
];

const INST_BEAR_TERMS = [
  'downgrade', 'downgrades', 'cut', 'cuts', 'sell', 'underperform', 'underweight',
  'bearish', 'lowers', 'lowered', 'cautious', 'caution', 'warning', 'warns', 'risk'
];

function capitalizeEs(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatEtShortDate(dateObj) {
  const parts = new Intl.DateTimeFormat('es-ES', {
    timeZone: 'America/New_York',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  }).formatToParts(dateObj);

  const wd = capitalizeEs((parts.find((p) => p.type === 'weekday')?.value || '').replace('.', ''));
  const day = parts.find((p) => p.type === 'day')?.value || '';
  const mo = capitalizeEs((parts.find((p) => p.type === 'month')?.value || '').replace('.', ''));
  return `${wd} ${day} ${mo}`.trim();
}

function getEtDateKey(dateObj) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(dateObj);
}

function tryBuildInstitutionalItem(headline, summary, url, timestampMs) {
  if (!headline) return null;
  const combined = `${headline} ${summary}`.toLowerCase();

  for (const inst of INSTITUTION_DEFS) {
    if (!combined.includes(inst.pattern)) continue;

    let bull = 0;
    let bear = 0;
    for (const w of INST_BULL_TERMS) if (combined.includes(w)) bull++;
    for (const w of INST_BEAR_TERMS) if (combined.includes(w)) bear++;

    const bias = bull > bear ? 'Alcista' : bear > bull ? 'Bajista' : 'Neutral';
    const timeEt = timestampMs ? `${formatEtTime(timestampMs)} ET` : '--:-- ET';

    return {
      code: inst.code,
      name: inst.name,
      badgeBg: inst.badgeBg,
      time: timeEt,
      bias,
      summary: headline,
      url: url || '',
      timestamp: timestampMs || 0,
    };
  }
  return null;
}

async function fetchWeeklyEconomicEvents(finnhubApiKey) {
  const todayKey = getEtDateKey(new Date());
  const events = [];

  // 1. Feed semanal económico público (USD)
  try {
    const res = await fetch('https://nfs.faireconomy.media/ff_calendar_thisweek.json');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        for (const item of data) {
          if (String(item.country || '').toUpperCase() !== 'USD') continue;
          const title = String(item.title || '').trim();
          const impRaw = String(item.impact || '').toLowerCase();
          if (!title || impRaw === 'holiday') continue;

          const d = item.date ? new Date(item.date) : new Date();
          const ts = Number.isNaN(d.getTime()) ? Date.now() : d.getTime();
          const impact = impRaw === 'high' ? 'Alto' : impRaw === 'medium' ? 'Medio' : 'Bajo';

          events.push({
            date: formatEtShortDate(new Date(ts)),
            timeEt: formatEtTime(ts),
            event: title,
            impact,
            isToday: getEtDateKey(new Date(ts)) === todayKey,
            timestamp: ts,
          });
        }
      }
    }
  } catch {}

  // 2. Respaldo con Finnhub Economic Calendar si hay token
  if (events.length === 0 && finnhubApiKey) {
    try {
      const now = new Date();
      const from = new Date(now.getTime() - 2 * 86400000).toISOString().slice(0, 10);
      const to = new Date(now.getTime() + 5 * 86400000).toISOString().slice(0, 10);
      const url = `https://finnhub.io/api/v1/calendar/economic?from=${from}&to=${to}&token=${encodeURIComponent(finnhubApiKey.trim())}`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        const arr = Array.isArray(json?.economicCalendar) ? json.economicCalendar : [];
        for (const item of arr) {
          if (String(item.country || '').toUpperCase() !== 'US') continue;
          const title = String(item.event || '').trim();
          if (!title) continue;
          const d = item.time ? new Date(item.time) : new Date();
          const ts = Number.isNaN(d.getTime()) ? Date.now() : d.getTime();
          const impRaw = String(item.impact || '').toLowerCase();
          const impact = impRaw === 'high' || impRaw === '3' ? 'Alto' : impRaw === 'medium' || impRaw === '2' ? 'Medio' : 'Bajo';

          events.push({
            date: formatEtShortDate(new Date(ts)),
            timeEt: formatEtTime(ts),
            event: title,
            impact,
            isToday: getEtDateKey(new Date(ts)) === todayKey,
            timestamp: ts,
          });
        }
      }
    } catch {}
  }

  events.sort((a, b) => a.timestamp - b.timestamp);
  return events.slice(0, 12);
}

async function fetchLiveInstitutionalNotes({ alpacaCreds, finnhubApiKey }) {
  const tasks = [];

  // Yahoo Finance RSS (índices y megacaps)
  tasks.push(
    (async () => {
      const rssUrl = 'https://feeds.finance.yahoo.com/rss/2.0/headline?s=SPY,QQQ,NVDA,AAPL,MSFT,AMZN,META,TSLA&region=US&lang=en-US';
      const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`;
      const res = await fetch(apiUrl);
      if (!res.ok) return [];
      const data = await res.json();
      const items = Array.isArray(data?.items) ? data.items : [];
      const out = [];
      for (const it of items) {
        const iso = it.pubDate ? it.pubDate.replace(' ', 'T') + 'Z' : '';
        const ts = iso ? new Date(iso).getTime() : 0;
        const note = tryBuildInstitutionalItem(it.title || '', it.description || '', it.link || '', ts);
        if (note) out.push(note);
      }
      return out;
    })()
  );

  // Alpaca News (Benzinga general)
  if (alpacaCreds?.apiKey && alpacaCreds?.apiSecret) {
    tasks.push(
      (async () => {
        const startIso = new Date(Date.now() - 72 * 3600 * 1000).toISOString();
        const url = `https://data.alpaca.markets/v1beta1/news?start=${encodeURIComponent(startIso)}&limit=50&sort=desc`;
        const res = await fetch(url, { headers: buildHeaders(alpacaCreds.apiKey, alpacaCreds.apiSecret) });
        if (!res.ok) return [];
        const data = await res.json();
        const arr = Array.isArray(data?.news) ? data.news : [];
        const out = [];
        for (const it of arr) {
          const ts = it.created_at ? new Date(it.created_at).getTime() : 0;
          const note = tryBuildInstitutionalItem(it.headline || '', it.summary || '', it.url || '', ts);
          if (note) out.push(note);
        }
        return out;
      })()
    );
  }

  // Finnhub General Market News
  if (finnhubApiKey) {
    tasks.push(
      (async () => {
        const url = `https://finnhub.io/api/v1/news?category=general&token=${encodeURIComponent(finnhubApiKey.trim())}`;
        const res = await fetch(url);
        if (!res.ok) return [];
        const arr = await res.json();
        if (!Array.isArray(arr)) return [];
        const out = [];
        for (const it of arr.slice(0, 60)) {
          const ts = it.datetime ? Number(it.datetime) * 1000 : 0;
          const note = tryBuildInstitutionalItem(it.headline || '', it.summary || '', it.url || '', ts);
          if (note) out.push(note);
        }
        return out;
      })()
    );
  }

  const settled = await Promise.allSettled(tasks);
  const combined = [];
  for (const r of settled) {
    if (r.status === 'fulfilled' && Array.isArray(r.value)) {
      combined.push(...r.value);
    }
  }

  combined.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  const seen = new Set();
  const unique = [];
  for (const n of combined) {
    const key = `${n.code}:${n.summary.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 45)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(n);
    if (unique.length >= 10) break;
  }

  return unique;
}

export async function getLiveMarketContext({ alpacaCreds, finnhubApiKey }) {
  const [weeklyEvents, institutionalNotes] = await Promise.all([
    fetchWeeklyEconomicEvents(finnhubApiKey),
    fetchLiveInstitutionalNotes({ alpacaCreds, finnhubApiKey }),
  ]);

  const todayHighImpact = weeklyEvents.filter((e) => e.isToday && e.impact === 'Alto');
  const updatedEt = formatEtTime(Date.now());

  return {
    weeklyEvents,
    todayHighImpact,
    institutionalNotes,
    updatedEt,
  };
}

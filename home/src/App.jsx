import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BarChart2,
  BarChart3,
  Bell,
  Briefcase,
  Calendar,
  CalendarCog,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Globe,
  Info,
  Landmark,
  Minus,
  Moon,
  Newspaper,
  PanelLeftOpen,
  PanelRightOpen,
  Plus,
  Settings,
  SlidersHorizontal,
  Square,
  Sun,
  Target,
  TrendingUp,
  X,
  Zap
} from 'lucide-react';
import {
  evaluateSignalCriteria,
  getAlpacaAccount,
  getMultiSourceTickerNews,
  loadFinnhubApiKey,
  saveFinnhubApiKey,
  validateFinnhubApiKey,
  loadNewsSourcesConfig,
  saveNewsSourcesConfig,
  getAlpacaIntradayBars,
  getAlpacaSnapshots,
  getEasternTimeInfo,
  loadAlpacaCredentials,
  loadScannerConfig,
  parseTimeToMinutes,
  refreshFrozenVolatilitySignals,
  saveAlpacaCredentials,
  saveScannerConfig,
  scanPremarketSignals
} from './services/alpacaService';

// ============================================================================
// DATOS EXACTOS DEL BOCETO TRADERNOW v1.0 (FASE 1)
// ============================================================================

const MARKET_ETFS = [
  { ticker: 'DIA', name: 'Dow Jones', premarketPct: 0.18, regularPct: 0.31 },
  { ticker: 'QQQ', name: 'Nasdaq-100', premarketPct: 0.61, regularPct: 0.84 },
  { ticker: 'SPY', name: 'S&P 500', premarketPct: 0.38, regularPct: 0.52 },
  { ticker: 'IWM', name: 'Russell 2000', premarketPct: -0.12, regularPct: -0.27 }
];

const MARKET_SENTIMENT = {
  advancing: 348,
  declining: 137,
  unchanged: 15,
  advancingPct: 69.6,
  decliningPct: 27.4,
  unchangedPct: 3.0,
  vixValue: 16.42,
  vixChangePct: -3.25,
  bias: 'Alcista'
};

const ACTIVE_NEWS = [
  {
    id: 'n1',
    ticker: 'NVDA',
    barColor: 'green',
    headline: 'Anuncia nuevo chip de IA para centros de datos.',
    time: '07:52',
    bias: 'Alcista'
  },
  {
    id: 'n2',
    ticker: 'AAPL',
    barColor: 'green',
    headline: 'Aumenta precio objetivo a $240 (Morgan Stanley).',
    time: '07:18',
    bias: 'Alcista'
  },
  {
    id: 'n3',
    ticker: 'AMZN',
    barColor: 'red',
    headline: 'Posible expansión en servicios de IA.',
    time: '06:40',
    bias: 'Neutral'
  }
];

// Generador determinista de 26 velas entre 08:00 y 08:15 con curva suave y volumen
function buildPremarketSeries(seed, startPrice, endPrice, minP, maxP) {
  const candles = [];
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const total = 26;
  let prev = startPrice;
  const isUp = endPrice >= startPrice;

  for (let i = 0; i < total; i++) {
    const progress = i / (total - 1);
    const totalSec = Math.round(progress * 15 * 60);
    const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const ss = String(totalSec % 60).padStart(2, '0');
    const timeLabel = `08:${mm}`;

    const target = startPrice + (endPrice - startPrice) * progress;
    const wave = Math.sin(progress * Math.PI * 3.2) * (maxP - minP) * 0.12;
    const open = prev;
    let close = target + wave + (rand() - 0.5) * (maxP - minP) * 0.14;
    if (i === total - 1) close = endPrice;

    const high = Math.min(maxP, Math.max(open, close) + rand() * (maxP - minP) * 0.08);
    const low = Math.max(minP, Math.min(open, close) - rand() * (maxP - minP) * 0.08);
    const vwapPoint =
      startPrice +
      (endPrice - startPrice) * (progress * 0.85) -
      (isUp ? 0.55 : -0.55) * (1 - progress * 0.4);
    const volume = Math.floor(14000 + rand() * 38000 + (i > 4 && i < 12 ? 22000 : 0));

    candles.push({
      time: timeLabel,
      fullTime: `08:${mm}:${ss}`,
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      vwap: Number(vwapPoint.toFixed(2)),
      volume
    });
    prev = close;
  }
  return candles;
}

const SIGNALS_DATA = [
  {
    ticker: 'NVDA',
    badgeStatus: 'ok',
    arrowColor: 'green',
    direction: 'up',
    changePct: 5.0,
    volumeText: '493,500',
    relVolumeText: '4.5 ×',
    previousClose: 168.9,
    currentPrice: 177.34,
    premarketLow: 172.2,
    premarketHigh: 178.5,
    vwap: 177.15,
    yTicks: [178.0, 176.0, 174.0, 172.0],
    defaultType: 'Call',
    defaultEntry: '1.00',
    candles: buildPremarketSeries(11, 173.4, 177.34, 172.2, 178.3),
    details: [
      { label: 'RSI (14)', value: '62.4', state: 'Cumple' },
      { label: 'EMA rápida (20)', value: '177.10', state: 'Cumple' },
      { label: 'EMA lenta (50)', value: '174.85', state: 'Cumple' },
      { label: 'VWAP', value: '175.21', state: 'Cumple' },
      { label: 'Momentum (3 velas)', value: '+0.86%', state: 'Cumple' },
    ]
  },
  {
    ticker: 'TSLA',
    badgeStatus: 'ok',
    arrowColor: 'red',
    direction: 'down',
    changePct: -5.0,
    volumeText: '263,200',
    relVolumeText: '2.4 ×',
    previousClose: 260.0,
    currentPrice: 247.0,
    premarketLow: 245.8,
    premarketHigh: 256.4,
    vwap: 249.1,
    yTicks: [256.0, 252.0, 248.0, 244.0],
    defaultType: 'Put',
    defaultEntry: '1.20',
    candles: buildPremarketSeries(22, 254.2, 247.0, 245.8, 256.0),
    details: [
      { label: 'RSI (14)', value: '34.8', state: 'Cumple' },
      { label: 'EMA rápida (20)', value: '248.40', state: 'Cumple' },
      { label: 'EMA lenta (50)', value: '251.90', state: 'Cumple' },
      { label: 'VWAP', value: '249.10', state: 'Cumple' },
      { label: 'Momentum (3 velas)', value: '-0.94%', state: 'Cumple' },
    ]
  },
  {
    ticker: 'AMD',
    badgeStatus: 'warn',
    arrowColor: 'amber',
    direction: 'up',
    changePct: 5.0,
    volumeText: '263,200',
    relVolumeText: '2.4 ×',
    previousClose: 152.0,
    currentPrice: 159.6,
    premarketLow: 154.1,
    premarketHigh: 160.4,
    vwap: 158.95,
    yTicks: [161.0, 158.0, 155.0, 152.0],
    defaultType: 'Call',
    defaultEntry: '0.80',
    candles: buildPremarketSeries(33, 155.1, 159.6, 154.1, 160.4),
    details: [
      { label: 'RSI (14)', value: '68.9', state: 'Parcial' },
      { label: 'EMA rápida (20)', value: '158.80', state: 'Cumple' },
      { label: 'EMA lenta (50)', value: '156.20', state: 'Cumple' },
      { label: 'VWAP', value: '158.95', state: 'Cumple' },
      { label: 'Momentum (3 velas)', value: '+0.62%', state: 'Cumple' },
    ]
  },
  {
    ticker: 'AMZN',
    badgeStatus: 'fail',
    arrowColor: 'red',
    direction: 'down',
    changePct: -5.0,
    volumeText: '197,400',
    relVolumeText: '1.8 ×',
    previousClose: 204.0,
    currentPrice: 193.8,
    premarketLow: 192.9,
    premarketHigh: 201.1,
    vwap: 196.4,
    yTicks: [202.0, 199.0, 196.0, 193.0],
    defaultType: 'Put',
    defaultEntry: '2.00',
    candles: buildPremarketSeries(44, 199.8, 193.8, 192.9, 201.1),
    details: [
      { label: 'RSI (14)', value: '29.5', state: 'No cumple' },
      { label: 'EMA rápida (20)', value: '195.60', state: 'Cumple' },
      { label: 'EMA lenta (50)', value: '198.30', state: 'Cumple' },
      { label: 'VWAP', value: '196.40', state: 'No cumple' },
      { label: 'Momentum (3 velas)', value: '-0.41%', state: 'Parcial' },
    ]
  }
];

const INITIAL_POSITIONS = [
  { id: 'pos-nvda', ticker: 'NVDA', type: 'Call', entryText: '1.00' },
  { id: 'pos-tsla', ticker: 'TSLA', type: 'Put', entryText: '1.20' },
  { id: 'pos-amd', ticker: 'AMD', type: 'Call', entryText: '0.80' },
  { id: 'pos-amzn', ticker: 'AMZN', type: 'Put', entryText: '2.00' }
];

const LIVE_ALERTS = [
  { id: 'a1', time: '09:35', icon: 'up', ticker: 'NVDA', text: 'Ruptura del máximo de apertura.' },
  { id: 'a2', time: '09:38', icon: 'down', ticker: 'TSLA', text: 'Ruptura del mínimo del Premarket.' },
  { id: 'a3', time: '09:41', icon: 'zap', ticker: 'AMD', text: 'Aumento significativo del volumen relativo.' }
];

const WEEKLY_CALENDAR = [
  { id: 'w1', date: 'Jue 11 Dic', event: 'Sentimiento del Consumidor', impact: 'Medio' },
  { id: 'w2', date: 'Jue 11 Dic', event: 'Discurso miembro de la Fed', impact: 'Alto' },
  { id: 'w3', date: 'Vie 12 Dic', event: 'Índice de Precios de Producción', impact: 'Alto' },
  { id: 'w4', date: 'Vie 12 Dic', event: 'Expectativas de Inflación', impact: 'Medio' },
  { id: 'w5', date: 'Mar 15 Dic', event: 'Ventas Minoristas', impact: 'Alto' }
];

const INSTITUTIONAL_PERSPECTIVES = [
  {
    id: 'i1',
    code: 'GS',
    bgClass: 'bg-[#1D63ED] text-white',
    name: 'Goldman Sachs',
    time: '07:30 ET',
    bias: 'Alcista',
    summary: 'Mantiene perspectiva positiva para el sector de IA; eleva objetivo de NVDA a $220.'
  },
  {
    id: 'i2',
    code: 'JPM',
    bgClass: 'bg-[#854D0E] text-white',
    name: 'JPMorgan',
    time: '06:55 ET',
    bias: 'Neutral',
    summary: 'Espera mayor volatilidad por datos de inflación y la Fed.'
  },
  {
    id: 'i3',
    code: 'MS',
    bgClass: 'bg-[#1D63ED] text-white',
    name: 'Morgan Stanley',
    time: '06:40 ET',
    bias: 'Alcista',
    summary: 'Ve oportunidad en megacaps (NVDA, MSFT, AAPL) si los datos se mantienen estables.'
  },
  {
    id: 'i4',
    code: 'BR',
    bgClass: 'bg-[#0F172A] text-white',
    name: 'BlackRock',
    time: '06:15 ET',
    bias: 'Neutral',
    summary: 'Mantiene cautela y recomienda gestión activa ante eventos macro de la próxima semana.'
  }
];

// ============================================================================
// UTILIDADES
// ============================================================================

const fmtUsd = (n) => `$${Number(n).toFixed(2)}`;
const fmtPct = (n) => `${n > 0 ? '+' : ''}${Number(n).toFixed(2)}%`;

function parsePositiveNumber(text) {
  if (!text || !text.trim()) return null;
  const clean = text.trim().replace('$', '').replace(',', '.');
  if (!/^\d*\.?\d+$/.test(clean)) return null;
  const val = parseFloat(clean);
  return Number.isFinite(val) && val > 0 ? val : null;
}

// ============================================================================
// COMPONENTE L03: GRÁFICO DE VELAS DEL PREMARKET (SVG FIEL AL BOCETO)
// ============================================================================

function PremarketChart({ signal, candlesOverride, isDark }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  const candles = useMemo(() => {
    const base =
      Array.isArray(candlesOverride) && candlesOverride.length > 0
        ? candlesOverride
        : signal.candles;
    if (!base || base.length === 0) return [];

    // Sincronizar la última vela con el precio actual de la ficha seleccionada
    const livePrice = Number(signal.currentPrice || 0);
    if (livePrice <= 0) return base;

    const cloned = [...base];
    const last = { ...cloned[cloned.length - 1] };
    last.close = livePrice;
    if (livePrice > last.high) last.high = livePrice;
    if (livePrice < last.low) last.low = livePrice;
    cloned[cloned.length - 1] = last;
    return cloned;
  }, [candlesOverride, signal.candles, signal.currentPrice]);

  const yTicks = useMemo(() => {
    if (!candles || candles.length === 0) return signal.yTicks;
    const prices = candles.flatMap((c) => [c.high, c.low]);
    if (signal.currentPrice > 0) prices.push(signal.currentPrice);
    const rawMax = Math.max(...prices);
    const rawMin = Math.min(...prices);
    const pad = Math.max((rawMax - rawMin) * 0.08, rawMax * 0.002, 0.05);
    const top = rawMax + pad;
    const bottom = Math.max(0.01, rawMin - pad);
    const step = (top - bottom) / 3;
    return [
      Number(top.toFixed(2)),
      Number((top - step).toFixed(2)),
      Number((top - step * 2).toFixed(2)),
      Number(bottom.toFixed(2)),
    ];
  }, [candles, signal.currentPrice, signal.yTicks]);

  const maxP = yTicks[0];
  const minP = yTicks[yTicks.length - 1];

  const W = 310;
  const H = 152;
  const padL = 6;
  const padR = 46;
  const padT = 10;
  const priceBottom = 108;
  const volTop = 114;
  const volBottom = 132;

  const plotW = W - padL - padR;
  const slotW = plotW / Math.max(candles.length, 1);
  const barW = Math.max(3.5, slotW * 0.58);

  const maxVol = useMemo(() => Math.max(...candles.map((c) => c.volume), 1), [candles]);

  const yOfPrice = (p) => {
    const ratio = (p - minP) / (maxP - minP || 1);
    return padT + (1 - Math.max(0, Math.min(1, ratio))) * (priceBottom - padT);
  };

  const yOfVol = (v) => volBottom - (v / maxVol) * (volBottom - volTop);

  const vwapPath = useMemo(() => {
    return candles
      .map((c, i) => {
        const x = padL + i * slotW + slotW / 2;
        const y = yOfPrice(c.vwap);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [candles, minP, maxP]);

  const currentY = yOfPrice(signal.currentPrice);
  const hovered = hoverIdx !== null ? candles[hoverIdx] : null;

  const xLabels = useMemo(() => {
    if (!candles || candles.length === 0) {
      return ['08:00', '08:03', '08:06', '08:09', '08:12', '08:15'];
    }
    const count = Math.min(6, candles.length);
    if (count === 1) return [candles[0].time];
    const labels = [];
    for (let i = 0; i < count; i++) {
      const idx = Math.round((i / (count - 1)) * (candles.length - 1));
      labels.push(candles[idx].time);
    }
    return labels;
  }, [candles]);

  return (
    <div className="relative select-none">
      <style>{`
        @keyframes tnBlinkGreen {
          0%, 100% { box-shadow: 0 0 0 0 rgba(22, 163, 74, 0); border-color: #16A34A; }
          50% { box-shadow: 0 0 0 4px rgba(22, 163, 74, 0.35); background-color: rgba(22, 163, 74, 0.12); border-color: #22C55E; }
        }
        @keyframes tnBlinkRed {
          0%, 100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0); border-color: #DC2626; }
          50% { box-shadow: 0 0 0 4px rgba(220, 38, 38, 0.35); background-color: rgba(220, 38, 38, 0.12); border-color: #EF4444; }
        }
        .tn-blink-green { animation: tnBlinkGreen 1.1s infinite ease-in-out; }
        .tn-blink-red { animation: tnBlinkRed 1.1s infinite ease-in-out; }
      `}</style>
      <div className="flex items-center justify-between mb-1 text-xs tabular-nums min-h-[20px]">
        {hovered ? (
          <div
            className={`flex flex-wrap items-center gap-x-2 text-[10.5px] ${
              isDark ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            <span className="font-bold text-[#1D63ED]">{hovered.time}</span>
            <span>
              A:<b>{hovered.open.toFixed(2)}</b>
            </span>
            <span>
              M:<b className="text-[#16A34A]">{hovered.high.toFixed(2)}</b>
            </span>
            <span>
              m:<b className="text-[#DC2626]">{hovered.low.toFixed(2)}</b>
            </span>
            <span>
              C:<b>{hovered.close.toFixed(2)}</b>
            </span>
            <span>
              V:<b>{(hovered.volume / 1000).toFixed(0)}K</b>
            </span>
          </div>
        ) : (
          <div className="flex items-baseline gap-2">
            <span className="font-bold text-xs">{signal.ticker}</span>
            <span className="font-bold text-xs">{signal.currentPrice.toFixed(2)}</span>
            <span
              className={`font-bold text-xs ${
                signal.changePct >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
              }`}
            >
              {fmtPct(signal.changePct)}
            </span>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {yTicks.map((val, idx) => {
          const y = yOfPrice(val);
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke={isDark ? '#1e293b' : '#E5EBF2'}
                strokeWidth="1"
              />
              <text
                x={W - padR + 5}
                y={y + 3}
                fontSize="8.5"
                fill={isDark ? '#94a3b8' : '#475569'}
                className="tabular-nums font-medium"
              >
                {val.toFixed(2)}
              </text>
            </g>
          );
        })}

        <line
          x1={W - padR}
          y1={padT - 4}
          x2={W - padR}
          y2={volBottom}
          stroke={isDark ? '#334155' : '#DCE3EC'}
          strokeWidth="1"
        />

        <path d={vwapPath} fill="none" stroke="#16A34A" strokeWidth="1.2" opacity="0.75" />

        {candles.map((c, i) => {
          const cx = padL + i * slotW + slotW / 2;
          const bull = c.close >= c.open;
          const color = bull ? '#16A34A' : '#DC2626';
          const yO = yOfPrice(c.open);
          const yC = yOfPrice(c.close);
          const yH = yOfPrice(c.high);
          const yL = yOfPrice(c.low);
          const top = Math.min(yO, yC);
          const h = Math.max(1.8, Math.abs(yC - yO));
          const vY = yOfVol(c.volume);

          return (
            <g key={i}>
              {hoverIdx === i && (
                <rect
                  x={cx - slotW / 2}
                  y={padT}
                  width={slotW}
                  height={volBottom - padT}
                  fill={isDark ? 'rgba(148,163,184,0.12)' : 'rgba(29,99,237,0.08)'}
                />
              )}
              <line x1={cx} y1={yH} x2={cx} y2={yL} stroke={color} strokeWidth="1.1" />
              <rect x={cx - barW / 2} y={top} width={barW} height={h} fill={color} rx="0.6" />
              <rect
                x={cx - barW / 2}
                y={vY}
                width={barW}
                height={Math.max(1, volBottom - vY)}
                fill={color}
                opacity="0.7"
              />
              <rect
                x={cx - slotW / 2}
                y={0}
                width={slotW}
                height={H}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(i)}
                onClick={() => setHoverIdx(i)}
              />
            </g>
          );
        })}

        <g transform={`translate(${W - padR + 2}, ${currentY - 7.5})`}>
          <rect
            width="42"
            height="15"
            rx="3"
            fill={signal.changePct >= 0 ? '#16A34A' : '#DC2626'}
          />
          <text
            x="21"
            y="10.5"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="700"
            fill="#FFFFFF"
            className="tabular-nums"
          >
            {signal.currentPrice.toFixed(2)}
          </text>
        </g>

        {xLabels.map((lbl, idx) => {
          const x = padL + (idx / Math.max(xLabels.length - 1, 1)) * (plotW - 8) + 4;
          return (
            <text
              key={`${lbl}-${idx}`}
              x={x}
              y={H - 3}
              textAnchor="middle"
              fontSize="8.5"
              fill={isDark ? '#94a3b8' : '#334155'}
              className="tabular-nums font-medium"
            >
              {lbl}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

// ============================================================================
// COMPONENTE PRINCIPAL: TRADERNOW v1.0
// ============================================================================

export default function App() {
  const [theme, setTheme] = useState('light');
  const isDark = theme === 'dark';

  const [showLeft, setShowLeft] = useState(true);
  const [showRight, setShowRight] = useState(true);

  const [openL01, setOpenL01] = useState(true);
  const [openL02, setOpenL02] = useState(true);
  const [openL03, setOpenL03] = useState(true);
  const [openL04, setOpenL04] = useState(true);
  const [openM01, setOpenM01] = useState(true);
  const [openM02, setOpenM02] = useState(true);
  const [openM03, setOpenM03] = useState(true);
  const [openM05, setOpenM05] = useState(true);
  const [openM06, setOpenM06] = useState(true);
  const [openR01, setOpenR01] = useState(true);
  const [openR02, setOpenR02] = useState(true);

  const [sessionMode, setSessionMode] = useState('Premarket');
  const [strictPremarket, setStrictPremarket] = useState(false);
  const [universe, setUniverse] = useState('S&P 500 + Nasdaq-100');
  const [dataSourceLabel, setDataSourceLabel] = useState('Alpaca desconectada');
  const [marketEtfs, setMarketEtfs] = useState(MARKET_ETFS);
  const [signals, setSignals] = useState(SIGNALS_DATA);
  const [isAlpacaConnected, setIsAlpacaConnected] = useState(false);
  const [isSyncingAlpaca, setIsSyncingAlpaca] = useState(false);
  const [alpacaApiKey, setAlpacaApiKey] = useState('');
  const [alpacaApiSecret, setAlpacaApiSecret] = useState('');
  const [showAlpacaKey, setShowAlpacaKey] = useState(false);
  const [showAlpacaSecret, setShowAlpacaSecret] = useState(false);
  const [alpacaEnv, setAlpacaEnv] = useState('Paper');

  const initialScannerCfg = loadScannerConfig();
  const [minChangePct, setMinChangePct] = useState(String(initialScannerCfg.minChangePct));
  const [minVolume, setMinVolume] = useState(String(initialScannerCfg.minVolume));
  const [minRelVolume, setMinRelVolume] = useState(String(initialScannerCfg.minRelVolume));
  const [dataFeed, setDataFeed] = useState(initialScannerCfg.feed);
  const [onlyOptionable, setOnlyOptionable] = useState(initialScannerCfg.onlyOptionable !== false);
  const [scanStartTime, setScanStartTime] = useState(initialScannerCfg.scanStartTime || '09:15');
  const [fastIntervalStart, setFastIntervalStart] = useState(initialScannerCfg.fastIntervalStart || '09:25');
  const [freezeTime, setFreezeTime] = useState(initialScannerCfg.freezeTime || '09:30');
  const [initialIntervalMin, setInitialIntervalMin] = useState(String(initialScannerCfg.initialIntervalMin || 3));
  const [finalIntervalMin, setFinalIntervalMin] = useState(String(initialScannerCfg.finalIntervalMin || 1));

  // Parámetros técnicos y de volatilidad configurables en tiempo real
  const [useVwap, setUseVwap] = useState(initialScannerCfg.useVwap !== false);
  const [emaFastPeriod, setEmaFastPeriod] = useState(String(initialScannerCfg.emaFastPeriod || 20));
  const [emaSlowPeriod, setEmaSlowPeriod] = useState(String(initialScannerCfg.emaSlowPeriod || 50));
  const [rsiPeriod, setRsiPeriod] = useState(String(initialScannerCfg.rsiPeriod || 14));
  const [rsiBullMin, setRsiBullMin] = useState(String(initialScannerCfg.rsiBullMin || 50));
  const [rsiBullMax, setRsiBullMax] = useState(String(initialScannerCfg.rsiBullMax || 75));
  const [rsiBearMin, setRsiBearMin] = useState(String(initialScannerCfg.rsiBearMin || 25));
  const [rsiBearMax, setRsiBearMax] = useState(String(initialScannerCfg.rsiBearMax || 50));
  const [momentumBars, setMomentumBars] = useState(String(initialScannerCfg.momentumBars || 3));
  const [volatilityEnabled, setVolatilityEnabled] = useState(initialScannerCfg.volatilityEnabled !== false);
  const [volatilityAtrMinPct, setVolatilityAtrMinPct] = useState(String(initialScannerCfg.volatilityAtrMinPct || 0.5));
  const [volatilitySurgePct, setVolatilitySurgePct] = useState(String(initialScannerCfg.volatilitySurgePct || 0.8));
  const [volatilityTestAlwaysOn, setVolatilityTestAlwaysOn] = useState(Boolean(initialScannerCfg.volatilityTestAlwaysOn));


  const [isScannerFrozen, setIsScannerFrozen] = useState(false);
  const [frozenTickers, setFrozenTickers] = useState([]);
  const [lastScanSlot, setLastScanSlot] = useState('');

  const buildCurrentConfig = () => ({
    minChangePct: Number(minChangePct) || 0,
    minVolume: Number(minVolume) || 0,
    minRelVolume: Number(minRelVolume) || 0,
    onlyOptionable,
    scanStartTime,
    fastIntervalStart,
    freezeTime,
    initialIntervalMin: Math.max(1, Number(initialIntervalMin) || 3),
    finalIntervalMin: Math.max(1, Number(finalIntervalMin) || 1),
    feed: dataFeed,
    useVwap,
    emaFastPeriod: Math.max(2, Number(emaFastPeriod) || 20),
    emaSlowPeriod: Math.max(5, Number(emaSlowPeriod) || 50),
    rsiPeriod: Math.max(2, Number(rsiPeriod) || 14),
    rsiBullMin: Number(rsiBullMin) || 50,
    rsiBullMax: Number(rsiBullMax) || 75,
    rsiBearMin: Number(rsiBearMin) || 25,
    rsiBearMax: Number(rsiBearMax) || 50,
    momentumBars: Math.max(1, Number(momentumBars) || 3),
    volatilityEnabled,
    volatilityAtrMinPct: Math.max(0.05, Number(volatilityAtrMinPct) || 0.5),
    volatilitySurgePct: Math.max(0.05, Number(volatilitySurgePct) || 0.8),
    volatilityTestAlwaysOn,
  });

  useEffect(() => {
    saveScannerConfig(buildCurrentConfig());
  }, [
    minChangePct, minVolume, minRelVolume, onlyOptionable,
    scanStartTime, fastIntervalStart, freezeTime, initialIntervalMin, finalIntervalMin,
    dataFeed, useVwap, emaFastPeriod, emaSlowPeriod, rsiPeriod,
    rsiBullMin, rsiBullMax, rsiBearMin, rsiBearMax, momentumBars,
    volatilityEnabled, volatilityAtrMinPct, volatilitySurgePct, volatilityTestAlwaysOn,
  ]);

  const buildSignalCard = ({ snapshot: snap, evaluation }) => {
    const existing = SIGNALS_DATA.find((s) => s.ticker === snap.symbol);
    const template = existing || SIGNALS_DATA[0];
    const isUp = snap.changePercent >= 0;
    const badgeStatus = evaluation?.badgeStatus || 'warn';

    const preferredOrder = ['rsi', 'emaFast', 'emaSlow', 'vwap', 'momentum'];
    const rawCriteria = Array.isArray(evaluation?.criteriaList) ? evaluation.criteriaList : [];
    const orderedCriteria = [...rawCriteria].sort((a, b) => {
      const ia = preferredOrder.indexOf(a.id);
      const ib = preferredOrder.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

    const mappedDetails = orderedCriteria.map((crit) => ({
      label: crit.label,
      value: String(crit.actualText ?? '').replace(/^\$/, ''),
      state: crit.passed ? 'Cumple' : 'No cumple',
    }));

    let arrowColor = 'amber';
    if (badgeStatus === 'ok') {
      arrowColor = isUp ? 'green' : 'red';
    } else if (badgeStatus === 'warn') {
      arrowColor = 'amber';
    } else {
      arrowColor = 'red';
    }

    return {
      ...template,
      ticker: snap.symbol,
      badgeStatus,
      arrowColor,
      direction: isUp ? 'up' : 'down',
      changePct: snap.changePercent,
      volumeText: snap.volume.toLocaleString('en-US'),
      relVolumeText: `${snap.relVolume.toFixed(1)} ×`,
      previousClose: snap.previousClose > 0 ? snap.previousClose : template.previousClose,
      currentPrice: snap.currentPrice > 0 ? snap.currentPrice : template.currentPrice,
      premarketLow: snap.dailyLow > 0 ? snap.dailyLow : snap.currentPrice,
      premarketHigh: snap.dailyHigh > 0 ? snap.dailyHigh : snap.currentPrice,
      vwap: snap.vwap > 0 ? snap.vwap : snap.currentPrice,
      defaultType: isUp ? 'Call' : 'Put',
      details: mappedDetails.length > 0 ? mappedDetails : template.details,
      evaluatedCriteria: evaluation?.criteriaList || [],
      passedCount: evaluation?.passedCount ?? 0,
      totalCount: evaluation?.totalCount ?? 5,
      volatilityAlert: evaluation?.volatilityAlert || 'none',
      atrPct: evaluation?.indicators?.atrPct ?? 0,
    };
  };

  const syncWithAlpaca = async (creds, overrideConfig = null, freezeAt0929 = false) => {
    if (!creds?.apiKey || !creds?.apiSecret) return;
    const cfg = overrideConfig || buildCurrentConfig();

    try {
      setIsSyncingAlpaca(true);
      setDataSourceLabel('Escaneando y evaluando criterios...');
      const account = await getAlpacaAccount(creds);

      const etfSymbols = MARKET_ETFS.map((e) => e.ticker);
      const etfSnaps = await getAlpacaSnapshots(creds, etfSymbols, cfg.feed);

      setMarketEtfs((prev) =>
        prev.map((etf) => {
          const snap = etfSnaps[etf.ticker];
          if (!snap) return etf;
          return {
            ...etf,
            premarketPct: snap.changePercent,
            regularPct: snap.changePercent,
          };
        })
      );

      const { evaluatedSignals, scannedCount } = await scanPremarketSignals(creds, universe, cfg);

      if (evaluatedSignals.length > 0) {
        const dynamicSignals = evaluatedSignals.map(buildSignalCard);
        setSignals(dynamicSignals);
        setSelectedTicker((cur) =>
          dynamicSignals.some((s) => s.ticker === cur) ? cur : dynamicSignals[0].ticker
        );
        if (freezeAt0929) {
          setFrozenTickers(dynamicSignals.map((s) => s.ticker));
        }
      } else {
        const fallbackTickers = SIGNALS_DATA.map((s) => s.ticker);
        const [fallbackSnaps, fallbackBars] = await Promise.all([
          getAlpacaSnapshots(creds, fallbackTickers, cfg.feed),
          getAlpacaIntradayBars(creds, fallbackTickers, cfg.feed),
        ]);
        setSignals((prev) =>
          prev.map((sig) => {
            const snap = fallbackSnaps[sig.ticker];
            if (!snap) return sig;
            const evaluation = evaluateSignalCriteria(snap, fallbackBars[sig.ticker] || [], cfg, true);
            return buildSignalCard({ snapshot: snap, evaluation });
          })
        );
      }

      if (freezeAt0929) {
        setIsScannerFrozen(true);
      }

      const etNow = getEasternTimeInfo();
      const suffix = freezeAt0929
        ? ` · Congelado ${freezeTime} ET`
        : evaluatedSignals.length > 0
          ? ` · ${evaluatedSignals.length} señales (${scannedCount} opcionables)`
          : ` · 0 cumplen filtro (${etNow.label})`;

      setIsAlpacaConnected(true);
      setDataSourceLabel(`Alpaca (${account.status})${suffix}`);
    } catch (err) {
      setIsAlpacaConnected(false);
      setDataSourceLabel(`Desconectado · ${err.message}`);
    } finally {
      setIsSyncingAlpaca(false);
    }
  };

  useEffect(() => {
    const saved = loadAlpacaCredentials();
    if (saved?.apiKey && saved?.apiSecret) {
      setAlpacaApiKey(saved.apiKey);
      setAlpacaApiSecret(saved.apiSecret);
      setAlpacaEnv(saved.environment || 'Paper');
      syncWithAlpaca(saved);
    }
    const savedFh = loadFinnhubApiKey();
    if (savedFh) {
      validateFinnhubApiKey(savedFh).then((res) => setIsFinnhubConnected(res.ok));
    }
  }, []);

  // Programador automático:
  // Antes de freezeTime: escanea según intervalos configurados
  // Desde freezeTime (09:30 ET): mantiene congelados los tickers y monitorea volatilidad en vivo
  useEffect(() => {
    const timer = setInterval(async () => {
      const creds = loadAlpacaCredentials();
      if (!creds?.apiKey || !creds?.apiSecret) return;

      const et = getEasternTimeInfo();
      const startMin = parseTimeToMinutes(scanStartTime, 9 * 60 + 15);
      const fastMin = parseTimeToMinutes(fastIntervalStart, 9 * 60 + 25);
      const freezeMin = parseTimeToMinutes(freezeTime, 9 * 60 + 30);
      const initStep = Math.max(1, Number(initialIntervalMin) || 3);
      const finalStep = Math.max(1, Number(finalIntervalMin) || 1);

      if (et.totalMinutes >= freezeMin) {
        if (!isScannerFrozen) setIsScannerFrozen(true);
        const tickersToWatch = frozenTickers.length > 0 ? frozenTickers : signals.map((s) => s.ticker);
        if (tickersToWatch.length > 0) {
          const updated = await refreshFrozenVolatilitySignals(creds, tickersToWatch, buildCurrentConfig());
          if (updated.length > 0) {
            const byTicker = Object.fromEntries(updated.map((u) => [u.snapshot.symbol, buildSignalCard(u)]));
            setSignals((prev) => prev.map((s) => byTicker[s.ticker] || s));
          }
        }
        return;
      }

      if (et.totalMinutes < startMin) return;

      const slotKey = `${et.hour}:${et.minute}`;
      if (slotKey === lastScanSlot) return;

      const isFirstPhase = et.totalMinutes >= startMin && et.totalMinutes < fastMin;
      const isSecondPhase = et.totalMinutes >= fastMin && et.totalMinutes < freezeMin;

      const shouldRun =
        (isFirstPhase && (et.totalMinutes - startMin) % initStep === 0) ||
        (isSecondPhase && (et.totalMinutes - fastMin) % finalStep === 0);

      if (shouldRun) {
        setLastScanSlot(slotKey);
        syncWithAlpaca(creds, null, et.totalMinutes === freezeMin - 1);
      }
    }, 15000);

    return () => clearInterval(timer);
  }, [
    isScannerFrozen, frozenTickers, lastScanSlot, universe,
    minChangePct, minVolume, minRelVolume, onlyOptionable,
    scanStartTime, fastIntervalStart, freezeTime, initialIntervalMin, finalIntervalMin,
    dataFeed, useVwap, emaFastPeriod, emaSlowPeriod, rsiPeriod,
    rsiBullMin, rsiBullMax, rsiBearMin, rsiBearMax, momentumBars,
    volatilityEnabled, volatilityAtrMinPct, volatilitySurgePct, volatilityTestAlwaysOn,
  ]);

  const handleSaveAndConnectAlpaca = async () => {
    setSettingsOpen(false);
    const savedCfg = saveScannerConfig(buildCurrentConfig());
    const cleanFhKey = saveFinnhubApiKey(finnhubApiKey);
    saveNewsSourcesConfig(newsSources);
    if (cleanFhKey) {
      const fhCheck = await validateFinnhubApiKey(cleanFhKey);
      setIsFinnhubConnected(fhCheck.ok);
    } else {
      setIsFinnhubConnected(false);
    }
    setIsScannerFrozen(false);
    setFrozenTickers([]);

    if (alpacaApiKey.trim() && alpacaApiSecret.trim()) {
      const creds = saveAlpacaCredentials(alpacaApiKey, alpacaApiSecret, alpacaEnv);
      await syncWithAlpaca(creds, savedCfg, false);
    } else if (typeof showToast === 'function') {
      showToast('Configuración guardada');
    }
  };
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState('general');

  const [clockSec, setClockSec] = useState(8 * 3600 + 15 * 60 + 23);
  useEffect(() => {
    const id = setInterval(() => setClockSec((s) => (s + 1) % 86400), 1000);
    return () => clearInterval(id);
  }, []);

  const formattedClock = useMemo(() => {
    const h = String(Math.floor(clockSec / 3600)).padStart(2, '0');
    const m = String(Math.floor((clockSec % 3600) / 60)).padStart(2, '0');
    const s = String(clockSec % 60).padStart(2, '0');
    return `${h}:${m}:${s} ET`;
  }, [clockSec]);

  const [selectedTicker, setSelectedTicker] = useState('NVDA');


  const selectedSignal = useMemo(
    () => signals.find((s) => s.ticker === selectedTicker) || signals[0],
    [selectedTicker, signals]
  );

  const [finnhubApiKey, setFinnhubApiKey] = useState(() => loadFinnhubApiKey());
  const [showFinnhubKey, setShowFinnhubKey] = useState(false);
  const [isFinnhubConnected, setIsFinnhubConnected] = useState(() => Boolean(loadFinnhubApiKey()));
  const [newsSources, setNewsSources] = useState(() => loadNewsSourcesConfig());
  const [activeNews, setActiveNews] = useState([]);
  const [isLoadingNews, setIsLoadingNews] = useState(false);

  const activeNewsTicker = selectedSignal?.ticker || selectedTicker;

  useEffect(() => {
    let cancelled = false;
    async function loadSelectedCardNews() {
      if (!activeNewsTicker) {
        setActiveNews([]);
        return;
      }

      setIsLoadingNews(true);
      try {
        const creds = loadAlpacaCredentials();
        const items = await getMultiSourceTickerNews(
          {
            alpacaCreds: creds,
            finnhubApiKey,
            sourcesConfig: newsSources,
          },
          activeNewsTicker
        );
        if (!cancelled) {
          setActiveNews(items);
        }
      } catch {
        if (!cancelled) setActiveNews([]);
      } finally {
        if (!cancelled) setIsLoadingNews(false);
      }
    }

    loadSelectedCardNews();
    return () => {
      cancelled = true;
    };
  }, [activeNewsTicker, isAlpacaConnected, finnhubApiKey, newsSources]);

  const [realChartCandles, setRealChartCandles] = useState([]);

  useEffect(() => {
    let cancelled = false;
    async function loadRealCandles() {
      const creds = loadAlpacaCredentials();
      if (!creds?.apiKey || !creds?.apiSecret || !selectedTicker) {
        setRealChartCandles([]);
        return;
      }

      try {
        const barsMap = await getAlpacaIntradayBars(creds, [selectedTicker], dataFeed);
        if (cancelled) return;

        const rawBars = barsMap?.[selectedTicker] || [];
        if (rawBars.length === 0) {
          setRealChartCandles([]);
          return;
        }

        const timeFmt = new Intl.DateTimeFormat('en-US', {
          timeZone: 'America/New_York',
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
        });

        const recent = rawBars.slice(-32);
        let cumPV = 0;
        let cumVol = 0;

        const formatted = recent.map((b) => {
          const open = Number(b.o || 0);
          const high = Number(b.h || 0);
          const low = Number(b.l || 0);
          const close = Number(b.c || 0);
          const volume = Number(b.v || 0);
          const typical = (high + low + close) / 3;

          if (volume > 0) {
            cumPV += typical * volume;
            cumVol += volume;
          }
          const vwapVal = cumVol > 0 ? cumPV / cumVol : Number(b.vw || close);
          const hhmm = timeFmt.format(new Date(b.t));

          return {
            time: hhmm,
            fullTime: `${hhmm}:00`,
            open: Number(open.toFixed(2)),
            high: Number(high.toFixed(2)),
            low: Number(low.toFixed(2)),
            close: Number(close.toFixed(2)),
            vwap: Number(vwapVal.toFixed(2)),
            volume,
          };
        });

        setRealChartCandles(formatted);
      } catch {
        if (!cancelled) setRealChartCandles([]);
      }
    }

    loadRealCandles();
    return () => {
      cancelled = true;
    };
  }, [selectedTicker, dataFeed, isAlpacaConnected]);

  const [positions, setPositions] = useState([]);

  const closePosition = (id) => {
    setPositions((prev) => prev.filter((p) => p.id !== id));
  };

  const addPositionForSignal = (sig) => {
    if (!sig || !sig.ticker) return;
    setOpenM05(true);
    const et = getEasternTimeInfo();
    const openedAt = `${String(et.hour).padStart(2, '0')}:${String(et.minute).padStart(2, '0')}`;

    setPositions((prev) => {
      // Conservar todas las posiciones con precio ya ingresado y solo evitar duplicar un borrador vacío del mismo ticker
      const cleaned = prev.filter(
        (p) => parsePositiveNumber(p.entryText) !== null || p.ticker === sig.ticker
      );
      const hasUnpricedDraft = cleaned.some(
        (p) => p.ticker === sig.ticker && parsePositiveNumber(p.entryText) === null
      );
      if (hasUnpricedDraft) {
        return cleaned;
      }

      const inferredType =
        sig.defaultType || (sig.direction === 'down' || Number(sig.changePct) < 0 ? 'Put' : 'Call');
      const newPos = {
        id: `pos-${sig.ticker}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ticker: sig.ticker,
        type: inferredType,
        entryText: '',
        openedAt,
      };
      return [...cleaned, newPos];
    });
  };

  const setPositionType = (id, type) => {
    setPositions((prev) => prev.map((p) => (p.id === id ? { ...p, type } : p)));
  };

  const setPositionEntry = (id, entryText) => {
    setPositions((prev) => prev.map((p) => (p.id === id ? { ...p, entryText } : p)));
  };

  const [toast, setToast] = useState(null);
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  };

  const appBg = isDark ? 'bg-[#0B1120] text-slate-100' : 'bg-[#EEF2F7] text-[#0F172A]';
  const cardCls = isDark
    ? 'bg-[#111827] border-slate-800 shadow-sm'
    : 'bg-white border-[#D8E0EA] shadow-[0_1px_2px_rgba(15,23,42,0.04)]';
  const dividerCls = isDark ? 'border-slate-800' : 'border-[#E6ECF3]';
  const mutedText = isDark ? 'text-slate-400' : 'text-[#64748B]';

  const gridTemplateColumns = useMemo(() => {
    if (showLeft && showRight) return '275px minmax(580px, 1fr) 295px';
    if (showLeft && !showRight) return '275px minmax(580px, 1fr)';
    if (!showLeft && showRight) return 'minmax(580px, 1fr) 295px';
    return 'minmax(580px, 1fr)';
  }, [showLeft, showRight]);

  return (
    <div
      className={`h-screen w-full overflow-x-auto overflow-y-hidden font-sans antialiased ${appBg} transition-colors duration-150`}
    >
      <div className="min-w-[1180px] h-full flex flex-col">
        {/* 1. BARRA SUPERIOR (~48px) */}
        <header
          className={`shrink-0 h-[48px] px-4 border-b flex flex-nowrap items-center justify-between gap-3 ${
            isDark ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-[#D8E0EA]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="text-xl font-extrabold tracking-tight select-none flex items-center">
              <span className={isDark ? 'text-white' : 'text-[#0E1F33]'}>Trader</span>
              <span className="text-[#1D63ED]">Now</span>
            </div>

            <div className={`h-5 w-px ${isDark ? 'bg-slate-700' : 'bg-[#DCE3EC]'}`} />

            <div
              className={`flex items-center gap-2 px-3 py-1 rounded-t-md border text-xs font-semibold ${
                isDark
                  ? 'bg-[#1E293B] border-slate-700 text-slate-100'
                  : 'bg-[#F8FAFC] border-[#DCE3EC] text-[#0F172A]'
              }`}
            >
              <span>Tradear Hoy</span>
              <button
                type="button"
                onClick={() => showToast('Vista principal Tradear Hoy activa.')}
                className={`${mutedText} hover:text-rose-500 cursor-pointer`}
                title="Pestaña Tradear Hoy"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {(!showLeft || !showRight) && (
              <div className="flex items-center gap-1.5 ml-1">
                {!showLeft && (
                  <button
                    type="button"
                    onClick={() => setShowLeft(true)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-[#0E1F33] text-white hover:opacity-90 cursor-pointer"
                  >
                    <PanelLeftOpen className="w-3.5 h-3.5" /> Panel Izq.
                  </button>
                )}
                {!showRight && (
                  <button
                    type="button"
                    onClick={() => setShowRight(true)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-[#0E1F33] text-white hover:opacity-90 cursor-pointer"
                  >
                    <PanelRightOpen className="w-3.5 h-3.5" /> Panel Der.
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-nowrap items-center gap-3 text-xs shrink-0">
            <div className="font-semibold tabular-nums flex items-center gap-2 whitespace-nowrap">
              <span>Jue, 11 Dic 2026</span>
              <span>{formattedClock}</span>
            </div>

            <button
              type="button"
              onClick={() => setSessionMode((m) => (m === 'Premarket' ? 'Regular' : 'Premarket'))}
              title="Clic para alternar entre Premarket y Regular"
              className="inline-flex items-center gap-1.5 font-semibold text-[#16A34A] hover:opacity-80 cursor-pointer whitespace-nowrap"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
              <span>{sessionMode}</span>
            </button>

            <div className={`h-4 w-px ${isDark ? 'bg-slate-700' : 'bg-[#CBD5E1]'}`} />

            <button
              type="button"
              onClick={() => {
                const saved = loadAlpacaCredentials();
                if (saved?.apiKey && saved?.apiSecret) syncWithAlpaca(saved);
                else setSettingsOpen(true);
              }}
              className={`font-semibold hover:opacity-80 cursor-pointer whitespace-nowrap ${
                isAlpacaConnected ? 'text-[#16A34A]' : 'text-[#DC2626]'
              }`}
              title="Clic para actualizar datos o configurar Alpaca"
            >
              {dataSourceLabel}
            </button>

            <div className={`h-4 w-px ${isDark ? 'bg-slate-700' : 'bg-[#CBD5E1]'}`} />

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Configuración (Tema, Universo, Alpaca)"
              className={`p-1 rounded-md transition cursor-pointer ${
                isDark ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-[#0F172A]'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 pl-1">
              <button
                type="button"
                onClick={() => showToast('Ventana minimizada (simulado).')}
                className="hover:opacity-60 cursor-pointer"
                title="Minimizar"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => showToast('Ventana maximizada (simulado).')}
                className="hover:opacity-60 cursor-pointer"
                title="Maximizar"
              >
                <Square className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => showToast('TraderNow v1.0 activo.')}
                className="hover:text-rose-500 cursor-pointer"
                title="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {toast && (
          <div className="fixed bottom-4 right-4 z-50 px-3.5 py-2 rounded-lg bg-[#0E1F33] text-white text-xs shadow-lg flex items-center gap-2 border border-slate-700">
            <Info className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>{toast}</span>
          </div>
        )}

        {/* 2. LAYOUT ESTRICTO DE 3 COLUMNAS FIJAS LADO A LADO */}
        <main
          className="flex-1 min-h-0 grid p-2.5 gap-2.5 overflow-hidden"
          style={{ gridTemplateColumns }}
        >
          {/* PANEL IZQUIERDO */}
          {showLeft && (
            <aside className="min-w-0 h-full flex flex-col gap-2.5 overflow-y-auto pr-0.5">
              <div className="bg-[#0D1E32] text-white rounded-xl px-3.5 py-2.5 flex items-center justify-between shadow-xs shrink-0">
                <div className="flex items-center gap-2.5">
                  <Target className="w-6 h-6 text-slate-200 shrink-0" />
                  <div>
                    <h1 className="text-[13px] font-extrabold tracking-wide leading-tight">
                      INFORMACIÓN ESPECÍFICA
                    </h1>
                    <p className="text-[11px] text-slate-300 leading-tight mt-0.5">
                      Acción y señales de la jornada
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLeft(false)}
                  title="Ocultar panel izquierdo"
                  className="p-1 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* L01: Noticias de señales activas */}
              <section className={`rounded-xl border p-3 ${cardCls}`}>
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setOpenL01((v) => !v)}
                    className="flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Newspaper className="w-4 h-4 shrink-0" />
                    <span className="text-[13px] font-bold">
                      Noticias · {activeNewsTicker}
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <span className={`text-[11px] font-semibold tabular-nums ${mutedText}`}>
                      {activeNews.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpenL01((v) => !v)}
                      className="cursor-pointer"
                    >
                      {openL01 ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {openL01 && (
                  <div className="mt-2.5">
                    {isLoadingNews && activeNews.length === 0 ? (
                      <div
                        className={`rounded-lg border border-dashed py-4 px-2 text-center text-[11.5px] ${dividerCls} ${mutedText}`}
                      >
                        Buscando noticias de {activeNewsTicker}...
                      </div>
                    ) : activeNews.length === 0 ? (
                      <div
                        className={`rounded-lg border border-dashed py-4 px-2 text-center text-[11.5px] ${dividerCls} ${mutedText}`}
                      >
                        Sin noticias recientes para {activeNewsTicker}.
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-60 overflow-y-auto pr-0.5">
                        {activeNews.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-stretch gap-2 group"
                          >
                            <div
                              className={`w-1 rounded-full shrink-0 ${
                                item.barColor === 'green'
                                  ? 'bg-[#16A34A]'
                                  : item.barColor === 'red'
                                  ? 'bg-[#DC2626]'
                                  : 'bg-[#EAB308]'
                              }`}
                            />
                            <div className="flex-1 min-w-0 flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 mb-0.5">
                                  <span className="font-extrabold text-xs">
                                    {item.ticker}
                                  </span>
                                  {item.source && (
                                    <span
                                      className={`text-[9.5px] font-semibold px-1.5 py-0.2 rounded ${
                                        isDark
                                          ? 'bg-slate-800 text-slate-300'
                                          : 'bg-slate-100 text-slate-600'
                                      }`}
                                    >
                                      {item.source}
                                    </span>
                                  )}
                                </div>
                                <p
                                  className={`text-[11.5px] leading-snug ${
                                    isDark ? 'text-slate-300' : 'text-[#1E293B]'
                                  }`}
                                >
                                  {item.headline}
                                </p>
                              </div>
                              <div className="shrink-0 flex flex-col items-end gap-1">
                                <div className="flex items-center gap-1">
                                  <span className={`text-[11px] font-medium tabular-nums ${mutedText}`}>
                                    {item.time}
                                  </span>
                                  {item.url && (
                                    <a
                                      href={item.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title="Abrir noticia completa"
                                      className={`${mutedText} hover:text-[#1D63ED]`}
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}
                                </div>
                                <span
                                  className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full leading-none ${
                                    item.bias === 'Alcista'
                                      ? 'bg-[#16A34A] text-white'
                                      : item.bias === 'Bajista'
                                      ? 'bg-[#DC2626] text-white'
                                      : 'bg-[#FACC15] text-[#0F172A]'
                                  }`}
                                >
                                  {item.bias}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* L02: Niveles clave */}
              <section className={`rounded-xl border p-3 ${cardCls}`}>
                <button
                  type="button"
                  onClick={() => setOpenL02((v) => !v)}
                  className="w-full flex items-center justify-between text-left cursor-pointer"
                >
                  <span className="text-[13px] font-bold flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 shrink-0" />
                    Niveles clave · {selectedSignal.ticker}
                  </span>
                  {openL02 ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                </button>

                {openL02 && (
                  <div className={`mt-2 divide-y text-xs tabular-nums ${dividerCls}`}>
                    <div className="py-1.5 flex items-center justify-between">
                      <span className={isDark ? 'text-slate-300' : 'text-[#334155]'}>
                        Cierre anterior
                      </span>
                      <span className="font-bold">{fmtUsd(selectedSignal.previousClose)}</span>
                    </div>
                    <div className="py-1.5 flex items-center justify-between">
                      <span className={isDark ? 'text-slate-300' : 'text-[#334155]'}>
                        Precio actual
                      </span>
                      <span className="font-bold">{fmtUsd(selectedSignal.currentPrice)}</span>
                    </div>
                    <div className="py-1.5 flex items-center justify-between">
                      <span className={isDark ? 'text-slate-300' : 'text-[#334155]'}>
                        % de cambio
                      </span>
                      <span
                        className={`font-extrabold ${
                          selectedSignal.changePct >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                        }`}
                      >
                        {fmtPct(selectedSignal.changePct)}
                      </span>
                    </div>
                    <div className="py-1.5 flex items-center justify-between">
                      <span className={isDark ? 'text-slate-300' : 'text-[#334155]'}>
                        Mínimo del Premarket
                      </span>
                      <span className="font-bold">{fmtUsd(selectedSignal.premarketLow)}</span>
                    </div>
                    <div className="py-1.5 flex items-center justify-between">
                      <span className={isDark ? 'text-slate-300' : 'text-[#334155]'}>
                        Máximo del Premarket
                      </span>
                      <span className="font-bold">{fmtUsd(selectedSignal.premarketHigh)}</span>
                    </div>
                    <div className="pt-1.5 flex items-center justify-between">
                      <span className={isDark ? 'text-slate-300' : 'text-[#334155]'}>VWAP</span>
                      <span className="font-bold">{fmtUsd(selectedSignal.vwap)}</span>
                    </div>
                  </div>
                )}
              </section>

              {/* L03: Gráfico del Premarket */}
              <section className={`rounded-xl border p-3 ${cardCls}`}>
                <button
                  type="button"
                  onClick={() => setOpenL03((v) => !v)}
                  className="w-full flex items-center justify-between text-left cursor-pointer mb-2"
                >
                  <span className="text-[13px] font-bold flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 shrink-0" />
                    Gráfico del Premarket ({selectedSignal.ticker})
                  </span>
                  {openL03 ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                </button>

                {openL03 && <PremarketChart signal={selectedSignal} candlesOverride={realChartCandles} isDark={isDark} />}
              </section>

              {/* L04: Detalles de la Señal */}
              <section className={`rounded-xl border p-3 ${cardCls}`}>
                <button
                  type="button"
                  onClick={() => setOpenL04((v) => !v)}
                  className="w-full flex items-center justify-between text-left cursor-pointer"
                >
                  <span className="text-[13px] font-bold flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 shrink-0" />
                    Detalles de la Señal ({selectedSignal.ticker})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[11px] font-bold tabular-nums ${mutedText}`}>
                      {selectedSignal.passedCount ?? selectedSignal.details.filter((d) => d.state === 'Cumple').length}/
                      {selectedSignal.totalCount ?? selectedSignal.details.length}
                    </span>
                    {openL04 ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                  </div>
                </button>

                {openL04 && (
                  <div className="mt-2 space-y-1.5 text-xs tabular-nums">
                    {selectedSignal.details.map((row) => (
                      <div
                        key={row.label}
                        className="grid grid-cols-[1fr_auto_auto] items-center gap-2.5"
                      >
                        <span className={isDark ? 'text-slate-300' : 'text-[#334155]'}>
                          {row.label}
                        </span>
                        <span className="font-semibold text-right">{row.value}</span>
                        <div className="w-[74px] flex items-center justify-end gap-1 font-bold text-[11.5px]">
                          {row.state === 'Cumple' && (
                            <>
                              <span className="w-4 h-4 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </span>
                              <span className="text-[#16A34A]">Cumple</span>
                            </>
                          )}
                          {row.state === 'Parcial' && (
                            <>
                              <span className="w-4 h-4 rounded-full bg-[#EAB308] text-white flex items-center justify-center shrink-0 font-extrabold text-[10px]">
                                !
                              </span>
                              <span className="text-[#CA8A04]">Parcial</span>
                            </>
                          )}
                          {row.state === 'No cumple' && (
                            <>
                              <span className="w-4 h-4 rounded-full bg-[#DC2626] text-white flex items-center justify-center shrink-0">
                                <X className="w-2.5 h-2.5 stroke-[3]" />
                              </span>
                              <span className="text-[#DC2626]">No</span>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </aside>
          )}

          {/* PANEL CENTRAL */}
          <section className="min-w-0 h-full flex flex-col gap-2.5 overflow-y-auto px-0.5">
            {/* M01: Mercado */}
            <section className={`rounded-xl border p-3 ${cardCls}`}>
              <button
                type="button"
                onClick={() => setOpenM01((v) => !v)}
                className="w-full flex items-center justify-between text-left cursor-pointer"
              >
                <span className="text-[14px] font-extrabold flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Mercado
                </span>
                {openM01 ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {openM01 && (
                <div className="mt-2.5">
                  <div className="grid grid-cols-4 gap-2">
                {marketEtfs.map((etf) => {
                  const showDashRegular = strictPremarket && sessionMode === 'Premarket';
                  return (
                    <div key={etf.ticker} className={`rounded-xl border px-3 py-2.5 ${cardCls}`}>
                      <div className="font-extrabold text-[15px] leading-tight">{etf.ticker}</div>
                      <div className={`text-[11px] mb-2 ${mutedText}`}>{etf.name}</div>
                      <div className={`grid grid-cols-2 divide-x text-center tabular-nums ${dividerCls}`}>
                        <div className="pr-1.5">
                          <div className={`text-[10px] ${mutedText}`}>Premarket</div>
                          <div
                            className={`text-xs font-extrabold ${
                              etf.premarketPct >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                            }`}
                          >
                            {fmtPct(etf.premarketPct)}
                          </div>
                        </div>
                        <div className="pl-1.5">
                          <div className={`text-[10px] ${mutedText}`}>Regular</div>
                          <div
                            className={`text-xs font-extrabold ${
                              showDashRegular
                                ? mutedText
                                : etf.regularPct >= 0
                                ? 'text-[#16A34A]'
                                : 'text-[#DC2626]'
                            }`}
                          >
                            {showDashRegular ? '—' : fmtPct(etf.regularPct)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
                </div>
              )}
            </section>

            {/* M02: Sentimiento del mercado */}
            <section className={`rounded-xl border p-3 ${cardCls}`}>
              <button
                type="button"
                onClick={() => setOpenM02((v) => !v)}
                className="w-full flex items-center justify-between text-left cursor-pointer"
              >
                <span className="text-[14px] font-extrabold flex items-center gap-2">
                  <BarChart2 className="w-4 h-4" />
                  Sentimiento del mercado
                </span>
                {openM02 ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {openM02 && (
                <div className="mt-2">
                  <div className="flex flex-row items-center gap-3">
                <div
                  className={`grid grid-cols-3 divide-x rounded-lg border px-2 py-1.5 text-center shrink-0 w-[235px] tabular-nums ${
                    isDark
                      ? 'bg-slate-900/60 border-slate-800 divide-slate-800'
                      : 'bg-[#F8FAFC] border-[#D8E0EA] divide-[#D8E0EA]'
                  }`}
                >
                  <div className="px-1">
                    <div className={`text-[11px] font-medium ${mutedText}`}>Subiendo</div>
                    <div className="text-lg font-extrabold text-[#16A34A] leading-tight">
                      {MARKET_SENTIMENT.advancing}
                    </div>
                  </div>
                  <div className="px-1">
                    <div className={`text-[11px] font-medium ${mutedText}`}>Bajando</div>
                    <div className="text-lg font-extrabold text-[#DC2626] leading-tight">
                      {MARKET_SENTIMENT.declining}
                    </div>
                  </div>
                  <div className="px-1">
                    <div className={`text-[11px] font-medium ${mutedText}`}>Sin cambio</div>
                    <div
                      className={`text-lg font-extrabold leading-tight ${
                        isDark ? 'text-slate-300' : 'text-[#64748B]'
                      }`}
                    >
                      {MARKET_SENTIMENT.unchanged}
                    </div>
                  </div>
                </div>

                <div className="flex-1 flex flex-col justify-center gap-2">
                  <div className="h-6 w-full rounded-md overflow-hidden flex text-[11px] font-bold text-white tabular-nums">
                    <div
                      style={{ width: `${MARKET_SENTIMENT.advancingPct}%` }}
                      className="bg-[#168A1E] flex items-center justify-center"
                    >
                      {MARKET_SENTIMENT.advancingPct.toFixed(1)}%
                    </div>
                    <div
                      style={{ width: `${MARKET_SENTIMENT.decliningPct}%` }}
                      className="bg-[#DC2626] flex items-center justify-center"
                    >
                      {MARKET_SENTIMENT.decliningPct.toFixed(1)}%
                    </div>
                    <div
                      style={{ width: `${MARKET_SENTIMENT.unchangedPct}%` }}
                      className="bg-[#7F8C9B] flex items-center justify-center text-[9px] min-w-[26px]"
                    >
                      {MARKET_SENTIMENT.unchangedPct.toFixed(1)}%
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">
                        VIX: <b>{MARKET_SENTIMENT.vixValue.toFixed(2)}</b>
                      </span>
                      <span className="font-bold text-[#16A34A]">
                        {fmtPct(MARKET_SENTIMENT.vixChangePct)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold">Sentimiento:</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#16A34A] text-white font-bold text-[11px]">
                        {MARKET_SENTIMENT.bias}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
                </div>
              )}
            </section>

            {/* M04: Señales */}
            <section className={`rounded-xl border p-3 ${cardCls}`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  <h2 className="text-[14px] font-extrabold">Señales</h2>
                </div>
                <span className={`text-xs font-semibold tabular-nums ${mutedText}`}>
                  {signals.length} {signals.length === 1 ? 'activa' : 'activas'}
                </span>
              </div>

              {signals.length === 0 ? (
                <div
                  className={`rounded-xl border border-dashed py-6 px-4 text-center text-xs ${dividerCls} ${mutedText}`}
                >
                  Sin señales que cumplan los filtros actuales de Premarket.
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {signals.map((sig) => {
                    const isSelected = sig.ticker === selectedTicker;
                    const blinkCls =
                      sig.volatilityBlink === 'green'
                        ? 'tn-blink-green'
                        : sig.volatilityBlink === 'red'
                        ? 'tn-blink-red'
                        : '';
                    return (
                      <div
                        key={sig.ticker}
                        onClick={() => {
                          setSelectedTicker(sig.ticker);
                          addPositionForSignal(sig);
                        }}
                        className={`rounded-xl p-2.5 cursor-pointer transition-all ${blinkCls} ${
                          isDark ? 'bg-[#111827]' : 'bg-white'
                        } ${
                          isSelected
                            ? 'border-2 border-[#16A34A] shadow-sm'
                            : isDark
                            ? 'border border-slate-800 hover:border-slate-600'
                            : 'border border-[#DCE3EC] hover:border-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-extrabold text-[15px]">{sig.ticker}</span>
                          {sig.badgeStatus === 'ok' && (
                            <span className="w-5 h-5 rounded-full bg-[#16A34A] text-white flex items-center justify-center">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          )}
                          {sig.badgeStatus === 'warn' && (
                            <span className="w-5 h-5 rounded-full bg-[#EAB308] text-white flex items-center justify-center font-extrabold text-xs">
                              !
                            </span>
                          )}
                          {sig.badgeStatus === 'fail' && (
                            <span className="w-5 h-5 rounded-full bg-[#DC2626] text-white flex items-center justify-center">
                              <X className="w-3 h-3 stroke-[3]" />
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 mb-2 tabular-nums">
                          <span
                            className={`w-6 h-6 rounded-full text-white flex items-center justify-center shrink-0 ${
                              sig.arrowColor === 'green'
                                ? 'bg-[#16A34A]'
                                : sig.arrowColor === 'amber'
                                ? 'bg-[#EAB308]'
                                : 'bg-[#DC2626]'
                            }`}
                          >
                            {sig.direction === 'up' ? (
                              <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5 stroke-[2.5]" />
                            )}
                          </span>
                          <span
                            className={`text-sm font-extrabold ${
                              sig.changePct >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                            }`}
                          >
                            {fmtPct(sig.changePct)}
                          </span>
                        </div>

                        <div className="space-y-0.5 text-[11px] tabular-nums">
                          <div className="flex items-center justify-between">
                            <span className={mutedText}>Volumen</span>
                            <span className="font-semibold">{sig.volumeText}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className={mutedText}>Vol. relativo</span>
                            <span className="font-extrabold">{sig.relVolumeText}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* M05: Posiciones */}
            <section className={`rounded-xl border p-3 ${cardCls}`}>
              <div className={`flex items-center justify-between ${openM05 ? 'mb-2' : ''}`}>
                <button
                  type="button"
                  onClick={() => setOpenM05((v) => !v)}
                  className="flex items-center gap-2 text-left cursor-pointer"
                >
                  <Briefcase className="w-4 h-4" />
                  <h2 className="text-[14px] font-extrabold">Posiciones</h2>
                </button>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold tabular-nums ${mutedText}`}>
                    {positions.length} {positions.length === 1 ? 'abierta' : 'abiertas'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpenM05((v) => !v)}
                    className="p-0.5 cursor-pointer"
                    title={openM05 ? 'Contraer Posiciones' : 'Expandir Posiciones'}
                  >
                    {openM05 ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {openM05 && (
                <>
                  {positions.length === 0 ? (
                <div
                  className={`rounded-lg border border-dashed py-5 text-center text-xs ${dividerCls} ${mutedText}`}
                >
                  No hay posiciones abiertas. Selecciona una ficha en <b>Señales</b> para agregarla aquí.
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {positions.map((pos) => {
                    const entry = parsePositiveNumber(pos.entryText);
                    const sameTickerList = positions.filter((p) => p.ticker === pos.ticker);
                    const sameTickerIndex = sameTickerList.findIndex((p) => p.id === pos.id) + 1;
                    const targets = [
                      { pct: '+20%', val: entry ? entry * 1.2 : null },
                      { pct: '+35%', val: entry ? entry * 1.35 : null },
                      { pct: '+50%', val: entry ? entry * 1.5 : null },
                      { pct: '+100%', val: entry ? entry * 2.0 : null }
                    ];

                    return (
                      <div
                        key={pos.id}
                        onBlur={(e) => {
                          const cardEl = e.currentTarget;
                          setTimeout(() => {
                            if (cardEl && !cardEl.contains(document.activeElement)) {
                              setPositions((prev) =>
                                prev.filter(
                                  (p) => p.id !== pos.id || parsePositiveNumber(p.entryText) !== null
                                )
                              );
                            }
                          }, 0);
                        }}
                        className={`rounded-xl border p-2.5 ${
                          isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-white border-[#DCE3EC]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-sm">{pos.ticker}</span>
                            {sameTickerList.length > 1 && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#1D63ED]/15 text-[#1D63ED]">
                                #{sameTickerIndex}
                              </span>
                            )}
                            {pos.openedAt && (
                              <span className={`text-[10px] tabular-nums ${mutedText}`}>
                                {pos.openedAt}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => closePosition(pos.id)}
                            title="Cerrar posición"
                            className={`${mutedText} hover:text-[#DC2626] cursor-pointer`}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 mb-2">
                          <button
                            type="button"
                            onClick={() => setPositionType(pos.id, 'Call')}
                            className={`py-1 rounded-md text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                              pos.type === 'Call'
                                ? 'bg-[#16A34A] text-white shadow-xs'
                                : isDark
                                ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                : 'bg-[#EEF2F7] text-[#334155] hover:bg-slate-200'
                            }`}
                          >
                            ↑ Call
                          </button>
                          <button
                            type="button"
                            onClick={() => setPositionType(pos.id, 'Put')}
                            className={`py-1 rounded-md text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                              pos.type === 'Put'
                                ? 'bg-[#E11D48] text-white shadow-xs'
                                : isDark
                                ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                : 'bg-[#EEF2F7] text-[#334155] hover:bg-slate-200'
                            }`}
                          >
                            ↓ Put
                          </button>
                        </div>

                        <div className="flex items-center gap-1 mb-2 text-xs">
                          <span className={mutedText}>Entrada:</span>
                          <div className="flex items-center gap-1.5 font-extrabold">
                            <span>$</span>
                            <input
                              type="text"
                              inputMode="decimal"
                              placeholder="1.00"
                              value={pos.entryText}
                              onChange={(e) => setPositionEntry(pos.id, e.target.value)}
                              autoFocus={pos.entryText === ''}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') e.currentTarget.blur();
                              }}
                              aria-label={`Entrada ${pos.ticker}`}
                              className={`w-16 px-1.5 py-0.5 rounded text-right text-xs font-extrabold tabular-nums border focus:outline-none focus:ring-1 focus:ring-[#1D63ED] ${
                                isDark
                                  ? 'bg-slate-800 border-slate-700 text-white placeholder:text-slate-500'
                                  : 'bg-[#F8FAFC] border-[#DCE3EC] text-[#0F172A] placeholder:text-slate-400'
                              }`}
                            />
                          </div>
                        </div>

                        <div
                          className={`rounded-lg px-2 py-1.5 space-y-0.5 text-[11.5px] tabular-nums ${
                            isDark
                              ? 'bg-emerald-950/30 border border-emerald-900/40'
                              : 'bg-[#F0FDF4]'
                          }`}
                        >
                          {targets.map((t) => (
                            <div key={t.pct} className="flex items-center justify-between">
                              <span className="font-bold text-[#16A34A]">{t.pct}</span>
                              <span className="font-extrabold">
                                {t.val !== null ? fmtUsd(t.val) : '—'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
                </>
              )}
            </section>


            {/* M06: Alertas en vivo */}
            <section className={`rounded-xl border p-3 ${cardCls}`}>
              <button
                type="button"
                onClick={() => setOpenM06((v) => !v)}
                className="w-full flex items-center justify-between text-left cursor-pointer"
              >
                <span className="text-[14px] font-extrabold flex items-center gap-2">
                  <Bell className="w-4 h-4" />
                  Alertas en vivo
                </span>
                {openM06 ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {openM06 && (
                <div className={`mt-2 divide-y text-xs ${dividerCls}`}>
                  {LIVE_ALERTS.map((al) => (
                    <div key={al.id} className="py-1.5 flex items-center gap-3">
                      <span className={`font-medium tabular-nums shrink-0 ${mutedText}`}>
                        {al.time}
                      </span>
                      <span className="shrink-0 w-4 flex justify-center">
                        {al.icon === 'up' && (
                          <ArrowUp className="w-3.5 h-3.5 text-[#16A34A] stroke-[2.5]" />
                        )}
                        {al.icon === 'down' && (
                          <ArrowDown className="w-3.5 h-3.5 text-[#DC2626] stroke-[2.5]" />
                        )}
                        {al.icon === 'zap' && (
                          <Zap className="w-3.5 h-3.5 text-[#EAB308] fill-[#EAB308]" />
                        )}
                      </span>
                      <span className="font-extrabold w-11 shrink-0">{al.ticker}</span>
                      <span className={isDark ? 'text-slate-300' : 'text-[#1E293B]'}>{al.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </section>

          {/* PANEL DERECHO */}
          {showRight && (
            <aside className="min-w-0 h-full flex flex-col gap-2.5 overflow-y-auto pl-0.5">
              <div className="bg-[#0D1E32] text-white rounded-xl px-3.5 py-2.5 flex items-center justify-between shadow-xs shrink-0">
                <div className="flex items-center gap-2.5">
                  <Globe className="w-6 h-6 text-slate-200 shrink-0" />
                  <div>
                    <h1 className="text-[13px] font-extrabold tracking-wide leading-tight">
                      INFORMACIÓN GENERAL DEL MERCADO
                    </h1>
                    <p className="text-[11px] text-slate-300 leading-tight mt-0.5">
                      Contexto, economía y perspectivas
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRight(false)}
                  title="Ocultar panel derecho"
                  className="p-1 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* R01: Calendario económico semanal */}
              <section className={`rounded-xl border p-3 ${cardCls}`}>
                <button
                  type="button"
                  onClick={() => setOpenR01((v) => !v)}
                  className="w-full flex items-center justify-between text-left cursor-pointer"
                >
                  <span className="text-[13px] font-bold flex items-center gap-2">
                    <CalendarCog className="w-4 h-4 shrink-0" />
                    Calendario económico semanal
                  </span>
                  {openR01 ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                </button>

                {openR01 && (
                  <div className="mt-2.5 overflow-x-auto">
                    <table className="w-full text-[11.5px]">
                      <thead>
                        <tr className={`border-b ${dividerCls}`}>
                          <th className="pb-1.5 text-left font-bold">Fecha</th>
                          <th className="pb-1.5 text-left font-bold">Evento</th>
                          <th className="pb-1.5 text-right font-bold">Impacto</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${dividerCls}`}>
                        {WEEKLY_CALENDAR.map((ev) => (
                          <tr key={ev.id}>
                            <td className="py-2 pr-2 whitespace-nowrap font-medium">{ev.date}</td>
                            <td className="py-2 pr-2 leading-snug">{ev.event}</td>
                            <td className="py-2 text-right">
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                                  ev.impact === 'Alto'
                                    ? 'bg-[#EF4444] text-white'
                                    : 'bg-[#FACC15] text-[#0F172A]'
                                }`}
                              >
                                {ev.impact}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* R02: Perspectivas institucionales */}
              <section className={`rounded-xl border p-3 ${cardCls}`}>
                <button
                  type="button"
                  onClick={() => setOpenR02((v) => !v)}
                  className="w-full flex items-center justify-between text-left cursor-pointer"
                >
                  <span className="text-[13px] font-bold flex items-center gap-2">
                    <Landmark className="w-4 h-4 shrink-0" />
                    Perspectivas institucionales
                  </span>
                  {openR02 ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                </button>

                {openR02 && (
                  <div className={`mt-2.5 divide-y ${dividerCls}`}>
                    {INSTITUTIONAL_PERSPECTIVES.map((inst) => (
                      <div key={inst.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-2.5">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center font-extrabold text-xs shrink-0 mt-0.5 ${inst.bgClass}`}
                        >
                          {inst.code}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1.5 mb-0.5">
                            <div className="truncate text-xs">
                              <span className="font-extrabold">{inst.name}</span>{' '}
                              <span className={`text-[11px] ${mutedText}`}>({inst.time})</span>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                                inst.bias === 'Alcista'
                                  ? 'bg-[#16A34A] text-white'
                                  : isDark
                                  ? 'bg-slate-700 text-slate-200'
                                  : 'bg-[#CBD5E1] text-[#1E293B]'
                              }`}
                            >
                              {inst.bias}
                            </span>
                          </div>
                          <p
                            className={`text-[11.5px] leading-snug ${
                              isDark ? 'text-slate-300' : 'text-[#334155]'
                            }`}
                          >
                            {inst.summary}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </aside>
          )}
        </main>

        {/* MODAL DE CONFIGURACIÓN */}
        {settingsOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4">
            <div className={`w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border p-5 shadow-2xl ${cardCls}`}>
              <div className={`flex items-center justify-between pb-3 border-b ${dividerCls}`}>
                <div className="flex items-center gap-2 font-bold text-sm">
                  <Settings className="w-4 h-4 text-[#1D63ED]" />
                  Configuración de TraderNow v1.0
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className={`${mutedText} hover:text-rose-500 cursor-pointer`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Barra de pestañas dentro de la configuración principal */}
              <div className={`grid grid-cols-2 gap-1.5 p-1 mt-3 rounded-xl border ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-[#F8FAFC] border-[#DCE3EC]'}`}>
                <button
                  type="button"
                  onClick={() => setSettingsTab('general')}
                  className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    settingsTab === 'general'
                      ? 'bg-[#1D63ED] text-white shadow-sm'
                      : `${mutedText} hover:text-[#1D63ED]`
                  }`}
                >
                  General
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsTab('scanner')}
                  className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    settingsTab === 'scanner'
                      ? 'bg-[#1D63ED] text-white shadow-sm'
                      : `${mutedText} hover:text-[#1D63ED]`
                  }`}
                >
                  Escáner y Señales
                </button>
              </div>

              <div className="py-4 space-y-4 text-xs">
                {settingsTab === 'general' && (
                  <>
                    <div>
                      <label className={`block font-bold mb-1.5 ${mutedText}`}>Tema de interfaz</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setTheme('light')}
                          className={`p-2.5 rounded-xl border font-bold flex items-center justify-center gap-2 cursor-pointer ${
                            !isDark
                              ? 'border-[#1D63ED] bg-[#1D63ED]/10 text-[#1D63ED]'
                              : 'border-slate-700 text-slate-400'
                          }`}
                        >
                          <Sun className="w-4 h-4" /> Tema Claro
                        </button>
                        <button
                          type="button"
                          onClick={() => setTheme('dark')}
                          className={`p-2.5 rounded-xl border font-bold flex items-center justify-center gap-2 cursor-pointer ${
                            isDark
                              ? 'border-[#1D63ED] bg-[#1D63ED]/20 text-[#60A5FA]'
                              : 'border-[#DCE3EC] text-slate-600'
                          }`}
                        >
                          <Moon className="w-4 h-4" /> Tema Oscuro
                        </button>
                      </div>
                    </div>

                    <div
                      className={`p-3 rounded-xl border space-y-2.5 ${
                        isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-[#F8FAFC] border-[#DCE3EC]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-bold">Conexión Alpaca Markets</div>
                        <span
                          className={`text-[11px] font-bold ${
                            isAlpacaConnected ? 'text-[#16A34A]' : 'text-[#DC2626]'
                          }`}
                        >
                          {isAlpacaConnected ? 'Conectada' : 'Desconectada'}
                        </span>
                      </div>

                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                          Alpaca API Key ID
                        </label>
                        <div className="relative">
                          <input
                            type={showAlpacaKey ? 'text' : 'password'}
                            value={alpacaApiKey}
                            onChange={(e) => setAlpacaApiKey(e.target.value)}
                            placeholder="PK..."
                            className={`w-full p-2 pr-9 rounded-lg border text-xs focus:outline-none focus:ring-1 focus:ring-[#1D63ED] ${
                              isDark
                                ? 'bg-slate-950 border-slate-700 text-white'
                                : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowAlpacaKey((v) => !v)}
                            title={showAlpacaKey ? 'Ocultar API Key ID' : 'Mostrar API Key ID'}
                            className={`absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer ${mutedText} hover:text-[#1D63ED]`}
                          >
                            {showAlpacaKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                          Alpaca Secret Key
                        </label>
                        <div className="relative">
                          <input
                            type={showAlpacaSecret ? 'text' : 'password'}
                            value={alpacaApiSecret}
                            onChange={(e) => setAlpacaApiSecret(e.target.value)}
                            placeholder="••••••••••••••••••••"
                            className={`w-full p-2 pr-9 rounded-lg border text-xs focus:outline-none focus:ring-1 focus:ring-[#1D63ED] ${
                              isDark
                                ? 'bg-slate-950 border-slate-700 text-white'
                                : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowAlpacaSecret((v) => !v)}
                            title={showAlpacaSecret ? 'Ocultar Secret Key' : 'Mostrar Secret Key'}
                            className={`absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer ${mutedText} hover:text-[#1D63ED]`}
                          >
                            {showAlpacaSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                            Entorno
                          </label>
                          <select
                            value={alpacaEnv}
                            onChange={(e) => setAlpacaEnv(e.target.value)}
                            className={`w-full p-2 rounded-lg border text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#1D63ED] ${
                              isDark
                                ? 'bg-slate-950 border-slate-700 text-white'
                                : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          >
                            <option value="Paper">Paper</option>
                            <option value="Live">Live</option>
                          </select>
                        </div>

                        <div>
                          <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                            Feed de datos
                          </label>
                          <select
                            value={dataFeed}
                            onChange={(e) => setDataFeed(e.target.value)}
                            className={`w-full p-2 rounded-lg border text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#1D63ED] ${
                              isDark
                                ? 'bg-slate-950 border-slate-700 text-white'
                                : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          >
                            <option value="iex">IEX (Gratuito)</option>
                            <option value="sip">SIP (Suscripción)</option>
                          </select>
                        </div>
                      </div>
                    </div>
                    <div
                      className={`p-3 rounded-xl border space-y-2.5 ${
                        isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-[#F8FAFC] border-[#DCE3EC]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2 font-bold cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={newsSources.enabled !== false}
                            onChange={(e) =>
                              setNewsSources((prev) => ({ ...prev, enabled: e.target.checked }))
                            }
                            className="w-4 h-4 accent-[#1D63ED] cursor-pointer"
                          />
                          <span>Fuentes de Noticias (por ficha seleccionada)</span>
                        </label>
                        {finnhubApiKey.trim() && (
                          <span
                            className={`text-[11px] font-bold ${
                              !newsSources.useFinnhub
                                ? mutedText
                                : isFinnhubConnected
                                ? 'text-[#16A34A]'
                                : 'text-[#DC2626]'
                            }`}
                          >
                            {!newsSources.useFinnhub
                              ? 'Finnhub Desconectada'
                              : isFinnhubConnected
                              ? 'Finnhub Conectada'
                              : 'Finnhub Inválida'}
                          </span>
                        )}
                      </div>

                      <div className={`space-y-1.5 text-[11px] ${newsSources.enabled === false ? 'opacity-50 pointer-events-none' : ''}`}>
                        <label className="flex items-center justify-between cursor-pointer">
                          <span>Alpaca Markets (Benzinga)</span>
                          <input
                            type="checkbox"
                            checked={newsSources.useAlpaca}
                            onChange={(e) =>
                              setNewsSources((prev) => ({ ...prev, useAlpaca: e.target.checked }))
                            }
                            className="w-4 h-4 accent-[#1D63ED] cursor-pointer"
                          />
                        </label>

                        <label className="flex items-center justify-between cursor-pointer">
                          <span>Yahoo Finance (RSS · Sin API Key)</span>
                          <input
                            type="checkbox"
                            checked={newsSources.useYahooRss}
                            onChange={(e) =>
                              setNewsSources((prev) => ({ ...prev, useYahooRss: e.target.checked }))
                            }
                            className="w-4 h-4 accent-[#1D63ED] cursor-pointer"
                          />
                        </label>

                        <label className="flex items-center justify-between cursor-pointer">
                          <span>Finnhub (Reuters, MarketWatch, Seeking Alpha)</span>
                          <input
                            type="checkbox"
                            checked={newsSources.useFinnhub}
                            onChange={(e) =>
                              setNewsSources((prev) => ({ ...prev, useFinnhub: e.target.checked }))
                            }
                            className="w-4 h-4 accent-[#1D63ED] cursor-pointer"
                          />
                        </label>
                      </div>

                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                          Finnhub API Key (Gratuita · Opcional)
                        </label>
                        <div className="relative">
                          <input
                            type={showFinnhubKey ? 'text' : 'password'}
                            value={finnhubApiKey}
                            disabled={newsSources.enabled === false || !newsSources.useFinnhub}
                            onChange={(e) => setFinnhubApiKey(e.target.value)}
                            placeholder="••••••••••••••••••••"
                            className={`w-full p-2 pr-9 rounded-lg border text-xs focus:outline-none focus:ring-1 focus:ring-[#1D63ED] disabled:opacity-50 ${
                              isDark
                                ? 'bg-slate-950 border-slate-700 text-white'
                                : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowFinnhubKey((v) => !v)}
                            title={showFinnhubKey ? 'Ocultar clave Finnhub' : 'Mostrar clave Finnhub'}
                            className={`absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer ${mutedText} hover:text-[#1D63ED]`}
                          >
                            {showFinnhubKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {settingsTab === 'scanner' && (
                  <>
                    {/* Bloque 1: Configuración del Escáner */}
                    <div
                      className={`p-3 rounded-xl border space-y-2.5 ${
                        isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-[#F8FAFC] border-[#DCE3EC]'
                      }`}
                    >
                      <div className="font-bold text-[11px]">Configuración del Escáner (09:15–09:29 ET)</div>

                      <div>
                        <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>Universo de escaneo</label>
                        <select
                          value={universe}
                          onChange={(e) => setUniverse(e.target.value)}
                          className={`w-full p-2 rounded-lg border text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#1D63ED] ${
                            isDark
                              ? 'bg-slate-950 border-slate-700 text-white'
                              : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                          }`}
                        >
                          <option value="S&P 500 + Nasdaq-100">S&amp;P 500 + Nasdaq-100</option>
                          <option value="S&P 500">Solo S&amp;P 500</option>
                          <option value="Nasdaq-100">Solo Nasdaq-100</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-0.5">
                        <div>
                          <div className="font-bold text-[11px]">Modo estricto Premarket en ETFs</div>
                          <div className={`text-[10px] ${mutedText}`}>
                            Muestra «—» en la columna Regular durante Premarket.
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={strictPremarket}
                          onChange={(e) => setStrictPremarket(e.target.checked)}
                          className="w-4 h-4 accent-[#1D63ED] cursor-pointer"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <div>
                          <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>
                            Cambio % mín.
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            value={minChangePct}
                            onChange={(e) => setMinChangePct(e.target.value)}
                            className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                              isDark
                                ? 'bg-slate-950 border-slate-700 text-white'
                                : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                        </div>

                        <div>
                          <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>
                            Volumen mín.
                          </label>
                          <input
                            type="number"
                            step="50000"
                            min="0"
                            value={minVolume}
                            onChange={(e) => setMinVolume(e.target.value)}
                            className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                              isDark
                                ? 'bg-slate-950 border-slate-700 text-white'
                                : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                        </div>

                        <div>
                          <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>
                            Vol. rel. (&gt;)
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={minRelVolume}
                            onChange={(e) => setMinRelVolume(e.target.value)}
                            className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                              isDark
                                ? 'bg-slate-950 border-slate-700 text-white'
                                : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] font-bold">Solo acciones opcionables</span>
                        <input
                          type="checkbox"
                          checked={onlyOptionable}
                          onChange={(e) => setOnlyOptionable(e.target.checked)}
                          className="w-4 h-4 accent-[#1D63ED] cursor-pointer"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <div>
                          <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>
                            Inicio (ET)
                          </label>
                          <input
                            type="time"
                            value={scanStartTime}
                            onChange={(e) => setScanStartTime(e.target.value)}
                            className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                              isDark
                                ? 'bg-slate-950 border-slate-700 text-white'
                                : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                        </div>

                        <div>
                          <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>
                            Fase rápida
                          </label>
                          <input
                            type="time"
                            value={fastIntervalStart}
                            onChange={(e) => setFastIntervalStart(e.target.value)}
                            className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                              isDark
                                ? 'bg-slate-950 border-slate-700 text-white'
                                : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                        </div>

                        <div>
                          <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>
                            Congelar
                          </label>
                          <input
                            type="time"
                            value={freezeTime}
                            onChange={(e) => setFreezeTime(e.target.value)}
                            className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                              isDark
                                ? 'bg-slate-950 border-slate-700 text-white'
                                : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>
                            Intervalo inicial (min)
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="30"
                            value={initialIntervalMin}
                            onChange={(e) => setInitialIntervalMin(e.target.value)}
                            className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                              isDark
                                ? 'bg-slate-950 border-slate-700 text-white'
                                : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                        </div>

                        <div>
                          <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>
                            Intervalo final (min)
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="15"
                            value={finalIntervalMin}
                            onChange={(e) => setFinalIntervalMin(e.target.value)}
                            className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                              isDark
                                ? 'bg-slate-950 border-slate-700 text-white'
                                : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Bloque 2: Motor de Señales */}
                    <div
                      className={`p-3 rounded-xl border space-y-2.5 ${
                        isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-[#F8FAFC] border-[#DCE3EC]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[11px]">Motor de Señales (5 activos · Sin Spread)</span>
                        <label className="flex items-center gap-1 text-[10px] font-bold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={useVwap}
                            onChange={(e) => setUseVwap(e.target.checked)}
                            className="accent-[#1D63ED]"
                          />
                          VWAP
                        </label>
                      </div>

                      <div className="grid grid-cols-4 gap-2">
                        <div>
                          <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>EMA Ráp.</label>
                          <input
                            type="number"
                            min="2"
                            value={emaFastPeriod}
                            onChange={(e) => setEmaFastPeriod(e.target.value)}
                            className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                              isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                        </div>
                        <div>
                          <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>EMA Lenta</label>
                          <input
                            type="number"
                            min="5"
                            value={emaSlowPeriod}
                            onChange={(e) => setEmaSlowPeriod(e.target.value)}
                            className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                              isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                        </div>
                        <div>
                          <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>RSI Per.</label>
                          <input
                            type="number"
                            min="2"
                            value={rsiPeriod}
                            onChange={(e) => setRsiPeriod(e.target.value)}
                            className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                              isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                        </div>
                        <div>
                          <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>Mom. Velas</label>
                          <input
                            type="number"
                            min="1"
                            value={momentumBars}
                            onChange={(e) => setMomentumBars(e.target.value)}
                            className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                              isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-2">
                        <div>
                          <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>RSI Call Mín</label>
                          <input
                            type="number"
                            value={rsiBullMin}
                            onChange={(e) => setRsiBullMin(e.target.value)}
                            className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                              isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                        </div>
                        <div>
                          <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>RSI Call Máx</label>
                          <input
                            type="number"
                            value={rsiBullMax}
                            onChange={(e) => setRsiBullMax(e.target.value)}
                            className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                              isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                        </div>
                        <div>
                          <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>RSI Put Mín</label>
                          <input
                            type="number"
                            value={rsiBearMin}
                            onChange={(e) => setRsiBearMin(e.target.value)}
                            className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                              isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                        </div>
                        <div>
                          <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>RSI Put Máx</label>
                          <input
                            type="number"
                            value={rsiBearMax}
                            onChange={(e) => setRsiBearMax(e.target.value)}
                            className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                              isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                            }`}
                          />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[11px]">Volatilidad en Apertura (≥ {freezeTime} ET)</span>
                          <input
                            type="checkbox"
                            checked={volatilityEnabled}
                            onChange={(e) => setVolatilityEnabled(e.target.checked)}
                            className="w-4 h-4 accent-[#1D63ED] cursor-pointer"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>ATR(14) % mín.</label>
                            <input
                              type="number"
                              step="0.1"
                              min="0.05"
                              value={volatilityAtrMinPct}
                              onChange={(e) => setVolatilityAtrMinPct(e.target.value)}
                              className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                                isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                              }`}
                            />
                          </div>
                          <div>
                            <label className={`block text-[10px] font-bold mb-1 ${mutedText}`}>Impulso vela %</label>
                            <input
                              type="number"
                              step="0.1"
                              min="0.05"
                              value={volatilitySurgePct}
                              onChange={(e) => setVolatilitySurgePct(e.target.value)}
                              className={`w-full p-1.5 rounded-lg border text-xs font-semibold ${
                                isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-[#DCE3EC] text-[#0F172A]'
                              }`}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className={`text-[10px] font-semibold ${mutedText}`}>
                            Simular parpadeo de volatilidad fuera de horario
                          </span>
                          <input
                            type="checkbox"
                            checked={volatilityTestAlwaysOn}
                            onChange={(e) => setVolatilityTestAlwaysOn(e.target.checked)}
                            className="w-3.5 h-3.5 accent-[#1D63ED] cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className={`pt-3 border-t flex justify-end ${dividerCls}`}>
                <button
                  type="button"
                  disabled={isSyncingAlpaca}
                  onClick={handleSaveAndConnectAlpaca}
                  className="px-4 py-2 rounded-xl bg-[#1D63ED] hover:bg-blue-700 text-white font-bold text-xs cursor-pointer"
                >
                  {isSyncingAlpaca ? 'Conectando...' : 'Guardar y cerrar'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
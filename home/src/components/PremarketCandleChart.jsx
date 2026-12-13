import React, { useState } from 'react';

export default function PremarketCandleChart({
  bars = [],
  vwap = 0,
  premarketHigh = 0,
  premarketLow = 0,
  isDark = false,
  ticker = '',
  isLoading = false,
}) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (isLoading && (!Array.isArray(bars) || bars.length === 0)) {
    return (
      <div
        className={`h-52 rounded-xl border border-dashed flex items-center justify-center text-xs ${
          isDark
            ? 'border-slate-800 text-slate-400 bg-slate-950/40'
            : 'border-[#DCE3EC] text-slate-500 bg-slate-50/70'
        }`}
      >
        Cargando velas intradía de {ticker}...
      </div>
    );
  }

  if (!Array.isArray(bars) || bars.length === 0) {
    return (
      <div
        className={`h-52 rounded-xl border border-dashed flex items-center justify-center text-xs text-center px-4 ${
          isDark
            ? 'border-slate-800 text-slate-400 bg-slate-950/40'
            : 'border-[#DCE3EC] text-slate-500 bg-slate-50/70'
        }`}
      >
        Conecta Alpaca o selecciona una ficha de señal para visualizar sus velas reales de 5 min.
      </div>
    );
  }

  const width = 680;
  const height = 215;
  const padLeft = 12;
  const padRight = 56;
  const padTop = 16;
  const padBottom = 24;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const lows = bars.map((b) => b.low);
  const highs = bars.map((b) => b.high);
  const refPrice = bars[bars.length - 1].close || 1;

  if (vwap > 0 && Math.abs(vwap - refPrice) / refPrice < 0.2) {
    lows.push(vwap);
    highs.push(vwap);
  }
  if (premarketHigh > 0 && Math.abs(premarketHigh - refPrice) / refPrice < 0.2) {
    highs.push(premarketHigh);
  }
  if (premarketLow > 0 && Math.abs(premarketLow - refPrice) / refPrice < 0.2) {
    lows.push(premarketLow);
  }

  const minPrice = Math.min(...lows);
  const maxPrice = Math.max(...highs);
  const span = Math.max(maxPrice - minPrice, 0.01);
  const yMin = minPrice - span * 0.07;
  const yMax = maxPrice + span * 0.07;
  const ySpan = yMax - yMin;

  const toY = (price) => padTop + ((yMax - price) / ySpan) * plotH;
  const stepX = plotW / bars.length;
  const candleW = Math.max(3, Math.min(11, stepX * 0.64));

  const gridLevels = [0, 0.25, 0.5, 0.75, 1].map((t) => yMax - t * ySpan);
  const activeBar = hoverIdx !== null && bars[hoverIdx] ? bars[hoverIdx] : bars[bars.length - 1];

  return (
    <div className="space-y-2">
      {/* Lectura OHLC y Volumen */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2.5 font-semibold">
          <span className="font-bold text-[#1D63ED]">{ticker} · 5m</span>
          <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>{activeBar.etLabel} ET</span>
          <span>O: ${activeBar.open.toFixed(2)}</span>
          <span>H: ${activeBar.high.toFixed(2)}</span>
          <span>L: ${activeBar.low.toFixed(2)}</span>
          <span
            className={`font-bold ${
              activeBar.close >= activeBar.open ? 'text-[#16A34A]' : 'text-[#DC2626]'
            }`}
          >
            C: ${activeBar.close.toFixed(2)}
          </span>
        </div>
        <div className={isDark ? 'text-slate-400' : 'text-slate-500'}>
          Vol: {activeBar.volume.toLocaleString('en-US')}
          {vwap > 0 ? ` · VWAP: $${vwap.toFixed(2)}` : ''}
        </div>
      </div>

      {/* Gráfico SVG de velas japonesas */}
      <div
        className={`rounded-xl border overflow-hidden ${
          isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50/70 border-[#DCE3EC]'
        }`}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-52 select-none"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Cuadrícula horizontal y precios */}
          {gridLevels.map((lvl, i) => {
            const y = toY(lvl);
            return (
              <g key={i}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={isDark ? '#1E293B' : '#E2E8F0'}
                  strokeWidth="1"
                />
                <text
                  x={width - padRight + 6}
                  y={y + 3}
                  fontSize="9.5"
                  fill={isDark ? '#94A3B8' : '#64748B'}
                  fontFamily="monospace"
                >
                  {lvl.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Línea de Máximo de sesión */}
          {premarketHigh > 0 && premarketHigh >= yMin && premarketHigh <= yMax && (
            <g>
              <line
                x1={padLeft}
                y1={toY(premarketHigh)}
                x2={width - padRight}
                y2={toY(premarketHigh)}
                stroke="#16A34A"
                strokeWidth="1"
                strokeDasharray="3 3"
                opacity="0.7"
              />
              <text
                x={width - padRight - 4}
                y={toY(premarketHigh) - 3}
                textAnchor="end"
                fontSize="8.5"
                fontWeight="bold"
                fill="#16A34A"
              >
                Máx ${premarketHigh.toFixed(2)}
              </text>
            </g>
          )}

          {/* Línea de Mínimo de sesión */}
          {premarketLow > 0 && premarketLow >= yMin && premarketLow <= yMax && (
            <g>
              <line
                x1={padLeft}
                y1={toY(premarketLow)}
                x2={width - padRight}
                y2={toY(premarketLow)}
                stroke="#DC2626"
                strokeWidth="1"
                strokeDasharray="3 3"
                opacity="0.7"
              />
              <text
                x={width - padRight - 4}
                y={toY(premarketLow) + 10}
                textAnchor="end"
                fontSize="8.5"
                fontWeight="bold"
                fill="#DC2626"
              >
                Mín ${premarketLow.toFixed(2)}
              </text>
            </g>
          )}

          {/* Línea punteada de VWAP */}
          {vwap > 0 && vwap >= yMin && vwap <= yMax && (
            <g>
              <line
                x1={padLeft}
                y1={toY(vwap)}
                x2={width - padRight}
                y2={toY(vwap)}
                stroke="#F59E0B"
                strokeWidth="1.4"
                strokeDasharray="4 3"
              />
              <text
                x={padLeft + 4}
                y={toY(vwap) - 4}
                fontSize="9"
                fontWeight="bold"
                fill="#F59E0B"
              >
                VWAP ${vwap.toFixed(2)}
              </text>
            </g>
          )}

          {/* Velas */}
          {bars.map((bar, idx) => {
            const cx = padLeft + idx * stepX + stepX / 2;
            const isBull = bar.close >= bar.open;
            const color = isBull ? '#16A34A' : '#DC2626';
            const yHigh = toY(bar.high);
            const yLow = toY(bar.low);
            const yOpen = toY(bar.open);
            const yClose = toY(bar.close);
            const bodyTop = Math.min(yOpen, yClose);
            const bodyHeight = Math.max(1.5, Math.abs(yClose - yOpen));

            return (
              <g
                key={bar.timestamp || idx}
                onMouseEnter={() => setHoverIdx(idx)}
                className="cursor-crosshair"
              >
                <rect
                  x={padLeft + idx * stepX}
                  y={padTop}
                  width={stepX}
                  height={plotH}
                  fill="transparent"
                />
                {hoverIdx === idx && (
                  <line
                    x1={cx}
                    y1={padTop}
                    x2={cx}
                    y2={height - padBottom}
                    stroke={isDark ? '#475569' : '#94A3B8'}
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                )}
                <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={color} strokeWidth="1.2" />
                <rect
                  x={cx - candleW / 2}
                  y={bodyTop}
                  width={candleW}
                  height={bodyHeight}
                  fill={color}
                  rx="1"
                />
              </g>
            );
          })}

          {/* Horas ET en el eje inferior */}
          {bars.map((bar, idx) => {
            const labelStep = Math.max(1, Math.floor(bars.length / 6));
            if (idx % labelStep !== 0 && idx !== bars.length - 1) return null;
            const cx = padLeft + idx * stepX + stepX / 2;
            return (
              <text
                key={`lbl-${idx}`}
                x={cx}
                y={height - 7}
                textAnchor="middle"
                fontSize="9.5"
                fill={isDark ? '#94A3B8' : '#64748B'}
              >
                {bar.etLabel}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

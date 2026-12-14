import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const file = 'src/App.jsx';

const brokenHash =
  'e70279c0741ed1b2a761531e6aab200f86dc6003567e2b90533f07d79e2c256d';

const fixedHash =
  '4b06c2f03145d2c30d9407414c1e5646e1eecf26b88bf62d9f0b10b8bb3663d3';

const normalize = s =>
  s.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');

const hash = s =>
  createHash('sha256').update(s, 'utf8').digest('hex');

// BUSCAR RESPALDO EXACTO

const candidates = [
  file,
  ...fs.readdirSync('src')
    .filter(n => /^App\.jsx\./.test(n))
    .map(n => path.join('src', n))
    .filter(p => fs.statSync(p).isFile())
];

let code;
let source;

for (const p of candidates) {
  const text = normalize(fs.readFileSync(p, 'utf8'));

  if ([brokenHash, fixedHash].includes(hash(text))) {
    code = text;
    source = p;
    break;
  }
}

if (!source) {
  throw new Error(
    'No hay respaldo exacto reconocido. No se modifico App.jsx.'
  );
}

// REPARAR ARCHIVO

if (hash(code) === brokenHash) {

  const panel = code.indexOf('{/* PANEL DERECHO */}');

  const start = code.indexOf(
    '<div className="bg-[#0D1E32]',
    panel
  );

  const end = code.indexOf(
    '{/* Calendario económico semanal */}',
    start
  );

  if (!(panel >= 0 && start > panel && end > start)) {
    throw new Error('No se encontro el encabezado.');
  }

  const header = `<div className="bg-[#0D1E32] text-white rounded-xl px-3.5 py-2.5 flex items-center justify-between shadow-xs shrink-0">
                <div className="flex items-center gap-2.5">
                  <Globe className="w-5 h-5 text-slate-300 shrink-0" />
                  <div>
                    <div className="text-[12.5px] font-extrabold tracking-wide leading-tight">
                      INFORMACIÓN GENERAL DEL MERCADO
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Contexto, economía y perspectivas
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={refreshMarketContext}
                    disabled={isRefreshingContext}
                    title="Actualizar calendario y perspectivas"
                    className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={\`w-4 h-4 \${isRefreshingContext ? 'animate-spin' : ''}\`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRight(false)}
                    title="Ocultar panel derecho"
                    className="p-1 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              `;

  code = code.slice(0, start) +
         header +
         code.slice(end);

  code = code.replace(
    'useState, useEffect, useMemo }',
    'useState, useEffect, useMemo, useCallback }'
  );
}

// VERIFICAR ARCHIVO COMPLETO ANTES DE GUARDAR

if (hash(code) !== fixedHash) {
  throw new Error(
    'La comprobacion final fallo. App.jsx no fue modificado.'
  );
}

// RESPALDAR ARCHIVO ACTUAL

fs.copyFileSync(
  file,
  `${file}.before-verified-fix-${Date.now()}`
);

// GUARDAR ARCHIVO VALIDADO

fs.writeFileSync(file, code, 'utf8');

console.log('');
console.log('OK: Recuperado desde ' + source);
console.log('OK: Archivo identico al validado.');
console.log('OK: Reparacion completada.');
console.log('');


// Gráfico de nivel observado y pronosticado con lluvia por hora · Responsable: Andy
import { N } from '../model/model.js';
import { LC } from '../comun/util.js';
import { useTamano } from '../comun/useTamano.js';

export default function Grafico({ z, s, cur, hh }) {
  const [ref, { w: W, h: Hh }] = useTamano();
  return (
    <svg ref={ref} role="img" aria-label="Nivel observado y pronosticado con lluvia por hora">
      {W > 0 && <Contenido W={W} Hh={Hh} z={z} s={s} cur={cur} hh={hh} />}
    </svg>
  );
}

function Contenido({ W, Hh, z, s, cur, hh }) {
  const st = s.stage, m = { l: 40, r: 10, t: 44, b: 22 };
  const top = Math.max(z.th[2] * 1.25, Math.max(...st) * 1.05);
  const x = i => m.l + (W - m.l - m.r) * i / (N - 1), y = h => Hh - m.b - (Hh - m.t - m.b) * h / top;
  const rmax = Math.max(20, ...s.rain), ry = v => 6 + (m.t - 12) * v / rmax;
  const step = W < 520 ? 8 : 4, bw = Math.max(2, (W - m.l - m.r) / N - 2);
  const horas = []; for (let i = 0; i < N; i += step) horas.push(i);
  const metros = []; for (let v = 0; v <= top; v += 1) metros.push(v);
  const pth = (a, b) => st.slice(a, b + 1).map((h, k) => `${k ? 'L' : 'M'}${x(a + k)},${y(h)}`).join(' ');
  return (
    <>
      {horas.map(i => <text key={'h' + i} x={x(i)} y={Hh - 5} textAnchor="middle">{hh(i)}</text>)}
      {metros.map(v => (
        <g key={'m' + v}>
          <line x1={m.l} x2={W - m.r} y1={y(v)} y2={y(v)} style={{ stroke: 'var(--line)' }} />
          <text x={m.l - 5} y={y(v) + 4} textAnchor="end">{v} m</text>
        </g>
      ))}
      {s.rain.map((v, i) => <rect key={'r' + i} x={x(i) - bw / 2} y="6" width={bw} height={Math.max(0, ry(v) - 6)} fill="#5d8fa8" opacity={i > cur ? .45 : .9} />)}
      {z.th.map((t, i) => <line key={'t' + i} x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} style={{ stroke: LC[i + 1] }} strokeWidth="2" strokeDasharray="5 4" />)}
      <rect x={x(cur)} y={m.t} width={x(N - 1) - x(cur)} height={Hh - m.t - m.b} style={{ fill: 'var(--ink)' }} opacity=".05" />
      <path d={pth(0, cur)} fill="none" style={{ stroke: 'var(--ink)' }} strokeWidth="3" />
      <path d={pth(cur, N - 1)} fill="none" style={{ stroke: 'var(--ink)' }} strokeWidth="2.5" strokeDasharray="7 5" />
      <line x1={x(cur)} x2={x(cur)} y1={m.t} y2={Hh - m.b} style={{ stroke: 'var(--ink)' }} />
      <text x={x(cur) - 5} y={m.t + 13} textAnchor="end">Ahora</text>
      {x(N - 1) - x(cur) > 90 && <text x={W - m.r} y={m.t + 13} textAnchor="end">pronóstico</text>}
      <text x={W - m.r} y={m.t - 4} textAnchor="end">lluvia mm/h</text>
    </>
  );
}

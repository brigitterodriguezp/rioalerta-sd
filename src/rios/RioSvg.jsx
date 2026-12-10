// Dibujo del corte del río con el limnímetro y el agua animada · Responsable: Andy
import { useEffect, useRef } from 'react';
import { LV } from '../model/model.js';
import { fmt, LC, reduceMotion } from '../comun/util.js';
import { useTamano } from '../comun/useTamano.js';

export default function RioSvg({ z, s, cur }) {
  const [ref, { w: W, h: Hh }] = useTamano();
  const agua = useRef(null), etiqueta = useRef(null), texto = useRef(null);
  const geo = useRef(null), objetivo = useRef(0), mostrado = useRef(null);

  const top = z.th[2] * 1.45, y = h => Hh - 20 - (Hh - 50) * h / top, px = W * .5;
  geo.current = { W, Hh, y, px };
  objetivo.current = s.stage[cur];
  if (mostrado.current == null) mostrado.current = s.stage[cur];

  // animación del agua: sube o baja suavemente hasta el nivel actual
  useEffect(() => {
    let raf;
    const paso = () => {
      const g = geo.current;
      if (g.W && !document.hidden && agua.current) {
        mostrado.current += (objetivo.current - mostrado.current) * (reduceMotion ? 1 : 0.07);
        const h = mostrado.current, yy = g.y(h), t = performance.now() / 600;
        let d = `M0,${g.Hh} L0,${yy}`;
        for (let x = 0; x <= g.W; x += g.W / 24) d += ` L${x},${yy + Math.sin(x / 38 + t) * 2.5}`;
        agua.current.setAttribute('d', d + ` L${g.W},${g.Hh}Z`);
        etiqueta.current.setAttribute('transform', `translate(${g.px - 8},${yy})`);
        texto.current.textContent = fmt(h) + ' m';
      }
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!W) return <svg ref={ref} role="img" aria-label="Corte del río con el limnímetro" />;

  const bank = y(z.th[2]), rb = y(z.th[2] * 1.2), cl = W * .28, cr = W * .72, bot = y(0);
  const ground = `M0,${bank} L${cl},${bank} L${W * .38},${bot} L${W * .62},${bot} L${cr},${rb} L${W},${rb - 12} L${W},${Hh} L0,${Hh}Z`;
  const air = `M0,0 L${W},0 L${W},${rb - 12} L${cr},${rb} L${W * .62},${bot} L${W * .38},${bot} L${cl},${bank} L0,${bank}Z`;
  const edges = [0, ...z.th, top];
  const ticks = []; for (let m = 0; m <= top; m += 0.5) ticks.push(m);
  // gotas de lluvia (cantidad según la lluvia de esta hora)
  let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const nd = Math.round(Math.min(80, s.rain[cur] * 2.2)), gotas = [];
  for (let i = 0; i < nd; i++) { const x = rnd() * W * 1.1, yy = rnd() * Hh * .55 - 60; gotas.push(<line key={i} x1={x} y1={yy} x2={x - 5} y2={yy + 16} />); }
  const hw = Math.min(80, W * .16), hx = W * .05;

  return (
    <svg ref={ref} role="img" aria-label="Corte del río con el limnímetro">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: 'var(--sky1)' }} /><stop offset="1" style={{ stopColor: 'var(--sky2)' }} /></linearGradient>
        <linearGradient id="wt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: 'var(--water2)' }} /><stop offset="1" style={{ stopColor: 'var(--water)' }} /></linearGradient>
        <clipPath id="air"><path d={air} /></clipPath>
      </defs>
      <rect width={W} height={Hh} fill="url(#sky)" />
      <g stroke="#6f93a3" strokeWidth="1.6" opacity=".7"><g className="rain">{gotas}</g></g>
      <path d={ground} style={{ fill: 'var(--soil)' }} />
      <path d={`M0,${bank} L${cl},${bank} L${W * .38},${bot} L${W * .62},${bot} L${cr},${rb} L${W},${rb - 12}`} fill="none" style={{ stroke: 'var(--bank)' }} strokeWidth="8" />
      <g transform={`translate(${hx},${bank})`}>
        <rect y={-hw * .6} width={hw} height={hw * .6} fill="#e9e2d0" stroke="#5b4a35" />
        <path d={`M-6,-${hw * .6} L${hw / 2},-${hw} L${hw + 6},-${hw * .6}Z`} fill="#b5462e" />
        <rect x={hw * .4} y={-hw * .32} width={hw * .22} height={hw * .32} fill="#5b4a35" />
      </g>
      <path d={`M${W * .88},${rb - 12} v-${Hh * .22}`} stroke="#4a3520" strokeWidth="6" />
      <circle cx={W * .88} cy={rb - 12 - Hh * .25} r={Hh * .08} style={{ fill: 'var(--bank)' }} />
      <g clipPath="url(#air)"><path ref={agua} fill="url(#wt)" opacity=".92" /></g>
      {z.th.map((t, i) => (
        <g key={'th' + i}>
          <line x1={W * .36} x2={W * .66} y1={y(t)} y2={y(t)} style={{ stroke: LC[i + 1] }} strokeWidth="2" strokeDasharray="6 5" />
          <text x={px + 14} y={y(t) - 5}>{LV[i + 1]} {fmt(t, 1)} m</text>
        </g>
      ))}
      {[0, 1, 2, 3].map(i => <rect key={'b' + i} x={px - 7} y={y(edges[i + 1])} width="14" height={y(edges[i]) - y(edges[i + 1])} style={{ fill: LC[i] }} />)}
      <rect x={px - 7} y={y(top)} width="14" height={y(0) - y(top)} fill="none" stroke="#111" strokeWidth="1.5" />
      {ticks.map(m => <line key={'k' + m} x1={px - 7} x2={px + (m % 1 ? 0 : 7)} y1={y(m)} y2={y(m)} stroke="#111" strokeWidth="1.5" />)}
      <g ref={etiqueta}><path d="M0,0 l-10,-7 v14z" style={{ fill: 'var(--ink)' }} /><text ref={texto} x="-14" y="4" textAnchor="end" style={{ fontWeight: 700, fontSize: 15 }} /></g>
    </svg>
  );
}

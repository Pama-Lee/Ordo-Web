import { PLAYGROUND_URL, useHome, type HomeCopy } from '../../i18n/home';
import type { Lang } from './labels';
import './overview.css';

// Schematic only. Each column represents the same input under both rules.
function Comparison({ copy }: { copy: HomeCopy['overview'] }) {
  const current = [true, false, false, true, false];
  const proposed = [true, false, true, true, false];
  return (
    <svg className="comparison-map" viewBox="0 0 548 320" role="img" aria-label={copy.diagram}
      strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <pattern id="ruling" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" stroke="#d9e3f4" strokeWidth="1.3" />
        </pattern>
        <radialGradient id="fade">
          <stop offset="42%" stopColor="white" />
          <stop offset="100%" stopColor="black" />
        </radialGradient>
        <mask id="edge"><rect width="548" height="320" fill="url(#fade)" /></mask>
      </defs>
      <rect width="548" height="320" fill="url(#ruling)" mask="url(#edge)" />
      <g fill="none" strokeWidth="2">
        <path d="M134 154q18 0 18-18V99q0-24 24-24h31" stroke="#91a6c7"/>
        <path d="M104 154h30q18 0 18 18v37q0 24 24 24h31" stroke="currentColor"/>
        <circle cx="134" cy="154" r="6" fill="white" stroke="currentColor"/>
      </g>
      <g transform="translate(65 135)" strokeWidth="1.8" stroke="currentColor">
        {[34, 17, 0].map(y => (
          <path key={y} transform={`translate(0 ${y})`}
            d="M-4-28q4-2 8 0L51-4q7 4 0 8L4 28q-4 2-8 0L-51 4q-7-4 0-8Z"
            fill={y === 0 ? '#fff' : y === 17 ? '#dbe7ff' : '#abc6ff'} />
        ))}
        <path d="m-20-1 18-9m-8 14 22-11M0 9l13-6.5" strokeWidth="3"/>
      </g>
      <text x="65" y="239" textAnchor="middle">{copy.batch}</text>
      <rect x="325" y="32" width="72" height="244" rx="18" fill="#eaf1ff" stroke="#90afff" strokeWidth="1.5"/>
      <path d="M361 110v84m-7-8 7 8 7-8" stroke="currentColor" fill="none" strokeWidth="2.5"/>
      {[current, proposed].map((row, i) => (
        <g key={i} transform={`translate(0 ${75 + 158 * i})`}>
          <text x="191" y="-40">{i ? copy.newRule : copy.oldRule}</text>
          {row.map((pass, j) => {
            const changed = current[j] !== proposed[j];
            const active = changed && i === 1;
            return (
              <g key={j} transform={`translate(${219 + j * 71} 0)`}>
                <rect x="-26" y="-26" width="52" height="52" rx="12"
                  fill={active ? 'currentColor' : 'white'}
                  stroke={changed ? 'currentColor' : '#bfcee3'} strokeWidth="1.7"/>
                <path d={pass ? 'M-10 0l7 7 14-15' : 'M-9 0H9'} fill="none" strokeWidth="3.5"
                  stroke={active ? 'white' : changed ? 'currentColor' : '#526c91'}/>
              </g>
            );
          })}
        </g>
      ))}
      <text className="change-label" x="361" y="305" textAnchor="middle">{copy.change}</text>
    </svg>
  );
}

export default function Overview({ lang }: { lang: Lang }) {
  const c = useHome(lang).overview;
  return (
    <section className="overview" data-area="hero" aria-labelledby="product">
      <div>
        <p className="identity">{c.identity}</p>
        <h1 id="product">{c.title}<br/>{c.end}</h1>
        <p className="summary">{c.summary}</p>
        <div className="overview-actions">
          <a className="try" href={PLAYGROUND_URL}>
            {c.try}
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M4 16 16 4M5 4h11v11" />
            </svg>
          </a>
          <a className="example" href="#how">
            {c.example}
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M10 2v15m-6-6 6 6 6-6" />
            </svg>
          </a>
        </div>
      </div>
      <Comparison copy={c} />
    </section>
  );
}

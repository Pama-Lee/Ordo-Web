// Ordo Studio's decision table (packages/vue/src/components/table/OrdoDecisionTable.vue)
// in trace mode, showing the `route` step of refund-routing against one input at a time.
import { ROUTE_DEFAULT, type RefundInput, type RouteRule, cellMatches, matchRoute, routeValues } from './refundRouting';
import { demoLabels } from './labels';
import './demo.css';

const INPUT_COLS = [
  { label: 'choice', type: 'string', path: '$.jev.intent.choice' },
  { label: 'confidence', type: 'number', path: '$.jev.intent.confidence' },
  { label: 'amount', type: 'decimal', path: '$.order.amount' },
  { label: 'days_since_delivery', type: 'number', path: '$.order.days_since_delivery' },
  { label: 'refunds_90d', type: 'number', path: '$.customer.refunds_90d' },
];
const OUTPUT_COLS = ['decision', 'reason'];

type Cell = { type: 'any' } | { type: 'exact'; value: string } | { type: 'range'; text: string };

/** The rule pack's cells as Studio's cell model shows them (cellValueToString). */
function toCell(s: string): Cell {
  if (s === '-') return { type: 'any' };
  const m = /^(>=|<=|>|<)\s*(.+)$/.exec(s);
  if (!m) return { type: 'exact', value: s };
  const [, op, v] = m;
  if (op === '>=') return { type: 'range', text: `[${v}, ∞)` };
  if (op === '>') return { type: 'range', text: `(${v}, ∞)` };
  if (op === '<=') return { type: 'range', text: `(-∞, ${v}]` };
  return { type: 'range', text: `(-∞, ${v})` };
}
const cellText = (c: Cell) => (c.type === 'any' ? '*' : c.type === 'exact' ? c.value : c.text);

/** Studio's formatTraceValue: strings as-is, everything else JSON. */
const fmt = (v: unknown) => (v === undefined ? '—' : typeof v === 'string' ? v : JSON.stringify(v));

function DragHandle() {
  return (
    <span className="ordo-decision-table__drag-handle">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="9" cy="6" r="1.5" />
        <circle cx="15" cy="6" r="1.5" />
        <circle cx="9" cy="12" r="1.5" />
        <circle cx="15" cy="12" r="1.5" />
        <circle cx="9" cy="18" r="1.5" />
        <circle cx="15" cy="18" r="1.5" />
      </svg>
    </span>
  );
}

interface Props {
  lang: string;
  input: RefundInput;
  rules: RouteRule[];
  title: string;
  reason: string;
}

export default function TableStudio({ lang, input, rules, title, reason }: Props) {
  const labels = demoLabels(lang);
  const rows = [...rules, { when: ['-', '-', '-', '-', '-'], then: ROUTE_DEFAULT }];
  const match = matchRoute(input, rules);
  const hit = match < 0 ? rows.length - 1 : match;
  const values = routeValues(input);
  const raw = [...values];
  raw[2] = input.order.amount;
  const out = rows[hit].then;

  return (
    <div className="ordo-studio ordo-decision-table has-trace" lang={lang}>
      <div className="ordo-table-toolbar">
        <strong>{title}</strong>
        <output>{match < 0 ? labels.default : `${labels.traceMatched} #${hit + 1}`} · {out[0]}<span className="block font-normal text-[#354963]">{reason}</span></output>
        <span>{labels.hitPolicy} · {labels.firstMatch}</span>
      </div>
      <div className="ordo-decision-table__scroll" tabIndex={0} role="region" aria-label={title}>
        <table className="ordo-decision-table__table">
          <thead>
            <tr className="ordo-decision-table__group-row">
              <th className="ordo-decision-table__group-spacer" />
              <th className="ordo-decision-table__group-th ordo-decision-table__group-th--trace">{labels.traceStatus}</th>
              <th colSpan={INPUT_COLS.length} className="ordo-decision-table__group-th ordo-decision-table__group-th--input">
                {labels.groupInput}
              </th>
              <th colSpan={OUTPUT_COLS.length} className="ordo-decision-table__group-th ordo-decision-table__group-th--output">
                {labels.groupOutput}
              </th>
            </tr>
            <tr>
              <th className="ordo-decision-table__th ordo-decision-table__th--handle">#</th>
              <th className="ordo-decision-table__th ordo-decision-table__th--trace">{labels.traceStatus}</th>
              {INPUT_COLS.map((col) => (
                <th key={col.path} className="ordo-decision-table__th ordo-decision-table__th--input">
                  <div className="ordo-decision-table__col-header">
                    <span className="ordo-decision-table__col-badge ordo-decision-table__col-badge--input">IN</span>
                    <span className="ordo-decision-table__col-label">{col.label}</span>
                    <span className="ordo-decision-table__col-type">{col.type}</span>
                  </div>
                  <div className="ordo-decision-table__col-path">{col.path}</div>
                </th>
              ))}
              {OUTPUT_COLS.map((name, i) => (
                <th
                  key={name}
                  className={`ordo-decision-table__th ordo-decision-table__th--output${i === 0 ? ' col-group-start--output' : ''}`}
                >
                  <div className="ordo-decision-table__col-header">
                    <span className="ordo-decision-table__col-badge ordo-decision-table__col-badge--output">OUT</span>
                    <span className="ordo-decision-table__col-label">{name}</span>
                    <span className="ordo-decision-table__col-type">string</span>
                  </div>
                  <div className="ordo-decision-table__col-path">{name}</div>
                </th>
              ))}
            </tr>
            <tr className="ordo-decision-table__trace-input-row">
              <th className="ordo-decision-table__th ordo-decision-table__th--handle">{labels.traceInputRow}</th>
              <th className="ordo-decision-table__th ordo-decision-table__th--trace">{labels.traceActual}</th>
              {raw.map((v, i) => (
                <th key={i} className="ordo-decision-table__th ordo-decision-table__th--input">
                  <div className="ordo-decision-table__trace-actual ordo-decision-table__trace-actual--neutral">
                    {fmt(v)}
                  </div>
                </th>
              ))}
              {out.map((v, i) => (
                <th
                  key={i}
                  className={`ordo-decision-table__th ordo-decision-table__th--output${i === 0 ? ' col-group-start--output' : ''}`}
                >
                  <div className="ordo-decision-table__trace-actual ordo-decision-table__trace-actual--neutral">
                    {fmt(v)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => {
              const isHit = ri === hit;
              const cells = r.when.map(toCell);
              const verdicts = r.when.map((s, i) => cellMatches(s, values[i]));
              const miss = verdicts.findIndex((v) => !v);
              const reason =
                miss < 0
                  ? labels.traceAllMatched
                  : cells[miss].type === 'exact'
                    ? `${fmt(raw[miss])} != ${cellText(cells[miss])}`
                    : `${fmt(raw[miss])} ∉ ${cellText(cells[miss])}`;
              return (
                <tr
                  key={ri}
                  className={`ordo-decision-table__row${isHit ? ' ordo-decision-table__row--trace-match' : ''}`}
                >
                  <td className="ordo-decision-table__td ordo-decision-table__td--handle">
                    <DragHandle />
                    <span className="ordo-decision-table__priority">{ri === rules.length ? labels.default : ri + 1}</span>
                  </td>
                  <td className="ordo-decision-table__td ordo-decision-table__td--trace">
                    <div className={ri <= hit ? '' : 'otable-pending'}>
                      <div
                        className={`ordo-decision-table__trace-status ordo-decision-table__trace-status--${isHit ? 'matched' : 'unmatched'}`}
                      >
                        {isHit ? labels.traceMatched : labels.traceNotMatched}
                      </div>
                      <div className="ordo-decision-table__trace-reason">{reason}</div>
                    </div>
                  </td>
                  {cells.map((cell, i) => {
                    const v = ri <= hit
                      ? verdicts[i]
                        ? ' ordo-decision-table__trace-actual--match'
                        : ' ordo-decision-table__trace-actual--mismatch'
                      : '';
                    return (
                      <td key={i} className={`ordo-decision-table__td ordo-decision-table__td--input${v}`}>
                        <div className={`ordo-decision-table__cell-display cell-type--${cell.type}`}>
                          <div className="ordo-decision-table__cell-stack">
                            <span>{cellText(cell)}</span>
                            <span className="ordo-decision-table__cell-actual">
                              {labels.traceActual}: {fmt(raw[i])}
                            </span>
                          </div>
                        </div>
                      </td>
                    );
                  })}
                  {r.then.map((v, i) => (
                    <td
                      key={i}
                      className={`ordo-decision-table__td ordo-decision-table__td--output${i === 0 ? ' col-group-start--output' : ''}`}
                    >
                      <div className="ordo-decision-table__cell-display cell-type--exact">{v}</div>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

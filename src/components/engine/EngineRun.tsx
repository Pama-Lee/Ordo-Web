import HeroStudio from '../demo/HeroStudio';
import { useMemo, useState, useEffect, useRef } from 'react';
import { SAMPLES, routeRules, ROUTE_DEFAULT, runRefundRouting } from '../demo/refundRouting';
import type { RefundResult, Sample } from '../demo/refundRouting';
import type { EngineCopy } from '../../i18n/engine';

type RunCopy = EngineCopy['run'];

// Step names as written in refund-routing.json.
const STEP_NAMES: Record<string, string> = {
  escalation: 'Chargeback or legal threat',
  intent: 'Is it a refund request',
  priority: 'Priority',
  route: 'Route by confidence and order',
  dispatch: 'Dispatch',
  auto_refund: 'Auto refund',
  llm_draft: 'LLM draft',
  human_review: 'Human review',
  escalate: 'Escalate',
  other_team: 'Other team',
};

interface Line {
  id: string;
  name: string;
  /** A value the step set, e.g. $decision = "AUTO_REFUND". */
  set?: string;
  terminal: boolean;
}

function linesFor(result: RefundResult): Line[] {
  return result.path.map((s, i) => {
    const terminal = i === result.path.length - 1;
    let set: string | undefined;
    if (s.id === 'priority') set = `$priority = "${(s.taken ?? -1) >= 0 ? 'high' : 'normal'}"`;
    if (s.id === 'route') {
      const row = s.taken ?? -1;
      set = `$decision = "${(row >= 0 ? routeRules()[row].then : ROUTE_DEFAULT)[0]}"`;
    }
    return { id: s.id, name: STEP_NAMES[s.id], set, terminal };
  });
}

/** Keys sorted, as `ordo trace` prints them. */
function sortedJson(o: Record<string, string | number>) {
  return JSON.stringify(Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b))));
}

export default function EngineRun({ copy, lang }: { copy: RunCopy; lang: string }) {
  const frame = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const fit = new ResizeObserver(() => {
      const width = parseFloat(getComputedStyle(el).getPropertyValue('--dw'));
      el.style.setProperty('--s', String(el.clientWidth / width));
    });
    fit.observe(el);
    return () => fit.disconnect();
  }, []);

  const runs = useMemo(
    () =>
      SAMPLES.map((s: Sample) => {
        const result = runRefundRouting(s.input);
        return { sample: s, result, lines: linesFor(result) };
      }),
    [],
  );
  const [idx, setIndex] = useState(0);
  const run = runs[idx];
  const { input } = run.sample;

  const facts: [string, string][] = [
    ['jev.intent', `${input.jev.intent.choice} (${input.jev.intent.confidence})`],
    ['jev.chargeback.noul', String(input.jev.chargeback.noul)],
    ['order.amount', input.order.amount],
    ['order.days_since_delivery', String(input.order.days_since_delivery)],
    ['customer.refunds_90d', String(input.customer.refunds_90d)],
  ];

  return (
    <>
      <div className="erun">
        <div className="erun-tabs" role="group">
          {runs.map((r, i) => (
            <button
              key={r.sample.key}
              aria-pressed={i === idx}
              className={`erun-tab${i === idx ? ' is-on' : ''}`}
              data-track="demo_interact"
              data-track-demo="engine_run"
              data-track-sample={r.sample.key}
              onClick={() => setIndex(i)}
            >
              {copy.samples[r.sample.key]}
            </button>
          ))}
        </div>

        <div className="erun-grid">
          <div className="erun-col">
            <div className="erun-label">{copy.said}</div>
            <p className="erun-quote">“{run.sample.message}”</p>
            <dl className="erun-facts">
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="erun-col">
            <div className="erun-label">{copy.steps}</div>
            <ol className="erun-steps">
              {run.lines.map((l) => (
                <li key={`${run.sample.key}-${l.id}`} className={`erun-step${l.terminal ? ' is-end' : ''}`}>
                  <div className="erun-step-head">
                    <span className="erun-id">{l.id}</span>
                    <span className="erun-name">{l.name}</span>
                    {l.set && <span className="erun-verdict ok">{l.set}</span>}
                  </div>
                </li>
              ))}
            </ol>

            <div className="erun-result" aria-live="polite">
              <div className="erun-label">{copy.result}</div>
              <div className="erun-code">{run.result.code}</div>
              <div className="erun-msg">{run.result.message}</div>
              <pre className="erun-out">{sortedJson(run.result.output)}</pre>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-4 text-sm text-[#51617a] leading-relaxed text-center max-w-3xl mx-auto">{copy.caption}</p>
      <details className="mt-6">
        <summary className="cursor-pointer font-semibold text-center mb-4">{copy.flow}</summary>
        <figure className="od-scale" ref={frame}>
          <div className="od-scale-inner">
            <HeroStudio key={run.sample.key} lang={lang} sample={run.sample} result={run.result} />
          </div>
        </figure>
      </details>
    </>
  );
}

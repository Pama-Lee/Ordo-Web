import FlowCanvas from './FlowCanvas';
import { LR, nodeCenter } from './flowModel';
import { type Sample, type RefundResult, type StepId } from './refundRouting';
import { demoLabels } from './labels';
import { useLoopClock } from './useLoopClock';
import './demo.css';

// ── timeline (ms, per case) ─────────────────────────────────────────────────
const FILL_AT = 150;
const LINE_MS = 45;
const RUN_AT = 1250;
const STEP_AT = 1450;
const STEP_MS = 560;
const RESULT_GAP = 300;
const HOLD = 2400;

// Canvas viewports (CSS px inside the scaled block) and zoom levels.
const WIDE = { w: 808, h: 680, zoom: 0.8 };
const NARROW = { w: 380, h: 330, zoom: 0.6 };

/** Keep the current step (and the one before it) in view, like panning the canvas by hand. */
function camera(vp: { w: number; h: number; zoom: number }, focus: StepId[]) {
  const pts = focus.map((id) => nodeCenter(LR, id));
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
  const gw = LR.width * vp.zoom;
  const x = Math.min(0, Math.max(vp.w - gw, vp.w / 2 - cx * vp.zoom));
  const gh = LR.height * vp.zoom;
  const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  const y = gh <= vp.h ? (vp.h - gh) / 2 : Math.min(0, Math.max(vp.h - gh, vp.h / 2 - cy * vp.zoom));
  return { x, y, zoom: vp.zoom };
}

export default function HeroStudio({ lang, sample, result }: { lang: string; sample: Sample; result: RefundResult }) {
  const labels = demoLabels(lang);
  const resultAt = STEP_AT + (result.path.length - 1) * STEP_MS + RESULT_GAP;
  const { t: lt, ref } = useLoopClock(resultAt + HOLD, { startT: resultAt + 1, restartOnView: true });
  const pretty = JSON.stringify(sample.input, null, 2).split('\n');
  const compact = JSON.stringify(sample.input);
  const linesShown = Math.max(0, Math.min(pretty.length, Math.floor((lt - FILL_AT) / LINE_MS) + 1));
  const charsShown = Math.round((linesShown / pretty.length) * compact.length);
  const stepsLit = lt < STEP_AT ? 0 : Math.min(result.path.length, Math.floor((lt - STEP_AT) / STEP_MS) + 1);
  const lit = result.path.slice(0, stepsLit);
  const tracing = lt >= RUN_AT;
  const showResult = lt >= resultAt;

  const focus: StepId[] = lit.length ? lit.slice(-2).map((s) => s.id) : ['escalation'];
  const outputJson = JSON.stringify(result.output, Object.keys(result.output).sort());

  const canvas = (vp: typeof WIDE) => (
    <FlowCanvas
      layout={LR}
      lit={lit}
      durationsUs={sample.durationsUs}
      resultCode={result.code}
      tracing={tracing}
      labels={labels}
      view={camera(vp, focus)}
      width={vp.w}
      height={vp.h}
    />
  );

  return (
    <div ref={ref} className="ordo-studio ohero" lang={lang}>
      <div className="ohero-canvas ohero-wide">{canvas(WIDE)}</div>
      <div className="ohero-canvas ohero-narrow">{canvas(NARROW)}</div>

      <div className="section-card ohero-card">
        <div className="ohero-card-head">
          <span className="section-card__title">{labels.flowReplay}</span>
          <span className="summary-chip">{labels.samples[sample.key]}</span>
        </div>
        <div className="snapshot-block">
          <div className="snapshot-block__label">{labels.inputSnapshot}</div>
          <pre className="ohero-wide">
            {pretty.map((l, i) => (
              <span key={i} className={`ohero-line${i < linesShown ? ' is-shown' : ''}`}>
                {l}
                {'\n'}
              </span>
            ))}
          </pre>
          <pre className="ohero-narrow ohero-compact">
            <span>{compact.slice(0, charsShown)}</span>
            <span className="ohero-ghost">{compact.slice(charsShown)}</span>
          </pre>
        </div>
        <div className={`trace-summary ohero-result${showResult ? ' is-shown' : ''}`}>
          <div className="trace-summary__item">
            <span>{labels.code}</span>
            <strong>{result.code}</strong>
          </div>
          <div className="trace-summary__item">
            <span>{labels.output}</span>
            <pre>{outputJson}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}

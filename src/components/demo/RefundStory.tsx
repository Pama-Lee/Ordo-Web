import { useEffect, useState } from 'react';
import { docsUrl, PACKS_URL, sitePrefix, useHome } from '../../i18n/home';
import { routeRules, runRefundRouting, TABLE_CASES, type RefundInput, type RefundResult } from './refundRouting';
import { demoLabels, type Lang } from './labels';
import Overview from './Overview';
import TableStudio from './TableStudio';
import './story.css';

const original = 100;
const amounts = ['99.99', '100.00', '129.00', '150.00', '200.00', '200.01'];
const blender = TABLE_CASES.find(c => c.key === 'blender')!.input;
const late = TABLE_CASES.find(c => c.key === 'window')!.input;
const money = (amount: string | number) => '¥' + String(amount).replace(/\.00$/, '');

function Decision({ auto, label }: { auto: boolean; label: string }) {
  return <strong className={auto ? 'automatic' : 'manual'}>
    <svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden="true">
      {auto ? <><circle cx="12" cy="12" r="10"/><path d="m7 12 3.5 3.5L17 9"/></> :
        <><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/></>}
    </svg>
    {label}
  </strong>;
}

export default function RefundStory({ lang }: { lang: Lang }) {
  const c = useHome(lang).story;
  const [limit, setLimit] = useState(original);
  const [amount, setAmount] = useState(blender.order.amount);
  const [sample, setSample] = useState('blender');
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const labels = demoLabels(lang);
  const first = { ...blender, order: { ...blender.order, amount } };
  const rules = routeRules(limit);
  const selected = sample === 'blender' ? first : TABLE_CASES.find(tc => tc.key === sample)!.input;

  function explain(price: string, result: RefundResult) {
    switch (result.output.reason) {
      case 'outside_window': return money(price) + ' · ' + c.expired;
      case 'repeat_refunds': return labels.tableCases.repeat;
      case 'medium_confidence': return labels.tableCases.medium;
      case 'low_confidence': return labels.tableCases.low;
      default: return money(price) + ' ' + (Number(price) === limit ? c.equal :
        (result.code === 'AUTO_REFUND' ? c.within : c.above) + ' ' + money(limit));
    }
  }

  function ticketRow(input: RefundInput, editable: boolean) {
    const before = runRefundRouting(input, routeRules(original));
    const after = runRefundRouting(input, rules);
    const price = input.order.amount;
    const reason = editable ? explain(price, after) : c.expired;
    const decision = (code: string) => <Decision auto={code === 'AUTO_REFUND'} label={code === 'AUTO_REFUND' ? c.auto : c.review} />;
    return <div className="ticket-row">
      <div className="order-line">
        {editable ?
          <select aria-label={c.order} value={price} disabled={!ready} onChange={e => {
            setAmount(e.target.value);
            setSample('blender');
          }}>
            {amounts.map(v => <option key={v} value={v}>{money(v)}</option>)}
          </select> : <b>{money(price)}</b>}
        <span>{editable ? c.yesterday : c.late}</span>
      </div>
      <div className="verdict">
        {decision(before.code)}
        <svg width="36" height="16" viewBox="0 0 36 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <path d="M1 8h32m-6-6 6 6-6 6"/>
        </svg>
        {decision(after.code)}
      </div>
      <p>{reason}</p>
    </div>;
  }

  return <>
    <Overview lang={lang} />
    <section id="how" className="story" aria-labelledby="refund-question">
      <div className="story-wrap">
        <div className="story-copy">
          <h2 id="refund-question">{c.title}<br/>{c.question}</h2>
          <div className="policy ph-no-capture ph-mask">
            <div className="policy-line">
              <label htmlFor="limit">{c.role} · {c.limit}</label>
              <b>{money(limit)}</b>
            </div>
            <input id="limit" type="range" min={original} max="200" step="1" disabled={!ready} value={limit}
              aria-valuetext={money(limit)} onChange={e => setLimit(e.target.valueAsNumber)}
              style={{ backgroundSize: (limit - original) + '% 5px, 100% 5px' }}/>
            <div className="ticks" aria-hidden="true"><span>¥100</span><span>¥150</span><span>¥200</span></div>
            <div className="actions">
              <button className="raise" disabled={!ready} data-track="demo_interact" data-track-demo="refund_limit"
                onClick={() => setLimit(limit === 200 ? original : 200)}>
                {limit === 200 ? c.lowerLimit : c.raiseLimit}
              </button>
              <button className="reset" disabled={!ready} onClick={() => {
                setLimit(original);
                setAmount(blender.order.amount);
                setSample('blender');
              }}>
                <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <path d="M3 3v5h5M3 8a7.3 7.3 0 1 1 .3 5"/>
                </svg>{c.reset}
              </button>
            </div>
            {!ready && <p className="static-note">{c.unavailable}</p>}
          </div>
        </div>
        <section id="impact" className="ticket ph-no-capture ph-mask">
          <img src="/images/support.svg" width="168" height="110" alt=""/>
          <div className="paper">
            <div className="ticket-head"><h3>{c.preview}</h3><span>{c.sample}</span></div>
            <div aria-live="polite" aria-atomic="true">
              <div className="comparison"><span>{c.before} ¥100</span><span>{c.after} {money(limit)}</span></div>
              {ticketRow(first, true)}
              {ticketRow(late, false)}
            </div>
            <a href="#studio" onClick={() => setSample('blender')}>{c.link} ↓</a>
          </div>
        </section>
      </div>
    </section>

    <section id="studio" className="rules">
      <div className="studio-head">
        <div><h2>{c.studio}</h2><p>{c.desc}</p></div>
        <a href={docsUrl(lang, '/platform/studio')}>{c.docs} ↗</a>
      </div>
      <div className="ph-no-capture ph-mask">
        <div className="test-cases">
          {TABLE_CASES.map(tc => <button key={tc.key} disabled={!ready} aria-pressed={sample === tc.key}
            onClick={() => setSample(tc.key)}>
            {tc.key === 'blender' ? money(amount) + ' · ' + c.yesterday : labels.tableCases[tc.key]}
          </button>)}
        </div>
        <TableStudio lang={lang} input={selected} rules={rules}
          reason={explain(selected.order.amount, runRefundRouting(selected, rules))}
          title={c.view + ' · ' + c.limit + ' ' + money(limit)}/>
      </div>
      <div className="sources">
        <a href={PACKS_URL + '/jev-routing'}>{c.pack} ↗</a>
        <a href={sitePrefix(lang) + '/engine'}>{c.more}</a>
      </div>
    </section>
  </>;
}

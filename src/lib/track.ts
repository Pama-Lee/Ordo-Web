/**
 * Named analytics events, on top of PostHog's automatic page views and clicks.
 *
 * PostHog is loaded in Layout.astro, which also puts `site: 'web'` on every
 * event. On localhost PostHog is not loaded and events go to the console.
 *
 *   outbound_click  a link that leaves this site
 *                   { dest, dest_topic, href, label, area }
 *   section_view    a page section stayed mid-screen for a second, once per
 *                   page load  { section }
 *   copy            text copied, by selection or a .copy-btn
 *                   { method, area, chars, text }
 *   <data-track>    a click on any element with data-track="<event>"; its
 *                   data-track-* attributes become properties, so
 *                   data-track="lang_switch" data-track-to="en" sends
 *                   lang_switch { to: 'en', area }
 *
 * `area` is where on the page it happened: a data-area value, a section id,
 * or `nav` / `footer`. `dest_topic` is which part of the product a link is about,
 * so interest in each can be compared.
 */

type Props = Record<string, string | number | undefined>;

interface PostHogLike {
  capture(event: string, props?: Props): void;
}

const isLocal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

function capture(event: string, props: Props = {}): void {
  const posthog = (window as unknown as { posthog?: PostHogLike }).posthog;
  if (posthog?.capture) posthog.capture(event, props);
  else if (isLocal) console.debug('[track]', event, props);
}

/** The site a link leads to. */
export function destOf(url: URL): string {
  const host = url.hostname;
  if (host === 'docs.ordoengine.com') return 'docs';
  if (host === 'github.com') return 'github';
  if (host === 'discord.gg' || host === 'discord.com') return 'discord';
  if (host === 'ordo-engine.github.io') return 'playground';
  if (host.endsWith('npmjs.com')) return 'npm';
  return 'other';
}

// First match wins. Keep in step with the list in the docs site
// (ordo-editor/apps/docs/.vitepress/track.client.js in the Ordo repo).
const TOPICS: [RegExp, string][] = [
  [/decision-gateway|jev-routing/, 'gateway'],
  [/\/guard\b/, 'guard'],
  [/quick-start/, 'quick_start'],
  [/rule-packs/, 'rule_packs'],
  [/\/platform\/(cli|mcp)\b/, 'cli'],
  [/\/platform\//, 'studio'],
  [/crates\/ordo-core|\/(guide|api|reference)\//, 'engine'],
];

/** The part of the product a link is about, if its path says. */
export function topicOf(url: URL): string | undefined {
  return TOPICS.find(([pattern]) => pattern.test(url.pathname))?.[1];
}

function areaOf(el: Element): string {
  const box = el.closest<HTMLElement>('[data-area], nav, footer, section[id]');
  if (!box) return 'page';
  return box.dataset.area || box.id || box.tagName.toLowerCase();
}

function labelOf(el: Element): string {
  const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  return (text || el.getAttribute('aria-label') || '').slice(0, 60);
}

function onClick(event: MouseEvent): void {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;

  const tagged = target.closest<HTMLElement>('[data-track]');
  if (tagged?.dataset.track) {
    const props: Props = { area: areaOf(tagged) };
    for (const [key, value] of Object.entries(tagged.dataset)) {
      // data-track-to="en" arrives as dataset.trackTo
      if (key.length > 5 && key.startsWith('track')) {
        props[key[5].toLowerCase() + key.slice(6)] = value;
      }
    }
    capture(tagged.dataset.track, props);
  }

  const copyBtn = target.closest<HTMLElement>('.copy-btn');
  const code = copyBtn?.dataset.code;
  if (copyBtn && code) {
    capture('copy', { method: 'button', area: areaOf(copyBtn), chars: code.length, text: code.slice(0, 80) });
  }

  const link = target.closest<HTMLAnchorElement>('a[href]');
  if (!link) return;
  let url: URL;
  try {
    url = new URL(link.href);
  } catch {
    return;
  }
  if (!/^https?:$/.test(url.protocol) || url.host === location.host) return;
  capture('outbound_click', {
    dest: destOf(url),
    dest_topic: topicOf(url),
    href: url.origin + url.pathname,
    label: labelOf(link),
    area: areaOf(link),
  });
}

function onCopy(): void {
  const selection = document.getSelection();
  const text = selection?.toString().trim() ?? '';
  if (!text) return;
  const node = selection?.anchorNode ?? null;
  const el = node instanceof Element ? node : (node?.parentElement ?? null);
  // A selection crossing the demo may contain a visitor's local choices.
  for (const demo of document.querySelectorAll('.ph-no-capture')) {
    if (selection?.containsNode(demo, true)) return;
  }
  capture('copy', { method: 'selection', area: el ? areaOf(el) : 'page', chars: text.length, text: text.slice(0, 80) });
}

/** How long a section must stay on screen to count as viewed. */
const SECTION_DWELL_MS = 1000;

function watchSections(): void {
  if (!('IntersectionObserver' in window)) return;
  const pending = new Map<Element, number>();
  // A section counts as viewed once it has stayed in the middle half of the
  // screen for a second. The band, not a visibility ratio, because a ratio
  // never fires for a section taller than the screen. The wait leaves out
  // sections that are scrolled past, and ones that sit mid-screen only until
  // the content above them finishes loading and pushes them down.
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (!entry.isIntersecting) {
          window.clearTimeout(pending.get(el));
          pending.delete(el);
          continue;
        }
        if (pending.has(el)) continue;
        pending.set(el, window.setTimeout(() => {
          pending.delete(el);
          observer.unobserve(el);
          const section = el.dataset.area || el.id;
          if (section) capture('section_view', { section });
        }, SECTION_DWELL_MS));
      }
    },
    { rootMargin: '-25% 0px -25% 0px' },
  );
  document
    .querySelectorAll<HTMLElement>('main section[id], main section[data-area]')
    .forEach((el) => observer.observe(el));
}

document.addEventListener('click', onClick, true);
// Middle click opens a link in a new tab and does not fire `click`.
document.addEventListener('auxclick', (event) => {
  if (event.button === 1) onClick(event);
}, true);
document.addEventListener('copy', onCopy);
watchSections();

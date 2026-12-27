// Build-time helpers for pulling live data from the Ordo GitHub repo, so the
// marketing site stays in sync with releases without manual edits. These run in
// Astro frontmatter only. API failures must not break the build.

const REPO = 'Ordo-Engine/Ordo';

/** Latest published release version, without the leading `v` (e.g. `0.5.2`). */
export async function getLatestVersion(fallback = '0.5.2'): Promise<string> {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (res.ok) {
      const tag = (await res.json())?.tag_name as string | undefined;
      const cleaned = tag?.replace(/^v/, '').trim();
      if (cleaned) return cleaned;
    }
  } catch {
    // fall through to fallback
  }
  return fallback;
}

// Share one request across all locales and pages. Omit the count on failure.
let stars: Promise<number | undefined> | undefined;
export function getStars() {
  return stars ??= fetch(`https://api.github.com/repos/${REPO}`, {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(3000),
  })
    .then(async res => res.ok ? (await res.json()).stargazers_count : undefined)
    .catch(() => undefined);
}

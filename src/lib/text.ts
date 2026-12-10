const TAG = /#([A-Za-z0-9_]{2,30})/g;

export function extractTags(body: string): string[] {
  return [...body.matchAll(TAG)].map((m) => m[1].toLowerCase());
}

export function topTags(bodies: string[], n: number): [string, number][] {
  const c = new Map<string, number>();
  bodies.forEach((b) => new Set(extractTags(b)).forEach((t) => c.set(t, (c.get(t) ?? 0) + 1)));
  return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
}

// Splits a post body into plain text and hashtag chunks.
export function splitBody(body: string): { text: string; tag?: string }[] {
  const out: { text: string; tag?: string }[] = [];
  let last = 0;
  for (const m of body.matchAll(TAG)) {
    const i = m.index ?? 0;
    if (i > last) out.push({ text: body.slice(last, i) });
    out.push({ text: m[0], tag: m[1] });
    last = i + m[0].length;
  }
  if (last < body.length) out.push({ text: body.slice(last) });
  return out;
}

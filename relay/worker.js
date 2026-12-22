// Page helper for the planner's wishlist. It runs on the user's own Cloudflare account, fetches one public page or picture when asked, and hands it back.
// It keeps nothing and logs nothing. Only the planner's own address may use it from a browser.
const PLANNER = 'https://marzwiem-cell.github.io', MAX = { page: 4e6, image: 12e6 };
const say = (status, error, origin = PLANNER) => new Response(JSON.stringify(error ? { error } : { helper: 'planner', v: 1 }), { status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': origin, vary: 'Origin' } });
// Public web addresses only: no numbers, no local names, no unusual ports.
export function allowed(s) { let u; try { u = new URL(s); } catch { return null; } const h = u.hostname; return /^https?:$/.test(u.protocol) && !u.port && !u.username && !u.password && /^[a-z0-9.-]+\.[a-z][a-z0-9-]+$/i.test(h) && !/\.(local|internal|localhost|lan|home|arpa)$/i.test(h) ? u : null; }
export default {
  async fetch(req) {
    if (req.method !== 'GET') return say(405, 'method'); if (req.headers.get('origin') !== PLANNER) return say(403, 'origin');
    const s = new URL(req.url).searchParams.get('u'); if (!s) return say(200); let u = allowed(s); if (!u) return say(400, 'address');
    try {
      let r; for (let i = 0; ; i++) {   // each redirect is checked like the first address
        r = await fetch(u.href, { redirect: 'manual', signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; PlannerWishlist/1.0)', accept: 'text/html,application/xhtml+xml,image/*;q=0.9,*/*;q=0.5', 'accept-language': 'fr,en;q=0.8' } });
        const to = r.status >= 300 && r.status < 400 && r.headers.get('location'); if (!to) break; r.body?.cancel(); u = allowed(new URL(to, u).href); if (!u || i > 5) return say(502, 'redirect');
      }
      if (!r.ok) { r.body?.cancel(); return say(502, 'refused'); }
      const type = r.headers.get('content-type') || '', kind = /^image\/(?!svg)/i.test(type) ? 'image' : /html/i.test(type) ? 'page' : ''; if (!kind) { r.body?.cancel(); return say(415, 'type'); }
      let n = 0; const cap = new TransformStream({ transform(c, t) { n += c.byteLength; if (n > MAX[kind]) t.error(new Error('size')); else t.enqueue(c); } });
      // Sent as plain text, so a shop's page can never run as a page of this address.
      return new Response(r.body.pipeThrough(cap), { headers: { 'content-type': kind === 'page' ? 'text/plain' : type, 'x-page-type': type.slice(0, 100), 'x-page-url': u.href, 'access-control-allow-origin': PLANNER, 'access-control-expose-headers': 'x-page-type,x-page-url', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store', vary: 'Origin' } });
    } catch { return say(502, 'unreachable'); }
  },
};

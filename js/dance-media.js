// One way to play three kinds of music: YouTube's own player, a sound file kept on the phone, and the studio's tunes.
import { Clock } from './dance-beat.js';
import { loop, TUNES } from './dance-music.js';
const YT = 'https://www.youtube.com';
// The player is spoken to by messages only, so no script from YouTube ever runs inside the planner, next to private data.
export function youtube(box, vid, tell) {
  const f = document.createElement('iframe'), clock = new Clock(); let dur = 0, state = -1, ready = false, last = -1, want = false, dead = false;
  f.title = 'YouTube player'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.src = `${YT}/embed/${vid}?enablejsapi=1&playsinline=1&rel=0&origin=${encodeURIComponent(location.origin)}`;
  const send = o => f.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...o }), YT), cmd = (func, args = []) => send({ event: 'command', func, args });
  const hello = setInterval(() => { if (!ready) send({ event: 'listening' }); }, 250), late = setTimeout(() => { if (!ready) tell('error', navigator.onLine ? 'late' : 'offline'); }, 15000);
  const hear = e => {
    if (e.origin !== YT || e.source !== f.contentWindow) return; let m; try { m = JSON.parse(e.data); } catch { return; }
    if (!ready && (m.event === 'onReady' || m.event === 'initialDelivery')) { ready = true; clearTimeout(late); tell('ready'); if (want) cmd('playVideo'); }
    if (m.event === 'onError') { tell('error', +m.info || 0); return; }
    const i = m.info; if (!i || typeof i !== 'object') return;
    if (i.duration) dur = i.duration; if (i.videoData?.title) tell('title', String(i.videoData.title));
    if (typeof i.playerState === 'number' && i.playerState !== state) { state = i.playerState; if (state === 1) { clock.play(); tell('playing'); } else { clock.stop(); tell(state === 0 ? 'ended' : state === 3 ? 'wait' : 'paused'); } }
    if (typeof i.currentTime === 'number' && i.currentTime !== last) { last = i.currentTime; if (state === 1) clock.feed(last); else clock.at = last; }
  };
  addEventListener('message', hear); box.append(f);
  return { play: () => { want = true; if (ready) cmd('playVideo'); }, pause: () => { want = false; cmd('pauseVideo'); }, again: () => { cmd('seekTo', [0, true]); cmd('playVideo'); }, now: ms => clock.now(ms), dur: () => dur, playing: () => state === 1, close: () => { if (dead) return; dead = true; removeEventListener('message', hear); clearInterval(hello); clearTimeout(late); f.remove(); } };
}
export function file(blob, tell) {
  const a = new Audio(), u = URL.createObjectURL(blob), clock = new Clock(); a.src = u; a.preload = 'auto'; let dead = false;
  a.onloadedmetadata = () => tell('ready'); a.onplaying = () => { clock.play(); clock.feed(a.currentTime); tell('playing'); }; a.onpause = () => { clock.stop(); if (!a.ended && !dead) tell('paused'); }; a.onwaiting = () => { clock.stop(); tell('wait'); }; a.onended = () => { clock.stop(); tell('ended'); }; a.onerror = () => { if (!dead) tell('error', 'file'); };
  return { play: () => a.play().catch(() => tell('paused')), pause: () => a.pause(), again: () => { a.currentTime = 0; clock.reset(); a.play().catch(() => tell('paused')); }, now: ms => { if (clock.on) clock.feed(a.currentTime); return clock.now(ms); }, dur: () => isFinite(a.duration) ? a.duration : 0, playing: () => !a.paused && !a.ended, close: () => { dead = true; a.pause(); a.removeAttribute('src'); a.load(); URL.revokeObjectURL(u); } };
}
export function tune(id, tell, vol = 1) {
  const T = TUNES[id], one = T.bars * 240 / T.bpm, times = Math.ceil(170 / one), total = one * times, ctx = new (window.AudioContext || window.webkitAudioContext)(), out = ctx.createGain(); out.gain.value = vol; out.connect(ctx.destination); let src, at = 0, going = false, dead = false, timer, buf;
  const pos = () => Math.max(0, ctx.currentTime - at - (ctx.outputLatency || ctx.baseLatency || 0));
  const begin = () => { src?.stop(); src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(out); at = ctx.currentTime + .15; src.start(at); };
  const watch = () => { clearInterval(timer); timer = setInterval(() => { if (going && ctx.currentTime - at >= total) { going = false; clearInterval(timer); src.stop(); src = null; tell('ended'); } }, 200); };
  loop(id).then(b => { if (dead) return; buf = b; tell('ready'); }).catch(() => tell('error', 'tune'));
  const go = async fresh => { if (!buf) return; await ctx.resume(); if (dead) return; if (fresh || !src) begin(); going = true; watch(); tell('playing'); };
  return { play: () => go(false), pause: () => { going = false; clearInterval(timer); ctx.suspend(); tell('paused'); }, again: () => go(true), now: (ms = performance.now()) => src ? pos() + (going ? (ms - performance.now()) / 1000 : 0) : 0, dur: () => total, playing: () => going, close: () => { dead = true; going = false; clearInterval(timer); ctx.close(); } };
}

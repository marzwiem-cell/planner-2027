// Camille, the resident mentor, in 3D: she dances the steps of dance-moves.js and shows the exercises of camille-class.js. Body: Microsoft Rocketbox avatar library, MIT licence, dressed for this studio. Drawn with three.js.
import { room } from './camille-room.js';
import * as M from './dance-moves.js';
let T, model;
export const load = () => model ??= (async () => { T = await import('../vendor/coach/atelier3d.js'); return new T.GLTFLoader().loadAsync(new URL('../vendor/coach/camille2.glb', import.meta.url).href); })().catch(e => { model = null; throw e; });
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = t => t * t * (3 - 2 * t);
// A smooth path through the counts, so arms and weight flow instead of stopping on each beat.
const curve = (p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t, k = .42; return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * k * (p2 - p0) + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * k * (p3 - p1); };
// What the body does at one moment of a move, in her own directions: x to her right, z forward.
export function body(id, u) {
  const K = M.keys(id), n = K.length, i = Math.floor(u), t = u - i, k = j => K[(((i + j) % n) + n) % n], a = k(0), b = k(1), [p, q] = [k(-1), k(2)], e = smooth(clamp((t - .12) / .86, 0, 1)), w = clamp((t - .04) / .94, 0, 1), c = f => curve(f(p), f(a), f(b), f(q), w);
  const foot = s => { const A = a[s], B = b[s], go = b.foot === s, up = Math.sin(Math.PI * e), o = [0, 1, 2].map(j => mix(A.p[j], B.p[j], e)), air = mix(A.air ? 1 : 0, B.air ? 1 : 0, e); if (go) o[1] += up * (A.air || B.air ? .03 : Math.max(b.h, .035) + (A.p[1] !== B.p[1] ? .07 : 0)); return { p: o, air, up: go ? up * (1 - air) : 0, heel: mix(A.k ? 1 : 0, B.k ? 1 : 0, e), w: mix(a.w === s ? 1 : 0, b.w === s ? 1 : 0, e), back: air * clamp((mix(a.z, b.z, e) - o[2]) * 5, 0, 1) }; };
  const hand = s => [0, 1, 2].map(j => c(x => x.hands[s][j]));
  return { R: foot('R'), L: foot('L'), x: c(k => k.x), z: c(k => k.z), hip: c(k => k.hip), hR: hand(0), hL: hand(1), beat: Math.cos(2 * Math.PI * t) * .5 + .5 };
}
// The same moment danced on the other foot: what a mirror shows.
const turnOver = b => { const f = p => [-p[0], p[1], p[2]]; return { ...b, R: { ...b.L, p: f(b.L.p) }, L: { ...b.R, p: f(b.R.p) }, x: -b.x, hip: -b.hip, hR: f(b.hL), hL: f(b.hR) }; };
export const between = (a, b, t) => typeof a === 'number' ? mix(a, b, t) : Array.isArray(a) ? a.map((x, i) => mix(x, b[i], t)) : Object.fromEntries(Object.keys(a).map(k => [k, between(a[k], b[k], t)]));
const state = (id, u, mirrored) => { const b = body(id, u); return mirrored ? turnOver(b) : b; };
// One moment of the dance, or a moment between two moves. mir: she faces you and dances it as your mirror.
export const moment = (a, b, w = 0) => b && w > 0 ? between(state(a.id, a.u, a.mir), state(b.id, b.u, b.mir), smooth(clamp(w, 0, 1))) : state(a.id, a.u, a.mir);
// Standing and listening, with a little breath.
export const waiting = t => { const s = Math.sin(t * 1.1), f = x => ({ p: [x, 0, 0], air: 0, up: 0, heel: 0, w: 1, back: 0 }); return { R: f(.1), L: f(-.1), x: 0, z: 0, hip: .02 * s, hR: [.24, -.46, .07 + .008 * s], hL: [-.24, -.46, .07 + .008 * s], beat: .5 + .3 * Math.sin(t * 1.9) }; };
// Where she looks during the 32 counts of a move. "mix" brings turns and sides; new moves are always shown from the front.
const ramp = (l, a, b) => smooth(clamp((l - a) / (b - a), 0, 1));
export function facing(view, k, l, board) {
  if (view === 'back') return { yaw: Math.PI, mir: false }; const r = { yaw: 0, mir: true }; if (view !== 'mix') return r;
  const i = (k - 2) % 8, kind = k === 1 || i === 6 ? 'turn' : i === 2 ? 'right' : i === 3 ? 'left' : i === 7 ? 'behind' : ''; if (!kind) return r;
  if (board) { if (kind === 'right' || kind === 'left') r.cam = (kind === 'right' ? -.6 : .6) * (ramp(l, 4, 12) - ramp(l, 22, 30)); return r; }
  if (kind === 'turn') { if (l >= 16 && l < 24) Object.assign(r, { id: 'march', name: 'March right round', yaw: 2 * Math.PI * ramp(l, 16.3, 23.4) }); else if (l >= 11 && l < 16) r.cue = 'Get ready to turn all the way round'; return r; }
  if (kind === 'behind') { const m = l >= 4 && l < 8 || l >= 24 && l < 28; r.yaw = Math.PI * (ramp(l, 4, 7.8) + ramp(l, 24, 27.8)); r.mir = l < 6 || l >= 26; if (m) Object.assign(r, { id: 'march', name: 'March' }); if (l < 7) r.cue = 'She turns her back, you stay as you are'; else if (l >= 22 && l < 28) r.cue = 'She comes round to face you'; return r; }
  const s = kind === 'right' ? 1 : -1; r.yaw = .95 * s * (ramp(l, 8, 10) - ramp(l, 24, 26)); if (l >= 4 && l < 10) r.cue = `Turn to the ${kind}`; else if (l >= 20 && l < 26) r.cue = 'Back to the front'; return r;
}

let hired; export const coach = () => hired ??= hire().catch(e => { hired = null; throw e; });
async function hire() {
  const g = await load(), canvas = document.createElement('canvas'); const { Vector3: V, Quaternion: Q, Matrix4 } = T;
  const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); r.outputColorSpace = T.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(27, 1, .1, 30), her = g.scene; scene.add(her);
  const sky = new T.HemisphereLight(0xfff6ea, 0xb9a48c, 2.1), sun = new T.DirectionalLight(0xfff1dc, 2.5), rim = new T.DirectionalLight(0xffe2b8, 1.3); sun.position.set(1.6, 3.4, 2.6); rim.position.set(-2, 2.4, -2.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.4, right: 1.4, top: 2, bottom: -1.2, near: .5, far: 8 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 5; scene.add(sky, sun, rim);
  // The room, a ring that answers the beat, and the board.
  const world = new T.Group(); scene.add(world); world.add(her); const place = room(T, scene, world);
  const flat = (geo, o) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, ...o })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; };
  const ring = flat(new T.RingGeometry(1, 1.022, 72), {}); ring.position.y = .004;
  const board = new T.Mesh(new T.BoxGeometry(1.08, .15, .36), new T.MeshStandardMaterial({ roughness: .85 })), top = new T.Mesh(new T.BoxGeometry(1.0, .006, .3), new T.MeshStandardMaterial({ roughness: 1 })); board.castShadow = board.receiveShadow = top.receiveShadow = true; const boards = new T.Group(); board.position.y = .072; top.position.y = .148; boards.add(board, top); world.add(boards);
  const B = {}; her.traverse(o => { if (o.isBone) B[o.name.replace(/^Bip01_?/, '').replace(/[ _]/g, '')] = o; if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; const m = o.material; if (m.transparent || m.alphaTest || /opacity/.test(m.name)) { m.transparent = true; m.depthWrite = false; m.alphaTest = .02; m.side = T.DoubleSide; o.castShadow = false; } } });
  her.updateWorldMatrix(true, true);
  // The resting body: where each joint is and how it is turned. Everything below is a turn away from this.
  const at = o => o.getWorldPosition(new V()), rest = {}; for (const k in B) rest[k] = { q: B[k].getWorldQuaternion(new Q()), p: at(B[k]) };
  const basis = (d, n) => { const y = d.clone().normalize(), z = n.clone().addScaledVector(y, -n.dot(y)).normalize(), x = new V().crossVectors(y, z); return new Q().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z)); };
  const limb = {}; for (const s of ['R', 'L']) { const p = k => rest[s + k].p, seg = (k, a, b, n) => { const d = p(b).clone().sub(p(a)); limb[s + k] = { len: d.length(), inv: basis(d, n).invert().multiply(rest[s + k].q) }; }, fwd = new V(0, 0, 1), el = p('Forearm').clone().sub(p('UpperArm')).cross(p('Hand').clone().sub(p('Forearm'))).normalize(), out = el.clone().cross(p('Hand').clone().sub(p('UpperArm'))).normalize().negate(); seg('Thigh', 'Thigh', 'Calf', fwd); seg('Calf', 'Calf', 'Foot', fwd); seg('UpperArm', 'UpperArm', 'Forearm', out); seg('Forearm', 'Forearm', 'Hand', out); limb[s + 'out'] = out; }
  const put = (b, q) => { const o = B[b]; o.quaternion.copy(o.parent.getWorldQuaternion(new Q()).invert().multiply(q)); o.updateWorldMatrix(false, true); }, X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1), rot = (...l) => l.reduce((q, [ax, an]) => q.multiply(new Q().setFromAxisAngle(ax, an)), new Q());
  const knee = (a, b, l1, l2, pole, keep, firm = .965) => { const d = b.clone().sub(a), full = l1 + l2, near = full * firm, far = d.length(), n = Math.max(.05, far < near ? far : near + (full - near) * (1 - Math.exp(-(far - near) / (full - near)))); d.normalize();   // never quite straight, so a knee or an elbow bends softly
    const c = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)), q = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); if (keep) { const o = keep.v ? keep.v.clone().applyQuaternion(keep.q) : q; q.lerp(o, keep.v ? .72 : 0); q.addScaledVector(d, -q.dot(d)).normalize(); keep.v = q.clone().applyQuaternion(keep.q.clone().invert()); } return { mid: a.clone().addScaledVector(d, c).addScaledVector(q, h), end: a.clone().addScaledVector(d, n), pole: q }; };
  const turnBone = (b, q) => put(b, q.clone().multiply(rest[b].q));
  // A little life in the face and the hands, set once.
  const face = (k, x, y, z) => { const o = B[k]; if (!o) return; const w = at(o).add(new V(x, y, z)); o.position.copy(o.parent.worldToLocal(w)); }; face('RMouthCorner', -.0030, .0080, -.002); face('LMouthCorner', .0030, .0080, -.002); face('RCheek', -.0015, .003, .001); face('LCheek', .0015, .003, .001);
  for (const s of ['R', 'L']) for (let f = 1; f < 5; f++) for (const [j, an] of [['', .22], ['1', .32], ['2', .25]]) { const o = B[`${s}Finger${f}${j}`]; if (o) o.rotateZ(-an); }
  const lids = ['REyeBlinkTop', 'LEyeBlinkTop'].map(k => [B[k], B[k].position.clone(), B[k].parent.worldToLocal(at(B[k]).add(new V(0, -.0105, .002))).clone()]);
  const pelvis0 = rest.Pelvis.p.clone(), hip0 = ['R', 'L'].map(s => rest[s + 'Thigh'].p.clone().sub(rest.Pelvis.p)), ankleH = rest.RFoot.p.y, chest0 = rest.Neck.p.clone();
  const elbow = [{}, {}];   // where each elbow pointed a moment ago, so that it swings instead of snapping
  // Her ponytail hangs from the head by five bones. It has weight, swings when she turns, and rests on her back.
  const TAIL = [1, 2, 3, 4, 5].map(i => 'Tail' + i), root = TAIL.map(k => rest[k].p.clone()); root.push(root[4].clone().add(root[4].clone().sub(root[3]))); const segs = root.slice(1).map((p, i) => p.distanceTo(root[i])), hair = { p: null, o: null, t: 0 };
  function sway(t) {
    const hq = B.Head.getWorldQuaternion(new Q()).multiply(rest.Head.q.clone().invert()), hp = at(B.Head), home = root.map(p => p.clone().sub(rest.Head.p).applyQuaternion(hq).add(hp)), dt = t - hair.t; hair.t = t; const fresh = !hair.p || dt < 0 || dt > .3 || home[1].distanceTo(hair.p[1]) > .16 + dt * 3; if (fresh) { hair.p = home.map(p => p.clone()); hair.o = home.map(p => p.clone()); }
    const n = fresh ? 90 : Math.max(1, Math.min(6, Math.round(dt * 90))), h = 1 / 90, balls = [[at(B.Neck), .078], [at(B.Spine2), .135], [at(B.Spine1), .125], [hp.clone().add(new V(0, .075, .012).applyQuaternion(hq)), .098]], from = hair.p[0].clone(), P = hair.p, O = hair.o;
    for (let k = 1; k <= n; k++) {
      P[0].lerpVectors(from, home[0], fresh ? 1 : k / n); P[1].copy(P[0]).add(home[1].clone().sub(home[0]));   // the first part keeps the shape the ribbon gives it
      for (let i = 2; i < 6; i++) { const v = P[i].clone().sub(O[i]).multiplyScalar(.955).clampLength(0, .035); O[i].copy(P[i]); P[i].add(v); P[i].y -= 6.5 * h * h; P[i].lerp(home[i], [0, 0, .05, .018, .006, .003][i]); }
      for (let j = 0; j < 3; j++) for (let i = 2; i < 6; i++) { const d = P[i].clone().sub(P[i - 1]); P[i].copy(P[i - 1]).addScaledVector(d, segs[i - 1] / (d.length() || 1)); for (const [c, r] of balls) { const e = P[i].clone().sub(c), l = e.length(); if (l < r + .022) P[i].copy(c).addScaledVector(e, (r + .022) / (l || 1)); } if (P[i].y < .03) P[i].y = .03; }
    }
    for (let i = 0; i < 5; i++) { const a = root[i + 1].clone().sub(root[i]).applyQuaternion(hq).normalize(), b = P[i + 1].clone().sub(P[i]).normalize(); put(TAIL[i], new Q().setFromUnitVectors(a, b).multiply(hq).multiply(rest[TAIL[i]].q)); }
  }
  function pose(b, yaw, look, t) {
    const Yq = new Q().setFromAxisAngle(Y, yaw), W = (x, y, z) => new V(-x, y, z).applyQuaternion(Yq);   // her right is minus x while she faces us
    const o = b.x3, twist = o ? 0 : clamp((b.R.p[2] - b.L.p[2]) * .55, -.3, .3), roll = clamp(b.hip * 2.1, -.2, .2), reachZ = o ? 0 : clamp((b.hR[2] - b.hL[2]) * .75, -.35, .35), dip = .02 * b.beat;
    const pelvisQ = Yq.clone().multiply(rot([Y, twist * .8 + (o ? o.py : 0)], [Z, roll + (o ? o.pz : 0)], [X, .05 + (o ? o.px : 0)])), feet = ['R', 'L'].map(s => { const f = b[s], tip = f.tip || 0; return W(f.p[0], f.p[1] + ankleH + tip * .082, f.p[2] - .02 + tip * .035); }), hipAt = hip0.map(h => h.clone().applyQuaternion(pelvisQ)), base = W(b.x + b.hip * .9, 0, b.z - .015), leg = limb.RThigh.len + limb.RCalf.len;
    const high = ['R', 'L'].map((s, i) => { const f = b[s], dx = feet[i].x - base.x - hipAt[i].x, dz = feet[i].z - base.z - hipAt[i].z, d = Math.min(Math.hypot(dx, dz), leg * .9); return feet[i].y + Math.sqrt(leg * leg * (o ? .985 : .955) - d * d) - hipAt[i].y + .3 * f.air + .25 * f.up + .085 * (1 - f.w); });
    base.y = Math.min(...high) - .012 - dip - (o ? o.low : 0); if (o && o.fl > 0) base.y = mix(base.y, o.h, o.fl); B.Pelvis.position.copy(B.Pelvis.parent.worldToLocal(base.clone())); turnBone('Pelvis', pelvisQ);
    // The chest answers the hips: it turns with the arms, and leans the other way.
    const lean = -b.hip * .9, up = i => Yq.clone().multiply(rot([Y, mix(twist * .8 + (o ? o.py : 0), reachZ + (o ? o.py + o.sy : 0), i)], [Z, mix(roll + (o ? o.pz : 0), lean + (o ? o.pz + o.sz : 0), i)], [X, mix(.05 + (o ? o.px : 0), .04 + .035 * b.beat + (o ? o.px + o.sx : 0), i)]));
    turnBone('Spine', up(.3)); turnBone('Spine1', up(.65)); turnBone('Spine2', up(1)); turnBone('Neck', up(.8));
    const headYaw = (a => clamp(a, -.95, .95) * (1 - ramp(Math.abs(a), 1.5, 2.6)))(Math.atan2(Math.sin(look - yaw), Math.cos(look - yaw))); if (o) turnBone('Head', up(1).multiply(rot([Y, o.hy + headYaw * o.eye], [Z, o.hz], [X, o.hx]))); else turnBone('Head', new Q().setFromAxisAngle(Y, yaw + headYaw * .85 + reachZ * .15).multiply(rot([X, .05 + .035 * b.beat], [Z, b.hip * .5])));
    const c = B.Neck.getWorldPosition(new V()).sub(chest0.clone().sub(rest.RUpperArm.p.clone().add(rest.LUpperArm.p).multiplyScalar(.5)).applyQuaternion(up(1)));
    for (const [i, s] of ['R', 'L'].entries()) {
      const k = i ? -1 : 1, f = b[s], h = b['h' + s], lift = clamp((h[1] - .05) * .45, 0, .25);
      // Leg, then the foot: flat when it carries, on the toes when it lets go, relaxed in the air.
      const a = B[s + 'Thigh'].getWorldPosition(new V()), out = .16 + Math.tan(Math.min(1.35, f.out || 0)), J = knee(a, feet[i], limb[s + 'Thigh'].len, limb[s + 'Calf'].len, f.pole ? W(...f.pole) : W(k * out, .05, 1), null, o ? .985 : .965); put(s + 'Thigh', basis(J.mid.clone().sub(a), J.pole).multiply(limb[s + 'Thigh'].inv)); put(s + 'Calf', basis(J.end.clone().sub(J.mid), J.pole).multiply(limb[s + 'Calf'].inv));
      const raised = o && o.fl > .5 ? 0 : Math.max(0, J.end.y - feet[i].y), splay = -k * (.12 + (f.out || 0)), pitch = (f.tip || 0) * .82 + (f.pt || 0) + f.back * 1.15 + (f.air - f.back * f.air) * .45 + Math.asin(clamp(raised / .17, 0, .8)) + f.up * .3 - f.heel * .5; const footQ = Yq.clone().multiply(rot([Y, splay], [X, pitch])); turnBone(s + 'Foot', footQ); turnBone(s + 'Toe0', Yq.clone().multiply(rot([Y, splay], [X, f.flat ? pitch : Math.max(0, pitch - (1 - f.air) * pitch)])));
      turnBone(s + 'Clavicle', up(1).multiply(rot([Z, -k * lift])));
      const sh = B[s + 'UpperArm'].getWorldPosition(new V()), world2 = b['w' + s], to = world2 && o.fl > 0 ? c.clone().add(W(h[0], h[1], h[2])).lerp(W(...world2), o.fl) : o && o.hold * -k > .001 ? c.clone().add(W(h[0], h[1], h[2])).lerp(W(k * .43, 1.0, .1), Math.abs(o.hold)) : c.clone().add(W(h[0], h[1], h[2])), arm = knee(sh, to, limb[s + 'UpperArm'].len, limb[s + 'Forearm'].len, o ? W(k * o.ex, o.ey + clamp(h[1] + .12, 0, .5) * 1.1 * (1 - o.fl), o.ez) : W(k * (.55 + Math.max(0, h[1]) * 1.2), -.7, -.4), (elbow[i].q = Yq, elbow[i])); put(s + 'UpperArm', basis(arm.mid.clone().sub(sh), arm.pole).multiply(limb[s + 'UpperArm'].inv)); put(s + 'Forearm', basis(arm.end.clone().sub(arm.mid), arm.pole).multiply(limb[s + 'Forearm'].inv)); if (o && o.palm > 0) { const q = Yq.clone().multiply(rot([Y, -k * .1], [X, -1.5])).multiply(rest[s + 'Hand'].q); const now = B[s + 'Hand'].getWorldQuaternion(new Q()); const flat = basis(W(-k * .12, 0, 1), W(0, 1, 0)).multiply(basis(rest[s + 'Finger2'].p.clone().sub(rest[s + 'Hand'].p), Z).invert()).multiply(rest[s + 'Hand'].q); put(s + 'Hand', now.slerp(flat, o.palm)); }
    }
    const bl = t % 3.7, shut = bl < .16 ? Math.sin(bl / .16 * Math.PI) * .8 + .2 : .2; for (const [o, a, z] of lids) o.position.lerpVectors(a, z, shut);
  }
  let W = 0, H = 0, tint = '', was = 0, slow = 16, light = 0, seenFrames = 0, crawl = 0;
  const dress = () => { const k = document.documentElement.dataset.theme + (document.documentElement.hasAttribute('data-eve') ? 'e' : ''); if (k === tint) return; tint = k; const eve = k.endsWith('e'); const probe = document.createElement('i'); canvas.after(probe); const c = v => { probe.style.color = `var(${v})`; const m = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number), n = /^color/.test(getComputedStyle(probe).color) ? 1 : 255; return new T.Color().setRGB(m[0] / n, m[1] / n, m[2] / n, T.SRGBColorSpace); }; ring.material.color = c('--gold'); board.material.color.set(0x6d4a38); top.material.color.set(0xd9cbb5); place.evening(eve); probe.remove(); sky.intensity = eve ? 1.15 : 2; sun.intensity = eve ? 1.7 : 2.4; rim.intensity = eve ? 1.6 : 1.1; sun.color.set(eve ? 0xffd9a8 : 0xfff1dc); };
  // Draws one moment. o: yaw 0 faces you; cam: how far the camera has walked round; board; beat 0 to 1, or -1 when nothing plays.
  function draw(b, { yaw = 0, cam: walk = 0, shot = null, board: withBoard = 0, barre = 0, mat = 0, down = 0, beat = -1, t = 0 } = {}) {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; // A slower phone gets a lighter picture, so that she never falls behind the music.
    const n = performance.now(), gap = n - was; was = n; crawl = gap > 90 ? crawl + 1 : 0; if (light < 2 && (gap < 250 || crawl > 14)) { slow = slow * .96 + Math.min(gap, 250) * .04; if (++seenFrames > 45 && slow > 26 || crawl > 14) { light++; seenFrames = crawl = 0; slow = 16; W = 0; if (light === 2) { r.shadowMap.enabled = false; sun.castShadow = false; } } }
    const d = Math.min([2, 1.4, 1][light], devicePixelRatio || 1); if (w !== W || h !== H) { W = w; H = h; r.setPixelRatio(d); r.setSize(w, h, false); cam.aspect = w / h; }
    dress(); boards.visible = !!withBoard; if (withBoard) { boards.position.set(Math.sin(yaw) * .46, 0, Math.cos(yaw) * .46); boards.rotation.y = yaw; }
    place.props(barre, mat, yaw); ring.visible = beat >= 0; if (beat >= 0) { ring.material.opacity = (1 - beat) * .8; ring.scale.setScalar(1 + beat * .05); }
    pose(b, yaw, walk, t); sway(t);
    // Far enough back for the raised arms and the whole rug, whatever the shape of the screen.
    const f = Math.tan(cam.fov * Math.PI / 360), need = Math.max(2.42 / 2 / f, 2.02 / 2 / f / cam.aspect + .3), y = mix(.93, .42, down), far = need * mix(1, .93, down); cam.position.set(Math.sin(walk) * far, y + far * mix(.15, .22, down), Math.cos(walk) * far); cam.lookAt(0, y, 0); if (shot) { cam.position.set(...shot.from); cam.lookAt(...shot.to); } cam.updateProjectionMatrix(); place.render(r, cam, sun, light < 2);
  }
  return { canvas, draw };
}

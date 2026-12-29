// Camille's atelier: oak floor, one tall mirror, a barre, pale walls with fine mouldings, daylight from the left. Everything is drawn here, no pictures are loaded.
export function room(T, scene, world) {
  const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const oak = paint(1024, 1024, (x, w, h) => { const n = 8, pw = w / n; for (let i = 0; i < n; i++) { let y = -rnd() * 400; while (y < h) { const l = 330 + rnd() * 330, k = rnd(); x.fillStyle = `hsl(${31 + k * 4} ${24 + k * 7}% ${63 + k * 6}%)`; x.fillRect(i * pw, y, pw, l); for (let g = 0; g < 26; g++) { const gx = i * pw + rnd() * pw; x.strokeStyle = `rgba(96,66,40,${.02 + rnd() * .055})`; x.lineWidth = .6 + rnd() * 1.6; x.beginPath(); x.moveTo(gx, y); x.bezierCurveTo(gx + rnd() * 9 - 4, y + l * .3, gx + rnd() * 9 - 4, y + l * .7, gx + rnd() * 6 - 3, y + l); x.stroke(); } x.fillStyle = 'rgba(62,44,30,.24)'; x.fillRect(i * pw, y + l - 1.6, pw, 1.6); y += l; } x.fillStyle = 'rgba(62,44,30,.2)'; x.fillRect(i * pw, 0, 1.6, h); } });
  oak.wrapS = oak.wrapT = T.RepeatWrapping; oak.repeat.set(12, 12);
  const std = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .92, ...o }), wallM = std(0xece4d7), trimM = std(0xf6f0e5), woodM = std(0x8a5f43, { roughness: .55 }), brassM = std(0xb8935a, { roughness: .35, metalness: .7 });
  const R = new T.Group(); R.rotation.y = -.30; scene.add(R);   // the room stands a little aslant, so that the mirror shows her from another side
  const box = (w, h, d, m, x, y, z, to = R) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.receiveShadow = true; to.add(b); return b; };
  const Z = -1.75, WALL = 12, floor = new T.Mesh(new T.PlaneGeometry(24, 24), std(0xffffff, { map: oak, roughness: .68 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, Z + 12); floor.receiveShadow = true; R.add(floor);
  // The mirror is a real opening: the room behind it is this room turned over.
  const m0 = -1.55, m1 = 1.0, y0 = .16, y1 = 2.5;
  box(WALL + m0, 4, .06, wallM, (m0 - WALL) / 2, 2, Z); box(WALL - m1, 4, .06, wallM, (m1 + WALL) / 2, 2, Z); box(m1 - m0, y0, .06, wallM, (m0 + m1) / 2, y0 / 2, Z); box(m1 - m0, 4 - y1, .06, wallM, (m0 + m1) / 2, (4 + y1) / 2, Z);
  for (const x of [m0, m1]) box(.035, y1 - y0 + .035, .09, brassM, x, (y0 + y1) / 2, Z + .01); for (const y of [y0, y1]) box(m1 - m0 + .035, .035, .09, brassM, (m0 + m1) / 2, y, Z + .01);
  const glass = new T.Mesh(new T.PlaneGeometry(m1 - m0, y1 - y0), new T.MeshBasicMaterial({ color: 0xf3ede2, transparent: true, opacity: .2, depthWrite: false })); glass.position.set((m0 + m1) / 2, (y0 + y1) / 2, Z + .02); R.add(glass);
  box(WALL * 2, .13, .1, trimM, 0, .065, Z + .03);
  // Mouldings on the walls beside it.
  const panel = (x, w) => { for (const [a, b, c, d] of [[0, 0, w, 0], [0, 1, w, 0], [-.5, .5, 0, 1], [.5, .5, 0, 1]]) box(c || .025, d ? 2.1 : .025, .05, trimM, x + a * w, .42 + b * 2.1, Z + .035); }; for (const x of [1.95, 3.55, 5.15, 6.75, -2.5, -4.1, -5.7, -7.3]) panel(x, 1.25);
  // The barre crosses the mirror on brass arms.
  const rod = (r, l, m, to = R) => { const c = new T.Mesh(new T.CylinderGeometry(r, r, l, 16), m); c.castShadow = true; c.receiveShadow = true; to.add(c); return c; };
  const bar = rod(.021, 13, woodM); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.0, Z + .24); for (const x of [-5.2, -2.9, -1.68, 1.13, 2.9, 5.2]) { const a = rod(.011, .24, brassM); a.rotation.x = Math.PI / 2; a.position.set(x, .985, Z + .12); }
  // Daylight on the floor, from a tall window we do not see.
  const light = paint(256, 256, (x, w, h) => { x.fillStyle = '#fff'; x.filter = 'blur(9px)'; for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) x.fillRect(34 + i * 98, 26 + j * 70, 84, 58); }), pool = new T.Mesh(new T.PlaneGeometry(1.9, 2.7), new T.MeshBasicMaterial({ map: light, color: 0xffe7bd, transparent: true, opacity: .34, depthWrite: false })); pool.rotation.set(-Math.PI / 2, 0, .5); pool.position.set(-1.0, .003, -.35); R.add(pool);
  const beam = new T.Mesh(new T.PlaneGeometry(1.5, 2.4), pool.material.clone()); beam.material.opacity = .3; beam.position.set(2.0, 1.75, Z + .05); beam.rotation.z = .16; R.add(beam);
  // Behind the camera, seen only in the mirror: a tall window with a pale sky and the hint of a garden.
  const view = paint(240, 416, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#dfe5e2'); g.addColorStop(.55, '#f1ebdc'); g.addColorStop(.72, '#cfd0b4'); g.addColorStop(1, '#aab08e'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.filter = 'blur(12px)'; for (let i = 0; i < 26; i++) { x.fillStyle = `hsla(${70 + rnd() * 40} 16% ${52 + rnd() * 16}% / .5)`; x.beginPath(); x.arc(rnd() * w, h * .72 + rnd() * h * .25, 16 + rnd() * 26, 0, 7); x.fill(); } x.filter = 'none'; x.fillStyle = '#f3ece0'; for (const i of [0, .5, 1]) x.fillRect(i * w - 5, 0, 10, h); for (let j = 0; j <= 4; j++) x.fillRect(0, j * h / 4 - 4, w, 8); });
  const far = box(WALL * 2, 4.4, .05, wallM, 0, 2, 5.4), win = new T.Mesh(new T.PlaneGeometry(1.5, 2.6), new T.MeshBasicMaterial({ map: view, color: 0xffffff })); win.position.set(-1.7, 1.75, 5.36); win.rotation.y = Math.PI; far.visible = win.visible = false; R.add(win);
  // Things she uses: a free-standing barre and a mat.
  const stand = new T.Group(); world.add(stand); const sb = rod(.021, 1.5, woodM, stand); sb.rotation.x = Math.PI / 2; sb.position.set(.43, 1.0, .1); for (const z of [-.6, .8]) { const p = rod(.014, 1, brassM, stand); p.position.set(.43, .5, z); box(.4, .02, .05, brassM, .43, .01, z, stand); }
  const mat = new T.Group(); world.add(mat); const mm = box(.72, .012, 1.9, std(0x9aa88f), 0, .006, 0, mat);
  // The world as the mirror shows it.
  const n = new T.Vector3(0, 0, 1).applyQuaternion(R.quaternion), d = Z + .03, flip = new T.Matrix4().set(1 - 2 * n.x * n.x, 0, -2 * n.x * n.z, 2 * d * n.x, 0, 1, 0, 0, -2 * n.x * n.z, 0, 1 - 2 * n.z * n.z, 2 * d * n.z, 0, 0, 0, 1);
  scene.background = new T.Color(0xece4d7); const turned = new T.Group(); turned.matrixAutoUpdate = false; turned.matrix.copy(flip); scene.add(turned); const copyFloor = floor.clone(); copyFloor.receiveShadow = false;
  const back = new T.Group(); back.position.copy(R.position); back.rotation.copy(R.rotation); turned.add(back); back.add(copyFloor); const f2 = far.clone(), w2 = win.clone(); f2.material = new T.MeshBasicMaterial({ color: 0xd9cfbf }); f2.visible = w2.visible = true; back.add(f2, w2, bar.clone()); turned.visible = false;
  let eve = false;
  const base = [[wallM, 0xece4d7, 0x6e6152], [trimM, 0xf6f0e5, 0x857663]];
  return {
    evening(v) { eve = v; for (const [m, a, b] of base) m.color.set(v ? b : a); floor.material.color.set(v ? 0xa88f78 : 0xffffff); scene.background.set(v ? 0x5b5045 : 0xece4d7); pool.material.opacity = v ? .16 : .34; beam.material.opacity = v ? .12 : .3; pool.material.color.set(v ? 0xffc98a : 0xffe7bd); beam.material.color.set(v ? 0xffc98a : 0xffe7bd); w2.material.color.set(v ? 0x3c465e : 0xffffff); f2.material.color.set(v ? 0x4e4439 : 0xd9cfbf); glass.material.color.set(v ? 0x5b5045 : 0xf3ede2); },
    props(b, m, yaw) { stand.visible = !!b; mat.visible = !!m; stand.rotation.y = yaw; stand.scale.x = b < 0 ? -1 : 1; mat.rotation.y = yaw + (m === 2 ? Math.PI / 2 : 0); },
    render(r, cam, sun, mirror) { glass.material.opacity = mirror ? .2 : .55;
      r.autoClear = false; r.clear();
      { // first what the mirror shows, then the room in front of it
        turned.visible = true; R.visible = false; const back0 = world.parent; if (mirror) turned.add(world); else world.visible = false; const p = sun.position.clone(); sun.position.applyMatrix4(flip); sun.castShadow = false; const bg = scene.background; r.render(scene, cam); scene.background = null; sun.position.copy(p); back0.add(world); world.visible = R.visible = true; turned.visible = false; sun.castShadow = mirror; r.render(scene, cam); scene.background = bg; }   // a slow phone sees a misted mirror, without her in it
    },
  };
}

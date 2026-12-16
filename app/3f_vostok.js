// ============================================================================
// Vostok, drawn by hand: the Vostok-K launcher (the R-7 with the Blok E third stage) over its stages' plain geometry
// (src/vehicles.js, look), and the Vostok 3KA spacecraft.
// The launcher: four conical strap-on boosters, 19.6 m long and 2.68 m across the base, leaning in so that their tips
// rest in sockets on the core where it is widest (2.95 m), each with the four chambers of an RD-107, two steering
// verniers on the outer side and a small fin; the core, 2.05 m across at the foot, widening to the boosters' tips and
// narrowing again above them, with the four chambers of the RD-108 and four verniers; an open lattice on top of the
// core, through which the Blok E's engine fires before the core lets go; the Blok E, 2.56 m across; the fairing with
// the round opening for the ejection seat. Frost covers the skin over the liquid-oxygen tanks.
// The spacecraft: the descent module, a 2.3 m sphere wrapped in foil-faced insulation (charred after entry), with its
// three hatches and portholes, held by four straps to the instrument module — two cones base to base, 2.43 m across,
// with the ring of nitrogen and oxygen bottles round its top, the shutters of the radiator, whip antennas and the
// braking engine's nozzle at the foot. The cosmonaut in the orange suit, on the ejection seat and without it.
// Shapes are from published dimensions; the paint, the frost and the smaller fittings are approximate. No emblems.
// ============================================================================
function r7Clear(g) { for (const c of g.children.slice()) { g.remove(c); if (c.geometry) c.geometry.dispose(); } }
// a body of revolution from a profile [[y, r] …], its texture running evenly bottom to top
function r7Shell(prof, m, seg = 48, n = 72) {
  const y0 = prof[0][0], y1 = prof[prof.length - 1][0], pts = [];
  for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; let k = 0; while (k < prof.length - 2 && prof[k + 1][0] < y) k++; const [ya, ra] = prof[k], [yb, rb] = prof[k + 1]; pts.push([Math.max(ra + (rb - ra) * clamp((y - ya) / (yb - ya), 0, 1), 0.001), y]); }
  return lathe(pts, m, seg);
}
function r7Rod(a, b, r, m, seg = 6) { const d = new THREE.Vector3().subVectors(b, a), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, seg); const o = new THREE.Mesh(g, m); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; }
// grey-green paint; frost: [[from, to] …] as shares of the length measured from the top
function r7Mat(key, frost, extra) {
  return lnMat('r7-' + key, () => {
    const t = skinTex(512, 2048, (g, w, h) => {
      g.fillStyle = '#86907f'; g.fillRect(0, 0, w, h);
      lnSeed = 91; for (let i = 0; i < 900; i++) { g.fillStyle = lnRnd() > 0.5 ? 'rgba(215,225,205,0.06)' : 'rgba(40,48,36,0.06)'; g.fillRect(lnRnd() * w, lnRnd() * h, 2 + lnRnd() * 5, 20 + lnRnd() * 160); }
      g.fillStyle = 'rgba(30,36,28,0.28)'; for (let v = 0.06; v < 1; v += 0.085) g.fillRect(0, v * h, w, 3); // ring frames
      g.fillStyle = 'rgba(30,36,28,0.12)'; for (let u = 0; u < 1; u += 0.125) g.fillRect(u * w, 0, 2, h);
      for (const [a, b] of frost || []) {
        const gr = g.createLinearGradient(0, a * h, 0, b * h); gr.addColorStop(0, 'rgba(240,245,248,0)'); gr.addColorStop(0.14, 'rgba(240,245,248,0.82)'); gr.addColorStop(0.86, 'rgba(240,245,248,0.82)'); gr.addColorStop(1, 'rgba(240,245,248,0)');
        g.fillStyle = gr; g.fillRect(0, a * h, w, (b - a) * h);
        for (let i = 0; i < 900; i++) { g.fillStyle = lnRnd() > 0.35 ? 'rgba(134,144,127,0.22)' : 'rgba(255,255,255,0.35)'; g.fillRect(lnRnd() * w, (a + 0.04 * (b - a) + lnRnd() * (b - a) * 0.92) * h, 1.5 + lnRnd() * 3, 8 + lnRnd() * 70); } // thin streaks where it has flaked and run
      }
      if (extra) extra(g, w, h);
    });
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.62, metalness: 0.08 });
  });
}
function r7Chambers(g, n, ringR, len, r, y, phase = Math.PI / 4) { for (let k = 0; k < n; k++) { const a = phase + k * TAU / n, b = bell(len, r); b.position.set(Math.cos(a) * ringR, y - len, Math.sin(a) * ringR); g.add(b); } }
const R7 = { off: 3.6, noseY: 19.5, noseR: 1.78 }; // the boosters' feet from the axis; where their tips rest on the core
STAGE_LOOK.r7Booster = (g, st, opts) => {
  r7Clear(g);
  const az = opts.az ?? Math.PI / 4, T = new THREE.Group(), dk = mat('#2c2f2d', 'metal');
  T.quaternion.setFromAxisAngle(new THREE.Vector3(-Math.sin(az), 0, Math.cos(az)), Math.atan2(st.booster.offset - R7.noseR, R7.noseY)); // leaning in on the core
  T.add(r7Shell([[0, 1.34], [4.4, 1.34], [18.9, 0.36], [19.35, 0.2], [19.6, 0.02]], r7Mat('booster', [[0.14, 0.6]]), 40));
  const aft = new THREE.Mesh(new THREE.CircleGeometry(1.33, 40), dk); aft.rotation.x = Math.PI / 2; aft.position.y = 0.02; T.add(aft);
  r7Chambers(T, 4, 0.62, 1.0, 0.36, 0);
  const ox = Math.cos(az), oz = Math.sin(az), tx = -oz, tz = ox; // outward, and along the booster's side
  for (const s of [-1, 1]) { const v = bell(0.5, 0.13), c = Math.cos(s * 0.42), q = Math.sin(s * 0.42); v.position.set((ox * c + tx * q) * 1.18, -0.5, (oz * c + tz * q) * 1.18); T.add(v); } // the two steering verniers
  const fin = box(0.07, 1.5, 0.95, r7Mat('fin')); fin.position.set(ox * 1.78, 0.15, oz * 1.78); fin.rotation.y = -az + Math.PI / 2; T.add(fin);
  T.add(r7Rod(new THREE.Vector3(ox * 1.37, 0.6, oz * 1.37), new THREE.Vector3(ox * 0.78, 13.0, oz * 0.78), 0.07, mat('#6f7868', 'paint'))); // the cable duct up the outer side
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10), mat('#9aa0a6', 'metal')); ball.position.y = 19.55; T.add(ball); // the ball that sits in the core's socket
  g.add(T);
};
STAGE_LOOK.r7Core = (g, st) => {
  r7Clear(g);
  const dk = mat('#2c2f2d', 'metal'), stl = mat('#8d9196', 'metal'), yT = st.geom[0][0] + st.geom[1][0] + st.geom[2][0], rT = st.geom[2][2], hL = st.geom[3][0];
  g.add(r7Shell([[0, 1.025], [st.geom[0][0], 1.025], [st.geom[0][0] + st.geom[1][0], 1.475], [yT, rT]], r7Mat('core', [[0.1, 0.5]])));
  const aft = new THREE.Mesh(new THREE.CircleGeometry(1.02, 40), dk); aft.rotation.x = Math.PI / 2; aft.position.y = 0.02; g.add(aft);
  r7Chambers(g, 4, 0.5, 1.0, 0.36, 0); r7Chambers(g, 4, 0.93, 0.5, 0.13, 0, 0);
  const band = cyl(1.5, 1.5, 0.35, dk, 48, true); band.position.y = R7.noseY + 0.3; g.add(band); // the load ring the boosters' tips push on (and the pad's arms hold)
  // the top: the cone that turns the third stage's exhaust aside, and the open lattice that carries the Blok E
  const top = new THREE.Mesh(new THREE.CircleGeometry(rT, 40), dk); top.rotation.x = -Math.PI / 2; top.position.y = yT; g.add(top);
  const dfl = cyl(0.95, 0.12, 0.55, stl, 32); dfl.position.y = yT; g.add(dfl);
  for (const y of [yT + 0.04, yT + hL - 0.04]) { const r = new THREE.Mesh(new THREE.TorusGeometry(rT - 0.03, 0.05, 6, 48), stl); r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r); }
  const N = 12; for (let k = 0; k < N; k++) for (const s of [-1, 1]) { const a0 = k * TAU / N, a1 = a0 + s * TAU / N / 2, R0 = rT - 0.03; g.add(r7Rod(new THREE.Vector3(Math.cos(a0) * R0, yT + 0.04, Math.sin(a0) * R0), new THREE.Vector3(Math.cos(a1) * R0, yT + hL - 0.04, Math.sin(a1) * R0), 0.035, stl)); }
};
STAGE_LOOK.r7BlokE = (g, st) => {
  r7Clear(g);
  const L = st.geom[0][0], R = st.geom[0][1], dk = mat('#2c2f2d', 'metal'), pts = [];
  for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push([Math.max(R * Math.sin(a), 0.001), 0.45 * (1 - Math.cos(a))]); }
  g.add(lathe(pts, mat('#b9a56a', 'foil'), 40)); // the aft bulkhead under its blanket
  const sh = r7Shell([[0.45, R], [L, R]], r7Mat('bloke', [[0.08, 0.5]]), 48, 8); g.add(sh);
  const top = new THREE.Mesh(new THREE.CircleGeometry(R, 40), dk); top.rotation.x = -Math.PI / 2; top.position.y = L; g.add(top);
  r7Chambers(g, 4, 0.92, 0.3, 0.07, 0, 0); // the four steering nozzles fed by the turbine's exhaust
};
FAIRING_LOOK.r7Fairing = (f, PF) => {
  const r = PF.r, L = PF.len, sh = r7Shell([[0, r], [L * 0.5, r], [L * 0.9, r * 0.42], [L * 0.97, r * 0.2], [L, 0.01]], null, 40, 48);
  f.geometry.dispose(); f.geometry = sh.geometry;
  f.material = r7Mat('fairing', null, (g, w, h) => {
    g.fillStyle = 'rgba(20,24,20,0.35)'; for (const u of [0, 0.5]) g.fillRect(u * w, 0, 3, h); // the split line between the halves
    g.fillStyle = '#15171a'; g.beginPath(); g.ellipse(0.25 * w, 0.67 * h, 0.066 * w, 0.085 * h, 0, 0, TAU); g.fill(); // the opening the ejection seat would leave by
    g.strokeStyle = '#59624f'; g.lineWidth = 6; g.stroke();
  });
};

// ---------------- the spacecraft ----------------
const VK = { R: 1.15, imL: 2.25, sink: 0.25 }; // the sphere's radius; the instrument module's length; how far the sphere sits into its top
function vostokSphereMat(charred, hatch) {
  return lnMat('vk-ball' + (charred ? 'c' : '') + (hatch ? '' : 'o'), () => {
    const t = skinTex(1024, 512, (g, w, h) => {
      g.fillStyle = charred ? '#3a2f27' : '#c3c7c9'; g.fillRect(0, 0, w, h);
      lnSeed = 23;
      if (charred) { for (let i = 0; i < 2600; i++) { g.fillStyle = lnRnd() > 0.55 ? 'rgba(15,12,10,0.25)' : 'rgba(120,95,70,0.14)'; g.fillRect(lnRnd() * w, lnRnd() * h, 4 + lnRnd() * 26, 3 + lnRnd() * 16); } }
      else { g.strokeStyle = 'rgba(70,76,82,0.35)'; g.lineWidth = 1.5; for (let u = 0; u <= 16; u++) { g.beginPath(); g.moveTo(u * w / 16, 0); g.lineTo(u * w / 16, h); g.stroke(); } for (let v = 1; v < 8; v++) { g.beginPath(); g.moveTo(0, v * h / 8); g.lineTo(w, v * h / 8); g.stroke(); } // the insulation's foil-faced panels
        for (let i = 0; i < 700; i++) { g.fillStyle = lnRnd() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(60,66,72,0.07)'; g.fillRect(lnRnd() * w, lnRnd() * h, 6 + lnRnd() * 30, 4 + lnRnd() * 18); } }
      const ring = (u, v, r, open) => { g.beginPath(); g.ellipse(u * w, v * h, r * w, r * w, 0, 0, TAU); if (open) { g.fillStyle = '#070809'; g.fill(); } g.strokeStyle = charred ? 'rgba(160,150,140,0.5)' : 'rgba(50,55,60,0.7)'; g.lineWidth = 5; g.stroke(); };
      ring(0.25, 0.36, 0.068, !hatch); ring(0.58, 0.4, 0.068); ring(0.9, 0.34, 0.068); // the three hatches: the cosmonaut's (it goes with the seat), the parachute's and the service hatch
      g.fillStyle = '#0b1016'; for (const [u, v] of [[0.42, 0.55], [0.75, 0.3], [0.08, 0.62]]) { g.beginPath(); g.arc(u * w, v * h, 0.016 * w, 0, TAU); g.fill(); g.strokeStyle = '#8f949a'; g.lineWidth = 3; g.stroke(); } // portholes
    });
    return new THREE.MeshStandardMaterial({ map: t, roughness: charred ? 0.9 : 0.42, metalness: charred ? 0 : 0.55 });
  });
}
function vostokIMMat() {
  return lnMat('vk-im', () => {
    const t = skinTex(1024, 512, (g, w, h) => {
      g.fillStyle = '#9da69b'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(40,46,40,0.3)'; for (const v of [0.02, 0.5, 0.97]) g.fillRect(0, v * h, w, 4);
      g.fillStyle = '#d9dcd6'; g.fillRect(0, 0.08 * h, w, 0.36 * h); g.fillStyle = 'rgba(60,66,60,0.45)'; for (let u = 0; u < 1; u += 1 / 48) g.fillRect(u * w, 0.08 * h, 3, 0.36 * h); // the radiator's shutters round the upper cone
      g.fillStyle = 'rgba(40,46,40,0.25)'; for (let u = 0; u < 1; u += 0.125) g.fillRect(u * w, 0.5 * h, 2, 0.5 * h);
    });
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.15 });
  });
}
function vostokBall(charred, hatch) { const s = new THREE.Mesh(new THREE.SphereGeometry(VK.R, 48, 32), vostokSphereMat(charred, hatch)); s.position.y = VK.R; const g = new THREE.Group(); g.add(s); return g; }
function vostokIM() {
  const g = new THREE.Group(), L = VK.imL, stl = mat('#aeb3b6', 'metal'), dk = mat('#2c2f2d', 'metal');
  g.add(r7Shell([[0, 0.55], [1.0, 1.215], [L, 0.98]], vostokIMMat(), 48, 36));
  const aft = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), dk); aft.rotation.x = Math.PI / 2; g.add(aft);
  const cup = new THREE.Mesh(new THREE.CircleGeometry(0.98, 40), dk); cup.rotation.x = -Math.PI / 2; cup.position.y = L - 0.02; g.add(cup);
  const tdu = bell(0.45, 0.28); tdu.position.y = -0.45; g.add(tdu); // the braking engine
  for (let k = 0; k < 16; k++) { const a = k * TAU / 16, b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), k % 3 ? stl : mat('#8c9a86', 'paint')); b.position.set(Math.cos(a) * 1.17, L + 0.05, Math.sin(a) * 1.17); g.add(b); } // nitrogen and oxygen bottles
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.4, c = Math.cos(a), s = Math.sin(a); g.add(r7Rod(new THREE.Vector3(c * 1.1, L - 0.3, s * 1.1), new THREE.Vector3(c * 2.5, L - 1.9, s * 2.5), 0.012, stl, 5)); } // whip antennas, swept back
  for (const a of [1.9, 5.0]) { const c = Math.cos(a), s = Math.sin(a), t = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.012, 5, 20), stl); t.position.set(c * 1.3, 0.75, s * 1.3); t.rotation.y = -a; g.add(t); g.add(r7Rod(new THREE.Vector3(c * 1.0, 0.8, s * 1.0), new THREE.Vector3(c * 1.3, 0.55, s * 1.3), 0.012, stl, 5)); } // the command link's loops
  g.userData = { len: L, engineY: -0.45, engineR: 0.28 }; return g;
}
function vostokHelmetMat() {
  return lnMat('vk-helmet', () => {
    const t = skinTex(512, 256, (g, w, h) => { g.fillStyle = '#efefea'; g.fillRect(0, 0, w, h); g.fillStyle = '#c21f1a'; g.font = `bold ${0.16 * h}px Helvetica, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('СССР', 0.75 * w, 0.27 * h); }); // the letters painted on the helmet above the visor
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.05 });
  });
}
// the cosmonaut in the orange suit: standing under the canopy, or sitting on the ejection seat (legs forward)
function vostokPilot(seat) {
  const g = new THREE.Group(), or = mat('#e0701f', 'fabric'), bk = mat('#1d1f22', 'fabric'), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const limb = (a, b, r, m) => { const d = new THREE.Vector3().subVectors(b, a), o = new THREE.Mesh(new THREE.CapsuleGeometry(r, d.length(), 4, 10), m); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); g.add(o); return o; };
  const hip = 0.9, sh = 1.42;
  for (const s of [-1, 1]) {
    if (seat) { limb(V(s * 0.11, hip, 0), V(s * 0.12, hip + 0.02, 0.42), 0.085, or); limb(V(s * 0.12, hip + 0.02, 0.42), V(s * 0.12, hip - 0.42, 0.5), 0.07, or); limb(V(s * 0.12, hip - 0.46, 0.5), V(s * 0.12, hip - 0.46, 0.62), 0.065, bk); }
    else { limb(V(s * 0.11, hip, 0), V(s * 0.12, 0.5, 0.02), 0.085, or); limb(V(s * 0.12, 0.5, 0.02), V(s * 0.12, 0.1, 0), 0.07, or); limb(V(s * 0.12, 0.06, 0), V(s * 0.12, 0.06, 0.13), 0.065, bk); }
    limb(V(s * 0.25, sh, 0), V(s * 0.31, sh - 0.3, 0.03), 0.065, or); limb(V(s * 0.31, sh - 0.3, 0.03), V(s * 0.28, sh - 0.52, 0.17), 0.055, or);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), bk); gl.position.set(s * 0.27, sh - 0.57, 0.21); g.add(gl);
  }
  limb(V(0, hip + 0.02, 0), V(0, sh - 0.06, 0), 0.19, or).scale.z = 0.72; // the trunk
  const pack = box(0.3, 0.22, 0.1, mat('#d8d5cc', 'fabric')); pack.position.set(0, sh - 0.42, 0.14); g.add(pack); // the chest pack
  const neck = cyl(0.12, 0.13, 0.08, mat('#9aa0a6', 'metal'), 16); neck.position.y = sh + 0.04; g.add(neck);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.165, 24, 16), vostokHelmetMat()); helm.position.y = sh + 0.24; helm.rotation.y = Math.PI; g.add(helm);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 12), mat('#0d1218', 'glass')); visor.scale.set(1, 0.8, 1); visor.position.set(0, sh + 0.21, 0.065); g.add(visor);
  if (seat) { const st = mat('#7c8288', 'metal'); const back = box(0.56, 1.25, 0.1, st); back.position.set(0, hip - 0.3, -0.22); g.add(back); const pan = box(0.56, 0.1, 0.5, st); pan.position.set(0, hip - 0.24, 0.1); g.add(pan); const head = box(0.42, 0.34, 0.14, st); head.position.set(0, sh + 0.1, -0.25); g.add(head);
    for (const s of [-1, 1]) { const b = cyl(0.07, 0.07, 0.55, mat('#3a3d42', 'metal'), 10); b.position.set(s * 0.2, hip - 0.75, -0.3); g.add(b); const ar = box(0.06, 0.06, 0.4, st); ar.position.set(s * 0.3, hip + 0.12, 0.05); g.add(ar); } } // the seat's two rocket tubes, its arm rests
  g.userData = { len: sh + 0.42, footY: 0, capsuleR: 0.3, chuteY: sh + 0.3, chuteSpec: { 1: [1, 1.8], 2: [1, 10.3] } }; return g;
}
// parts: 'capsule' the descent module, 'service' the instrument module, 'pilot' (and 'seat'); flags: charred, hatch (false:
// the cosmonaut's hatch is gone), stowed
// The spacecraft is drawn with "vostok-1(spaceship)" by bazylevnik0 (assets/vostok.glb, built by tools/models; CC BY-NC 4.0)
// over the built-in shapes: `parts` of the file, the first in place of the fallback and the rest beside it. y: where the
// file's frame (the instrument module's foot at 0, the sphere's centre at 3.15) sits in the fallback's.
function vostokDetail(fallback, parts, y = 0) {
  return detailPart('vostok', parts[0], fallback, { y, extra: g => { for (const p of parts.slice(1)) { const src = DETAIL.ready.vostok && DETAIL.ready.vostok[p]; if (src) { const m = new THREE.Group(); m.add(src.clone()); m.position.y = y; g.add(m); } } } });
}
function vostokModel(has, flags, mounts) {
  if (has('pilot')) return vostokPilot(has('seat'));
  const g = new THREE.Group(), stl = mat('#aeb3b6', 'metal');
  if (has('service')) {
    const own = new THREE.Group(); own.add(vostokIM()); mounts.push({ y: -0.45, r: 0.28, tag: 'IM' });
    if (!has('capsule')) { g.add(vostokDetail(own, ['service'])); g.userData = { len: VK.imL }; return g; }
    const b = vostokBall(false, true), y0 = VK.imL - VK.sink; b.position.y = y0; own.add(b);
    for (let k = 0; k < 4; k++) { const pv = new THREE.Group(), t = new THREE.Mesh(new THREE.TorusGeometry(VK.R + 0.015, 0.02, 5, 28, Math.PI * 0.68), stl); t.rotation.z = Math.PI / 2 - Math.PI * 0.68; pv.add(t); pv.rotation.y = k * Math.PI / 2 + 0.2; pv.position.y = y0 + VK.R; own.add(pv); } // the four straps that hold the sphere down: arcs from the lock on top
    const lock = cyl(0.12, 0.12, 0.08, stl, 12); lock.position.y = y0 + 2 * VK.R; own.add(lock);
    for (const a of [0.9, 4.0]) own.add(r7Rod(new THREE.Vector3(Math.cos(a) * 0.5, y0 + VK.R + 1.03, Math.sin(a) * 0.5), new THREE.Vector3(Math.cos(a) * 1.0, y0 + VK.R + 1.9, Math.sin(a) * 1.0), 0.012, stl, 5));
    g.add(vostokDetail(own, ['service', 'capsule', 'aerials', 'straps']));
    g.userData = { len: y0 + 2 * VK.R }; return g;
  }
  // the descent module alone: the file's sphere until the heat of entry (its antennas burn away, its skin chars); after that the built-in one
  const b = vostokBall(!!flags.charred, flags.hatch !== false);
  g.add(flags.charred || flags.hatch === false ? b : vostokDetail(b, ['capsule', 'aerials'], -(VK.imL - VK.sink)));
  g.userData = { len: 2 * VK.R, footY: 0, capsuleR: VK.R, chuteY: 2 * VK.R, chuteSpec: { 2: [1, 27] } }; return g;
}

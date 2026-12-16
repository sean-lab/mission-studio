// ============================================================================
// Chandrayaan-3, drawn by hand from ISRO's published pictures and figures: the propulsion module (a box 2 m across under
// gold blankets, its one solar panel standing off a side, the 440 N engine underneath and the cone on top that carries
// the lander); the lander Vikram (2 × 2 × 1.2 m, four fixed legs, four throttled engines, solar panels on three sides and
// the fourth side a ramp); the rover Pragyan (six wheels on rocker-bogies, a solar panel standing up along one side).
// Sizes of the smaller fittings are estimated. No emblems.
// ============================================================================
const CY3 = { pmL: 2.5, body: 1.15, foot: 0.8, seat: 0.12 };
function cy3Rod(a, b, r, m) { const d = new THREE.Vector3().subVectors(b, a), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; }
function cy3PM(mounts) {
  const g = new THREE.Group(), gold = mat('#c9a043', 'gold'), dk = mat('#26282c', 'dark'), stl = mat('#aeb3b6', 'metal'), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const bus = box(1.9, 1.5, 1.9, gold); bus.position.y = 1.1; g.add(bus);
  const cone = cyl(0.98, 0.82, 0.65, dk, 32); cone.position.y = 1.85; g.add(cone); // the cone the lander rides on
  const ring = cyl(0.84, 0.84, 0.05, stl, 32); ring.position.y = 2.47; g.add(ring);
  const skirt = cyl(0.5, 0.75, 0.3, dk, 24); skirt.position.y = 0.06; g.add(skirt);
  const eng = bell(0.36, 0.17); eng.position.y = -0.3; g.add(eng); mounts.push({ y: -0.3, r: 0.17, tag: 'PM' });
  const panel = box(0.04, 1.9, 2.3, mat('#1b2a4a', 'solar')); panel.position.set(1.62, 1.1, 0); g.add(panel); // the one solar panel, standing off the +X side
  const back = box(0.02, 1.9, 2.3, mat('#d9d6cc', 'paint')); back.position.set(1.59, 1.1, 0); g.add(back);
  for (const [y, z] of [[0.5, -0.8], [0.5, 0.8], [1.7, -0.8], [1.7, 0.8]]) g.add(cy3Rod(V(0.95, y, z * 0.9), V(1.59, y, z), 0.02, stl));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const q = box(0.14, 0.14, 0.14, stl); q.position.set(sx * 0.98, 0.75, sz * 0.98); g.add(q); const n = bell(0.1, 0.035); n.position.set(sx * 0.98, 0.6, sz * 0.98); g.add(n); } // attitude thrusters
  const d = dish(0.32); d.rotation.z = Math.PI / 2; d.position.set(-1.12, 1.25, 0.35); g.add(d);
  const tank = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), mat('#b8bcc0', 'metal')); tank.position.set(-0.4, 0.3, 0.5); g.add(tank); const tank2 = tank.clone(); tank2.position.set(0.4, 0.3, -0.5); g.add(tank2);
  const shape = box(0.35, 0.25, 0.3, mat('#2b2f36', 'dark')); shape.position.set(-1.05, 0.7, -0.5); g.add(shape); // the Earth-watching spectro-polarimeter
  return g;
}
function cy3Rover() {
  const g = new THREE.Group(), body = mat('#c9a043', 'gold'), dk = mat('#25272b', 'dark'), stl = mat('#aeb3b6', 'metal'), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ch = box(0.92, 0.3, 0.62, body); ch.position.y = 0.45; g.add(ch);
  for (const sz of [-1, 1]) { for (const x of [-0.42, 0, 0.42]) { const w = cyl(0.14, 0.14, 0.09, stl, 16); w.rotation.x = Math.PI / 2; w.position.set(x, 0.14, sz * 0.44 + 0.045 * sz); g.add(w); const hub = cyl(0.06, 0.06, 0.1, dk, 10); hub.rotation.x = Math.PI / 2; hub.position.set(x, 0.14, sz * 0.44 + 0.05 * sz); g.add(hub); }
    g.add(cy3Rod(V(-0.42, 0.14, sz * 0.4), V(-0.1, 0.42, sz * 0.36), 0.02, stl)); g.add(cy3Rod(V(-0.1, 0.42, sz * 0.36), V(0.42, 0.14, sz * 0.4), 0.02, stl)); g.add(cy3Rod(V(-0.1, 0.42, sz * 0.36), V(0, 0.14, sz * 0.4), 0.02, stl)); } // rocker-bogie
  const sp = box(0.9, 0.62, 0.03, mat('#1b2a4a', 'solar')); sp.position.set(0, 0.92, -0.33); g.add(sp); // the solar panel, swung up along one side
  g.add(cy3Rod(V(0.36, 0.6, 0.2), V(0.36, 0.95, 0.2), 0.015, stl)); const cam = box(0.22, 0.07, 0.07, dk); cam.position.set(0.36, 0.97, 0.2); g.add(cam); // the two navigation cameras
  g.add(cy3Rod(V(-0.3, 0.6, 0.25), V(-0.3, 1.1, 0.25), 0.008, stl));
  return g;
}
// flags: landed; rover (the ramp is down and Pragyan has driven off)
function cy3Lander(flags, mounts) {
  const g = new THREE.Group(), gold = mat('#c9a043', 'gold'), dk = mat('#26282c', 'dark'), stl = mat('#aeb3b6', 'metal'), sol = mat('#1b2a4a', 'solar'), V = (x, y, z) => new THREE.Vector3(x, y, z), B = CY3.body;
  const body = box(2.0, B, 2.0, gold); body.position.y = B / 2; g.add(body);
  const deck = box(2.04, 0.04, 2.04, mat('#d8d5cc', 'paint')); deck.position.y = B + 0.02; g.add(deck);
  for (const [x, z, ry] of [[0, 1.02, 0], [0, -1.02, 0], [-1.02, 0, Math.PI / 2]]) { const p = box(1.7, B * 0.82, 0.03, sol); p.position.set(x, B / 2, z); p.rotation.y = ry; g.add(p); } // body-mounted solar panels on three sides
  if (flags.rover) { // the ramp side, open: two rails down to the ground, and the rover out on the soil
    const hole = box(0.03, B * 0.7, 1.2, dk); hole.position.set(1.0, B * 0.45, 0); g.add(hole);
    for (const z of [-0.36, 0.36]) { const r = box(1.75, 0.03, 0.2, stl); r.position.set(1.0 + 0.82, (0.05 - CY3.foot) / 2 + 0.02, z); r.rotation.z = -Math.atan2(0.05 + CY3.foot, 1.6); g.add(r); }
    const rv = cy3Rover(); rv.position.set(4.3, -CY3.foot, 0.5); rv.rotation.y = -0.5; g.add(rv);
  } else { const ramp = box(0.04, B * 0.86, 1.5, mat('#b99a4a', 'gold')); ramp.position.set(1.03, B / 2, 0); g.add(ramp); }
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a), top = V(c * 1.38, B * 0.55, s * 1.38), foot = V(c * 2.25, -CY3.foot + 0.06, s * 2.25);
    g.add(cy3Rod(top, foot, 0.045, stl)); g.add(cy3Rod(V(c * 1.3, 0.05, s * 1.3), V(c * 2.0, -CY3.foot * 0.6, s * 2.0), 0.025, stl));
    for (const da of [-0.5, 0.5]) g.add(cy3Rod(V(Math.cos(a + da) * 1.25, 0.1, Math.sin(a + da) * 1.25), V(c * 2.05, -CY3.foot * 0.65, s * 2.05), 0.02, stl));
    const pad = cyl(0.2, 0.24, 0.06, mat('#8d8f93', 'metal'), 16); pad.position.set(foot.x, -CY3.foot, foot.z); g.add(pad);
    const e = bell(0.3, 0.13); e.position.set(c * 0.75, -0.3, s * 0.75); g.add(e); } // four legs; four throttled engines
  if (!flags.landed) mounts.push({ y: -0.3, r: 0.5, tag: 'LDR' });
  const ant = cyl(0.1, 0.16, 0.22, stl, 14); ant.position.set(-0.5, B + 0.04, 0.5); g.add(ant);
  const lra = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8, 0, TAU, 0, Math.PI / 2), stl); lra.position.set(0.6, B + 0.04, -0.6); g.add(lra); // NASA's laser retroreflector
  const ins = box(0.3, 0.16, 0.25, dk); ins.position.set(0.5, B + 0.12, 0.55); g.add(ins);
  for (const [x, z] of [[-0.9, -0.9], [0.9, 0.9]]) g.add(cy3Rod(V(x, B, z), V(x * 1.05, B + 0.5, z * 1.05), 0.012, stl));
  for (const z of [-0.7, 0.7]) { const c = box(0.1, 0.1, 0.12, dk); c.position.set(1.02, 0.12, z); g.add(c); } // hazard cameras looking down the flight path
  return g;
}
function chandrayaanModel(has, flags, mounts) {
  const g = new THREE.Group();
  if (has('orbiter')) {
    g.add(cy3PM(mounts));
    if (has('lander')) { const l = cy3Lander({}, []); l.position.y = CY3.pmL + CY3.seat; g.add(l); g.userData = { len: CY3.pmL + CY3.seat + CY3.body + 0.3 }; }
    else g.userData = { len: CY3.pmL };
    return g;
  }
  const m = []; g.add(cy3Lander(flags, m)); for (const q of m) mounts.push(q);
  g.userData = { len: CY3.body + 0.3, footY: -CY3.foot }; return g;
}

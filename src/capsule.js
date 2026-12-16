// ============================================================================
// capsule.js — a ballistic capsule round the Earth and home again (Vostok): launch into a low orbit, separation from
// the last stage, a coast of less than one revolution, the single retro-burn, separation of the instrument module,
// ballistic entry, and the landing — the cosmonaut ejecting at 7 km to land separately.
// The capsule has no lift and no way to steer: where it comes down is fixed by when the retro-engine fires. That time is
// found here so the capsule lands by the recorded place; the mission's notes say how it compares with the recorded time.
// Orbits are integrated with Earth's J2 oblateness (leo.js).
// ============================================================================
const isEarthOrbit = cfg => /^(leo|orbit-capsule)/.test(cfg.profile || ''); // flights that stay in low Earth orbit: the Shuttle's, and the capsule's
function planCapsuleOrbit(cfg, progress = () => { }) {
  const M = new Mission(cfg), H = 3600, t0 = M.t0;
  const L = LAUNCHERS[cfg.launcher], SC = JSON.parse(JSON.stringify(SPACECRAFT[cfg.spacecraft])), P = new Propulsion(SC), S = LAUNCH_SITES[cfg.site];
  const ship = M.addObj(new MObject('ship', cfg.shipName || SC.name, { primary: true, crew: cfg.crew || 0, model: SC.model, color: '#ffd166' }));
  const capId = SC.capsule, cap = SC.modules[capId], engId = SC.prop.orbiter, eng = P.engineOf(engId), mdot = eng.thrust / (eng.isp * G0);
  const land = cfg.landing || null, R = cfg.retro || {};
  // ---------------- launch ----------------
  const incl = cfg.incl ?? 65;
  const azI = Math.asin(clamp(Math.cos(incl * DEG) / Math.cos(S.lat * DEG), -1, 1)) * RAD;
  const normal = planeNormalFromAz('earth', S.lat, S.lon, t0, azI);
  progress('Solving the ascent: boosters, core, third stage…');
  const LP = launchPhase(M, cfg, L, scTotalMass(SC), normal, { ship });
  M.notes.push(`Launch azimuth ${azI.toFixed(1)}° (inertial, north-east) for an orbit inclined ${incl.toFixed(2)}° to the equator.`);
  if (!LP.ok) { M.warnings.push(`The ${L.name} cannot reach orbit with this spacecraft.`); M.failed = 'ascent'; M.finalize(); return M; }
  const asc = LP.asc;
  let t = asc.t, y = [...asc.r, ...asc.v, asc.m];
  const st = () => ({ r: [y[0], y[1], y[2]], v: [y[3], y[4], y[5]] });
  const coast = (tEnd, phase, extra) => { if (tEnd <= t + 1e-6) return null; const res = leoInt(t, y, tEnd); ship.add(resToSeg(res, phase, extra)); t = res.tEnd; y = Array.from(res.y[res.y.length - 1]); return res; };
  const llOf = (r, tt) => subPointLL('earth', r, tt);
  // ---------------- separation from the last stage ----------------
  const tIns = asc.t, tSep = tIns + (cfg.sepAfter ?? 10);
  coast(tSep, 'orbit insertion — on the third stage');
  {
    const up = asc.upper, mUp = up ? up.dry + up.propLeft : 0, sv = st();
    const us = M.addObj(new MObject('upper', up ? up.name : 'Last stage', { kind: 'stage', model: 'stage', color: '#aaa' }));
    us.setConfig(tSep, 'stage', { key: 'stage', launcher: cfg.launcher, stage: L.stages.length - 1 });
    us.add(resToSeg(leoInt(tSep, [...sv.r, ...vadd(sv.v, vscale(vunit(sv.v), -0.0008)), mUp], tSep + 3 * H, {}), 'spent stage'));
    y[6] = P.massOf(SC.orbiter);
    ship.setConfig(tSep, 'sc', { key: 'sc', sc: SC.model, parts: ['capsule', 'service'], deployT: tSep });
    const el = rv2coe(sv.r, sv.v, MU_E), per = TAU * Math.sqrt(el.a ** 3 / MU_E) / 60;
    M.ev(tSep, 'ship', 'Separation from the third stage', `${cfg.sepDesc || 'The spacecraft separates and is in orbit.'} Orbit ${Math.round(el.rp - R_E)} × ${Math.round(el.ra - R_E)} km, inclined ${incl.toFixed(2)}°, one revolution every ${per.toFixed(1)} minutes.`, 'sep');
    M.summary.orbit = { hp: el.rp - R_E, ha: el.ra - R_E, incl, period: per };
  }
  for (const e of cfg.scripted || []) M.ev(t0 + e.met * 60, 'ship', e.name, e.desc, e.kind || 'info');
  // ---------------- the retro-burn, timed so the capsule comes down by the recorded place ----------------
  progress('Timing the retro-burn…');
  const dur = Math.min(R.dur ?? 42, P.tankOf(engId).propLeft / mdot), sepDelay = R.sepDelay ?? 10, EI = cfg.entryAlt ?? 100;
  const yOrb0 = [...y], tOrb0 = t;
  const evAlt = h => ({ name: 'alt', dir: -1, terminal: true, g: (tt, yy) => Math.hypot(yy[0], yy[1], yy[2]) - (R_E + h) });
  const entryOf = (tE, yE, m, chute) => simulateEntry({ body: 'earth', t0: tE, r0: [yE[0], yE[1], yE[2]], v0: [yE[3], yE[4], yE[5]], m0: m, diam: cap.heat.diam, cd: cap.heat.cd, LD: 0, rn: cap.heat.rn, chutes: cap.heat.chutes, chute, maxTime: 3000 });
  // one whole return for a retro-burn starting at tIgn: the legs, the entry and the landing point
  const fly = tIgn => {
    const pre = leoInt(tOrb0, yOrb0, tIgn), y1 = Array.from(pre.y[pre.y.length - 1]);
    const law = localDirLaw([y1[0], y1[1], y1[2]], [y1[3], y1[4], y1[5]], vscale(vunit([y1[3], y1[4], y1[5]]), -1)); // against the direction of flight, held in the orbit's frame
    const burn = leoInt(tIgn, y1, tIgn + dur, { thrust: { T: eng.thrust, mdot, dir: law }, hmax: 2, h0: 0.5 }), y2 = Array.from(burn.y[burn.y.length - 1]);
    const toSep = leoInt(burn.tEnd, y2, burn.tEnd + sepDelay, { events: [evAlt(EI)] }), y3 = Array.from(toSep.y[toSep.y.length - 1]);
    const y3c = [...y3]; y3c[6] = P.massOf([capId]);
    const fall = leoInt(toSep.tEnd, y3c, toSep.tEnd + 2 * H, { events: [evAlt(EI)] });
    if (!fall.stopEvent && !toSep.stopEvent) return null;
    const tE = fall.stopEvent ? fall.stopEvent.t : fall.tEnd, yE = fall.stopEvent ? fall.stopEvent.y : fall.y[fall.y.length - 1];
    return { tIgn, pre, law, burn, toSep, y3, fall, tE, yE, ent: entryOf(tE, yE, y3c[6]) };
  };
  const miss = f => f && f.ent.landed ? gcAngle(f.ent.ll[0], f.ent.ll[1], land.lat, land.lon) * R_E : 1e5;
  let tRetro = t0 + (R.met ?? 78 * 60);
  if (land) { // a ballistic capsule's landing point slides along the ground track with the burn's time: find the time that puts it nearest
    let best = null; for (let dt = -420; dt <= 420; dt += 60) { const d = miss(fly(tRetro + dt)); if (!best || d < best.d) best = { dt, d }; }
    tRetro += goldenMin(dt => miss(fly(tRetro + dt)), best.dt - 60, best.dt + 60, 22).x;
  }
  const F = fly(tRetro);
  if (!F || !F.ent.landed) { M.warnings.push('The retro-burn does not bring the capsule down.'); coast(tOrb0 + 2 * H, 'in orbit'); M.failed = 'retro'; M.finalize(); return M; }
  // ---------------- lay the flight down ----------------
  ship.add(resToSeg(F.pre, cfg.orbitPhase || 'in orbit'));
  const dvA = dvForProp(F.burn.y[0][6], F.burn.y[0][6] - F.burn.y[F.burn.y.length - 1][6], eng.isp) * 1000, used = F.burn.y[0][6] - F.burn.y[F.burn.y.length - 1][6];
  P.tankOf(engId).propLeft -= used;
  ship.add(resToSeg(F.burn, 'retro-burn', { stage: engId }, { T: eng.thrust, law: F.law }));
  M.burn({ name: 'Retro-burn', t: tRetro, dur, dv: dvA, engine: eng.name, isp: eng.isp, prop: used, m0: F.burn.y[0][6], obj: 'ship', propType: eng.prop });
  { const ll = llOf([F.burn.y[0][0], F.burn.y[0][1], F.burn.y[0][2]], tRetro);
    M.ev(tRetro, 'ship', 'Retro-burn', `${cfg.retroDesc || 'The braking engine fires against the direction of flight.'} ${eng.name}: ${fmtDur(dur)}, Δv ${Math.round(dvA)} m/s, over ${oceanName(ll[0], ll[1])} (${fLatLon(ll)}).`, 'burn', { dv: dvA }); }
  ship.add(resToSeg(F.toSep, R.sepPhase || 'after the retro-burn'));
  const tMod = F.toSep.tEnd, yM = F.y3;
  { // the instrument module, let go: it follows the capsule down and breaks up
    const im = M.addObj(new MObject('sm', SC.modules[engId].name, { kind: 'stage', model: SC.model, color: '#b9a3ff' }));
    im.setConfig(tMod, 'sc', { key: 'sc', sc: SC.model, parts: ['service'] });
    const ri = leoInt(tMod, [yM[0], yM[1], yM[2], yM[3] * 0.99998, yM[4] * 0.99998, yM[5] * 0.99998, P.massOf([engId])], tMod + 2 * H, { events: [evAlt(70)] });
    im.add(resToSeg(ri, 'instrument module — burns up'));
    ship.setConfig(tMod, 'capsule', { key: 'capsule', sc: SC.model });
    M.ev(tMod, 'ship', 'Instrument module separates', R.sepDesc || 'The descent module separates from the instrument module, which burns up.', 'sep');
  }
  ship.add(resToSeg(F.fall, 'falling toward the atmosphere'));
  const ent = F.ent, tE = F.tE, yE = F.yE;
  const vEI = vnorm(vsub([yE[3], yE[4], yE[5]], vcross(bodyOmegaEcl('earth', tE), [yE[0], yE[1], yE[2]])));
  M.ev(tE, 'ship', `Entry (${EI} km)`, `The sphere meets the air at ${Math.hypot(yE[3], yE[4], yE[5]).toFixed(2)} km/s, flight-path angle ${fpaDeg([yE[0], yE[1], yE[2]], [yE[3], yE[4], yE[5]]).toFixed(2)}°. It has no lift: drag alone slows it, and it turns heavy-side forward by itself.`, 'entry');
  ship.add(new SampleSeg('earth', ent.samples, { phase: 'entry' }));
  for (const e of ent.events) M.ev(e.t, 'ship', e.name, e.desc, e.kind);
  M.ev(ent.tPeakHeat, 'ship', 'Peak heating', `Stagnation heat flux ≈ ${ent.maxHeat.toFixed(0)} W/cm² (Sutton–Graves estimate). The whole sphere is coated in ablative material, since any side may face forward.`, 'heat');
  M.ev(ent.tPeakG, 'ship', 'Peak deceleration', `${ent.maxG.toFixed(1)} g — a ballistic entry is harder on the body than a lifting one.`, 'gload');
  ship.setConfig(ent.tPeakHeat, 'capsule', { key: 'capsule', sc: SC.model, charred: true });
  const ej = ent.events.find(e => /ejects/.test(e.name)), tChute = ent.samples.find(s => s.chute >= 2)?.t;
  if (ej) ship.setConfig(ej.t, 'capsule', { key: 'capsule', sc: SC.model, charred: true, hatch: false });
  if (tChute) ship.setConfig(tChute, 'capsule', { key: 'capsule', sc: SC.model, charred: true, hatch: !ej, chutes: 2 });
  const d = land ? miss(F) : 0;
  M.ev(ent.t, 'ship', cfg.landName || 'Landing', `${cfg.landDesc || 'The capsule lands under its parachute.'} ${ent.ll[0].toFixed(2)}°, ${ent.ll[1].toFixed(2)}°${land ? ` — ${d.toFixed(0)} km from ${land.name}` : ''}; it comes down at ${ent.vTD.toFixed(0)} m/s.`, 'landing');
  ship.setConfig(ent.t, 'capsule', { key: 'capsule', sc: SC.model, charred: true, hatch: !ej, landed: true });
  ship.add(new SurfaceSeg('earth', ent.t, ent.t + 0.5 * H, ent.ll[0], ent.ll[1], 0, P.massOf([capId]), { extra: { phase: 'recovery' } }));
  // ---------------- the cosmonaut, from the ejection to the ground ----------------
  if (ej) {
    const pilot = M.addObj(new MObject('pilot', cfg.pilotName || 'Cosmonaut', { kind: 'craft', model: SC.model, color: '#ff9f43', crew: 1 }));
    // out in the seat under a small stabilising parachute; at 4 km the seat falls away and the main canopy opens
    pilot.setConfig(ej.t, 'sc', { key: 'sc', sc: SC.model, parts: ['pilot', 'seat'], chutes: 1 });
    const pe = simulateEntry({ body: 'earth', t0: ej.t, r0: ej.r, v0: ej.v, m0: cfg.pilotMass ?? 120, diam: 1.64, cd: 1.0, LD: 0, rn: 0.5, chutes: 'vostok', chute: { alt: cfg.pilotMainAlt ?? 4, area: cfg.pilotChute ?? 45, eject: null }, maxTime: 2400 });
    const pm = pe.samples.find(q => q.chute >= 2);
    if (pm) { pilot.setConfig(pm.t, 'sc', { key: 'sc', sc: SC.model, parts: ['pilot'], chutes: 2 }); M.ev(pm.t, 'pilot', 'Main parachute', `At ${(cfg.pilotMainAlt ?? 4)} km the seat falls away and the cosmonaut's own canopy opens.`, 'chute'); }
    pilot.add(new SampleSeg('earth', pe.samples, { phase: 'under the parachute' }));
    pilot.setConfig(pe.t, 'sc', { key: 'sc', sc: SC.model, parts: ['pilot'], landed: true });
    pilot.add(new SurfaceSeg('earth', pe.t, Math.max(pe.t + 600, ent.t + 0.5 * H), pe.ll[0], pe.ll[1], 0, cfg.pilotMass ?? 120, { extra: { phase: 'on the ground' } }));
    M.ev(pe.t, 'pilot', cfg.pilotLandName || 'The cosmonaut lands', `${cfg.pilotLandDesc || 'The cosmonaut lands by parachute.'} ${fmtDur(pe.t - ent.t)} after the capsule, ${(gcAngle(pe.ll[0], pe.ll[1], ent.ll[0], ent.ll[1]) * R_E).toFixed(1)} km from it; ${fmtDur(pe.t - t0)} after liftoff.`, 'landing');
    M.summary.pilot = { t: pe.t - t0, ll: pe.ll, vTD: pe.vTD };
  }
  if (R.met != null) M.notes.push(`Retro-burn at T+${fmtDur(tRetro - t0)}, timed so the capsule comes down ${d.toFixed(0)} km from ${land ? land.name : 'the target'}; the recorded time was T+${fmtDur(R.met)}. The difference is the simulated orbit's: a capsule with no lift lands wherever the burn's timing puts it, 8 km further along for every second.`);
  M.phase(tIns, tRetro, cfg.orbitPhaseName || 'In orbit', '#4ea8de');
  M.phase(tRetro, tE, 'Retro-burn & descent', '#f15bb5');
  M.phase(tE, ent.t, 'Entry & landing', '#ff5d5d');
  M.summary.entry = { vEI, maxG: ent.maxG, maxHeat: ent.maxHeat, miss: d, ll: ent.ll, tRetro: tRetro - t0, tLand: ent.t - t0 };
  M.finalize();
  return M;
}

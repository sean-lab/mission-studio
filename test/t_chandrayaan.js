// Chandrayaan-3: the simulated flight against the recorded one (ISRO's published orbits and dates)
require('./load');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
const M = planScenario(scenarioById('chandrayaan3').cfg, () => { }), t0 = M.t0, day = t => (t - t0) / 86400;
const B = n => M.burns.find(b => b.name.includes(n)), E = n => M.events.find(e => e.name.includes(n));
const orbit = e => { const m = /→ ([\d,]+) × ([\d,]+) km/.exec(e.desc); return m ? [+m[1].replace(/,/g, ''), +m[2].replace(/,/g, '')] : [NaN, NaN]; };
console.log('Chandrayaan-3'); for (const b of M.burns) console.log('   ', fmtUTC(b.t), b.name.padEnd(38), b.dv.toFixed(1).padStart(7), 'm/s', fmtDur(b.dur));
ok(!M.failed && M.warnings.length === 0, 'no failure, no warnings: ' + M.warnings.join(' | '));
ok(Math.abs(M.summary.injection.hp - 170) < 15 && Math.abs(M.summary.injection.ha - 36500) < 800, `injection ${M.summary.injection.hp.toFixed(0)} × ${M.summary.injection.ha.toFixed(0)} km (recorded 170 × 36,500)`);
ok(Math.abs(M.summary.injection.incl - 21.3) < 2, `inclination ${M.summary.injection.incl.toFixed(1)}° (recorded 21.3°)`);
const rec = [['manoeuvre 1', 1.0, 173, 41762], ['manoeuvre 2', 2.8, 226, 41603], ['manoeuvre 3', 4.0, 228, 51400], ['manoeuvre 4', 6.0, 233, 71351]];
for (const [n, d, hp, ha] of rec) { const e = E('Earth-bound ' + n), o = orbit(e); ok(Math.abs(day(e.t) - d) < 0.4 && Math.abs(o[0] - hp) < 15 && Math.abs(o[1] - ha) < 400, `Earth-bound ${n}: day ${day(e.t).toFixed(2)}, ${o[0]} × ${o[1]} km (recorded day ${d}, ${hp} × ${ha})`); }
{ const e = E('Earth-bound manoeuvre 5'), o = orbit(e); ok(Math.abs(day(e.t) - 11.0) < 0.4 && Math.abs(o[1] - 127603) < 8000, `Earth-bound manoeuvre 5: day ${day(e.t).toFixed(2)}, apogee ${o[1]} km (recorded day 11.0, 127,603; trimmed here to time the injection)`); }
const tli = B('TLI'); ok(Math.abs(day(tli.t) - 17.4) < 0.5 && tli.dv > 140 && tli.dv < 200 && Math.abs(tli.dur / 60 - 21) < 4, `injection on day ${day(tli.t).toFixed(2)}, Δv ${tli.dv.toFixed(0)} m/s, ${(tli.dur / 60).toFixed(1)} min (recorded day 17.4, about 21 min)`);
ok(B('MCC').dv < 25, `mid-course correction ${B('MCC').dv.toFixed(1)} m/s`);
const loi = B('LOI-1'); ok(Math.abs(day(loi.t) - 22.2) < 0.5 && Math.abs(loi.dur / 60 - 30) < 6, `lunar orbit insertion on day ${day(loi.t).toFixed(2)}, ${(loi.dur / 60).toFixed(1)} min (recorded day 22.2, 1,835 s)`);
{ const e = E('Lunar-bound manoeuvre 4'), o = orbit(e); ok(o[0] > 100 && o[0] < 170 && Math.abs(o[1] - 163) < 15, `before separation ${o[0]} × ${o[1]} km (recorded 153 × 163)`); }
ok(Math.abs(day(E('Lander module separates').t) - 33.95) < 0.1, `lander separates on day ${day(E('Lander module separates').t).toFixed(2)} (recorded 33.9)`);
const L = M.summary.landing; ok(L.miss < 0.5, `touchdown ${L.miss.toFixed(2)} km from 69.373°S 32.319°E`);
ok(Math.abs((L.t - t0) / 3600 - 963.46) < 1.2, `touchdown at T+${((L.t - t0) / 3600).toFixed(2)} h (recorded T+963.46 h)`);
const pd = B('Powered descent'); ok(Math.abs(pd.dur / 60 - 19) < 3, `powered descent ${(pd.dur / 60).toFixed(1)} min (recorded about 19)`);
const pm = M.obj('ship'), used = M.burns.filter(b => b.obj === 'ship').reduce((s, b) => s + b.prop, 0); ok(used < 1696, `propulsion module used ${used.toFixed(0)} of 1,696 kg`);
ok(pd.prop + B('DOI').prop < 1132, `lander used ${(pd.prop + B('DOI').prop).toFixed(0)} of 1,132 kg`);
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);

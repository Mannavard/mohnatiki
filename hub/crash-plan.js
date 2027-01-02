// Мелочи для расписаний сцен: зажать, сгладить, доля времени, пружинка, ровный случай. Расписания: sail-plan.js, find-plan.js, tales-view.js.
const CrashPlan = (() => {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = q => { q = clamp(q); return q * q * (3 - 2 * q); }, lerp = (a, b, q) => a + (b - a) * q, at = (t, a, b) => clamp((t - a) / (b - a));
  const back = q => { q = clamp(q); const c = 2.2; return 1 + (c + 1) * (q - 1) ** 3 + c * (q - 1) ** 2; }; // выскочил, проскочил и вернулся
  const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  return { clamp, ease, lerp, at, back, rnd };
})();
if (typeof module !== 'undefined') module.exports = CrashPlan;

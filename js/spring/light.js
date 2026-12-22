// ---------- Light: follows the real clock ----------
const LIGHTS = {
  dawn: { tint: [0.87, 0.77, 0.91], sun: 0.56, veil: [255, 161, 168, 0.18], glow: 0.36, flies: 0.14 },
  morning: { tint: [1, 0.95, 0.9], sun: 0.85, veil: [255, 196, 180, 0.08], glow: 0, flies: 0 },
  day: { tint: [1, 1, 1], sun: 1, veil: [255, 255, 255, 0], glow: 0, flies: 0 },
  afternoon: { tint: [1.12, 0.99, 0.89], sun: 0.94, veil: [255, 206, 125, 0.07], glow: 0.04, flies: 0 },
  sunset: { tint: [1.26, 0.92, 0.8], sun: 0.8, veil: [246, 140, 120, 0.16], glow: 0.55, flies: 0.3 },
  twilight: { tint: [0.72, 0.63, 0.89], sun: 0.45, veil: [101, 69, 147, 0.33], glow: 0.92, flies: 0.85 },
  night: { tint: [0.4, 0.4, 0.66], sun: 0.3, veil: [34, 24, 70, 0.40], glow: 1, flies: 1 },
};
// Open-Meteo gives times on the town's clock. Keep them on this phone only.
// Without a forecast, follow the phone's clock with a six o'clock dawn.
const daylight = (() => {
  let days = [], offset = 0;
  const take = (data) => {
    offset = (Number(data.utc_offset_seconds) || 0) * 1000;
    days = (data.daily.sunrise || []).map((rise, i) => ({
      rise: Date.parse(rise + 'Z') - offset,
      set: Date.parse(data.daily.sunset?.[i] + 'Z') - offset,
    }));
  };
  const hours = (ms) => {
    const midnight = Math.floor((ms + offset) / 864e5) * 864e5 - offset;
    const today = days.find(({ rise, set }) => rise >= midnight && set < midnight + 864e5 && set > rise);
    if (today) return [ms, today.rise, today.set].map((v) => (v - midnight) / 36e5);
    const d = new Date(ms);
    return [d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600, 6, 18.5];
  };
  return { take, hours };
})();
const mixLight = (a, b, f) => {
  const mix = (x, y) => x + (y - x) * f;
  return { tint: a.tint.map((v, i) => mix(v, b.tint[i])), sun: mix(a.sun, b.sun), veil: a.veil.map((v, i) => mix(v, b.veil[i])), glow: mix(a.glow, b.glow), flies: mix(a.flies, b.flies) };
};
const clockLight = (ms = Date.now()) => {
  const [h, rise, set] = daylight.hours(ms), span = set - rise;
  const stops = [
    [Math.max(0, rise - 1), 'night'], [rise, 'dawn'], [rise + span * .11, 'morning'],
    [rise + span * .4, 'day'], [rise + span * .66, 'day'], [rise + span * .88, 'afternoon'],
    [set, 'sunset'], [set + Math.min(.55, (24 - set) / 2), 'twilight'], [Math.min(24, set + 1.35), 'night'],
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    const [h0, k0] = stops[i], [h1, k1] = stops[i + 1];
    if (h >= h0 && h < h1) {
      const f = (h - h0) / (h1 - h0);
      return mixLight(LIGHTS[k0], LIGHTS[k1], f * f * (3 - 2 * f));
    }
  }
  return LIGHTS.night;
};
// Adding ?light=night (or morning, day, sunset) to the address previews that time of day.
const preview = LIGHTS[new URLSearchParams(location.search).get('light')];
// Real weather where this phone is (worked out further down): rain or a storm greys the light.
let weather = { kind: null, strength: 0 };
// The rest of the sky, for the spring to show too: how cloudy (0 to 1), fog, wind (0 to 1), sun, and a
// hot day (30° or more). ?sky=cloudy (or fog, windy, hot) previews each.
const skyAsked = new URLSearchParams(location.search).get('sky');
let sky = { cloud: skyAsked === 'cloudy' ? 1 : 0, fog: skyAsked === 'fog', wind: skyAsked === 'windy' ? 1 : 0, sun: skyAsked === 'hot', hot: skyAsked === 'hot' };
// The temperature outside, for dressing; ?temp=30 previews it.
const tempAsked = new URLSearchParams(location.search).get('temp');
let airTemp = tempAsked !== null && Number.isFinite(Number(tempAsked)) ? Number(tempAsked) : null;
const GLOOM = { tint: [0.78, 0.83, 0.92], sun: 0.35, veil: [105, 118, 145, 0.24] };
const weathered = (l) => (weather.kind
  ? mixLight(l, { ...GLOOM, glow: l.glow, flies: 0 }, weather.kind === 'storm' ? 0.75 : (weather.kind === 'snow' ? 0.25 : 0.5) * weather.strength)
  : l);
const targetLight = () => weathered(preview || clockLight());
let light = targetLight(), goalLight = light, nextLightCheck = 0;

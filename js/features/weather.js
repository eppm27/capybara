// ---------- Real weather where you are: rain, a storm, or snow ----------
// The phone is asked where it is (roughly, to about 10 km) once, and the free Open-Meteo service
// gives the weather there; no account. ?weather=drizzle (or rain, downpour, storm, hail, snow) previews it.
const weatherAsked = new URLSearchParams(location.search).get('weather');
const WEATHER_PREVIEWS = { drizzle: 53, rain: 63, downpour: 65, storm: 95, hail: 99, snow: 73 };
// How hard it's raining, by the weather's code: drizzle barely, light rain and showers a little, then
// moderate, then heavy (freezing rain counts as rain).
const RAIN_STRENGTH = { 51: 0.2, 53: 0.3, 55: 0.4, 56: 0.25, 57: 0.4, 61: 0.5, 63: 0.75, 65: 1, 66: 0.5, 67: 1, 80: 0.5, 81: 0.75, 82: 1 };
const weatherOf = (code) => {
  if ([95, 96, 99].includes(code)) return { kind: 'storm', strength: 1, hail: code !== 95 };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { kind: 'snow', strength: [71, 77, 85].includes(code) ? 0.5 : 1 };
  if (RAIN_STRENGTH[code]) return { kind: 'rain', strength: RAIN_STRENGTH[code] };
  return { kind: null, strength: 0 };
};
let rain = [], splashes = [], nextRain = 0, flashAt = -9, nextFlash = 0, rumbleAt = -9;
const place = () => { try { return JSON.parse(saved.get('place') || 'null'); } catch { return null; } };
const findPlace = () => new Promise((resolve) => {
  if (!navigator.geolocation) { resolve(null); return; }
  saved.set('placeAsked', String(Date.now()));
  navigator.geolocation.getCurrentPosition((pos) => {
    const p = { lat: Math.round(pos.coords.latitude * 10) / 10, lon: Math.round(pos.coords.longitude * 10) / 10, at: Date.now() };
    saved.set('place', JSON.stringify(p));
    resolve(p);
  }, (err) => {
    // Turned down (iPhones can't always say so beforehand): the card offers picking a town instead.
    if (err && err.code === 1) { locationOff = true; renderSkies(); }
    resolve(null);
  }, { enableHighAccuracy: false, maximumAge: 6 * 3600e3, timeout: 20000 });
});

let weatherAt = 0;
const checkWeather = async () => {
  if (WEATHER_PREVIEWS[weatherAsked]) { weather = weatherOf(WEATHER_PREVIEWS[weatherAsked]); goalLight = targetLight(); return; }
  let p = place(), state = null;
  try { state = (await navigator.permissions.query({ name: 'geolocation' })).state; } catch {}
  if (state) locationOff = state === 'denied';
  // A town picked by hand stays put; the phone's location isn't asked for.
  if (p && p.town) { await fetchWeather(p); return; }
  if (locationOff) { renderSkies(); return; }
  const askedAt = Number(saved.get('placeAsked') || 0);
  // Only asks the person once a day at most; once allowed, it just looks again now and then.
  // Some iPhones can't say whether location is allowed; once it's been given, it's looked at again
  // every six hours or so all the same, rather than staying wherever it was first found.
  const old = p && Date.now() - p.at > 6 * 3600e3;
  const allowed = state === 'granted' || (state === null && p && Date.now() - askedAt > 6 * 3600e3);
  if ((allowed && (!p || old)) || (!p && Date.now() - askedAt > 864e5)) p = (await findPlace()) || p;
  if (!p) return;
  await fetchWeather(p);
};
const fetchWeather = async (p) => {
  try {
    // Now, for the spring's own weather, and today and tomorrow for the card below it.
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=weather_code,temperature_2m,apparent_temperature,is_day,wind_gusts_10m`
      + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunset'
      + '&hourly=temperature_2m,apparent_temperature,precipitation_probability,uv_index,wind_gusts_10m,weather_code,is_day&timezone=auto&forecast_days=8');
    const data = await res.json(), cur = data.current, code = cur.weather_code;
    weatherAt = Date.now();
    if (data.daily) takeForecast(data);
    if (tempAsked === null && Number.isFinite(cur.temperature_2m)) airTemp = cur.temperature_2m;
    weather = weatherOf(code);
    if (!skyAsked) {
      const day = cur.is_day !== 0, gust = Number(cur.wind_gusts_10m) || 0;
      sky = { cloud: code === 3 ? 1 : code === 2 ? 0.5 : 0, fog: code === 45 || code === 48, wind: gust >= 55 ? 1 : gust >= 38 ? 0.6 : 0,
        sun: day && code <= 1, hot: day && cur.temperature_2m >= 30 };
    }
    goalLight = targetLight();
  } catch {}
};
const startWeather = () => {
  if (document.getElementById('pair').open || document.getElementById('letter').open) { setTimeout(startWeather, 4000); return; }
  checkWeather();
};
setTimeout(startWeather, 3500);
setInterval(() => { if (document.visibilityState === 'visible') checkWeather(); }, 15 * 60 * 1000);
// Opened again after a while: what it's like outside now, not when it was last open.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && weatherAt && Date.now() - weatherAt > 10 * 60 * 1000) checkWeather();
});
const updateWeather = (t, dt) => {
  for (const c of clouds) { c.x += c.v * dt; if (c.x > VW + 300) { c.x = -300; c.y = rand(120, 480); } }
  for (const m of mist) { m.x += m.v * dt; if (m.x - m.r > VW) { m.x = -m.r; m.y = rand(60, 560); } }
  if (sky.hot) {
    // Round a wide ring near the rocks, a lap every couple of minutes, leaving little rings behind.
    const rx = VW / 2 - 175, ry = 150;
    duck.a += dt * 0.05;
    duck.x = VW / 2 + Math.cos(duck.a) * rx; duck.y = VH / 2 + 10 + Math.sin(duck.a) * ry;
    duck.heading = Math.atan2(Math.cos(duck.a) * ry, -Math.sin(duck.a) * rx);
    if (t > duck.wake && !reduce) { duck.wake = t + 1.4; addRipple(duck.x - Math.cos(duck.heading) * 26, duck.y - Math.sin(duck.heading) * 26, 0.16, t); }
  }
  const wet = weather.kind === 'rain' || weather.kind === 'storm';
  if (wet && !reduce) {
    // How hard: from a few fine drops of drizzle (0.2) to a downpour (1), and a storm harder still.
    const s = rainHard(), every = 1 / (10 + 110 * s * s);
    // Drizzle drifts down nearly straight; heavier rain, and wind, slant it; a storm drives it in.
    const lean = weather.kind === 'storm' ? 150 : 30 + 50 * s + 60 * sky.wind;
    if (nextRain < t - dt) nextRain = t - dt;
    while (nextRain < t) {
      const land = { x: rand(70, VW - 70), y: rand(80, 540) };
      const life = rand(0.35, 0.55) * (1.5 - 0.6 * Math.min(1, s));
      // In a storm with hail, some of it is little white stones.
      const hail = weather.hail && Math.random() < 0.22;
      rain.push({ x: land.x + lean, y: land.y - 300, tx: land.x, ty: land.y, age: 0, life: hail ? life * 0.8 : life, len: (9 + 14 * s) * rand(0.8, 1.2), hail });
      nextRain += every * rand(0.5, 1.5);
    }
  } else nextRain = t;
  for (const r of rain) r.age += dt;
  for (const r of rain) if (r.age >= r.life && !r.done) { r.done = true; splashes.push({ x: r.tx, y: r.ty, age: 0, hail: r.hail }); }
  rain = rain.filter((r) => !r.done);
  for (const sp of splashes) sp.age += dt;
  splashes = splashes.filter((sp) => sp.age < 0.5);
  // A storm: lightning now and then, and a moment later the thunder shivers the water.
  if (weather.kind === 'storm' && t > nextFlash) { if (nextFlash) { flashAt = t; rumbleAt = t + rand(0.5, 1.2); } nextFlash = t + rand(7, 18); }
  if (rumbleAt && t > rumbleAt) {
    rumbleAt = 0;
    if (!reduce) for (let i = 0; i < 5; i++) addRipple(rand(140, VW - 140), rand(140, 480), rand(0.5, 0.9), t + i * 0.08);
  }
};
// How hard it's raining, 0 to 1.3 (a storm).
const rainHard = () => (weather.kind === 'storm' ? 1.3 : weather.strength || 0.5);
const drawRain = () => {
  if (!rain.length && !splashes.length) return;
  // Fine and sparse in drizzle (mostly little rings on the water), longer and brighter as it gets heavier.
  const s = Math.min(1, rainHard());
  ctx.save();
  ctx.strokeStyle = `rgba(232,242,255,${(0.5 + 0.25 * s).toFixed(3)})`; ctx.lineWidth = 1.2 + 0.5 * s; ctx.lineCap = 'round';
  ctx.beginPath();
  for (const r of rain) {
    if (r.hail) continue;
    const u = r.age / r.life, x = r.x + (r.tx - r.x) * u, y = r.y + (r.ty - r.y) * u;
    const dx = ((r.x - r.tx) / 300) * r.len, dy = r.len;
    ctx.moveTo(x, y); ctx.lineTo(x + dx, y - dy);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(250,252,255,.92)';
  for (const r of rain) {
    if (!r.hail) continue;
    const u = r.age / r.life;
    ctx.beginPath(); ctx.arc(r.x + (r.tx - r.x) * u, r.y + (r.ty - r.y) * u, 2.4, 0, TAU); ctx.fill();
  }
  for (const sp of splashes) {
    const k = sp.age / 0.5;
    if (sp.hail) {
      // A hailstone hops once on the water and is gone.
      ctx.fillStyle = `rgba(250,252,255,${(0.9 * (1 - k)).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(sp.x + k * 6, sp.y - Math.sin(k * Math.PI) * 9, 2.2 * (1 - k * 0.5), 0, TAU); ctx.fill();
      continue;
    }
    ctx.strokeStyle = `rgba(240,248,255,${((0.5 + 0.2 * s) * (1 - k)).toFixed(3)})`; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 2 + k * (4 + 7 * s), 1 + k * (2 + 3 * s), 0, 0, TAU); ctx.stroke();
  }
  ctx.restore();
};
// A storm's lightning: a quick white flash over everything, now and then.
const drawFlash = (t) => {
  const k = t - flashAt;
  if (k < 0 || k > 0.45) return;
  const a = k < 0.08 ? 0.55 : k < 0.14 ? 0.15 : k < 0.2 ? 0.4 : 0.4 * (1 - (k - 0.2) / 0.25);
  ctx.fillStyle = `rgba(255,255,255,${Math.max(0, a).toFixed(3)})`;
  ctx.fillRect(0, 0, VW, VH);
};

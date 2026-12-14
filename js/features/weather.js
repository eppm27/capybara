// ---------- Real weather where you are: rain, a storm, or snow ----------
// The phone is asked where it is (roughly, to about 10 km) once, and the free Open-Meteo service
// gives the weather there; no account. ?weather=rain (or storm, snow) previews it.
const weatherAsked = new URLSearchParams(location.search).get('weather');
const WEATHER_KINDS = ['rain', 'storm', 'snow'];
const weatherOf = (code) => {
  if ([95, 96, 99].includes(code)) return { kind: 'storm', strength: 1 };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { kind: 'snow', strength: [71, 77, 85].includes(code) ? 0.5 : 1 };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return { kind: 'rain', strength: [51, 56, 61, 66, 80].includes(code) ? 0.5 : 1 };
  return { kind: null, strength: 0 };
};
let rain = [], splashes = [], nextRain = 0, flashAt = -9, nextFlash = 0;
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
  if (WEATHER_KINDS.includes(weatherAsked)) { weather = { kind: weatherAsked, strength: 1 }; goalLight = targetLight(); return; }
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
    const every = 1 / (weather.kind === 'storm' ? 110 : 45 + 55 * weather.strength);
    if (nextRain < t - dt) nextRain = t - dt;
    while (nextRain < t) {
      const land = { x: rand(70, VW - 70), y: rand(80, 540) };
      rain.push({ x: land.x + 70, y: land.y - 300, tx: land.x, ty: land.y, age: 0, life: rand(0.35, 0.55), len: rand(12, 20) });
      nextRain += every * rand(0.5, 1.5);
    }
  } else nextRain = t;
  for (const r of rain) r.age += dt;
  for (const r of rain) if (r.age >= r.life && !r.done) { r.done = true; splashes.push({ x: r.tx, y: r.ty, age: 0 }); }
  rain = rain.filter((r) => !r.done);
  for (const sp of splashes) sp.age += dt;
  splashes = splashes.filter((sp) => sp.age < 0.5);
  if (weather.kind === 'storm' && t > nextFlash) { if (nextFlash) flashAt = t; nextFlash = t + rand(7, 18); }
};
const drawRain = () => {
  if (!rain.length && !splashes.length) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(225,238,255,.6)'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
  ctx.beginPath();
  for (const r of rain) {
    const u = r.age / r.life, x = r.x + (r.tx - r.x) * u, y = r.y + (r.ty - r.y) * u;
    const dx = ((r.x - r.tx) / 300) * r.len, dy = r.len;
    ctx.moveTo(x, y); ctx.lineTo(x + dx, y - dy);
  }
  ctx.stroke();
  for (const sp of splashes) {
    const k = sp.age / 0.5;
    ctx.strokeStyle = `rgba(235,245,255,${(0.55 * (1 - k)).toFixed(3)})`; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 2 + k * 9, 1 + k * 4, 0, 0, TAU); ctx.stroke();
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

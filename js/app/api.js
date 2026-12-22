// ---------- Thinking of you ----------
// Holding a capybara sends a heart to the other one's phone, as a notification. Each phone joins once,
// with which of the two it belongs to and the 4-digit code; the server then gives it a pass of its own,
// kept on the phone, and remembers it.
const saved = {
  get: (k) => { try { return localStorage.getItem(`spring.${k}`); } catch { return null; } },
  set: (k, v) => { try { if (v == null) localStorage.removeItem(`spring.${k}`); else localStorage.setItem(`spring.${k}`, v); } catch {} },
};
let me = saved.get('me'), token = saved.get('token');
const paired = () => Boolean(me && token);
// Text from the other phone or the server, made safe to put in a page.
const esc = (v) => String(v).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const capyNamed = (name) => capys.find((c) => c.name === name);

const api = async (action, extra = {}) => {
  let res;
  try {
    res = await fetch('api/spring', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, token, ...extra }),
    });
  } catch {
    throw Object.assign(new Error('offline'), { reason: 'offline' });
  }
  let data = {};
  try { data = await res.json(); } catch {
    // A connection can drop after the headers but before the receipt arrives.
    if (res.ok) throw Object.assign(new Error('offline'), { reason: 'offline' });
  }
  if ([502, 503, 504].includes(res.status) && !data.error) data.error = 'offline';
  if (!res.ok) {
    // The server no longer knows this phone: the next hold asks to join again.
    if (data.error === 'device') { token = null; saved.set('token', null); }
    throw Object.assign(new Error(data.error || `status ${res.status}`), { reason: data.error || 'offline', why: data.why, data });
  }
  return data;
};

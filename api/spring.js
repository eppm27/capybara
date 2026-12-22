// The spring's little server, shared by Jonny's and Ellis's phones. Each thing the spring does has its
// own file in api/_features (moods, notes, flights, dinner and so on); this one only checks which phone
// is asking and hands the request to the feature it's for. To add a feature: give it a file there that
// exports `actions` (and `inbox`, if the phones should see something of it every time they look), and
// list it in FEATURES below.
//
// It needs these set in Vercel (Project → Settings → Environment Variables):
//   SPRING_PIN                           the 4-digit code each phone is asked for once
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY  the pair of keys notifications are signed with
//   KV_REST_API_URL, KV_REST_API_TOKEN   added by connecting an Upstash Redis database to the project
//   BLOB_READ_WRITE_TOKEN               optional private Blob store for new photos
//   TFNSW_API_KEY                        for the trains (opendata.transport.nsw.gov.au)
//   AERODATABOX_KEY                      for flights (AeroDataBox, through RapidAPI)
import { env, PEOPLE, otherOf, redis, reply, configured, deviceKey, pinTag, HERE_SECONDS, VERSION } from './_lib/core.js';
import * as devices from './_features/devices.js';
import * as love from './_features/love.js';
import * as lucky from './_features/lucky.js';
import * as moods from './_features/moods.js';
import * as outfits from './_features/outfits.js';
import * as notes from './_features/notes.js';
import * as weather from './_features/weather.js';
import * as trains from './_features/trains.js';
import * as flights from './_features/flights.js';
import * as dinner from './_features/dinner.js';
import * as flowers from './_features/flowers.js';
import * as keeps from './_features/keeps.js';
import * as recipes from './_features/recipes.js';
import * as christmas from './_features/christmas.js';
import * as newyear from './_features/newyear.js';
import * as play from './_features/play.js';
import * as plans from './_features/plans.js';
import * as letters from './_features/letters.js';
import * as photos from './_features/photos.js';
import * as garden from './_features/garden.js';

const FEATURES = [devices, love, lucky, moods, outfits, notes, weather, trains, flights, dinner, recipes, flowers, keeps, christmas, newyear,
  play, plans, letters, photos, garden];
const ACTIONS = Object.assign({}, ...FEATURES.map((f) => f.actions));

// Called when the app opens and every 20 seconds while it's on screen: it marks this one as here and
// says whether the other one is too. A phone that says which version it has is only sent everything
// again when something has changed since (most looks change nothing); otherwise it gets everything
// each feature has to show.
const inbox = async ({ body, who, req, res }) => {
  const have = Number.isSafeInteger(body.ver) ? body.ver : null;
  const look = [['SET', `here:${who}`, Date.now(), 'EX', HERE_SECONDS], ['GET', `here:${otherOf(who)}`], ['GET', `news:${who}`], ['GET', VERSION]];
  const parts = FEATURES.filter((f) => f.inbox);
  const reads = parts.map((f) => f.inbox.reads(who));
  // Knowing nothing yet, it all comes in one trip; otherwise a small look first.
  const [, otherHere, news, ver, ...first] = await redis(...look, ...(have === null ? reads.flat() : []));
  const answer = { ok: true, who, key: env.VAPID_PUBLIC_KEY, together: Boolean(otherHere), news: Number(news) || 0, ver: Number(ver) || 0 };
  if (have !== null && have === answer.ver) return reply(res, 200, { ...answer, same: true });
  const values = have === null ? first : await redis(...reads.flat());
  let at = 0;
  for (const [i, f] of parts.entries()) {
    Object.assign(answer, await f.inbox.shape(values.slice(at, at + reads[i].length), who, req));
    at += reads[i].length;
  }
  return reply(res, 200, answer);
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  // The scheduler's link: /api/spring?refresh keeps the trips fresh (and asks for thirsty flowers to be
  // watered, and opens the New Year's wishes), and says only how it went.
  if (req.method === 'GET' && req.query && 'refresh' in req.query) {
    // Flights first (each is only looked up when it's due, night or day), then the trips.
    if (configured() && env.AERODATABOX_KEY) {
      for (const who of PEOPLE) { try { await flights.refreshFlight(who, req.headers.host); } catch (e) { console.error('flight', e.message); } }
    }
    if (configured()) { try { await notes.archiveDue(); } catch (e) { console.error('boats', e.message); } }
    if (configured()) { try { await letters.remindDue(req.headers.host); } catch (e) { console.error('letters', e.message); } }
    // Flowers left thirsty on their last evening: whoever has them is asked to water them.
    if (configured()) { try { await flowers.remindThirsty(req.headers.host); } catch (e) { console.error('thirsty', e.message); } }
    // Just after midnight on New Year's Day, both phones hear the wishes are open.
    if (configured()) { try { await newyear.midnight(req.headers.host); } catch (e) { console.error('new year', e.message); } }
    if (!configured() || !env.TFNSW_API_KEY) return reply(res, 503, { error: 'setup' });
    // Overnight, from half past one to four, there's hardly anything running: the scheduler's calls
    // rest, and a phone that's open then asks for its own refresh.
    const hhmm = Number(trains.sydneyNow().itdTime);
    if (hhmm >= 130 && hhmm < 400) return reply(res, 200, { ok: true, resting: true });
    try {
      const saved = await trains.refreshTrips();
      return reply(res, saved.why && !saved.at ? 502 : 200, { ok: !saved.why, routes: Object.keys(saved.routes || {}).length, at: saved.at, why: saved.why || undefined });
    } catch (e) {
      console.error('refresh', e.message);
      return reply(res, 500, { error: 'refresh' });
    }
  }
  if (req.method !== 'POST') return reply(res, 405, { error: 'post only' });
  if (!configured()) return reply(res, 503, { error: 'setup' });
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const { action } = body;
  try {
    if (action === 'join') return await devices.join({ body, req, res });

    // Everything else comes from a phone that has joined, and the server knows which of the two it is.
    if (typeof body.token !== 'string' || body.token.length > 100) return reply(res, 401, { error: 'device' });
    const [stored, epochNow] = await redis(['GET', deviceKey(body.token)], ['GET', 'devices:epoch']);
    let record = null;
    try { record = stored && stored.startsWith('{') ? JSON.parse(stored) : null; } catch {}
    const who = record && record.p === pinTag() && record.e === (Number(epochNow) || 0) ? record.who : null;
    if (!PEOPLE.includes(who)) {
      if (stored) await redis(['DEL', deviceKey(body.token)]);
      return reply(res, 401, { error: 'device' });
    }

    if (action === 'inbox') return await inbox({ body, who, req, res });
    if (typeof action === 'string' && Object.hasOwn(ACTIONS, action)) return await ACTIONS[action]({ body, who, req, res });
    return reply(res, 400, { error: 'action' });
  } catch (err) {
    console.error(err);
    return reply(res, 500, { error: 'server' });
  }
}

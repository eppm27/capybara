// ---------- Keepsakes ----------
// The notes you've read, the flowers you've been given and the dinners you made, kept for good. The
// card is one line; the book opens in a box and is fetched only then.
const keepsCard = document.getElementById('keeps-card');
const keepsDialog = document.getElementById('keeps');
const keepsList = document.getElementById('keeps-list');
const keepsOlder = document.getElementById('keeps-older');
let keepsHad = [], keepsShown = '';
const renderKeepsCard = () => {
  const html = paired()
    ? '<article class="card brief keepsakes"><button type="button" class="strip" aria-label="Keepsakes: open the book">'
      + '<i class="dot"></i><span class="title">Keepsakes</span><span class="detail">Notes, flowers and dinners</span><span class="side chev" aria-hidden="true">›</span></button></article>'
    : '';
  if (html === keepsShown) return;
  keepsShown = html; keepsCard.innerHTML = html; keepsCard.hidden = !html;
};
const keepDay = (at) => new Date(at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
const keepMonth = (at) => new Date(at).toLocaleDateString('en-AU', { month: 'long', year: 'numeric' });
const keepItem = (k) => {
  const day = keepDay(k.at);
  if (k.kind === 'note') {
    return `<li class="k note"><p>${esc(k.text)}</p><span>${k.from === me ? `To ${esc(k.to)}` : `From ${esc(k.from)}`} · ${day}</span></li>`;
  }
  if (k.kind === 'flowers' && Array.isArray(k.stems) && k.stems.length) {
    const art = bouquetSvg({ stems: k.stems, paper: k.paper, ribbon: k.ribbon, jar: !k.paper });
    const extra = [k.secret ? esc(k.secret) : '', k.tag ? `“${esc(k.tag)}”` : ''].filter(Boolean).join(' · ');
    return `<li class="k flowers"><span class="art">${art}</span><span class="words"><b>${k.from === me ? `For ${esc(k.to)}` : `From ${esc(k.from)}`}</b>`
      + `${extra ? `<span class="extra">${extra}</span>` : ''}<span>${k.stems.length === 1 ? flowerOf(k.stems[0].k).name : `${k.stems.length} flowers`} · ${day}</span></span></li>`;
  }
  if (k.kind === 'dish') {
    const r = recipeOf(k.recipe);
    return `<li class="k dish"><i class="dot cap" style="--cap:${r ? capsuleColour(r) : 'var(--pink)'}"></i><span class="words"><b>${esc(r ? r.name : k.name || 'Dinner')}</b><span>Made together · ${day}</span></span></li>`;
  }
  return '';
};
const renderKeeps = () => {
  if (!keepsHad.length) { keepsList.innerHTML = '<p class="empty">Nothing yet. Notes, flowers and dinners land here.</p>'; return; }
  let month = '', html = '';
  for (const k of keepsHad) {
    const m = keepMonth(k.at);
    if (m !== month) { html += `${month ? '</ol>' : ''}<h3>${m}</h3><ol>`; month = m; }
    html += keepItem(k);
  }
  keepsList.innerHTML = `${html}</ol>`;
};
const loadKeeps = async (from = 0) => {
  keepsOlder.disabled = true;
  try {
    const { keeps, more } = await api('keeps', { from });
    keepsHad = from ? [...keepsHad, ...keeps] : keeps;
    keepsOlder.hidden = !more;
    renderKeeps();
  } catch {
    if (!from) keepsList.innerHTML = '<p class="empty">Couldn’t open the book just now</p>';
  }
  keepsOlder.disabled = false;
};
const openKeeps = () => {
  if (keepsDialog.open) return;
  keepsOlder.hidden = true;
  if (!keepsHad.length) keepsList.innerHTML = '<p class="empty">Opening…</p>'; else renderKeeps();
  openPanel(keepsDialog);
  loadKeeps();
};
keepsCard.addEventListener('click', (e) => { if (e.target.closest('.strip')) openKeeps(); });
keepsOlder.addEventListener('click', () => loadKeeps(keepsHad.length));
document.getElementById('keeps-pressed').addEventListener('click', () => { keepsDialog.close(); openPressed(); });
document.getElementById('keeps-done').addEventListener('click', () => keepsDialog.close());
keepsDialog.addEventListener('click', (e) => { if (e.target === keepsDialog) keepsDialog.close(); });
renderKeepsCard();

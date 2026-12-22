// Each garden bed holds 28 memories, in the order they were planted.
const ourGarden = (() => {
  const box = document.getElementById('garden'), view = document.getElementById('garden-view');
  const status = box.querySelector('[role=status]');
  const line = journalCard('garden', 'Our garden', () => {
    if (!paired()) { openPair(); return; }
    openPanel(box);
    load(null);
  });
  const labels = { flowers: 'Bouquets', note: 'Boats', dish: 'Dinners', letter: 'Letters', wish: 'Wishes', photo: 'Photos' };
  let page = null, moments = [], request = 0, lastView = '';
  const landscape = (season, night, area) => {
    const [sky, hill, grass, tree] = {
      spring: ['#c7e9fa', '#bacf9b', '#91c79d', '#e5b1da'],
      summer: ['#ade4ef', '#abcf8b', '#79b98a', '#7aba71'],
      autumn: ['#ffdfc3', '#d9bf83', '#adb676', '#ed9562'],
      winter: ['#c6d9f1', '#e9f3fa', '#c7e5eb', '#94bfc5'],
    }[season];
    const fence = Array.from({ length: 19 }, (_, i) => `<path transform="translate(${i * 20 - 8} 96)" d="M0 23V0l5-5 5 5v23" fill="#fff3de"/>`).join('');
    const grove = area === 1 ? [10, 32, 59, 84].map((x, i) =>
      `<g transform="translate(${x},0) rotate(${i % 2 ? -6 : 5} 0 115)">
        <path d="M0 117V-8" stroke="#68a179" stroke-width="12"/>
        <path d="M-1 117V-8" stroke="#a9d28e" stroke-width="8" stroke-dasharray="27 3"/>
        <path d="M3 57q23-2 29-21Q9 39 3 57M-3 30q-21-5-23-17Q-7 15-3 30" fill="#518866"/>
      </g>`).join('') : `
      <g stroke="#c49771" stroke-width="11" fill="none" stroke-linecap="round"><path d="M37 127Q27 74 48 37M35 94L9 60M36 87L70 58"/></g>
      <g fill="${area === 2 ? '#68ac74' : area === 3 ? '#b5a2db' : tree}"><circle cx="14" cy="50" r="34"/><circle cx="44" cy="36" r="35"/><circle cx="66" cy="58" r="25"/></g>
      <path stroke="${area === 2 ? '#ffad4e' : '#fff5da'}" stroke-width="${area === 2 ? 12 : 6}" stroke-linecap="round" opacity=".85" d="M24 29l3-2M51 46l4 2M68 56l-1 3M10 64l4-1M45 19l4 2"/>`;
    return `<svg viewBox="0 0 340 265" aria-hidden="true">
      <defs><linearGradient id="garden-sky" x2="0" y2="1"><stop stop-color="${night ? '#302d62' : sky}"/><stop offset=".55" stop-color="${night ? '#b295c8' : '#fff5db'}"/></linearGradient></defs>
      <path fill="url(#garden-sky)" d="M0 0h340v265H0z"/>
      ${night ? '<path d="M269 28a24 24 0 1 0 11 32 21 21 0 0 1-11-32" fill="#fffad1"/>' :
        '<circle cx="258" cy="50" r="32" fill="#fff1a4"/><circle cx="258" cy="50" r="25" fill="#ffe590"/>'}
      <g opacity="${night ? .68 : 1}">
      <path fill="white" opacity=".85" d="M64 45a12 12 0 0 1 14-13 18 18 0 0 1 34 4 9 9 0 0 1 13 9zM201 69a12 12 0 0 1 15-12 14 14 0 0 1 26 5 8 8 0 0 1 11 7z"/>
      <path fill="${hill}" d="M0 79Q91 48 172 99Q272 58 340 91V265H0Z"/>
      <path stroke="#f7dec6" stroke-width="7" d="M0 103H340M0 115H340"/>${fence}
      <path fill="${grass}" d="M0 133Q96 102 177 119T340 113V265H0Z"/>
      <path fill="#f9dfb9" d="M165 116q47 27-3 63t59 86h-74q-46-59-5-90t14-59"/>
      ${grove}
      <g fill="#fff7e3"><ellipse cx="162" cy="141" rx="6" ry="3"/><ellipse cx="150" cy="179" rx="8" ry="4"/><ellipse cx="144" cy="207" rx="11" ry="6"/><ellipse cx="168" cy="238" rx="16" ry="8"/></g>
      </g>
      ${night ? `<path fill="#29234e" opacity=".3" d="M0 79Q91 48 172 99Q272 58 340 91V265H0Z"/>
      ${Array.from({ length: 15 }, (_, i) => `<circle class="firefly" style="animation-delay:${-i * .73}s" cx="${(i * 47 + 25) % 329}" cy="${24 + (i * 31) % 108}" r="1.9" fill="#fff48b"/>`).join('')}` : ''}
    </svg>`;
  };
  const occasion = (k, n) => {
    if (k?.at) {
      const d = homeNow(k.at), start = TOGETHER_DAY;
      const days = (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(start.y, start.m, start.d)) / 864e5;
      if (days > 0 && d.getDate() === start.d) return 'Anniversary';
      if (days > 0 && days % 100 === 0) return days + ' days together';
    }
    return n % 10 === 0 ? n + ' memories' : '';
  };
  const paint = ({ totals, flowers, rare, memories, bed = 0, beds = 1 }) => {
    const n = Object.values(totals).reduce((sum, v) => sum + v, 0);
    const season = SEASON_OF_MONTH[homeNow().getMonth()];
    const pool = [...new Set([...flowers, ...FLOWERS.filter((f) => f.grows === season).map((f) => f.kind)])];
    const night = clockLight().sun < .55;
    page = bed;
    moments = memories || [];
    const count = memories ? memories.length : Math.min(28, n);
    const signature = JSON.stringify([bed, beds, totals, moments, flowers, season, night, rare]);
    if (signature === lastView) return;
    lastView = signature;
    const spots = [0, 1, 2, 3].flatMap((row) => Array.from({ length: 7 }, (_, i) => {
      const x = [26, 67, 108, 193, 233, 273, 313][i] + Math.sin(i * 8 + row * 2) * 4;
      return { x, y: 121 + row * 38 + Math.cos(i * 3 + row) * 4, row };
    }));
    const planted = Array.from({ length: count }, (_, i) => {
      const { x, y, row } = spots[(11 * i + 9) % spots.length];
      const special = occasion(moments[i], bed * 28 + i + 1);
      const kind = special ? (special === 'Anniversary' ? 'waratah' : 'clover') :
        moments[i]?.stems?.[0]?.k || flowers[i] || (i % 11 === 6 && rare.length ? 'clover' : pool[(i + row) % pool.length]);
      const f = flowerOf(kind);
      return `<button type="button" data-flower="${esc(f.kind)}" data-i="${i}" aria-label="${esc(f.name)} · ${special || 'Memory ' + (bed * 28 + i + 1)}" style="left:${x / 3.4}%;top:${y / 2.65}%;width:${11 + row * .45}%;z-index:${row + 1}">${flowerSvg(f.kind, 42)}${special ? '<i aria-hidden="true">✦</i>' : ''}</button>`;
    }).join('');
    const detail = n ? n + (n === 1 ? ' moment planted' : ' moments planted') : 'A patch for the two of us';
    line(detail);
    const names = ['By the spring', 'Bamboo walk', 'Mandarin grove', 'Moon meadow'];
    view.innerHTML = `<div class="beds">${landscape(season, night, bed % names.length)}${planted}</div>
      ${beds > 1 ? `<div class="bed-steps"><button type="button" aria-label="Earlier bed" data-bed="${bed - 1}" ${bed ? '' : 'disabled'}>‹</button>
      <span>${names[bed % names.length]} · ${bed + 1} of ${beds}</span>
      <button type="button" aria-label="Next bed" data-bed="${bed + 1}" ${bed + 1 < beds ? '' : 'disabled'}>›</button></div>` : ''}
      <p class="garden-count">${detail} · ${season}</p>
      <div class="garden-key">${Object.entries(labels).filter(([key]) => totals[key]).map(([key, text]) => `<span>${text} <b>${totals[key]}</b></span>`).join('')}</div>`;
    status.textContent = count ? 'Tap a flower to revisit a memory' : 'Send flowers or open a boat to grow the first bloom';
  };
  view.onclick = (e) => {
    const step = e.target.closest('[data-bed]');
    if (step) { load(Number(step.dataset.bed)); return; }
    const b = e.target.closest('[data-flower]');
    if (!b) return;
    const f = flowerOf(b.dataset.flower);
    const i = Number(b.dataset.i), k = moments[i];
    const rare = occasion(k, page * 28 + i + 1);
    status.textContent = f.name + ' · ' + f.says + (rare ? ' · ' + rare : '');
    for (const flower of view.querySelectorAll('[data-flower]')) flower.setAttribute('aria-pressed', String(flower === b));
    if (!k) return;
    const day = new Date(k.at).toLocaleDateString('en-AU', { dateStyle: 'medium' });
    const story = document.createElement('span');
    story.className = 'garden-story';
    const title = k.kind === 'letter' ? 'Open when… ' + k.title : k.kind === 'removed' ? 'A photo once grew here' : k.from || k.by || 'Together';
    const words = k.text || k.caption || k.tag || k.name || k.stems?.map((s) => flowerOf(s.k).name).join(', ') || '';
    story.textContent = day + ' · ' + title + (words ? '\n' + words : '');
    status.append(story);
    const picture = k.kind === 'photo' ? k.id : k.photo;
    if (picture && !(k.unread && k.wrapped && k.to !== me)) {
      const see = document.createElement('button');
      see.textContent = 'See photo';
      see.onclick = () => scrapbook.view(picture, !!k.wrapped);
      status.append(see);
    }
  };
  const load = async (bed) => {
    const id = ++request;
    if (!lastView) status.textContent = 'Visiting the garden…';
    try {
      const data = await api('garden', { bed });
      if (id === request) paint(data);
    } catch { if (id === request) { lastView = ''; status.textContent = 'Try again when you’re online'; } }
  };
  const refresh = () => { if (!lastView) line('Grown from our memories'); if (box.open) load(page); };
  refresh();
  return { refresh };
})();

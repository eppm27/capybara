// ---------- Adding a recipe of your own to the capsule machine ----------
// Paste a link (the server reads the recipe off the page) or the recipe's words (the server sorts them
// into a name, what you'll need and the steps). You check it over, pick which of the corner's dishes it
// looks like, and it goes in the machine on both phones.
const recipeDialog = document.getElementById('recipe');
const rPaste = document.getElementById('recipe-paste'), rCheck = document.getElementById('recipe-check');
const rIn = document.getElementById('recipe-in'), rNote = document.getElementById('recipe-note'), rRead = document.getElementById('recipe-read');
const rcName = document.getElementById('rc-name'), rcMins = document.getElementById('rc-mins'), rcServes = document.getElementById('rc-serves');
const rcLooks = document.getElementById('rc-looks'), rcTags = document.getElementById('rc-tags');
const rcNeed = document.getElementById('rc-need'), rcSteps = document.getElementById('rc-steps');
const rcNote = document.getElementById('rc-note'), rcAdd = document.getElementById('rc-add');
// The corner's dishes, in words, for picking which one a recipe looks like.
const LOOK_NAMES = { bowl: 'Bowl', hotpot: 'Hotpot', ramen: 'Noodles', pho: 'Pho', cold: 'Cold', friedrice: 'Rice', chickenrice: 'Chicken', curry: 'Curry', dumplings: 'Dumplings', sushi: 'Sushi', eggs: 'Eggs', salad: 'Salad', roast: 'Roast', pumpkin: 'Pumpkin', burger: 'Burgers', quesadilla: 'Wraps', pizza: 'Pizza', pancakes: 'Pancakes', sweets: 'Sweets' };
let rDraft = { look: 'bowl', tags: new Set(), source: null };

const openRecipe = () => {
  if (!paired()) { openPair(); return; }
  if (gachaDialog.open) gachaDialog.close();
  rIn.value = ''; rNote.textContent = '';
  rPaste.hidden = false; rCheck.hidden = true;
  openPanel(recipeDialog);
};
// A pasted link on its own (with or without the https://).
const linkIn = (s) => {
  const t = s.trim();
  if (!t || /\s/.test(t)) return null;
  if (/^https?:[/][/]/i.test(t)) return t;
  return /^www[.]/i.test(t) ? `https://${t}` : null;
};
const READ_FAILS = {
  none: (link) => (link ? 'Couldn’t find a recipe on that page. Try pasting the words instead' : 'Couldn’t find a recipe in that'),
  page: () => 'That site won’t let it read the page. Copy the recipe’s words and paste them instead',
  link: () => 'That link doesn’t look right',
  wait: () => 'One moment, then try again',
  offline: () => 'No signal right now. Try again in a bit',
};
rRead.addEventListener('click', async () => {
  const text = rIn.value.trim();
  if (!text) { rIn.focus(); return; }
  const url = linkIn(text);
  rRead.disabled = true;
  rNote.textContent = url ? 'Reading the page…' : 'Sorting it out…';
  try {
    const { recipe } = await api(url ? 'recipeLink' : 'recipeText', url ? { url } : { text });
    rNote.textContent = '';
    showCheck(recipe);
  } catch (err) {
    rNote.textContent = (READ_FAILS[err.reason] || (() => 'That didn’t work. Try again'))(Boolean(url));
  } finally {
    rRead.disabled = false;
  }
});
document.getElementById('recipe-later').addEventListener('click', () => recipeDialog.close());

// ---- Checking it over ----
// Each dish as the corner serves it, small, on its plate.
const drawLook = (canvas, look, t) => {
  const c = sizeBox(canvas, 46, 46);
  c.translate(23, 23); c.scale(1.25, 1.25);
  c.fillStyle = 'rgba(120,90,80,.12)'; ellipse(c, 0.6, 1, 16.5, 16.5); c.fill();
  c.fillStyle = '#ffffff'; ellipse(c, 0, 0, 16.5, 16.5); c.fill();
  const was = ctx;
  ctx = c;
  try { DISH[look].served(t); } finally { ctx = was; }
};
const renderLooks = () => {
  if (!rcLooks.children.length) {
    rcLooks.replaceChildren(...Object.keys(LOOK_NAMES).filter((k) => DISH[k]).map((k) => {
      const b = document.createElement('button'), cv = document.createElement('canvas'), label = document.createElement('span');
      b.type = 'button'; b.dataset.look = k;
      label.textContent = LOOK_NAMES[k];
      b.append(cv, label);
      return b;
    }));
  }
  const t = now();
  for (const b of rcLooks.children) {
    b.setAttribute('aria-pressed', String(b.dataset.look === rDraft.look));
    drawLook(b.querySelector('canvas'), b.dataset.look, t);
  }
};
const renderRecipeTags = () => {
  rcTags.replaceChildren(...GACHA_TAGS.filter(([tag]) => tag !== 'slow').map(([tag, label]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.tag = tag; b.textContent = label;
    b.setAttribute('aria-pressed', String(rDraft.tags.has(tag)));
    return b;
  }));
};
const showCheck = (r) => {
  rDraft = { look: DISH[r.look] ? r.look : 'bowl', tags: new Set((r.tags || []).filter((t) => t !== 'slow')), source: r.source || null };
  rcName.value = r.name || '';
  rcMins.value = Number.isFinite(r.mins) ? r.mins : '';
  rcServes.value = Number.isFinite(r.serves) ? r.serves : '';
  rcNeed.value = (r.need || []).join('\n');
  rcSteps.value = (r.steps || []).join('\n');
  rcNote.textContent = '';
  rPaste.hidden = true; rCheck.hidden = false;
  renderLooks(); renderRecipeTags();
  recipeDialog.scrollTop = 0;
  // The row scrolls sideways: bring the one it guessed into view.
  const on = rcLooks.querySelector('[aria-pressed="true"]');
  rcLooks.scrollLeft = on ? on.offsetLeft - (rcLooks.clientWidth - on.offsetWidth) / 2 : 0;
};
rcLooks.addEventListener('click', (e) => {
  const b = e.target.closest('[data-look]');
  if (!b) return;
  rDraft.look = b.dataset.look;
  renderLooks();
});
rcTags.addEventListener('click', (e) => {
  const b = e.target.closest('[data-tag]');
  if (!b) return;
  if (rDraft.tags.has(b.dataset.tag)) rDraft.tags.delete(b.dataset.tag); else rDraft.tags.add(b.dataset.tag);
  renderRecipeTags();
});
document.getElementById('rc-back').addEventListener('click', () => { rCheck.hidden = true; rPaste.hidden = false; });
const linesOf = (el) => el.value.split('\n').map((l) => l.trim()).filter(Boolean);
rCheck.addEventListener('submit', async (e) => {
  e.preventDefault();
  const recipe = {
    name: rcName.value.trim(), mins: Math.round(Number(rcMins.value)), serves: rcServes.value ? Math.round(Number(rcServes.value)) : null,
    look: rDraft.look, tags: [...rDraft.tags], need: linesOf(rcNeed), steps: linesOf(rcSteps), source: rDraft.source,
  };
  const missing = !recipe.name ? [rcName, 'It needs a name']
    : !(recipe.mins >= 1 && recipe.mins <= 1440) ? [rcMins, 'How many minutes does it take?']
    : !recipe.need.length ? [rcNeed, 'What will you need?']
    : !recipe.steps.length ? [rcSteps, 'What are the steps?'] : null;
  if (missing) { rcNote.textContent = missing[1]; missing[0].focus(); return; }
  if (recipe.serves !== null && !(recipe.serves >= 1 && recipe.serves <= 50)) recipe.serves = null;
  rcAdd.disabled = true; rcNote.textContent = '';
  try {
    const { recipe: kept } = await api('recipeAdd', { recipe });
    takeCustom([...RECIPES.filter((r) => r.custom), kept]);
    recipeDialog.close();
    // Straight into the machine, open at the new recipe.
    openGacha();
    const r = recipeOf(kept.key);
    if (r) { showRecipe(r); gCardNote.textContent = 'It’s in the machine'; }
  } catch (err) {
    rcNote.textContent = err.reason === 'full' ? 'The machine is full. Take one out first'
      : err.reason === 'offline' ? 'No signal right now. Try again in a bit' : 'That didn’t work. Try again';
  } finally {
    rcAdd.disabled = false;
  }
});
recipeDialog.addEventListener('click', (e) => { if (e.target === recipeDialog) recipeDialog.close(); });
document.getElementById('gacha-add').addEventListener('click', openRecipe);

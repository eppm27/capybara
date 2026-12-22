// Shared photo book. Repainting on the phone strips the original file's
// metadata. Only small prints are loaded until a photo is opened.
const scrapbook = (() => {
  const tab = document.getElementById('photos'), grid = document.getElementById('prints');
  const form = document.getElementById('photo-form'), fields = document.getElementById('photo-fields');
  const photoDate = dayPicker(form, { now: homeNow, from: null });
  const file = form.querySelector('[type=file]'), status = tab.querySelector('[role=status]');
  const viewer = document.getElementById('print'), figure = viewer.querySelector('figure');
  const remove = document.getElementById('remove-print'), message = viewer.querySelector('p');
  const attach = document.getElementById('attach-print');
  const seal = document.getElementById('private-print'), hint = document.getElementById('boat-photo-note');
  const more = document.getElementById('photo-more'), favourites = document.getElementById('photo-stars');
  const tools = viewer.querySelector('.print-tools'), star = document.getElementById('print-star');
  const prev = document.getElementById('print-prev'), next = document.getElementById('print-next');
  const frame = document.getElementById('zoom-frame'), img = frame.querySelector('img'), zoom = document.getElementById('print-zoom');
  let ids = [], starsOnly = false, scale = 1, dx = 0, dy = 0;
  let attached = null, choosing = false, prepared = null, photo = null, request = 0, opening = 0, selection = 0;
  let revision = Number(saved.get('album.revision')) || 0;
  const label = (p) => new Date(p.date + 'T12:00:00').toLocaleDateString('en-AU', { dateStyle: 'medium' });
  const clear = () => {
    attached = null;
    attach.textContent = 'Add a photo from our book';
    seal.hidden = false;
    hint.textContent = '';
  };
  const select = (value) => {
    attached = value;
    attach.textContent = 'Photo attached · Remove';
    seal.hidden = true;
    hint.textContent = typeof value === 'object' ? 'Hidden until they open the boat. Then it joins our album.' : '';
  };
  attach.onclick = () => {
    if (attached) { clear(); return; }
    choosing = true;
    openKeeps('photos');
  };
  keepsDialog.addEventListener('close', () => { choosing = false; request++; grid.replaceChildren(); });
  const remember = (rev) => {
    if (rev === revision) return;
    revision = rev;
    saved.set('album.revision', String(rev));
    // A new or removed print can change today's “Remember this?”.
    keepsMemo = null;
    saved.set('keeps.memory', null);
    renderKeepsCard();
  };
  const load = async (append = false) => {
    const id = ++request;
    const from = append ? grid.childElementCount : 0;
    more.hidden = true;
    status.textContent = 'Opening our album…';
    try {
      const { photos, rev, limit, total = photos.length, ids: order, stars = [] } = await api('album', { from, starred: starsOnly });
      if (id !== request) return;
      remember(rev);
      ids = order || photos.map((p) => p.id);
      if (typeof attached === 'string' && !starsOnly && !ids.includes(attached)) clear();
      if (!append) grid.replaceChildren();
      more.hidden = from + photos.length >= total;
      for (const p of photos) {
        const b = document.createElement('button'), img = new Image(), caption = document.createElement('span');
        b.type = 'button';
        img.alt = label(p);
        img.loading = 'lazy';
        img.src = p.thumb;
        caption.textContent = p.caption || label(p);
        b.append(img, caption);
        if (stars.includes(p.id)) b.className = 'beloved';
        b.onclick = () => {
          if (!choosing) { view(p.id); return; }
          select(p.id);
          keepsDialog.close();
        };
        grid.append(b);
      }
      status.textContent = choosing ? 'Choose a photo for your boat' : starsOnly ? total + ' favourites'
        : total ? total + (limit ? ' of ' + limit : '') + ' photos' : 'Our first photo goes here';
    } catch {
      if (id !== request) return;
      grid.replaceChildren();
      status.textContent = 'Couldn’t reach the album. Try again online';
    }
  };
  more.onclick = () => load(true);
  favourites.onclick = () => {
    starsOnly = !starsOnly;
    favourites.setAttribute('aria-pressed', String(starsOnly));
    load();
  };
  const take = (info) => {
    if (info.rev === revision) return;
    remember(info.rev);
    if (keepsDialog.open && keepsTab === 'photos') load();
    else if (keepsDialog.open && keepsTab === 'book') loadKeeps();
    else keepsLoaded = false;
  };
  const moveImage = (newScale, x = 0, y = 0) => {
    scale = clamp(newScale, 1, 4);
    const fit = Math.min(frame.clientWidth / (img.naturalWidth || 1), frame.clientHeight / (img.naturalHeight || 1));
    const w = Math.max(0, (scale * fit * img.naturalWidth - frame.clientWidth) / 2);
    const h = Math.max(0, (scale * fit * img.naturalHeight - frame.clientHeight) / 2);
    dx = clamp(x, -w, w); dy = clamp(y, -h, h);
    img.style.transform = `translate(${dx}px,${dy}px) scale(${scale})`;
    zoom.textContent = scale > 1 ? 'Fit' : 'Zoom in';
  };
  zoom.onclick = () => moveImage(scale > 1 ? 1 : 2.5);
  frame.ondblclick = zoom.onclick;
  const pointers = new Map();
  let gesture;
  const distance = () => {
    const [a, b] = [...pointers.values()];
    return b ? Math.hypot(b.x - a.x, b.y - a.y) : 0;
  };
  frame.onpointerdown = (e) => {
    frame.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture = { x: e.clientX, y: e.clientY, dx, dy, scale, pinch: distance() };
  };
  frame.onpointermove = (e) => {
    if (!pointers.has(e.pointerId) || !gesture) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (gesture.pinch) moveImage(gesture.scale * distance() / gesture.pinch, dx, dy);
    else if (scale > 1) moveImage(scale, gesture.dx + e.clientX - gesture.x, gesture.dy + e.clientY - gesture.y);
  };
  frame.onpointerup = frame.onpointercancel = (e) => {
    pointers.delete(e.pointerId);
    if (gesture && e.type === 'pointerup' && !gesture.pinch && scale === 1) {
      const x = e.clientX - gesture.x;
      if (Math.abs(x) > Math.max(40, Math.abs(e.clientY - gesture.y))) (x < 0 ? next : prev).click();
    }
    gesture = null;
  };
  const view = async (id, reveal = false) => {
    const serial = ++opening;
    photo = null;
    tools.hidden = figure.hidden = remove.hidden = true;
    moveImage(1);
    remove.disabled = false;
    remove.textContent = 'Remove';
    message.textContent = 'Opening…';
    if (!viewer.open) openPanel(viewer);
    try {
      const result = await api('photo', { id, reveal });
      if (serial !== opening || !viewer.open) return;
      photo = result.photo;
      img.src = result.image;
      img.alt = photo.caption || label(photo);
      await img.decode();
      if (serial !== opening || !viewer.open) return;
      frame.style.setProperty('--wash', 'url("' + result.image + '")');
      figure.querySelector('figcaption').textContent = photo.caption || '';
      const i = ids.indexOf(id);
      message.textContent = label(photo) + ' · ' + photo.from + (i >= 0 && ids.length > 1 ? ' · ' + (i + 1) + ' of ' + ids.length : '');
      prev.disabled = i <= 0;
      next.disabled = i < 0 || i >= ids.length - 1;
      prev.onclick = () => view(ids[i - 1]);
      next.onclick = () => view(ids[i + 1]);
      star.setAttribute('aria-pressed', String(!!result.starred));
      star.textContent = result.starred ? '♥' : '♡';
      tools.hidden = figure.hidden = false;
      remove.hidden = photo.from !== me;
    } catch (e) {
      if (serial === opening) message.textContent = e.reason === 'gone' ? 'This photo was removed' : 'Couldn’t open this photo just now';
    }
  };
  star.onclick = async () => {
    if (!photo) return;
    const id = photo.id, on = star.getAttribute('aria-pressed') !== 'true';
    star.disabled = true;
    try {
      await setFavourite(id, on);
      if (photo?.id === id) { star.setAttribute('aria-pressed', String(on)); star.textContent = on ? '♥' : '♡'; }
      if (keepsDialog.open && keepsTab === 'photos') load();
    } catch { message.textContent = 'Couldn’t save this favourite'; }
    finally { star.disabled = false; }
  };
  viewer.addEventListener('close', () => {
    opening++;
    pointers.clear();
    img.removeAttribute('src');
    frame.style.removeProperty('--wash');
  });
  remove.onclick = async () => {
    if (!photo) return;
    if (remove.textContent === 'Remove') { remove.textContent = 'Remove for both?'; return; }
    const id = photo.id;
    remove.disabled = true;
    try {
      await api('removePhoto', { id });
      if (attached === id) clear();
      keepsPhotos = keepsPhotos.filter((p) => p.id !== id);
      if (keepsDialog.open && keepsTab === 'book') renderKeeps();
      if (photo?.id === id) viewer.close();
      if (keepsMemo?.keep?.id === id) { keepsMemo = null; saved.set('keeps.memory', null); renderKeepsCard(); }
      if (keepsDialog.open && keepsTab === 'photos') load();
    } catch { remove.disabled = false; message.textContent = 'Couldn’t remove that photo'; }
  };
  const shrink = (img, longest, max) => {
    const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
    let scale = Math.min(1, longest / Math.max(img.naturalWidth, img.naturalHeight));
    for (let i = 0; i < 8; i++) {
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      g.fillStyle = '#fff';
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.drawImage(img, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL('image/jpeg', .84 - i * .045);
      if (url.length <= max && url.startsWith('data:image/jpeg;')) return url;
      scale *= .84;
    }
    throw new Error('photo');
  };
  const compress = async (chosen) => {
    const url = URL.createObjectURL(chosen);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      return { requestId: noteId(), image: shrink(image, 1280, 220000), thumb: shrink(image, 240, 12000), date: dayString(homeNow()) };
    } finally { URL.revokeObjectURL(url); }
  };
  seal.querySelector('input').onchange = async (e) => {
    const input = e.target, chosen = input.files[0], send = document.getElementById('boat-go');
    if (!chosen) return;
    attach.disabled = input.disabled = send.disabled = true;
    hint.textContent = 'Folding in your photo…';
    try { select(await compress(chosen)); }
    catch { hint.textContent = 'Try a JPEG or PNG photo'; }
    finally { input.value = ''; attach.disabled = input.disabled = send.disabled = false; }
  };
  file.onchange = async () => {
    const chosen = file.files[0];
    if (!chosen) return;
    const id = ++selection;
    fields.hidden = true;
    status.textContent = 'Making a small print…';
    try {
      const print = await compress(chosen);
      if (id !== selection) return;
      prepared = print;
      photoDate.set(prepared.date);
      fields.querySelector('img').src = prepared.image;
      fields.hidden = false;
      file.parentElement.hidden = true;
      status.textContent = 'A smaller copy goes in our shared book';
    } catch {
      if (id === selection) { file.value = ''; status.textContent = 'Try a JPEG or PNG photo'; }
    }
  };
  form.onreset = () => {
    selection++;
    prepared = null;
    photoDate.close();
    fields.hidden = true;
    fields.querySelector('img').removeAttribute('src');
    file.parentElement.hidden = false;
    status.textContent = '';
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!prepared) return;
    photoDate.close();
    for (const b of form.querySelectorAll('button')) b.disabled = true;
    status.textContent = 'Adding your photo…';
    try {
      await api('addPhoto', { ...prepared, date: photoDate.value, caption: form.elements.caption.value });
      keepsLoaded = false;
      form.reset();
      await load();
    } catch (err) {
      status.textContent = err.reason === 'full' ? 'All 60 spots are full. Back up the book before removing photos.' : 'Couldn’t save the photo. Try again';
    } finally { for (const b of form.querySelectorAll('button')) b.disabled = false; }
  };
  return { load, take, view, clear, attach: select, attachment: () => attached };
})();

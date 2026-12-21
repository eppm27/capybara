// Quiet, locally made sounds. No files to load and no audio context until a gesture.
const springSound = (() => {
  const toggle = document.getElementById('sound'), note = document.getElementById('sound-note');
  const description = note.textContent;
  const Audio = window.AudioContext || window.webkitAudioContext;
  let audio, rainGain, volume, timer, nextKnock = 0;
  const wanted = () => toggle.checked && !document.hidden;
  const rain = () => {
    if (!rainGain) return;
    const wet = weather.kind === 'rain' || weather.kind === 'storm';
    rainGain.gain.setTargetAtTime(wet ? weather.strength * .075 : 0, audio.currentTime, .6);
  };
  const stream = (type, frequency, level) => {
    const noise = audio.createBuffer(1, audio.sampleRate * 5, audio.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = rand(-1, 1);
    const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = .55;
    gain.gain.value = level;
    source.connect(filter).connect(gain).connect(volume);
    source.start();
    return gain;
  };
  // A droplet rises in pitch. The hollow bamboo has a shorter, higher overtone.
  const tone = (start, pitch, end, level, length) => {
    const osc = audio.createOscillator(), envelope = audio.createGain();
    osc.frequency.setValueAtTime(pitch, start);
    osc.frequency.exponentialRampToValueAtTime(end, start + length);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(level, start + .006);
    envelope.gain.exponentialRampToValueAtTime(.00001, start + length);
    osc.connect(envelope).connect(volume);
    osc.start(start);
    osc.stop(start + length);
  };
  const trickle = () => {
    if (!wanted() || audio.state !== 'running') return;
    const t = audio.currentTime;
    if (t > nextKnock) {
      tone(t, 373, 356, .058, .48);
      tone(t, 974, 945, .023, .16);
      nextKnock = t + rand(18, 35);
    } else {
      const pitch = rand(430, 850);
      tone(t, pitch, pitch * 1.7, rand(.005, .017), .21);
    }
    timer = setTimeout(trickle, rand(330, 1800));
  };
  const play = () => {
    if (!wanted()) return;
    try {
      if (!audio || audio.state === 'closed') {
        audio = new Audio();
        volume = audio.createGain();
        volume.gain.value = 0;
        volume.connect(audio.destination);
        stream('lowpass', 780, .21);
        rainGain = stream('bandpass', 2900, 0);
        nextKnock = rand(5, 12);
      }
      audio.resume().then(() => {
        if (!wanted()) { pause(); return; }
        note.textContent = description;
        volume.gain.setTargetAtTime(.55, audio.currentTime, .24);
        rain();
        clearTimeout(timer);
        trickle();
      }).catch(() => { note.textContent = 'Tap again to start the sound'; });
    } catch {
      toggle.checked = false;
      saved.set('sounds', null);
      note.textContent = 'This phone couldn’t play the sounds';
    }
  };
  const pause = () => {
    clearTimeout(timer);
    if (!audio) return;
    volume.gain.cancelScheduledValues(audio.currentTime);
    volume.gain.value = 0;
    audio.suspend().catch(() => {});
  };
  toggle.checked = Boolean(Audio) && saved.get('sounds') === '1';
  toggle.disabled = !Audio;
  if (!Audio) note.textContent = 'Sounds aren’t available here';
  toggle.addEventListener('change', () => {
    saved.set('sounds', toggle.checked ? '1' : null);
    if (toggle.checked) play(); else pause();
  });
  // After reopening, browsers may need another tap before they'll play.
  document.addEventListener('click', (e) => {
    if (!e.target.closest('label, #sound') && audio?.state !== 'running') play();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause(); else if (audio) play();
  });
  addEventListener('pagehide', pause);
  addEventListener('pageshow', () => { if (audio) play(); });
  return { rain };
})();

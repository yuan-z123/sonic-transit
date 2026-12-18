import {TransitMap} from './transit-map.js';
import {SonicOcean} from './sonic-ocean.js';

(() => {
  const $ = id => document.getElementById(id);
  const origin = $('origin');
  const destination = $('destination');
  const bpm = $('bpm');
  const launch = $('launch');
  const resume = $('resume');
  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const speedButtons = document.querySelectorAll('.speed');
  const cities = transitAssets.cities;
  for (const image of document.querySelectorAll('[data-image]')) {
    image.src = assetURL(transitAssets.images[image.dataset.image].path);
  }
  function applyCityImage(screen, image, fallback, onLoad = () => {}) {
    const setImage = asset => screen.style.setProperty('--city-image', 'url(' + JSON.stringify(assetURL(asset.path)) + ')');
    screen.dataset.imagePath = image.path;
    setImage(fallback);
    if (image === fallback) return;
    const probe = new Image();
    probe.onload = () => {
      if (screen.dataset.imagePath === image.path) {
        setImage(image);
        onLoad();
      }
    };
    probe.src = assetURL(image.path);
  }
  let corridor;
  try {
    corridor = new SonicOcean($('corridor'));
    $('corridor').dataset.renderer = 'webgl';
  } catch {
    const fallback = $('corridor').cloneNode();
    $('corridor').replaceWith(fallback);
    corridor = new SonicCorridor(fallback);
  }
  const sound = new SoundtrackPlayback();
  const imageEngine = new ImageTransitEngine($('departureImage'), $('destinationImage'), $('corridor'),
    $('cityWaves'), sound, reducedMotion);
  const film = $('completeRouteFilm');
  const cinematicEngine = new CinematicTransitEngine(film, sound);
  let engine = imageEngine;
  const stationImage = transitAssets.images[transitAssets.cities.NYC.stationImage];
  applyCityImage($('station'), stationImage, stationImage);
  let plan;
  let state = 'station';
  let playback = 'idle';
  let notes = [], pulses = [];
  let score = 0, combo = 0, best = 0, hits = 0;
  let raf = 0, feedbackTimer = 0;
  let width = 0, height = 0;
  let token = 0;

  for (const select of [origin, destination]) {
    select.replaceChildren(...Object.entries(cities).map(([code, city]) => new Option(city.name + ' · ' + code, code)));
  }
  const networkMap = new TransitMap($('transitMap'), cities, (code, endpoint) => {
    const select = endpoint === 'origin' ? origin : destination;
    const opposite = select === origin ? destination : origin;
    if (opposite.value === code) opposite.value = select.value;
    select.value = code;
    syncSelection();
  });

  function requestedPlan() {
    return {
      bpm: Number(bpm.value),
      film: registeredVideo(transitAssets.cinematicRoutes[origin.value + ' → ' + destination.value]),
      departure: {actual: origin.value, selected: origin.value},
      arrival: {actual: destination.value, selected: destination.value}
    };
  }
  origin.value = transitAssets.fallback.departure;
  destination.value = transitAssets.fallback.arrival;

  function speedLabel(value) {
    return value < 95 ? 'LOCAL' : value < 125 ? 'EXPRESS' : value < 155 ? 'LIMITED EXPRESS' : 'HIGH SPEED';
  }

  function trackLabel(track) {
    const tempo = Number.isFinite(track.measuredBpm) ? track.measuredBpm + ' BPM' : 'tempo unconfirmed';
    return track.title + ' · ' + tempo;
  }

  function routeName(route) {
    return cities[route.departure.actual].name + ' → ' + cities[route.arrival.actual].name;
  }

  function syncSelection() {
    for (const [select, opposite] of [[origin, destination], [destination, origin]]) {
      for (const option of select.options) option.disabled = option.value === opposite.value;
    }
    $('originCode').textContent = origin.value;
    $('destinationCode').textContent = destination.value;
    $('ticketRoute').textContent = origin.value + ' → ' + destination.value;
    $('ticketBpm').textContent = $('bpmOut').textContent = bpm.value + ' BPM';
    const selected = Number(bpm.value);
    $('ticketMode').textContent = speedLabel(selected);
    $('corridorSpeed').textContent = 'CORRIDOR SPEED / ' + selected + ' BPM';
    for (const button of speedButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.bpm === bpm.value));
    }
    const preview = requestedPlan();
    networkMap.update(origin.value, destination.value);
    $('routeDisclosure').textContent = routeName(preview) + ' · via Sonic Corridor';
  }

  origin.onchange = destination.onchange = bpm.oninput = syncSelection;
  $('swap').onclick = () => {
    [origin.value, destination.value] = [destination.value, origin.value];
    syncSelection();
  };
  for (const button of speedButtons) {
    button.onclick = () => {
      bpm.value = button.dataset.bpm;
      syncSelection();
    };
  }
  syncSelection();

  let rings = '';
  for (let i = 0; i < 13; i++) {
    rings += '<ellipse cx="170" cy="35" rx="' + (16 + i * 11) + '" ry="' + (14 + i * 2.1) + '"/>';
  }
  $('waveRings').innerHTML = rings;
  let path = 'M0 35';
  for (let x = 0; x <= 340; x++) {
    const envelope = Math.exp(-Math.pow((x - 172) / 95, 2));
    const y = 35 + envelope * (Math.sin(x * 2.3) * 10 + Math.sin(x * 1.17) * 9 + Math.sin(x * .29) * 5);
    path += ' L' + x + ' ' + y.toFixed(1);
  }
  $('wavePath').setAttribute('d', path);

  function screen(name) {
    for (const id of ['station', 'journey', 'arrival']) $(id).hidden = id !== name;
    state = name;
    window.scrollTo(0, 0);
    $(name === 'station' ? 'launch' : name === 'journey' ? ($('hit').hidden ? 'pause' : 'hit') : 'again').focus({preventScroll: true});
  }

  function resize() {
    const bounds = $('journey').getBoundingClientRect();
    const density = Math.min(2, devicePixelRatio || 1);
    width = bounds.width;
    height = bounds.height;
    if (width && height) corridor.resize(width, height, Math.min(1.5, density));
    if (width && height && ctx) {
      canvas.width = width * density;
      canvas.height = height * density;
      ctx.setTransform(density, 0, 0, density, 0, 0);
    }
  }

  function showFeedback(label, color) {
    const feedback = $('feedback');
    feedback.textContent = label;
    feedback.style.color = color;
    feedback.style.opacity = 1;
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => feedback.style.opacity = 0, 430);
  }

  function updateScore() {
    $('score').textContent = String(score).padStart(4, '0');
    $('combo').textContent = combo + '×';
  }

  async function start() {
    if (state !== 'station' || launch.disabled || origin.value === destination.value) return;
    const attempt = ++token;
    launch.disabled = true;
    $('loading').hidden = false;
    $('stationError').hidden = true;
    const requested = requestedPlan();
    try {
      await sound.unlock();
      engine = requested.film ? cinematicEngine : imageEngine;
      film.hidden = !requested.film;
      plan = await engine.prepare(requested);
      notes = plan.track.beatmap.filter(time => time >= 0 && time < sound.duration - .16)
        .map(time => ({time, status: 0}));
      $('rhythmStatus').hidden = notes.length > 0;
      $('rhythmHud').hidden = $('hit').hidden = $('resultStats').hidden = notes.length === 0;
      $('rhythmResult').hidden = notes.length > 0;
      score = combo = best = hits = 0;
      pulses = [];
      updateScore();
      $('feedback').textContent = '';
      $('feedback').style.opacity = 0;
      $('progress').style.width = '0%';
      $('phase').textContent = 'DEPARTING ' + cities[plan.departure.actual].name.toUpperCase();
      $('journeyRouteType').textContent = plan.film ? 'CINEMATIC ROUTE' : 'SONIC TRANSIT';
      $('journeyRoute').textContent = routeName(plan);
      $('selectedRoute').textContent = 'PASS ' + plan.departure.selected + ' → ' +
        plan.arrival.selected + ' / ' + plan.bpm + ' BPM';
      $('journeyTrack').textContent = trackLabel(plan.track);
      $('paused').hidden = true;
      launch.disabled = false;
      $('loading').hidden = true;
      screen('journey');
      resize();
      await play(attempt);
    } catch (error) {
      if (attempt === token) reportError(error);
    }
  }

  function stop() {
    ++token;
    playback = 'idle';
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    cancelAnimationFrame(raf);
    sound.pause();
    engine.pause();
    clearTimeout(feedbackTimer);
    $('paused').hidden = true;
  }

  function leave() {
    stop();
    launch.disabled = false;
    $('loading').hidden = true;
    screen('station');
  }

  function reportError(error) {
    leave();
    $('stationError').textContent = 'Unable to play the journey. ' + error.message;
    $('stationError').hidden = false;
  }

  function finish() {
    if (state !== 'journey') return;
    stop();
    const destinationName = cities[plan.arrival.actual].name;
    $('arrivalCity').textContent = destinationName + '.';
    $('arrivalMessage').textContent = 'You have arrived in ' + destinationName + '.';
    $('arrivalRouteType').textContent = 'JOURNEY COMPLETE';
    $('arrivalRoute').textContent = plan.departure.actual + ' → ' + plan.arrival.actual;
    applyCityImage($('arrival'), plan.arrival.image, plan.arrival.image);
    $('finalScore').textContent = score;
    $('accuracy').textContent = Math.round(100 * hits / Math.max(1, notes.length)) + '%';
    $('bestCombo').textContent = best + '×';
    screen('arrival');
  }

  function pause(message = 'Continue when you’re ready. The film, soundtrack and rhythm notes will resume together.') {
    if (state !== 'journey' || playback === 'paused') return;
    ++token;
    playback = 'paused';
    sound.pause();
    engine.pause();
    cancelAnimationFrame(raf);
    $('pauseMessage').textContent = message;
    $('paused').hidden = false;
    resume.focus({preventScroll: true});
  }

  async function play(attempt) {
    playback = 'starting';
    const videoReady = engine.resume(sound.currentTime);
    let timer;
    try {
      await Promise.race([
        videoReady,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('Playback did not start in time.')), 12000);
        })
      ]);
    } finally {
      clearTimeout(timer);
    }
    if (attempt !== token) return;
    sound.play();
    playback = 'playing';
    $('paused').hidden = true;
    $($('hit').hidden ? 'pause' : 'hit').focus({preventScroll: true});
    frame();
  }

  async function resumeJourney() {
    if (playback !== 'paused') return;
    const attempt = ++token;
    try {
      await sound.unlock();
      await play(attempt);
    } catch (error) {
      if (attempt === token) reportError(error);
    }
  }

  function hit() {
    if (playback !== 'playing' || !notes.length) return;
    const time = sound.currentTime;
    let nearest = null;
    let error = Infinity;
    for (const note of notes) {
      const distance = Math.abs(note.time - time);
      if (!note.status && distance < error) {
        nearest = note;
        error = distance;
      }
    }
    if (nearest && error <= .16) {
      nearest.status = 1;
      hits++;
      combo++;
      best = Math.max(best, combo);
      const perfect = error <= .075;
      score += perfect ? 100 : 60;
      if (!reducedMotion.matches) pulses.push({time, perfect});
      showFeedback(perfect ? 'PERFECT' : 'GOOD', perfect ? '#c0fff3' : '#dbd6ff');
    } else {
      combo = 0;
      showFeedback('OFF BEAT', '#ffb9d1');
    }
    updateScore();
  }

  function ellipse(x, y, rx, ry, stroke, lineWidth, glow) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.shadowColor = stroke;
    ctx.shadowBlur = glow;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  function draw(time, inCorridor) {
    ctx.clearRect(0, 0, width, height);
    const cx = width * .5;
    const horizon = height * .48;
    const targetY = height * .72;
    const radius = Math.min(width * .15, 108);
    const span = targetY - horizon;
    const marked = notes.filter(note => !note.status && note.time - time < 1.45 && note.time - time >= -.16);

    if (marked.length) {
      const guides = ctx.createLinearGradient(0, horizon, 0, targetY);
      guides.addColorStop(0, '#acfcfa08');
      guides.addColorStop(1, '#acfcfa50');
      ctx.beginPath();
      ctx.moveTo(cx - 1, horizon);
      ctx.quadraticCurveTo(cx - radius * .34, horizon + span * .75, cx - radius, targetY);
      ctx.moveTo(cx + 1, horizon);
      ctx.quadraticCurveTo(cx + radius * .34, horizon + span * .75, cx + radius, targetY);
      ctx.strokeStyle = guides;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    for (const note of marked.reverse()) {
      const approach = clamp(1 - (note.time - time) / 1.45, 0, 1.13);
      const perspective = approach ** 2.25;
      const y = horizon + span * perspective;
      const size = 4 + (radius - 4) * perspective;
      ctx.globalAlpha = .38 + Math.min(.62, approach);
      ellipse(cx, y, size, 1.5 + 12 * perspective, '#b2f9f6', 1 + 1.5 * perspective, 7);
      if (!reducedMotion.matches) {
        ctx.globalAlpha *= .25;
        ellipse(cx, y - 2 - perspective * 8, size * .93, 1.5 + 12 * perspective, '#9eeaf3', 1, 5);
      }
    }

    ctx.globalAlpha = .87;
    ellipse(cx, targetY, radius, 14, '#e4f8f9', 1.7, 10);
    ctx.globalAlpha = .52;
    ellipse(cx, targetY, radius + 6, 19, '#99dedf', .8, 4);

    if (!reducedMotion.matches) {
      for (const pulse of pulses) {
        const age = clamp((time - pulse.time) / .64);
        const color = pulse.perfect ? '#a7fff1' : '#e9c5e7';
        ctx.globalAlpha = (1 - age) * .85;
        ellipse(cx, targetY, radius * (1 + age * 1.7), 14 + age * 35, color, 2, 17);
        if (!inCorridor) {
          ctx.globalAlpha *= .55;
          ellipse(cx, targetY - span * age, radius * (1 - age * .76), 12 * (1 - age * .7), color, 2, 11);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function frame() {
    if (playback !== 'playing') return;
    const time = sound.currentTime;
    if (time >= sound.duration && (!plan.film || film.ended)) {
      finish();
      return;
    }
    const progress = time / sound.duration;
    sound.sample();
    const location = engine.update(time, true);
    $('progress').style.width = progress * 100 + '%';
    const labels = {
      cinema: 'ROUTE FILM',
      departure: 'DEPARTING ' + cities[plan.departure.actual].name.toUpperCase(),
      dissolution: 'SPATIAL DISSOLUTION',
      corridor: 'SONIC CORRIDOR I',
      corridorII: 'SONIC CORRIDOR II · PEAK VELOCITY',
      reconstruction: 'SPATIAL RECONSTRUCTION',
      arrival: 'APPROACHING ' + cities[plan.arrival.actual].name.toUpperCase()
    };
    if ($('phase').textContent !== labels[location.phase]) $('phase').textContent = labels[location.phase];
    pulses = pulses.filter(pulse => time - pulse.time < .64);
    if (location.corridor) {
      const latest = pulses.at(-1);
      const resonance = latest ? 1 - clamp((time - latest.time) / .64) : 0;
      corridor.draw(location, resonance, reducedMotion.matches);
    }
    for (const note of notes) {
      if (!note.status && time - note.time > .16) {
        note.status = 2;
        combo = 0;
        updateScore();
        showFeedback('MISS', '#ffc1cf');
      }
    }
    if (ctx && notes.length) draw(time, location.corridor);
    raf = requestAnimationFrame(frame);
  }

  launch.onclick = start;
  $('hit').onclick = hit;
  $('exit').onclick = $('pausedExit').onclick = leave;
  $('pause').onclick = () => pause();
  resume.onclick = resumeJourney;
  $('again').onclick = () => screen('station');
  $('mute').onclick = () => {
    const muted = sound.toggleMute();
    $('mute').textContent = muted ? '×' : '♫';
    $('mute').setAttribute('aria-label', muted ? 'Unmute audio' : 'Mute audio');
  };
  $('full').hidden = !document.fullscreenEnabled || !$('journey').requestFullscreen;
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await $('journey').requestFullscreen();
    } catch {
      showFeedback('FULLSCREEN UNAVAILABLE', '#ffc1cf');
    }
  };
  film.addEventListener('error', () => {
    if (state === 'journey' && engine === cinematicEngine) {
      reportError(new Error('The complete route film could not play.'));
    }
  });
  window.addEventListener('resize', () => {
    resize();
    if (state !== 'journey' || playback === 'playing') return;
    const location = engine.update(sound.currentTime, false);
    if (location.corridor) corridor.draw(location, 0, reducedMotion.matches);
    if (ctx && notes.length) draw(sound.currentTime, location.corridor);
  });
  document.addEventListener('keydown', event => {
    if (state !== 'journey' || event.defaultPrevented) return;
    if (event.code === 'Space' && (!event.target.closest('button') || event.target === $('hit'))) {
      event.preventDefault();
      if (!event.repeat) hit();
    }
    if (event.code === 'Escape' && playback === 'playing') pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'journey') pause();
  });
})();

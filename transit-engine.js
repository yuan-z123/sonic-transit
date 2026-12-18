const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function blend(value) {
  const fraction = clamp(value);
  return fraction * fraction * (3 - 2 * fraction);
}

function mediaReady(media, ready, events, message) {
  if (media.error) return Promise.reject(new Error(message));
  if (ready()) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const listeners = new AbortController();
    const options = {signal: listeners.signal};
    const timer = setTimeout(fail, 12000);
    function cleanup() {
      clearTimeout(timer);
      listeners.abort();
    }
    function fail() {
      cleanup();
      reject(new Error(message));
    }
    function check() {
      if (ready()) {
        cleanup();
        resolve();
      }
    }
    for (const event of events) media.addEventListener(event, check, options);
    media.addEventListener('error', fail, options);
  });
}

function loadSource(media, src) {
  src = assetURL(src);
  if (media.getAttribute('src') !== src) media.src = src;
  else if (media.error) media.load();
}

class TransitEngine {
  constructor(departure, arrival, corridorVideo, corridor, music, onError) {
    this.videos = {departure, arrival, corridor: corridorVideo};
    this.corridor = corridor;
    this.music = music;
    this.onError = onError;
  }

  preload(plan) {
    for (const key of ['departure', 'arrival']) loadSource(this.videos[key], plan[key].clip.path);
    if (plan.corridor) loadSource(this.videos.corridor, plan.corridor.path);
  }

  async prepare(plan) {
    const segments = await Promise.allSettled([
      this.prepareLeg('departure', plan.departure),
      this.prepareLeg('arrival', plan.arrival),
      this.music.prepare(plan)
    ]);
    const failure = segments.find(result => result.status === 'rejected');
    if (failure) throw failure.reason;
    const [departure, arrival, track] = segments.map(result => result.value);
    const candidate = resolveCorridor(departure, arrival, plan.bpm);
    const corridor = candidate
      ? await this.cueVideo(this.videos.corridor, {clip: candidate}).catch(() => null) : null;
    this.plan = {...plan, departure, arrival, corridor, track};
    this.duration = this.music.duration;
    const speed = clamp((plan.bpm - 60) / 140);
    const corridorDuration = this.duration * (.29 - .12 * speed);
    const overlap = Math.min(.8, this.duration * .06);
    const videoTime = this.duration - corridorDuration;
    const departureLength = (departure.end - departure.start) / (departure.clip.playbackSpeed || 1);
    const arrivalLength = (arrival.end - arrival.start) / (arrival.clip.playbackSpeed || 1);
    const departureCut = track.cuts?.departureCut ?? videoTime * departureLength / (departureLength + arrivalLength);
    const arrivalCut = track.cuts?.arrivalCut ?? departureCut + corridorDuration;
    this.timeline = {departureCut, arrivalCut, overlap};
    this.segments = {
      departure: {...departure, from: 0, until: departureCut + overlap / 2},
      arrival: {...arrival, from: arrivalCut - overlap / 2, until: this.duration}
    };
    if (corridor) {
      this.segments.corridor = {...corridor, from: departureCut + overlap / 2, until: arrivalCut - overlap / 2};
    }
    for (const key of Object.keys(this.segments)) {
      const {start, end, from, until} = this.segments[key];
      this.segments[key].rate = (end - start) / (until - from);
      this.videos[key].playbackRate = this.segments[key].rate;
    }
    this.active = null;
    this.update(0, false);
    return this.plan;
  }

  async prepareLeg(key, leg) {
    try {
      return await this.cueVideo(this.videos[key], leg);
    } catch (error) {
      const actual = transitAssets.fallback[key];
      if (leg.actual === actual) throw error;
      return this.cueVideo(this.videos[key], {...leg, actual, clip: registeredVideo(transitAssets.cities[actual][key])});
    }
  }

  async cueVideo(video, leg) {
    loadSource(video, leg.clip.path);
    const message = 'Could not prepare ' + leg.clip.path + '.';
    await mediaReady(video, () => video.readyState >= 1, ['loadedmetadata'], message);
    const start = leg.clip.trim?.start ?? 0;
    const end = Math.min(leg.clip.trim?.end ?? video.duration - .04, video.duration);
    if (!Number.isFinite(end) || start < 0 || end - start < .5) throw new Error(message);
    if (Math.abs(video.currentTime - start) > .03) video.currentTime = start;
    await mediaReady(video, () => !video.seeking && video.readyState >= 2,
      ['loadeddata', 'seeked', 'canplay'], message);
    return {...leg, start, end};
  }

  resume(time) {
    this.update(time, false);
    const video = this.videos[this.active];
    return video ? video.play() : Promise.resolve();
  }

  pause() {
    for (const video of Object.values(this.videos)) video.pause();
  }

  update(time, playing) {
    const {departureCut, arrivalCut, overlap} = this.timeline;
    const departBlend = blend((time - departureCut + overlap / 2) / overlap);
    const arrivalBlend = blend((time - arrivalCut + overlap / 2) / overlap);
    this.corridor.style.opacity = departBlend;
    this.videos.arrival.style.opacity = arrivalBlend;
    const active = time < this.segments.departure.until ? 'departure'
      : time >= this.segments.arrival.from ? 'arrival' : this.segments.corridor ? 'corridor' : null;
    const corridorSegment = this.segments.corridor;
    this.videos.corridor.style.opacity = active === 'corridor'
      ? .88 * blend((time - corridorSegment.from) / .45) * blend((corridorSegment.until - time) / .45)
      : 0;
    if (active !== this.active) {
      this.videos[this.active]?.pause();
      this.active = active;
      if (active && playing) {
        this.videos[active].play().catch(error => {
          if (error.name !== 'AbortError' && this.active === active) this.onError(error);
        });
      }
    }
    if (active) {
      const video = this.videos[active];
      const segment = this.segments[active];
      const target = Math.min(segment.end, segment.start + (time - segment.from) * segment.rate);
      if (!video.seeking && Math.abs(video.currentTime - target) > .24) video.currentTime = target;
    }
    return {
      corridor: departBlend > 0 && arrivalBlend < 1,
      phase: time < departureCut ? 'departure' : time < arrivalCut ? 'corridor' : 'arrival'
    };
  }
}

// Integrate a positive, acceleration-limited velocity curve, then normalize its endpoint.
function cameraPath(buffer, beats, bpm) {
  const frames = Math.max(2, Math.ceil(buffer.duration * 30));
  const samples = buffer.getChannelData(0);
  const stride = buffer.sampleRate * buffer.duration / frames;
  const path = new Float32Array(frames + 1);
  const rate = .76 + (bpm - 60) / 140 * .48;
  let envelope = 0, velocity = rate * .25, beat = 0, pulse = 0;
  for (let i = 0; i < frames; i++) {
    const time = i * buffer.duration / frames;
    let squares = 0, count = 0;
    for (let j = Math.floor(i * stride); j < Math.min(samples.length, (i + 1) * stride); j += 8) {
      squares += samples[j] ** 2;
      count++;
    }
    const energy = Math.sqrt(squares / Math.max(1, count));
    envelope += (clamp(energy * 5) - envelope) * .12;
    while (beat < beats.length && beats[beat] <= time) {
      pulse = 1;
      beat++;
    }
    pulse *= .85;
    const progress = i / frames;
    const cinematic = .23 + .74 * blend((progress - .045) / .26) +
      1.05 * blend((progress - .45) / .18) - 1.79 * blend((progress - .67) / .29);
    const target = rate * cinematic * (.65 + .8 * envelope + .22 * pulse);
    velocity += clamp((target - velocity) * .16, -.028, .028);
    path[i + 1] = path[i] + velocity;
  }
  const length = path[frames];
  return progress => {
    const index = clamp(progress) * frames;
    const before = Math.min(frames - 1, Math.floor(index));
    return (path[before] + (path[before + 1] - path[before]) * (index - before)) / length;
  };
}

class ImageTransitEngine {
  constructor(departure, destination, corridor, waves, music, reducedMotion) {
    this.departure = departure;
    this.destination = destination;
    this.corridor = corridor;
    this.waves = waves;
    this.music = music;
    this.reducedMotion = reducedMotion;
  }

  async prepareCorridorVideo(id, index) {
    if (this.corridor.dataset.renderer !== 'webgl') return null;
    const video = this.clips?.[index]?.video ?? document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    loadSource(video, registeredVideo(id).path);
    try {
      await mediaReady(video, () => video.readyState >= 2, ['loadeddata', 'canplay'], 'Corridor clip failed to decode.');
      if (!Number.isFinite(video.duration) || video.duration <= 0) return null;
      video.currentTime = 0;
      return video;
    } catch {
      return null;
    }
  }

  syncCorridorVideo(clip, time, playing) {
    const {video, start, end} = clip;
    if (!video) return;
    if (time < start || time >= end || !playing) {
      video.pause();
      if (playing && time >= end && video.currentTime < video.duration - .06 && !video.seeking) {
        video.currentTime = video.duration - .025;
      }
      return;
    }
    const u = clamp((time - start) / (end - start));
    const audioPosition = this.path(time / this.music.duration);
    const from = this.path(start / this.music.duration);
    const to = this.path(end / this.music.duration);
    const pace = .21 + clamp((this.bpm - 60) / 140) * .12;
    const velocityCurve = x => x - pace * Math.sin(x * 2 * Math.PI) / (2 * Math.PI);
    const mix = (x, position) => (.74 * velocityCurve(x) + .26 * clamp((position - from) / (to - from))) * video.duration;
    const target = mix(u, audioPosition);
    const nextTime = Math.min(end, time + .035);
    const next = mix((nextTime - start) / (end - start), this.path(nextTime / this.music.duration));
    const drift = target - video.currentTime;
    if (!video.seeking && Math.abs(drift) > .11) video.currentTime = Math.min(video.duration - .025, target);
    const rate = (next - target) / Math.max(.001, nextTime - time);
    video.playbackRate = clamp(rate + drift * 1.8, .35, 2.5);
    if (video.paused && !clip.starting) {
      clip.starting = true;
      video.play().catch(() => {}).finally(() => { clip.starting = false; });
    }
  }

  async prepare(plan) {
    const load = async (element, leg) => {
      const image = resolveCityscape(leg.selected);
      element.src = assetURL(image.path);
      try {
        await element.decode();
      } catch {
        throw new Error('Could not load the city image for ' + transitAssets.cities[leg.selected].name + '.');
      }
      return {...leg, image};
    };
    const results = await Promise.allSettled([
      load(this.departure, plan.departure),
      load(this.destination, plan.arrival),
      this.music.prepare(plan),
      Promise.all(transitAssets.corridorSequence.map((id, index) => this.prepareCorridorVideo(id, index)))
    ]);
    const failure = results.find(result => result.status === 'rejected');
    if (failure) throw failure.reason;
    const [departure, arrival, track, videos] = results.map(result => result.value);
    const unit = this.music.duration / 30;
    this.window = {start: 5 * unit, end: 25 * unit};
    const overlap = .86 * unit;
    const span = 12.4 * unit;
    const width = (span + overlap * (videos.length - 1)) / videos.length;
    this.clips = videos.map((video, index) => {
      const start = 8.8 * unit + index * (width - overlap);
      return {video, start, end: start + width};
    });
    this.overlap = overlap;
    this.looks = [this.departure, this.destination].map(image => this.sampleImage(image));
    this.texture = document.getElementById('cityTransform');
    this.bpm = plan.bpm;
    this.path = cameraPath(this.music.buffer, track.beatmap, plan.bpm);
    this.departure.style.setProperty('--edge-image', 'url(' + JSON.stringify(this.departure.src) + ')');
    this.destination.style.setProperty('--edge-image', 'url(' + JSON.stringify(this.destination.src) + ')');
    for (const element of [this.departure, this.destination]) {
      element.nextElementSibling.style.backgroundImage = element.style.getPropertyValue('--edge-image');
    }
    this.bands = {low: 0, mid: 0, high: 0};
    this.lastTime = 0;
    this.beats = track.beatmap;
    this.update(0);
    return {...plan, departure, arrival, track};
  }

  resume(time) {
    this.update(time, false);
    return Promise.resolve();
  }

  pause() {
    for (const clip of this.clips ?? []) clip.video?.pause();
  }

  sampleImage(image) {
    const canvas = document.createElement('canvas');
    canvas.width = 48;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, 48, 32);
    const pixels = ctx.getImageData(0, 0, 48, 32).data;
    const colors = Array.from({length: 1536}, (_, i) => Array.from(pixels.slice(i * 4, i * 4 + 3)));
    colors.sort((a, b) => (a[0] - b[0]) * .2126 + (a[1] - b[1]) * .7152 + (a[2] - b[2]) * .0722);
    const palette = Array.from({length: 6}, (_, i) => {
      const group = colors.slice(i * 256, (i + 1) * 256);
      const weights = group.map(pixel => .3 + (Math.max(...pixel) - Math.min(...pixel)) / 65);
      const total = weights.reduce((sum, weight) => sum + weight, 0);
      return [0, 1, 2].map(channel => group.reduce((sum, pixel, index) => sum + pixel[channel] * weights[index], 0) / total);
    });
    return {pixels, palette};
  }

  transformCity(image, look, amount, scale, drift, time, energy) {
    const canvas = this.texture;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    canvas.style.opacity = 1;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    const fit = Math.max(w / image.naturalWidth, h / image.naturalHeight) * scale;
    const width = image.naturalWidth * fit, height = image.naturalHeight * fit;
    const left = (w - width) / 2 + drift * w / 100, top = (h - height) / 2 + (1 - scale) * h * .04;
    const cols = 18, rows = 56;
    const tileW = width / cols, tileH = height / rows;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = left + col * tileW, y = top + row * tileH;
        const dx = (x + tileW / 2 - w * .5) / w, dy = (y + tileH / 2 - h * .5) / h;
        const irregular = .5 + .24 * Math.sin(row * .63 + col * .72) + .22 * Math.sin(col * .33 - row * .81);
        const edge = clamp(Math.hypot(dx, dy) * 1.4);
        const breakup = blend((amount - .19 * irregular - .23 * (1 - edge)) / .64);
        const stretch = breakup * breakup * (.19 + energy * .23);
        const curl = Math.sin(row * .4 + time * 1.35) * breakup * w * .025;
        const tx = x + dx * w * stretch * 2.7 + curl, ty = y + dy * h * stretch * .42;
        if (breakup < .99) {
          ctx.globalAlpha = 1 - breakup;
          ctx.drawImage(image, col * image.naturalWidth / cols, row * image.naturalHeight / rows,
            image.naturalWidth / cols, image.naturalHeight / rows,
            tx, ty, tileW + 4 + stretch * w * Math.abs(dx) * 1.4, tileH + 3);
        }
        if ((row * 13 + col * 7) % 5 === 0 && breakup > .02) {
          const pixel = (Math.floor(row * 32 / rows) * 48 + Math.floor(col * 48 / cols)) * 4;
          ctx.globalAlpha = 4 * breakup * (1 - breakup) * (.56 + energy * .4);
          const tint = [0, 1, 2].map(i => Math.min(255, look.pixels[pixel+i] * 1.42 + 28)).join(',');
          const trail = ctx.createLinearGradient(tx, ty, tx + dx * w * stretch * 1.7 + .01, ty + dy * h * stretch);
          trail.addColorStop(0, 'rgba(' + tint + ',.25)');
          trail.addColorStop(.43, 'rgb(' + tint + ')');
          trail.addColorStop(1, 'rgba(' + tint + ',0)');
          ctx.strokeStyle = trail;
          ctx.lineWidth = 1 + breakup * 2;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.quadraticCurveTo(tx + dx * w * stretch * .5, ty + curl,
            tx + dx * w * stretch * 1.7, ty + dy * h * stretch);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  update(time, playing = false) {
    const progress = clamp(time / this.music.duration);
    const {start, end} = this.window;
    const clipProgress = clamp((time - start) / (end - start));
    const dissolve = blend(clipProgress / .2);
    const rebuild = blend((clipProgress - .8) / .2);
    for (const clip of this.clips) this.syncCorridorVideo(clip, time, playing);
    const visible = this.clips.filter(clip => clip.video && time >= clip.start && time < clip.end);
    const first = visible[0];
    const second = visible[1];
    const videoMix = second ? blend((time - second.start) / this.overlap) : 0;
    const videoWeight = first ? blend((time - this.clips[0].start) / .65) *
      (1 - blend((time - this.clips.at(-1).end + .65) / .65)) : 0;
    const motion = this.reducedMotion.matches ? 0 : 1;
    const distance = this.path(progress);
    const dt = clamp(time - this.lastTime, 0, .08);
    this.lastTime = time;
    for (const band of ['low', 'mid', 'high']) {
      this.bands[band] += ((this.music[band] || 0) - this.bands[band]) * (1 - Math.exp(-dt * 7));
    }
    const {low, mid, high} = this.bands;
    const acceleration = blend(clipProgress / .28) * (1 - blend((clipProgress - .65) / .35)) * (.46 + .54 * blend((clipProgress - .35) / .30));
    const beat = this.beats.findLast(note => note <= time);
    const pulse = beat === undefined ? 0 : Math.exp(-(time - beat) * 8);
    const intensity = clamp((this.bpm - 60) / 140);
    const push = blend(clamp((distance - this.path(.045)) / (this.path((start + .2 * (end - start)) / this.music.duration) - this.path(.045))));
    const settle = 1 - (1 - clamp((distance - this.path((start + .8 * (end - start)) / this.music.duration)) / (1 - this.path((start + .8 * (end - start)) / this.music.duration)))) ** 3;
    const approachScale = 1.015 + motion * ((.23 + intensity * .09) * push + low * .022 * push);
    const arrivalScale = 1.01 + motion * (.19 * settle + low * .018 * (1 - settle));
    const drift = motion * Math.sin(distance * 6) * 1.3;
    const edgeMotion = motion * (4 * dissolve * (1 - dissolve) + 4 * rebuild * (1 - rebuild));
    const cityLayers = [
      [this.departure, approachScale, drift, 1 - dissolve],
      [this.destination, arrivalScale, drift * (1 - settle), rebuild]
    ];
    for (const [image, scale, offset, opacity] of cityLayers) {
      image.style.transform = 'translateX(' + offset + '%) scale(' + scale + ')';
      image.style.opacity = image === this.departure && dissolve < 1 ? 1 : opacity;
      const edge = image.nextElementSibling;
      edge.style.transform = 'translateX(' + offset * 1.7 + '%) scale(' + (scale + motion * .055) + ')';
      edge.style.filter = 'blur(' + edgeMotion * (1.5 + high * 3) + 'px)';
      edge.style.opacity = opacity * motion * (.13 + edgeMotion * .27);
    }
    this.texture.style.opacity = 0;
    const departureTransition = motion && time > start && clipProgress < .2;
    const arrivalTransition = motion && clipProgress > .8 && time < end;
    const webgl = this.corridor.dataset.renderer === 'webgl';
    let transition;
    if (departureTransition || arrivalTransition) {
      const image = departureTransition ? this.departure : this.destination;
      const look = this.looks[departureTransition ? 0 : 1];
      const scale = departureTransition ? approachScale : arrivalScale;
      const offset = departureTransition ? drift : drift * (1 - settle);
      const amount = departureTransition ? dissolve : 1 - rebuild;
      if (webgl) transition = {image, scale, offset, amount};
      else this.transformCity(image, look, amount, scale, offset, time, low);
      image.style.opacity = webgl || arrivalTransition ? 0 : 1 - dissolve;
      image.nextElementSibling.style.opacity = 0;
    }
    this.corridor.style.opacity = transition ? 1 : dissolve;
    const paletteMix = blend(clipProgress);
    const palette = this.looks[0].palette.map((color, i) =>
      color.map((channel, j) => channel + (this.looks[1].palette[i][j] - channel) * paletteMix));

    const departureAir = blend((progress - .035) / .11) * (1 - dissolve);
    const arrivalAir = rebuild * (1 - blend((progress - .83) / .13));
    const tint = palette[4].map(Math.round).join(',');
    this.waves.style.setProperty('--wave-light', 'rgb(' + tint + ')');
    this.waves.style.opacity = motion * (edgeMotion + .24 * departureAir + .20 * arrivalAir) *
      (.07 + low * .24 + pulse * .1);
    this.waves.style.setProperty('--wave-scale', 1 + .22 * low + .12 * pulse);
    const phase = time < start ? 'departure' : clipProgress < .2 ? 'dissolution' :
      clipProgress < .8 ? (progress < .5 ? 'corridor' : 'corridorII') : time < end ? 'reconstruction' : 'arrival';
    return {phase, corridor: time >= start && time < end, video: first?.video, nextVideo: second?.video, videoMix, videoWeight, distance, acceleration, palette, transition, bands: this.bands, pulse, intensity};
  }
}

class CinematicTransitEngine {
  constructor(film, music) {
    this.film = film;
    this.music = music;
  }

  async prepare(plan) {
    this.pause();
    const film = this.film;
    film.muted = true;
    loadSource(film, plan.film.path);
    const loadFilm = async () => {
      const error = 'Could not prepare the complete route film.';
      await mediaReady(film, () => film.readyState >= 1, ['loadedmetadata'], error);
      if (!Number.isFinite(film.duration) || film.duration <= 0) throw new Error(error);
      if (film.currentTime !== 0) film.currentTime = 0;
      await mediaReady(film, () => film.readyState >= 2 && !film.seeking, ['loadeddata', 'seeked', 'canplay'], error);
    };
    const results = await Promise.allSettled([loadFilm(), this.music.prepare(plan)]);
    const failure = results.find(result => result.status === 'rejected');
    if (failure) throw failure.reason;
    this.rate = film.duration / this.music.duration;
    film.playbackRate = this.rate;
    const image = resolveCityscape(plan.arrival.selected);
    return {...plan, arrival: {...plan.arrival, image}, track: results[1].value};
  }

  resume(time) {
    this.update(time);
    return this.film.ended ? Promise.resolve() : this.film.play();
  }

  pause() {
    this.film.pause();
  }

  update(time) {
    // Keep every frame in order. Correct timing with rate changes, without seeks.
    const remaining = this.music.duration - time;
    const drift = time * this.rate - this.film.currentTime;
    this.film.playbackRate = remaining <= 0 ? this.rate :
      this.rate * (1 + clamp(drift * .35, -.12, .12));
    return {phase: 'cinema', corridor: false};
  }
}

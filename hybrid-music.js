class HybridMusic {
  constructor() {
    this.muted = false;
    this.low = 0;
    this.high = 0;
    this.position = 0;
    this.buffers = new Map();
    this.source = null;
  }

  unlock() {
    if (!this.context) {
      this.context = new AudioContext();
      this.analyser = this.context.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = .72;
      this.bins = new Uint8Array(this.analyser.frequencyBinCount);
      this.wave = new Uint8Array(this.analyser.fftSize);
      this.gain = this.context.createGain();
      this.gain.gain.value = Number(!this.muted);
      this.analyser.connect(this.gain).connect(this.context.destination);
    }
    return this.context.resume();
  }

  async decode(asset) {
    if (!this.buffers.has(asset.path)) {
      const relativePath = asset.path.startsWith('assets/') ? asset.path.split('/').map(encodeURIComponent).join('/') : asset.path;
      const file = new URL(relativePath, location.href);
      if (file.origin !== location.origin || (location.protocol === 'file:' && file.protocol !== 'file:')) {
        throw new Error('Audio library files must be served locally with the site.');
      }
      const mediaURL = assetURL(asset.path);
      const loading = fetch(mediaURL === asset.path ? file : mediaURL).then(response => {
        if (!response.ok) throw new Error('Could not load ' + asset.path + '.');
        return response.arrayBuffer();
      }).then(bytes => this.context.decodeAudioData(bytes)).catch(error => {
        this.buffers.delete(asset.path);
        throw error;
      });
      this.buffers.set(asset.path, loading);
    }
    return this.buffers.get(asset.path);
  }

  async prepare(plan) {
    this.pause();
    this.position = 0;
    this.low = this.high = 0;
    this.buffer = null;

    if (plan.musicMode === 'soundtrack') {
      this.buffer = await this.decode(plan.soundtrack);
      return {...plan.soundtrack, duration: this.buffer.duration, beatmap: transitAssets.beatmaps[plan.soundtrack.beatmap] ?? []};
    }

    const score = createJourneyScore(plan);
    const layers = plan.musicMode === 'hybrid' ? await this.localLayers(plan, score) : [];
    this.buffer = await renderJourneyScore(score, layers);
    return {...score, title: layers.length
      ? 'Sonic Transit · Local hybrid'
      : score.title, layers: layers.length};
  }

  async localLayers(plan, score) {
    const phases = ['departure', 'corridor', 'arrival'];
    const endpoints = [plan.departure.selected, plan.arrival.selected];
    const assets = Object.values(transitAssets.audioLibrary).filter(asset =>
      (asset.type === 'loop' || asset.type === 'stem') && asset.measuredBpm === plan.bpm &&
      (!asset.cities?.length || asset.cities.some(city => endpoints.includes(city))));
    const validated = await Promise.all(assets.map(async asset => {
      const compatible = phases.filter(phase =>
        (!asset.phases?.length || asset.phases.includes(phase)) &&
        (asset.unpitched || asset.key === score.keys[phase]));
      if (!compatible.length) return null;
      const buffer = await this.decode(asset).catch(() => null);
      if (!buffer) return null;
      const start = asset.loopPoints?.start ?? 0;
      const end = asset.loopPoints?.end ?? buffer.duration;
      const loopBars = (end - start) * plan.bpm / 240;
      if (!Number.isFinite(loopBars) || start < 0 || end > buffer.duration ||
        loopBars < .99 || Math.abs(loopBars - Math.round(loopBars)) > .015) return null;
      return {buffer, asset: {...asset, phases: compatible}};
    }));
    return validated.filter(Boolean);
  }

  get duration() {
    return this.buffer?.duration ?? 0;
  }

  get currentTime() {
    if (!this.source) return this.position;
    const output = this.context.getOutputTimestamp?.().contextTime;
    const now = Number.isFinite(output) ? output : this.context.currentTime;
    return clamp(this.position + now - this.startedAt, this.position, this.duration);
  }

  play() {
    if (this.source || this.position >= this.duration) return;
    this.source = this.context.createBufferSource();
    this.source.buffer = this.buffer;
    this.source.connect(this.analyser);
    this.startedAt = this.context.currentTime + .025;
    this.source.start(this.startedAt, this.position);
  }

  pause() {
    if (!this.source) return;
    this.position = this.currentTime;
    this.source.stop();
    this.source.disconnect();
    this.source = null;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.gain) this.gain.gain.value = Number(!this.muted);
    return this.muted;
  }

  sample() {
    if (!this.source) return;
    this.analyser.getByteFrequencyData(this.bins);
    this.analyser.getByteTimeDomainData(this.wave);
    const average = (start, end) => {
      let value = 0;
      for (let i = start; i < end; i++) value += this.bins[i];
      return value / (255 * (end - start));
    };
    this.low = average(1, 7);
    this.mid = average(7, 30);
    this.high = average(30, 100);
  }
}

class SoundtrackPlayback extends HybridMusic {
  async prepare() {
    this.pause();
    this.position = 0;
    this.low = this.high = 0;
    this.buffer = null;
    const available = Object.values(transitAssets.audioLibrary).filter(asset => asset.type === 'soundtrack');
    const candidates = available.filter(asset => asset.path !== this.previousPath);
    let error;
    while (candidates.length) {
      const [track] = candidates.splice(Math.floor(Math.random() * candidates.length), 1);
      try {
        return await this.prepareRecording(track);
      } catch (failure) {
        error = failure;
      }
    }
    const previous = available.find(asset => asset.path === this.previousPath);
    if (previous) return this.prepareRecording(previous);
    throw error ?? new Error('No local soundtracks are registered.');
  }

  play() {
    super.play();
    if (this.source) this.previousPath = this.currentPath;
  }

  async prepareRecording(track) {
    const buffer = await this.decode(track);
    this.buffers.clear();
    this.buffer = buffer;
    this.currentPath = track.path;
    return {...track, duration: buffer.duration, beatmap: transitAssets.beatmaps[track.beatmap] ?? []};
  }
}

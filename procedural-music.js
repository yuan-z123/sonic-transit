function musicSeed(text) {
  return Array.from(text).reduce((seed, letter) => Math.imul(seed ^ letter.charCodeAt(0), 16777619), 2166136261) >>> 0;
}

function musicRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function createJourneyScore(plan) {
  const from = musicSeed(plan.profiles?.departure?.seed ?? plan.departure.selected);
  const to = musicSeed(plan.profiles?.arrival?.seed ?? plan.arrival.selected);
  const random = musicRandom(musicSeed(plan.departure.selected + '>' + plan.arrival.selected));
  const beat = 60 / plan.bpm;
  const bar = 4 * beat;
  const measures = Math.max(7, Math.round((25 + Math.min(1, plan.distance / 18000) * 13) / bar));
  const corridorBars = Math.max(2, Math.round(measures * (.31 - .12 * (plan.bpm - 60) / 140)));
  const departureBars = Math.max(2, Math.round((measures - corridorBars) * .38));
  const arrivalBar = departureBars + corridorBars;
  const cuts = {departureCut: departureBars * bar, arrivalCut: arrivalBar * bar};
  const duration = measures * bar;
  const originRoot = 45 + from % 8;
  const targetRoot = 45 + to % 8;
  const pitchNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const chords = [[0, 3, 7, 14], [0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 14]];
  const progressions = [[0, 8, 3, 10], [0, 3, 8, 5], [0, 5, 8, 10]];
  const motif = [0, (from >>> 7) % 3 + 1, 2, (from >>> 12) % 4];
  const destinationMotif = [0, (to >>> 4) % 3 + 1, (to >>> 9) % 4, 2];
  const events = [];
  function note(layer, position, length, strength, midi, mark = false, brightness = .5) {
    events.push({layer, time: position * beat, length: length * beat, strength, midi, mark, brightness});
  }

  for (let i = 0; i < measures; i++) {
    const phase = i < departureBars ? 'departure' : i < arrivalBar ? 'corridor' : 'arrival';
    const final = i === measures - 1;
    const moving = phase === 'corridor';
    const arriving = phase === 'arrival';
    const sectionBar = arriving ? i - arrivalBar : i;
    const base = arriving ? targetRoot : originRoot;
    const progression = progressions[(arriving ? to : from) % progressions.length];
    const pivot = moving && i === arrivalBar - 1;
    const root = final ? targetRoot : pivot ? targetRoot - 2 : base + progression[sectionBar % 4];
    const quality = chords[final ? 0 : sectionBar % 4];
    const start = i * 4;
    const brightness = (arriving ? to : from) % 13 / 18 + (moving ? .28 : .17);
    for (const [voice, interval] of quality.entries()) {
      note('pad', start, final ? 3.84 : 4.46, .071 - voice * .009, root + interval + 12, false, brightness);
    }
    note('air', start, final ? 3.78 : 4.25, moving ? .072 : .038, root + 36, false, brightness);
    note('bass', start + .02, final ? 2.95 : 2.5, .17, root - 12, false, brightness);
    if (!final) note('bass', start + 2.5, .9, .105, root - 5, false, brightness);

    const phrase = arriving ? destinationMotif : motif;
    const onsets = moving ? [.5, 1.5, 2.25, 3.25] : [0.5, 1.75, 2.75];
    for (const [j, onset] of onsets.entries()) {
      if (final && j > 0) break;
      const interval = quality[phrase[(j + sectionBar) % phrase.length]];
      note('lead', start + onset, moving ? .74 : 1.12, .12 + random() * .051,
        root + interval + (moving && j % 2 ? 24 : 12), j === 0 || j === 2, brightness);
    }

    if (i || plan.distance > 3000) note('kick', start, .39, moving ? .23 : .15, null, i > 0);
    if (!final) {
      note('kick', start + (moving ? 2.25 : 2), .35, .153, null);
      note('brush', start + 1.5, .31, .08, null);
      note('brush', start + 3.04, .34, .11, null, true);
      if (moving || i % 2) note('brush', start + 3.54, .22, .052, null);
    }
  }
  const beatmap = [...new Set(events.filter(event => event.mark).map(event => event.time))].sort((a, b) => a - b);
  return {
    title: 'Sonic Transit · Route composition',
    measuredBpm: plan.bpm,
    duration, beatmap, events, cuts,
    keys: {
      departure: pitchNames[originRoot % 12] + ' minor',
      arrival: pitchNames[targetRoot % 12] + ' minor'
    },
    seed: from ^ to ^ musicSeed(plan.departure.selected + plan.arrival.selected)
  };
}

function renderJourneyScore(score, localLayers = []) {
  const sampleRate = 44100;
  const offline = new OfflineAudioContext(2, Math.ceil(score.duration * sampleRate), sampleRate);
  const random = musicRandom(score.seed);
  const master = offline.createGain();
  const compressor = offline.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.ratio.value = 3;
  master.connect(compressor).connect(offline.destination);
  master.gain.setValueAtTime(.82, 0);
  master.gain.setValueAtTime(.82, score.duration - .65);
  master.gain.linearRampToValueAtTime(0, score.duration);

  const reverb = offline.createConvolver();
  const impulse = offline.createBuffer(2, Math.round(sampleRate * 1.55), sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = impulse.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = (random() * 2 - 1) * (1 - i / samples.length) ** 3 * .21;
    }
  }
  const wet = offline.createGain();
  wet.gain.value = .26;
  reverb.buffer = impulse;
  reverb.connect(wet).connect(master);

  const noise = offline.createBuffer(1, sampleRate * 2, sampleRate);
  const grains = noise.getChannelData(0);
  for (let i = 0; i < grains.length; i++) grains[i] = random() * 2 - 1;
  const hertz = midi => 440 * Math.pow(2, (midi - 69) / 12);
  for (const event of score.events) {
    const {layer, time, length, strength, midi, brightness} = event;
    const end = Math.min(time + length, score.duration);
    const percussion = layer === 'brush' || layer === 'kick';
    const sustained = layer === 'pad' || layer === 'air';
    const amp = offline.createGain();
    const filter = offline.createBiquadFilter();
    const pan = offline.createStereoPanner();
    pan.pan.value = layer === 'bass' || layer === 'kick' ? 0 : (random() - .5) * (sustained ? 1.48 : .8);
    amp.connect(filter).connect(pan).connect(master);
    if (layer !== 'bass' && layer !== 'kick') pan.connect(reverb);
    filter.type = layer === 'brush' || layer === 'air' ? 'bandpass' : 'lowpass';
    filter.frequency.value = layer === 'brush' ? 4200 + brightness * 1900 : layer === 'air' ? 750 + brightness * 1400 :
      layer === 'bass' ? 410 : layer === 'kick' ? 280 : 1150 + brightness * 1900;
    filter.Q.value = layer === 'air' ? .75 : .35;
    const attack = sustained ? Math.min(.72, length * .24) : layer === 'lead' ? .035 : .009;
    amp.gain.setValueAtTime(.0001, time);
    amp.gain.exponentialRampToValueAtTime(strength, time + attack);
    if (sustained) amp.gain.setValueAtTime(strength * .76, Math.max(time + attack + .03, end - .62));
    amp.gain.exponentialRampToValueAtTime(.0001, end);

    if (layer === 'air' || layer === 'brush') {
      const texture = offline.createBufferSource();
      texture.buffer = noise;
      texture.loop = true;
      texture.connect(amp);
      texture.start(time, random());
      texture.stop(end);
    }
    if (layer === 'brush') continue;
    const tone = offline.createOscillator();
    tone.type = layer === 'pad' || layer === 'bass' ? 'triangle' : 'sine';
    tone.frequency.value = percussion ? 103 : hertz(midi);
    if (layer === 'kick') tone.frequency.exponentialRampToValueAtTime(39, time + .14);
    tone.connect(amp);
    tone.start(time);
    tone.stop(end);
    if (layer === 'pad' || layer === 'lead') {
      const overtone = offline.createOscillator();
      overtone.type = 'sine';
      overtone.frequency.value = hertz(midi) * (layer === 'lead' ? 2 : 1.004);
      const partial = offline.createGain();
      partial.gain.value = layer === 'lead' ? .27 : .44;
      overtone.connect(partial).connect(amp);
      overtone.start(time);
      overtone.stop(end);
    }
  }

  for (const {buffer, asset} of localLayers) {
    const marker = asset.loopPoints;
    const loopStart = marker?.start ?? 0;
    const loopEnd = marker?.end ?? buffer.duration;
    if (loopStart < 0 || loopEnd > buffer.duration || loopEnd <= loopStart) continue;
    const boundaries = [
      ['departure', 0, score.cuts.departureCut],
      ['corridor', score.cuts.departureCut, score.cuts.arrivalCut],
      ['arrival', score.cuts.arrivalCut, score.duration]
    ];
    for (const [phase, start, end] of boundaries) {
      if (!asset.phases.includes(phase)) continue;
      const source = offline.createBufferSource();
      const level = offline.createGain();
      const fade = Math.min(.38, (end - start) / 4);
      const volume = clamp(asset.gain ?? .18, 0, .5) / Math.sqrt(localLayers.length);
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = loopStart;
      source.loopEnd = loopEnd;
      source.connect(level).connect(master);
      level.gain.setValueAtTime(0, start);
      level.gain.linearRampToValueAtTime(volume, start + fade);
      level.gain.setValueAtTime(volume, end - fade);
      level.gain.linearRampToValueAtTime(0, end);
      source.start(start, loopStart);
      source.stop(end);
    }
  }
  return offline.startRendering();
}

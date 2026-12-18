const transitAssets = {
  fallback: {departure: 'NYC', arrival: 'TYO', stationImage: 'tyo-destination', arrivalImage: 'tyo-destination'},
  cities: {
    NYC: {
      name: 'New York', coordinates: [40.71, -74.01],
      stationImage: 'nyc-station', journeyImage: 'nyc-reference',
      departure: 'nyc-tyo-departure'
    },
    TYO: {
      name: 'Tokyo', coordinates: [35.68, 139.69],
      stationImage: 'tyo-destination', arrivalImage: 'tyo-destination', journeyImage: 'tyo-reference',
      arrival: 'nyc-tyo-arrival'
    },
    LON: {name: 'London', coordinates: [51.51, -0.13], journeyImage: 'lon-reference'},
    PAR: {name: 'Paris', coordinates: [48.86, 2.35], journeyImage: 'par-reference'},
    SEL: {name: 'Seoul', coordinates: [37.57, 126.98], journeyImage: 'sel-reference'},
    SHA: {name: 'Shanghai', coordinates: [31.23, 121.47], journeyImage: 'sha-reference'},
    SIN: {name: 'Singapore', coordinates: [1.35, 103.82], journeyImage: 'sin-reference'},
    LAX: {name: 'Los Angeles', coordinates: [34.05, -118.24], journeyImage: 'lax-reference'},
    BER: {name: 'Berlin', coordinates: [52.52, 13.41], journeyImage: 'ber-reference'},
    DXB: {name: 'Dubai', coordinates: [25.2, 55.27], journeyImage: 'dxb-reference'},
    SYD: {name: 'Sydney', coordinates: [-33.87, 151.21], journeyImage: 'syd-reference'},
    ROM: {name: 'Rome', coordinates: [41.9, 12.5], journeyImage: 'rom-reference'},
    AMS: {name: 'Amsterdam', coordinates: [52.37, 4.9], journeyImage: 'ams-reference'},
    MEX: {name: 'Mexico City', coordinates: [19.43, -99.13], journeyImage: 'mex-reference'},
    YYZ: {name: 'Toronto', coordinates: [43.65, -79.38], journeyImage: 'yyz-reference'},
    RIO: {name: 'Rio de Janeiro', coordinates: [-22.91, -43.17], journeyImage: 'rio-reference'}
  },
  futureStations: {
    CPT: {name: 'Cape Town', coordinates: [-33.925, 18.424], message: 'This frequency is waiting to be discovered.'},
    NBO: {name: 'Nairobi', coordinates: [-1.286, 36.817], message: 'This frequency is waiting to be discovered.'},
    BOM: {name: 'Mumbai', coordinates: [19.076, 72.878], message: 'This frequency is waiting to be discovered.'},
    LIM: {name: 'Lima', coordinates: [-12.046, -77.043], message: 'This frequency is waiting to be discovered.'}
  },
  images: {
    'ams-reference': {path: 'assets/images/city-references/Amesterdam.png', type: 'city-reference', cities: ['AMS']},
    'ber-reference': {path: 'assets/images/city-references/Berlin.png', type: 'city-reference', cities: ['BER']},
    'dxb-reference': {path: 'assets/images/city-references/Dubai.png', type: 'city-reference', cities: ['DXB']},
    'lon-reference': {path: 'assets/images/city-references/London.png', type: 'city-reference', cities: ['LON']},
    'lax-reference': {path: 'assets/images/city-references/Los Angeles.png', type: 'city-reference', cities: ['LAX']},
    'mex-reference': {path: 'assets/images/city-references/MexicoCity.png', type: 'city-reference', cities: ['MEX']},
    'par-reference': {path: 'assets/images/city-references/Paris.png', type: 'city-reference', cities: ['PAR']},
    'rio-reference': {path: 'assets/images/city-references/RiodeJaneiro.png', type: 'city-reference', cities: ['RIO']},
    'rom-reference': {path: 'assets/images/city-references/Rome.png', type: 'city-reference', cities: ['ROM']},
    'sel-reference': {path: 'assets/images/city-references/Seoul.png', type: 'city-reference', cities: ['SEL']},
    'sha-reference': {path: 'assets/images/city-references/Shanghai.png', type: 'city-reference', cities: ['SHA']},
    'sin-reference': {path: 'assets/images/city-references/Singapore.png', type: 'city-reference', cities: ['SIN']},
    'syd-reference': {path: 'assets/images/city-references/Sydney.png', type: 'city-reference', cities: ['SYD']},
    'yyz-reference': {path: 'assets/images/city-references/Toronto.png', type: 'city-reference', cities: ['YYZ']},
    'nyc-reference': {path: 'assets/images/city-references/NewYork.png', type: 'city-reference', cities: ['NYC']},
    'tyo-reference': {path: 'assets/images/city-references/Tokyo.png', type: 'city-reference', cities: ['TYO']},
    'nyc-station': {path: 'assets/images/stations/nyc.webp', type: 'station', cities: ['NYC'], resolution: [1675, 939]},
    'tyo-destination': {path: 'assets/images/destinations/tokyo.webp', type: 'destination', cities: ['TYO'], resolution: [1675, 939]},
    'transit-pass': {path: 'assets/images/branding/card.webp', type: 'branding', cities: ['NYC', 'TYO'], resolution: [1264, 848]}
  },
  cinematicRoutes: {
    'NYC → TYO': 'nyc-tyo-complete'
  },
  corridorSequence: ['firefly-corridor', 'firefly-corridor-02'],
  videos: {
    'firefly-corridor-02': {
      path: 'assets/videos/corridor/sonic_corridor_02.mp4',
      type: 'clip', phase: 'corridor', cities: []
    },
    'firefly-corridor': {
      path: 'assets/videos/corridor/sonic_corridor_01.mp4.mp4',
      type: 'clip', phase: 'corridor', cities: []
    },
    'nyc-tyo-complete': {
      path: 'assets/videos/complete-routes/transition.mp4', type: 'complete-route', cities: ['NYC', 'TYO'],
      duration: 35.577208, resolution: [1280, 720], frameRate: 24000 / 1001, perspective: 'first-person'
    },
    'nyc-tyo-departure': {
      source: 'nyc-tyo-complete', type: 'clip', phase: 'departure', cities: ['NYC'],
      trim: {start: 0, end: 12.65}, transition: {exit: 'central-horizon'}
    },
    'nyc-tyo-arrival': {
      source: 'nyc-tyo-complete', type: 'clip', phase: 'arrival', cities: ['TYO'],
      trim: {start: 13.52, end: 35.54}, transition: {entry: 'central-horizon'}
    }
  },
  sonicProfiles: {},
  audioLibrary: {
    'urgent-wistfulness': {
      title: 'Urgent Wistfulness', artist: 'eyz2000',
      type: 'soundtrack', cities: [],
      path: 'assets/audio/soundtracks/soundtrack.mp3',
      duration: 29.72, measuredBpm: null,
      beatmap: 'urgent-wistfulness-original'
    },
    'arcade-dreams': {
      title: 'Arcade Dreams', artist: 'eyz2000',
      type: 'soundtrack', cities: [],
      path: 'assets/audio/soundtracks/NotUsed.mp3',
      duration: 29.96, measuredBpm: null,
      beatmap: 'arcade-dreams-onsets'
    },
    // BEGIN SCANNED SOUNDTRACKS
    // END SCANNED SOUNDTRACKS
  },
  beatmaps: {
    'urgent-wistfulness-original': [
        1.08, 2.426, 3.077, 3.738, 4.4, 5.062, 5.735, 6.385,
        7.047, 7.709, 8.371, 9.033, 9.694, 10.356, 11.029, 11.517,
        13.003, 13.665, 14.315, 14.988, 15.65, 16.312, 16.962, 18.297,
        18.959, 19.621, 20.108, 21.595, 22.082, 22.756, 24.752
    ],
    'arcade-dreams-onsets': [
      1.270, 1.725, 2.290, 2.740, 3.195, 4.230, 4.670, 5.360,
      7.880, 9.700, 10.840, 11.375, 14.470, 17.205, 18.105, 18.665,
      21.745, 22.650, 24.245, 24.925, 25.390
    ]
  }
};

function resolveCityscape(code) {
  const city = transitAssets.cities[code];
  const image = transitAssets.images[city?.journeyImage];
  if (image?.type !== 'city-reference' || !image.path.startsWith('assets/images/city-references/') ||
      !image.cities.includes(code)) {
    throw new Error('No cityscape registered for ' + (city?.name ?? code) + '.');
  }
  return image;
}

function journeyDistance(origin, destination) {
  const radians = value => value * Math.PI / 180;
  const [fromLat, fromLon] = origin.coordinates.map(radians);
  const [toLat, toLon] = destination.coordinates.map(radians);
  const arc = Math.sin((toLat - fromLat) / 2) ** 2 +
    Math.cos(fromLat) * Math.cos(toLat) * Math.sin((toLon - fromLon) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, arc)));
}

function registeredVideo(id) {
  const video = transitAssets.videos[id];
  if (!video) return null;
  return {...(video.source ? transitAssets.videos[video.source] : {}), ...video, id};
}

function resolveVideoLeg(selected, phase) {
  const fallback = transitAssets.fallback[phase];
  const clip = registeredVideo(transitAssets.cities[selected][phase]);
  if (clip?.path && clip.phase === phase) return {selected, actual: selected, clip};
  return {selected, actual: fallback, clip: registeredVideo(transitAssets.cities[fallback][phase])};
}

function resolveCorridor(departure, arrival, bpm) {
  return Object.keys(transitAssets.videos).map(registeredVideo).find(video =>
    video.phase === 'corridor' && video.path &&
    (!video.cities?.length || video.cities.includes(departure.selected) || video.cities.includes(arrival.selected)) &&
    (!video.bpmRange || (bpm >= video.bpmRange[0] && bpm <= video.bpmRange[1])) &&
    (!video.transition?.entry || video.transition.entry === departure.clip?.transition?.exit) &&
    (!video.transition?.exit || video.transition.exit === arrival.clip?.transition?.entry));
}

function resolveJourney(origin, destination, bpm) {
  const {cities, fallback, images, sonicProfiles} = transitAssets;
  const departure = resolveVideoLeg(origin, 'departure');
  const arrival = resolveVideoLeg(destination, 'arrival');
  return {
    bpm,
    distance: journeyDistance(cities[origin], cities[destination]),
    departure,
    arrival,
    corridor: resolveCorridor(departure, arrival, bpm),
    stationImage: images[cities[origin].stationImage] ?? images[fallback.stationImage],
    profiles: {departure: sonicProfiles[origin], arrival: sonicProfiles[destination]}
  };
}


function assetURL(path) {
  return globalThis.sonicEmbeddedAsset?.(path) ?? path;
}

# Sonic Transit asset guide

Add files by hand under `assets/` in the project root. Run `node serve.mjs` and open the local site after registering them in `transit-data.js`. Use lowercase names such as `lon-departure-station-v1.mp4` and keep distinct versions in distinctly named files.

| Directory | Place here |
|---|---|
| `assets/images/stations/` | Departure station backgrounds |
| `assets/images/destinations/` | Arrival and destination backgrounds |
| `assets/images/city-references/` | City art reference material |
| `assets/images/branding/` | Pass, wordmark and other branding |
| `assets/videos/departure/` | City-specific departure sequences |
| `assets/videos/arrival/` | City-specific arrival sequences |
| `assets/videos/corridor/` | Optional compatible corridor footage |
| `assets/videos/complete-routes/` | Complete films, including sources for trim cues |
| `assets/audio/soundtracks/` | Complete recordings assigned automatically at launch |
| `assets/audio/loops/` | Beat-aligned repeatable sections |
| `assets/audio/stems/` | Individual instrument layers |
| `assets/audio/ambient/` | Environmental beds for future composition |
| `assets/audio/sfx/` | Individual sound effects for future interaction |

## Media recommendations

- Use WebP for backgrounds. Favor landscape images with room for readable interface overlays.
- Use H.264 MP4 in 16:9 at 1280 × 720 or 1920 × 1080. Prefer a consistent frame rate near the original 23.976 fps, or 24 fps for new footage. Start with 8–15 seconds for departure, 5–10 for corridor, and 12–22 for arrival. Match the framing, direction of travel, central horizon and color at the intended joins. Leave enough footage around the joins to support a crossfade. Videos play muted.
- MP3 is practical for full recordings. Prefer PCM WAV at 44.1 or 48 kHz for loops and stems. Export layers from the same bar boundary and provide clean whole-bar loop regions. Record verified BPM and, for pitched material, key. The dormant hybrid code expects exact BPM matches, compatible section keys and native playback speed.

## Register files

The object key is the unique asset ID. File entries require project-relative `path`, `type`, and `cities` (use an empty array for a general asset). Titles identify the recordings in the journey HUD. A video cue may use a registered `source` ID to inherit its path and technical metadata. Video clips specify a `phase`; optional fields include measured `duration` in seconds, `resolution`, `frameRate`, `perspective`, `trim: {start, end}`, preferred `playbackSpeed`, `transition: {entry, exit}` and a corridor `bpmRange`. Preferred rate influences the visual allocation.

Audio accepts `soundtrack`, `loop`, `stem`, `ambient` and `sfx`. Optional metadata includes duration, verified `measuredBpm`, `key`, `mood`, `instrumentation`, compatible `phases`, `loopPoints`, `unpitched`, `gain` and a `beatmap` ID. Omit unknown values or use null. Store verified note times in seconds in `beatmaps`. Use `sonicProfiles.CITY.seed` to customize a city's procedural signature; absent profiles use city codes.

For example, after placing actual files for London, add these illustrative entries to the corresponding maps and link the IDs from the existing London city entry. Replace the example loop tempo and loop points with measurements from your file.

```js
// images
'lon-station': {type: 'station', path: 'assets/images/stations/lon-station.webp', cities: ['LON']},
// videos
'lon-departure': {type: 'clip', phase: 'departure', path: 'assets/videos/departure/lon-departure.mp4',
  cities: ['LON'], transition: {exit: 'central-horizon'}},
'lon-arrival': {type: 'clip', phase: 'arrival', path: 'assets/videos/arrival/lon-arrival.mp4',
  cities: ['LON'], transition: {entry: 'central-horizon'}},
// audioLibrary
'lon-score': {type: 'soundtrack', title: 'London score', path: 'assets/audio/soundtracks/lon-score.mp3', cities: ['LON']},
'lon-percussion': {type: 'stem', title: 'London percussion', path: 'assets/audio/stems/lon-percussion.wav',
  cities: ['LON'], measuredBpm: 120, unpitched: true, phases: ['departure'], loopPoints: {start: 0, end: 4}},
// cities
LON: {name: 'London', coordinates: [51.51, -0.13], stationImage: 'lon-station',
  departure: 'lon-departure', arrival: 'lon-arrival'},
```

Add a destination background to `images` and set the city's `arrivalImage` ID. Loops use the same fields as stems with `type: 'loop'`. Ambient and SFX entries can be cataloged now for future playback.

## How selection works

Register each matched city image under `images` with its exact filename and set the city's `journeyImage` to the image ID. The PNG files in `assets/images/city-references/` retain their original filenames. Both selected images decode before launch. The station keeps its existing backdrop, and the arrival screen uses the chosen destination. Cinematic videos can remain in the registry as optional assets.

Run `node register-soundtracks.mjs` after adding supported files to `assets/audio/soundtracks/`, then reload the page. The scanner updates the generated registry block and preserves curated entries. For a reviewed map, move the soundtrack into the curated section with its path and beatmap ID. Filename-derived titles and the decoded duration are enough for unscored playback.

The passenger journey automatically selects one complete playable recording at native speed. The previous recording is excluded whenever another can play. The decoded audio clock drives visual pacing and track-specific notes. Loop, stem, ambient and SFX entries are cataloged for future work.

## Intake when asked

Codex should inventory the asset tree and compare relative paths against registry entries, resolving source IDs before reporting gaps. For each new file, inspect type, dimensions, duration, frame rate or audio properties with local tools and verify it decodes. Confirm city and phase assignments and leave uncertain metadata unset. Verify BPM, key, loop points and beatmaps before assigning them. Reuse existing IDs and registered sources where appropriate. Update the registry in place, then test affected routes, labels, loop boundaries and sync in the local browser. Preserve originals and report unregistered or incompatible files that need a creator decision.


The default image route reads the ordered `corridorSequence` in the registry. Both current clips decode to 5.034667 seconds at 1280 × 720 and 24 FPS. The first source retains its on-disk name `sonic_corridor_01.mp4.mp4`, followed by `sonic_corridor_02.mp4`. Add future registered clip IDs to the sequence and verify the overlap in Chrome.

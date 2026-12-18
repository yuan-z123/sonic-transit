# Sonic Transit — Architecture

## Current local application

Run `node serve.mjs` from the project root and visit `http://127.0.0.1:8000`. The loopback-only static server supplies the JavaScript and local media, including MP4 byte ranges. The website requires no package install, Internet connection, external AI music APIs, paid music services or cloud generation. Use the local server for library playback and reliable video seeking.

- `index.html` contains the station, map, pass, journey and arrival screens.
- `transit-data.js` defines cities, images, videos, audio, city sonic profiles and beatmaps. `transit-map.js` projects the configured cities and computes the selected great-circle arc. Map markers and station selectors share the same route state.
- `hybrid-music.js` contains the active single-recording player and its audio analyser. The older procedural and hybrid composition paths remain in source for future work.
- `transit-engine.js` preloads the two city images and schedules movement and blends from the audio timeline. `sonic-corridor.js` draws the first-person ribbons, particles, waveforms and hit reactions.
- `transit.js` connects the controls, rhythm scoring and results to that timeline.

## Local multimedia registry

The 16 active cities each point to a `journeyImage` in the image registry. All 16 journey cityscapes resolve from `assets/images/city-references/`. New York and Tokyo use `NewYork.png` and `Tokyo.png`. The same decoded images feed departure, arrival, transformations and corridor palettes. The station keeps its New York backdrop regardless of route selection. The original NYC → Tokyo film is registered as a directional cinematic override. Archived trim cues remain in the asset registry.

## Local audio library

Add entries to `transitAssets.audioLibrary` and store their files under the project root. Paths resolve against the site's own origin.

| Field | Purpose |
|---|---|
| `type`, `path`, `title` | Type is `soundtrack`, `loop` or `stem`. Give each asset a local file path and display name. |
| `measuredBpm`, `key`, `duration` | Verified BPM, known musical key and duration in seconds, when available. Playback uses decoded duration. Use a key such as `A minor` for a pitched layer. |
| `mood`, `instrumentation` | Optional descriptive metadata. |
| `cities`, `phases` | Optional arrays of city codes and compatible journey phases. Phase IDs are `departure`, `corridor` and `arrival`. |
| `beatmap` | Optional ID for verified note timestamps in source seconds. Store the array in the beatmap registry and set the audio entry to its ID. |
| `loopPoints`, `unpitched`, `gain` | Optional loop markers `{start, end}` in seconds, explicit flag for unpitched material and mix level. |

The passenger station exposes endpoints, map, travel frequency and the transit pass. On launch, `SoundtrackPlayback` chooses uniformly from the eligible soundtrack entries, excluding the previous successful selection for the page session whenever another recording can decode. It retries failed candidates before using the last playable recording. One decoded buffer plays at native speed until its end. Missing or unusable beatmaps disable scoring for that recording.

Run `node register-soundtracks.mjs` after adding files to refresh the generated section of `transit-data.js`. The scanner preserves curated entries, uses `afinfo` if available, and leaves future recordings unscored until a map is reviewed and registered. Browser-decoded duration is authoritative for scheduling.

| Recording | Decoded duration | Beatmap |
|---|---:|---|
| Urgent Wistfulness | 29.72 s | 31 preserved timestamps |
| Arcade Dreams | 29.96 s | 21 transient anchors derived from locally decoded samples |

Arcade Dreams anchors use bass-energy attacks corroborated by midrange and treble spectral flux. Its estimated pulse near 132 BPM and Urgent Wistfulness's estimated pulse near 91 BPM remain unverified musical tempos. Neither estimate changes playback.

## Unified audio timeline

The live AudioContext output clock supplies elapsed playback time for film cues, progress, corridor motion and rhythm windows. Resuming recreates the buffer source at the paused offset. The recording feeds one analyser, with the mute gain downstream so visual analysis continues when muted. The visual timeline is allocated from decoded duration and selected travel BPM.

The default journey predecodes both selected images. Departing uses a subtle accelerating push-in. Dissolution blends into the audio-reactive Canvas corridor over 22–38% of the decoded soundtrack. Reconstruction blends into the destination over 62–79%. Arrival eases into a steady frame and the soundtrack determines when the results appear. Camera motion uses uniform scale on the source images. Travel BPM controls corridor velocity and intensity. The same soundtrack clock drives notes, progress, and both blends.

## Verified reference asset inventory (latest uploads)
All five latest uploaded files match their counterparts in the original website ZIP byte-for-byte (SHA-256 comparison). Registered paths below are the active locations.

| Asset | Measured properties | Current use |
|---|---|---|
| `assets/images/branding/card.webp` | 1264 × 848 WebP | Ticket reference sheet |
| `assets/images/stations/nyc.webp` | 1675 × 939 WebP | NYC environment reference |
| `assets/images/destinations/tokyo.webp` | 1675 × 939 WebP | Primary station environment reference |
| `assets/videos/complete-routes/transition.mp4` | H.264, 1280 × 720, 24000/1001 fps (~23.976), 35.577208 s, no audio stream | Full directed NYC → TYO route |
| `assets/audio/soundtracks/soundtrack.mp3` | MP3, stereo, 48 kHz, container duration 29.760 s (decoded PCM ~29.72 s in analysis); embedded cover image | Existing journey audio |
| `assets/audio/soundtracks/NotUsed.mp3` | MP3, stereo, 48 kHz, 30.000 s container; 29.96 s decoded | Arcade Dreams |

The upload named `transition(1).mp4` is identical to the baseline `assets/videos/complete-routes/transition.mp4`. Do not duplicate or replace the existing working asset. Embedded audio metadata: title `Urgent Wistfulness`, artist `eyz2000` (file tags, not independently verified authorship/licensing). The embedded cover image is not a journey video.

The original track's estimated pulse near 90.7 BPM came from automatic onset analysis. Its measured musical BPM and downbeat remain unconfirmed. The pass BPM changes visual transportation speed independently of soundtrack tempo.

## Verification

The local Chrome pass covered London → Paris at 80 BPM, New York → Tokyo at 140 BPM, and the legacy soundtrack. The generated PCM signals differed, the scores used different event timings, and Space scored on a scheduled generated note and on the original 1.08 s recording note. A generated journey ran to natural arrival through both video blends. The check also covered map selection, pause and resume, mute, and analyser input. Temporary local audio fixtures verified both loop and stem mixing at native tempo. Original media checksums stayed unchanged.

The asset migration was verified against all five local HTTP paths and pre-move SHA-256 hashes. All 31 legacy note values matched exactly. Browser-only fixtures exercised registered backgrounds, an unavailable city clip and a compatible corridor without adding media to the project.

The current passenger UI was verified in Chrome at desktop and 390 px mobile widths. Both recordings ran from start to natural arrival at playback rate 1 and scored at their own note times. An unscored test track hid the rhythm interface while audio continued. A three-file registry fixture verified equal eligible selection buckets, no-repeat selection and unreadable-candidate fallback.

For the image-driven journey, Chrome decoded all 16 registered city images. New York → Tokyo completed at native playback duration. London → Paris, Shanghai → Singapore, Rome → Seoul and Toronto → Rio de Janeiro were checked at each stage by advancing the soundtrack clock. A separate Chrome check verified native soundtrack speed and beatmap scoring via Space.

The station map uses local Three.js and OrbitControls. The globe initializes when opened, projects the active city registry onto the visible hemisphere and draws a raised great-circle arc with a traveling pulse. Natural Earth land outlines are bundled under `assets/geography/`. Future stations live in `transitAssets.futureStations` and expose information only. The station dropdowns remain the accessible route controls.

The primary WebGL corridor uses the muted Firefly clip registered as `firefly-corridor`. The image engine preloads it, then budgets one forward pass around the middle of the soundtrack. Travel BPM sets the visual pacing. A normalized motion curve and bounded playback-rate corrections align video time to the soundtrack clock, with a corrective seek for larger drift. City dissolution and reconstruction are composited over the clip. The GLSL pass grades midtones toward the interpolated city palettes, preserves shadow and highlight detail, and uses smoothed frequency bands for UV displacement and light trails. The procedural scene supplies subtle highlights and the decode fallback.


## Complete-route cinematic overrides

`transitAssets.cinematicRoutes` maps an ordered city pair such as `NYC → TYO` to a complete-film ID in `videos`. The override is resolved at launch. The muted film runs continuously from its first frame through its natural end with the HUD overlaid. The player fits film duration to the native-speed soundtrack and uses bounded rate corrections to maintain alignment. Rhythm timing stays on the soundtrack clock, and results wait for both the recording and film to finish.

All other routes, including `TYO → NYC`, use the selected city images and Firefly corridor. Both paths share soundtrack selection, pause, resume, mute, exit, and rhythm gameplay.


The image route scales its six phases from the 30-second reference boundaries at 0, 5, 9, 15, 21, 25 and 30 seconds. `corridorSequence` gives the ordered registry IDs. Both Firefly clips preload muted, each mapped to an audio-clock window with an approximately 860 ms overlap at the 30-second reference duration. Two WebGL textures share the same city palette throughout the handoff, with a directional blur and soft light veil over the overlap. New York → Tokyo retains its separate complete-film path.

# Sonic Transit — Roadmap

Statuses: BASELINE = present in original V2 code; VERIFIED = tested in the working checkout; BLOCKED = required inputs are missing. Update after each milestone. Do not treat proposed work as user-approved beyond its stated scope.

## Phase 0 — Preserve the current demo (BASELINE)
Existing cinematic NYC → Tokyo route and soundtrack, station console with 18 cities and selectable BPM, dynamic pass, rhythm game, arrival results. All routes currently fall back to the same media. The original bundle was smoke-tested in Chrome for launch, pause, resume and exit before the Phase 1 regression pass.

## Asset review milestone (VERIFIED — file inspection only)
- All five existing reference files supplied again and verified identical to original website bundle files.
- Image dimensions, video codec/resolution/frame rate/duration and audio format/duration/metadata inspected. Video frames sampled to establish camera reference. Soundtrack automatic onset/periodicity analysis completed; tempo estimate ~91 BPM is not yet manually confirmed.
- These checks verify media identity/metadata, not website playback or gameplay accuracy. No new city media, alternate tracks or reusable universal corridor were supplied. No website code changed in this documentation revision.

## Phase 1 — Modular Architecture (VERIFIED in Chrome)
- Separated cities, route, soundtrack metadata and the original beatmap into `transit-data.js`. Moved interaction and playback into `transit.js`. All five root media files retain their pre-edit SHA-256 hashes.
- Kept the original film and soundtrack. Added explicit fallback disclosures at the station, during playback and in the arrival result. The selected pass BPM and the soundtrack's unconfirmed tempo are separately labeled.
- Headless Chrome on localhost with byte-range support verified the full-length journey through arrival, results and replay. Checks also covered route swap and duplicate-endpoint prevention, preset and custom BPM, keyboard scoring with repeat suppression, emulated touch scoring, 320 px layout, pause/resume/exit, mute, film synchronization, a simulated buffering event and a missing-film error. No JavaScript exceptions occurred on the passing run. Opening `index.html` directly was smoke-tested for launch, pause, resume and exit.
- Fullscreen could not be verified in headless Chrome. Physical touch devices and other browsers remain untested. See `README.txt` for setup.

## Phase 2 — Immersive Experience Engine (VERIFIED in Chrome)

- The default journey cues original New York and Tokyo film ranges, runs a realtime first-person corridor between them, and crossfades the layers over a continuous soundtrack.
- The asset manifest resolves each city leg independently. Verified both the missing-entry fallback and the fallback from an unavailable configured clip. If the baseline fallback itself fails, the station gives an error.
- Compatible, city-specific footage for additional routes is a production milestone. The sequencing engine and per-leg asset configuration work with the current assets.

## Phase 3 — Interactive Map & Local Hybrid Music (VERIFIED in Chrome)

- Route composition defaults to an offline Web Audio score driven by both cities, distance and selected BPM. Phase boundaries, video, rhythm notes and audio-reactive effects share one audio timeline.
- Earlier Chrome checks verified local hybrid composition with temporary fixtures. That code is retained and inactive in the current passenger journey.
- The interactive map exposes all 18 city markers, route arcs, distance and endpoint selection. Map selections update the console and vice versa.
- Verified London → Paris at 80 BPM, New York → Tokyo at 140 BPM, time-aligned scoring on the generated and original recordings, and a natural end-to-end procedural journey. Physical devices and additional browsers remain open.

## Phase 4 — Multi-city Cinematic Content & Local Asset Library

The local asset library is verified in Chrome. All five moved files matched their prior SHA-256 hashes, and all 31 original timestamps matched in order. The browser verified native and procedural audio, scoring, natural arrival, replay, and optional corridor playback after a city-footage fallback. Additional city footage remains a media production milestone. Add compatible city clips through the registry and verify corridor boundaries.

The station now assigns one local recording automatically at launch. The original track and Arcade Dreams each use their own onset timing. The automatic registry refresh supports future files, with scoring disabled until a track has its own beatmap.

The default experience now uses registered city images across all 16 active destinations. It runs through departure, dissolution, the realtime corridor, reconstruction and arrival on one soundtrack clock. The original NYC → Tokyo video remains in the cinematic library.

## Phase 5 — Advanced Local Hybrid Music & Visual Generation (PLANNED)

Expand arrangement, local loop/stem curation and phase-aware mixing. All phases remain offline-capable. External AI music APIs, paid music services and cloud audio generation are excluded.

## Phase 5.5 — Custom Sound Transit (PLANNED)

Reserve audio uploads and personal sound journeys for this phase.

## Phase 6 — Complete Sonic Transit World (PLANNED)

Extend the cinematic network and finish the world experience using verified local assets.

## Phase 7 — Optional Creator Studio & Local Backend (PLANNED)

Only on explicit request, consider FastAPI, browser-based asset management, uploads, metadata editing and composition previews. The current project remains a single-creator, local frontend with manual file placement.

## Next media milestone

Supply or produce city-specific departure and arrival clips, then validate a second route with footage distinct from the original New York/Tokyo pair. The procedural corridor provides the connective segment while the library grows.

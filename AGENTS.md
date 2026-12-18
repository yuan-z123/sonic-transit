# Sonic Transit — Agent instructions

## Mission
Build an immersive fictional transportation website where music physically transports travelers. Preserve the cinematic first-person journey and integrate rhythm gameplay into the journey itself.

## Read before editing
- `WORLDBUILDING.md` for fictional rules and terminology.
- `DESIGN_SYSTEM.md` for visual, interaction and camera constraints.
- `ARCHITECTURE.md` for current baseline and proposed technical design.
- `ROADMAP.md` for scope, priorities and acceptance criteria.
For a focused task, read the applicable sections; for cross-cutting changes, read all four. User-approved changes take priority over these defaults. Resolve contradictions explicitly; do not invent requirements.

## Approved reference assets (read before UI or media work)
The five supplied assets were compared byte-for-byte with the original V2 website ZIP; all match. They are existing project media, not requests to generate replacements. Current registry paths:
- `assets/images/destinations/tokyo.webp`: primary website environmental/art-direction reference.
- `assets/images/branding/card.webp`: primary material, wordmark and Personal Transit Pass reference; contains front and back on a white presentation sheet.
- `assets/images/stations/nyc.webp`: NYC station/environment reference, secondary to Tokyo for global UI styling.
- `assets/videos/complete-routes/transition.mp4`: complete NYC → Tokyo first-person cinematic route. The latest uploaded copy is named `transition(1).mp4`; it is identical to the registered original film. Do not create duplicate assets or rename working paths unnecessarily.
- `assets/audio/soundtracks/soundtrack.mp3`: existing music, embedded metadata title “Urgent Wistfulness”, artist “eyz2000”; preserve this recording and its original beatmap in the local library.
Consult DESIGN_SYSTEM.md and ARCHITECTURE.md for observed visuals, exact media metadata, timing constraints and proposed extensions. If local files differ, inspect and report the difference rather than overwriting them.

## Working agreement
- Inspect the actual repository, available assets and existing behavior first. These documents describe a starting baseline, not proof of the current checkout.
- Preserve the working NYC → Tokyo route and original media. Never overwrite source media or replace cinematic assets with generic generated graphics without approval.
- Treat the uploaded images and cinematic media as the source of truth for their existing appearance. Distinguish observations, user-approved requirements, proposed design values and implementation claims. Do not reinterpret the warm NYC scene as a mandate to recolor the global interface; Tokyo is the primary UI reference.
- Do not assume that selected BPM equals the soundtrack tempo. Play library recordings at their native speed and preserve their mapped note timing. Procedural timing must derive from scheduled musical events.
- Make targeted changes; avoid unnecessary framework migrations, dependencies or visual redesigns. Keep credentials out of client code and version control. Ask before adding paid APIs, deploying publicly, or deleting assets.
- Keep departure/destination and BPM independently selectable; prevent identical endpoints. Clearly distinguish selected route from actual fallback footage and selected BPM from actual soundtrack BPM.
- Use the audio playback clock for rhythm timing. Do not fake beat synchronization or mislabel a track's tempo. Pause/resume/exit must affect all playback and gameplay together.
- Keep gameplay within transit; missing notes must not prevent arrival. Support Space and tap, with accessible controls and a reduced-motion option when feasible.
- Keep user-facing interface in English by default. Use established names and design tokens; do not introduce random futuristic buzzwords.

## Passenger soundtracks and map

- At launch, sample eligible local complete soundtracks uniformly, excluding the previous successful selection when another playable choice exists. Keep one recording at native speed for the entire journey.
- Keep passenger music controls out of the station. Travel BPM adjusts visual pacing only. Use the recording's own decoded timeline and verified or analyzed track-specific notes. Disable scoring when the track has no usable notes.
- Preserve the dormant procedural and hybrid composition code. Passenger journeys do not invoke synthesis, loops, stems or music mixing. External APIs, uploads and paid services are outside the current feature.
- Keep the Interactive Global Sonic Transit Map local. Custom Sound Transit remains scheduled for Phase 5.5.

## Local asset intake

Use `ASSET_GUIDE.md` and the centralized registry in `transit-data.js`. Keep media in the documented `assets/` subfolders, retain original bytes and leave unknown metadata unset. When asked to register new files, inventory paths, validate media and verify affected journeys locally. The creator adds files manually. Phase 7 backend and Creator Studio work requires an explicit request.

## Verification and reporting
Discover existing run/test commands from repository files. Run `node serve.mjs` and verify the site at `http://127.0.0.1:8000`. The loopback server supports local audio decoding and media byte ranges. Do not claim tests passed unless run. Test applicable map and console selection, fallback labels, audio modes at multiple BPM values, playback, pause/resume, keyboard/touch, scoring, completion and replay. Check console errors and responsive layouts. Report changed files, tests, limitations, and any decisions needing approval.

Update `ARCHITECTURE.md` when implementation changes and `ROADMAP.md` when a milestone is verified or blocked. Change worldbuilding or art direction only when the user approves. Keep docs factual and concise; do not mark untested work complete.

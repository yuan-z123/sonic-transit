Sonic Transit

Run node serve.mjs from this folder and open http://127.0.0.1:8000.
Pass a different port as the first argument if needed. No Internet
connection, package installation or build step is required.

Choose departure, destination and visual travel BPM, then initiate
transit. Use the Interactive Transit Map to select endpoints visually.
The journey automatically plays one complete local recording at its
original speed and avoids repeating the previous track when possible.
Routes without city footage list their fallback views before launch.

When the recording has a beatmap, press Space or tap Resonate to score.
Escape pauses the journey. Use the onscreen controls to resume, exit,
mute or enter fullscreen when supported.

Add new recordings under assets/audio/soundtracks/, run
node register-soundtracks.mjs, then reload. The scanner preserves curated
entries. New recordings can play without scoring until you add a reviewed
beatmap. See ASSET_GUIDE.md for supported formats and media registration.

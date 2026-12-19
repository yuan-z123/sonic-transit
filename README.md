# Sonic Transit

[**▶ Play Sonic Transit in your browser**](https://yuan-z123.github.io/sonic-transit/)

Choose two cities and launch a journey. Press Space or tap Resonate during the trip to play the rhythm game. The demo runs in your browser with no download or installation.

[Local development instructions](README.txt)

## What you can do

- Choose from 16 cities using the dropdowns or the interactive 3D globe.
- See your route, distance, and travel frequency on a digital boarding pass.
- Travel through city scenes and a video-based Sonic Corridor. New York → Tokyo plays the original complete film.
- Play a rhythm game synchronized to a randomly selected soundtrack.

## How I built it

I started with the station interface and boarding pass, then added the 3D globe using Three.js and local map data. I split the journey into six stages, from departure through arrival, and blended two Firefly-generated clips in WebGL to create the Sonic Corridor. The corridor’s colors shift from the departure city’s palette to the destination’s.

I used the soundtrack’s playback time to synchronize the visuals and rhythm notes. The selected travel frequency changes the visual pacing, while the music plays at its original speed. The site uses HTML, CSS, and JavaScript and runs directly in the browser through GitHub Pages.

# Sonic Transit — Design system

## Reference hierarchy
Primary website mood: the supplied Tokyo night street image with a cylindrical glass transit booth, cyan neon, wet pavement reflections and restrained warm/red city signage. Ticket/material reference: the supplied translucent silver-white personal transit pass with cyan/pink iridescence, navy lettering and waveform motifs. Secondary environmental reference: the supplied NYC street booth image. The registered files are `assets/images/destinations/tokyo.webp`, `assets/images/branding/card.webp`, `assets/images/stations/nyc.webp`; verify actual paths before editing.

## Asset observations and priority
| Asset (registered path) | Dimensions | Role and observed details |
|---|---:|---|
| `assets/images/destinations/tokyo.webp` | 1675 × 939 | Primary website mood. Nighttime urban street, cylindrical transparent booth, bright cyan ring and italic wordmark, polished metal, dark teal glass buildings, wet reflective pavement, warm interior lighting and local red signage. |
| `assets/images/branding/card.webp` | 1264 × 848 | Ticket/brand reference. Two horizontal rounded cards on white, labeled FRONT and BACK. Milky translucent silver surface, cyan/pink iridescent rim, dark navy italic wordmark, waveform front, concentric rings and S emblem back, thin separators, barcode and ST-017 example. |
| `assets/images/stations/nyc.webp` | 1675 × 939 | Secondary environment reference. Same compact glass booth form in a warmer Manhattan street scene with amber sunset/reflections and contrasting cyan signage. Preserve local lighting. |
| `assets/videos/complete-routes/transition.mp4` | 1280 × 720 | Existing cinematic journey and camera/motion reference. Do not replace with generic 3D visuals. |

The Tokyo exterior controls overall site atmosphere; the ticket controls glass/material/typographic details; city images retain their own color identity. The card image is a reference sheet, not an interface background or a live ticket. Use editable HTML/CSS/SVG for the live ticket rather than baking route text into a bitmap. Do not reproduce the white presentation background in the dark station UI. Do not use the barcode as a real scannable credential unless separately implemented.

## Art direction
Cinematic, futuristic and familiar. Use translucent glass, polished silver, subtle holographic edges, soft cyan/pink highlights, and deep navy/teal backgrounds. Do not turn the project into a generic neon-heavy gaming dashboard. Preserve cinematic imagery and readable contrast. Warm accents may appear in city footage; avoid dominant red/orange interface surfaces. The following token values are proposed starting points, not sampled brand colors:

| Token | Suggested value |
|---|---|
| Background | #07151F |
| Glass panel | rgba(12, 32, 43, 0.68) |
| Glass border | rgba(180, 240, 247, 0.32) |
| Cyan | #8EF5EB |
| Silver | #E5F2F5 |
| Iridescent pink | #E9BFE7 |
| Main text | #EAF6FA |
| Muted text | #A6C0CB |
| Ticket ink | #17254D |

Use a clean sans-serif interface and italic, bold futuristic wordmark consistent with reference. Typography should feel like a real transportation system. Ensure text contrast even over footage; use soft scrims rather than obscuring the view.

## Station screen
A physical wall-like glass console within the station aesthetic. Include independently selectable DEPARTURE, DESTINATION, SELECT TRAVEL FREQUENCY · BPM, service presets, custom BPM, route swap, live ticket and clear launch action. Many city options should remain visible/selectable. If a route falls back to NYC → Tokyo footage, label that fact before launch and during the journey.

## Journey screen
Video dominates the screen. Minimal HUD for route, progress, score, combo and game controls. Notes approach a single central resonance target; Space/tap activates a hit, with restrained glow and pulse feedback. Include pause/resume, exit, mute and fullscreen when supported. Use an arrival/results state with return-to-station action. Maintain a usable touch layout and avoid excessive flashes or shake.

## Camera and asset direction
First-person camera with a continuous travel sensation. Departure can accelerate from street/station level into a city panorama. When moving past landmarks, use curved side fly-bys rather than passing through buildings (particularly the Empire State Building). Arrival descends to the pedestrian sidewalk, stops at human eye level, and does not continue into traffic. City imagery should maintain coherent scale, art style and lighting. Keep UI out of source footage.

For modular clips, use a shared corridor boundary reference with consistent horizon, central vanishing point, lens/perspective, light and forward motion. This is a proposed production convention; test transitions before generating a large library.

## Screen-specific implementation guidance (proposed, not a redesign request)
- Station: use the Tokyo street image as the principal atmospheric scene, with a dark soft scrim behind readable controls. Keep the booth and urban depth visible; glass panels should feel integrated into the space. Provide many city choices and accessible controls, not a decorative static ticket.
- Ticket: reproduce the reference hierarchy with a bold italic navy SONIC TRANSIT wordmark, horizontal waveform, hairline divider, route/ID and barcode motif; use subtle cyan/pink edge highlights, not saturated rainbow gradients. A back face is optional, not required to change current UX.
- Journey: keep the original video colors and full cinematic framing as much as possible. Prefer `object-fit: contain` when cropping would remove critical landmarks/arrival framing; adapt HUD to the available viewport. Make UI cyan/silver with restrained pink accents. Do not use the city background still in place of the actual journey video.
- Arrival: use the actual footage endpoint as the visual arrival; the Tokyo booth still can support the results screen but must not imply the clip ended at that specific booth.

## Observed camera reference (approximate source-video timestamps)
| Source time | Visual reference |
|---|---|
| 0–3 s | Station facade, entry and interior; cyan sonic waves. |
| ~7 s | NYC skyline and warm/cyan wave traces. |
| ~11–15 s | Fast forward travel along luminous paths; Tokyo city scenery becomes visible. |
| ~19 s | Tokyo skyline, tower and circular sonic trails. |
| ~23–27 s | High view of a Shibuya-like crossing, descending toward street level. |
| ~31–35 s | Sidewalk perspective and upward city look. |
These are sampled-frame observations, not validated cut points. Preserve the original full route; do not assume a clean standalone universal corridor already exists inside the clip. Future clips should match the established camera motion and shared boundary-frame convention, and be reviewed in sequence.

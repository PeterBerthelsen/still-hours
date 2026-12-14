# Bringing Still Hours into an app

## Pick the smallest useful payload

| Use | Copy | Host action |
| --- | --- | --- |
| One static image | One WebP | Use as a decorative CSS background. |
| Curated playlist | Website kit | Keep the folder structure. Use start.js once. |
| Runtime color matching | engine.js, catalog.json, images for every eligible palette and scene | Fetch the catalogue, filter to available scenes and call nearest(). |
| Existing native renderer | Palette data, scene manifest and appropriate source renderer | Keep platform-specific drawing inside the app. Match the reference files by ID. |

The downloadable kit can be opened directly in a browser. The searchable catalogue fetches JSON and needs an HTTP server. Avoid hotlinking. Self-host the selected images alongside the script. Retain third-party notices.

## Shell pattern

Use one stable backdrop in the application shell. Keep the backdrop mounted across navigation, drawer changes and composer focus. The host can drive palette choice, light/dark mode, interval and readability veil from existing preferences. An app with a native renderer can follow the same pattern and draw at the window’s actual aspect ratio.

```css
.shell { isolation: isolate; min-height: 100dvh; background: #213341; }
#backdrop { position: fixed; inset: 0; pointer-events: none; z-index: 0; }
.content { position: relative; z-index: 1; }
```

Use a solid body color before the first frame decodes. Keep the content surface above the decorative layer. Place drawers over that surface. A second background behind a sidebar causes a seam.

For React, place the downloaded folder in public/, load engine.js once as a classic script before hydration and render [Backdrop](../examples/Backdrop.tsx) in your root layout. Pass a stable array of relative paths. In a bundled app, keep engine.js as a static file so document.currentScript resolves correctly. On a nested deployment, prefix the script URL with the app’s base path. The individual image paths are relative to engine.js.

## API contract

`window.StillHours.mount(element, options)` returns a controller. A nonempty files array is required.

| Option | Default | Behavior |
| --- | --- | --- |
| files | required | Ordered list of asset paths, usually images/D105-sky.webp or studies/07-headland-d105.webp |
| interval | 30000 | Milliseconds after each decode. Zero is manual. Positive values have a 1 second minimum. |
| fade | 1400 | Crossfade in milliseconds. Clamped to the interval when automatic. |
| veil | 0 | Dimming fraction from 0 to 1. 0.25 multiplies image brightness by 0.75. |
| fit | cover | CSS object-fit. Use contain to see the full frame, with dark gutters. |
| position | 50% 50% | CSS object-position for crop alignment. |
| onChange | empty function | Receives the zero-based index and relative path after successful decode. |
| onError | empty function | Receives the failed path and error. The next file is tried, up to one pass. |

The controller exposes next(), previous(), show(index), pause(), resume() and destroy(). Indices wrap. Manual navigation works while paused. Automatic playback is suspended for hidden tabs and reduced motion. On unmount or mode change call destroy() to remove listeners, timers and the decorative layer. A failed frame leaves the previous image in place.

`StillHours.asset(path)` resolves a path against the engine directory. `await StillHours.catalog()` loads the full JSON. `StillHours.nearest(palettes, hex)` returns a sorted copy. Pass six-digit HEX with or without #.

## Test inside the host

1. Use two contrasting frames. Read the smallest text and check both ends of the fade. Add an opaque local surface if dimming alone cannot provide reliable contrast.
2. Open a drawer and resize from a wide desktop to a narrow phone. Check the focal point and the outer edges. Artwork is authored in 16:10. Use position to preserve an important edge or provide a portrait composition.
3. Switch routes repeatedly. Inspect the backdrop container for a single layer with at most two images during transition. Confirm timers stop on teardown.
4. Enable reduced motion, move to a hidden tab and return. Verify manual navigation, repeated clicks and a missing second file.
5. Open the offline kit with networking disabled. Verify every selected image resolves locally. When using an application shell, check its base path and Content Security Policy with a real production build.

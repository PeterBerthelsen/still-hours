# Installing a Still Hours background

Keep this directory intact in the host's static assets. Preserve any nested images/ or studies/ paths. The script resolves assets beside engine.js, including when the app lives under a URL prefix.

1. Inspect the host's layout, existing theme preferences, base path and deployment target. Identify its single outer shell. Back up any existing background preference or implement Still Hours as one selectable mode.
2. Place an empty, decorative element with id="backdrop" behind the content. Use position:fixed, inset:0, pointer-events:none and aria-hidden="true". Use an isolated stacking context at the shell and a positioned content sibling above the backdrop. Do not place a background in every route, column or drawer.
3. For the downloaded kit, load engine.js and then start.js as classic scripts after the container. The supplied index.html is a working demo. playlist.json is a portable snapshot of the same settings. If you edit it, update start.js or load playlist.json directly over HTTP. For a full repository checkout, use catalog.json and mount manually. Never run both boot paths.
4. For React, Vue or a client-rendered shell, load engine.js once and call window.StillHours.mount(host, options) on mount. Pass files relative to this folder, interval and fade in milliseconds and veil as a number from 0 to 1. Dispose with player.destroy() on unmount or when changing source. Use interval 0 for manual changes. Methods include next(), previous(), show(index), pause() and resume(). The engine suspends automatic rotation in hidden tabs and with reduced motion.
5. Set a legible fallback background first. Cover crops differing aspect ratios. Adjust position or use fit: "contain" for fully visible edges. Verify the narrowest portrait and widest desktop views. Put text on a legible surface or apply a veil and measure contrast at the lightest and darkest frame.
6. Test with a missing file, a rejected load, keyboard navigation, reduced motion, two route changes and an open drawer. Check the network panel for duplicate downloads, external requests and missing WebPs. Keep only files actually used in production. Preserve THIRD_PARTY_NOTICES.txt.

Full authoring guide and sources are in https://github.com/PeterBerthelsen/still-hours .

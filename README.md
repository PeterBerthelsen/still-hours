# Still Hours

**Dynamic backgrounds in 581 Sanzo Wada color combinations.** Choose a single image for a layout, carry one palette across several screens, or let a scene change slowly behind a working interface.

[Explore the catalogue](https://peterberthelsen.github.io/still-hours/) · [Download the repository](https://github.com/PeterBerthelsen/still-hours/archive/refs/heads/main.zip) · [Integration guide](#integration) · [Instructions for agents](AGENTS.md)

| Low water · D105 | Long shadow · S025 | High water · C331 |
| --- | --- | --- |
| ![Pale sand divided by a winding channel](docs/still-hours/images/D105-low-water.webp) | ![Light across a plaster courtyard](docs/still-hours/images/S025-long-shadow.webp) | ![A sliver of sand in violet water](docs/still-hours/images/C331-high-water.webp) |

## Find a background for your colors

Sanzo Wada’s *A Dictionary of Color Combinations* pairs colors that can be surprising in isolation. Still Hours treats each combination as a set of roles. One hue carries the atmosphere, another gives depth to the shade, and the remaining colors catch the light on a sandbar, a step or a distant ridge.

The catalogue covers **581 combinations across two volumes**, with 178 distinct digital swatches. Enter a brand HEX color and the catalogue ranks palettes by the closest swatch in OKLab. One matched palette gives you nine different backgrounds. This makes it possible to find a starting point for nearly any color scheme. Screen swatches approximate print, and the artwork blends them with light and shade. [Read the data notes](guides/sources.md).

### Compare the same compositions in different colors

[Open Compare](https://peterberthelsen.github.io/still-hours/compare.html) with the three example scenes, or choose **Compare** on individual catalogue images. Scroll the palette grid or jump a page at a time. Filter by color family, exact Wada swatch, number of colors, theme or collection. Select **All selected** to require every chosen color, or **Any selected** for alternatives. Multiple sizes include any of those sizes. **Match** ranks the remaining combinations by proximity to a HEX color. On a phone, tap **Filters** to open these controls. **Rotate** moves each swatch into the next role across all selected images. A three-color palette returns to its starting order after three clicks. **Copy link** saves the selection, filters, palette and color order in a URL. **Get web kit** packages those exact variations for playback.

The nine procedural scenes keep their original composition and lighting geometry while the browser redraws the color roles. Standalone studies use a tonal mapping of their existing artwork. Downloads use the original dimensions. The browser preview uses smaller frames for speed.

### Designed for rotation

The center stays open for copy, controls and scrolling content. Changes in light and composition happen mainly at the edges. For a quieter sequence, keep the palette fixed and move through three stages of the tide. For a color-led sequence, keep the composition fixed and switch palettes.

| Collection | Views per palette | Backgrounds |
| --- | --- | ---: |
| Sky | Cloud banks | 581 |
| Land | Mountain folds | 581 |
| Form | Arcades | 581 |
| Tidal flats | Low water, half tide, high water | 1,743 |
| Plaster courtyard | First light, long shadow, blue hour | 1,743 |
| **Total** | **Nine views at 2560 × 1600** | **5,229** |

The [14 standalone studies](docs/still-hours/studies) include Aster, Fogbound Coast and Reed Beds. They are separate from the nine complete series.

| Headland | Clearing | Summer bank |
| --- | --- | --- |
| ![A headland in blue mist](docs/still-hours/studies/07-headland-d105.webp) | ![Green haze over a cove](docs/still-hours/studies/09-clearing-s067.webp) | ![Grasses reflected in pastel water](docs/still-hours/studies/11-summer-bank-d090.webp) |

## Integration

**For designers** — Open the [catalogue](https://peterberthelsen.github.io/still-hours/), enter a color or palette ID, then select an image. Click a swatch to copy its HEX value or download the WebP. Use **+** to build a playlist. **Rotation** previews it with your preferred interval and dimming.

**For developers** — Choose **Download web kit**. Unzip it, open `index.html` and copy the included `still-hours/` folder to your app’s static directory. The selection, runtime, agent notes and settings travel together. The kit works offline and requires no package manager, API key, service or remote image host.

**For agents** — Start with [AGENTS.md](AGENTS.md). The [integration skill](.agents/skills/integrate-still-hours/SKILL.md) covers the host app. The [authoring skill](.agents/skills/create-still-hours/SKILL.md) covers adding artwork.

### Use a full checkout

Open [examples/index.html](examples/index.html) directly to see three tides rotate. Serve the `docs` directory or copy `docs/still-hours/` to your static root. This example loads only the three requested files. The script resolves their paths relative to itself.

```html
<div id="backdrop" aria-hidden="true" style="position:fixed;inset:0;pointer-events:none"></div>
<main style="position:relative">Your content</main>
<script src="./still-hours/engine.js"></script>
<script>
  const player = StillHours.mount(document.querySelector('#backdrop'), {
    files: ['images/D105-low-water.webp', 'images/D105-half-tide.webp', 'images/D105-high-water.webp'],
    interval: 60000,
    fade: 1800,
    veil: 0.22
  });
</script>
```

Call `player.next()`, `previous()`, `show(0)`, `pause()`, `resume()` or `destroy()`. Intervals and fades use milliseconds. Set `interval: 0` for manual changes. The engine honors reduced motion and suspends the clock in hidden tabs. Cover mode fills the frame. Set `position: '20% 70%'` to favor one edge, or `fit: 'contain'` to keep the entire artwork visible.

### Match a brand color at runtime

```js
const db = await StillHours.catalog();
const [nearest] = StillHours.nearest(db.palettes, '#658286');
const files = db.scenes
  .filter(scene => scene.collection === 'Plaster courtyard')
  .map(scene => `images/${nearest.id}-${scene.id}.webp`);
```

Pass `files` into the mount call above. Dynamic matching needs the full catalogue and assets served over HTTP. The smaller kit contains a fixed selection. See the [React example](examples/Backdrop.tsx) and [host integration guide](guides/integration.md).

## Run it locally

```sh
git clone https://github.com/PeterBerthelsen/still-hours.git
cd still-hours
python3 -m http.server 8000 --directory docs
```

Open [localhost:8000](http://localhost:8000/). The site is plain HTML, CSS and JavaScript. GitHub Pages serves `main /docs`. Changes to the manifest and artwork reach the catalogue on the next successful Pages build.

## Make a new series

The [original renderers](tools/render) draw procedural scenes from seeded shapes, color roles, grain and light. The [layer workflow](guides/authoring.md) takes a different starting point, a simplified image and optional grayscale masks. Build a sample, inspect it on light and dark interfaces, then render and register the full set locally.

```sh
npm ci
npm run render -- examples/recipe.json D105 C331
npm run check
```

The two sample renders appear in `build/fog-wash/`. See the [authoring guide](guides/authoring.md) before adding a new scene. Catalogue checks run with Node alone.

## Provenance

The palette sources and rendering assumptions are recorded in [Sources](guides/sources.md). Retain the [third-party notices](THIRD_PARTY_NOTICES.txt) when distributing the data. The licenses there apply to the credited datasets. This release does not declare a separate blanket license for the original code or artwork.

# From one image to 581 backgrounds

Use this workflow for a new subject that should retain its composition across the entire Wada catalogue. A scene is one composition at all 581 palettes. A study is a single art-directed image. Three stages of a tide are three scenes with distinct silhouettes.

## 1. Establish the source and the crop

Use an original, user-supplied or appropriately licensed source. Record provenance, permitted uses, crop, intended focal point and any redistribution limits in working notes. Work outside the public folder until the asset is approved for that destination. Remove location metadata when exporting artwork.

Start with a full-bleed 16:10 canvas. Target 2560 × 1600 or larger. Preserve the horizon and camera position. Decide where text, toolbars and a bottom composer will sit. Test a centered phone crop before committing to a composition. A landscape image cropped to a tall phone loses most of both outer edges.

## 2. Flatten and soften the composition

Use an image editor, generative image edit or a manual redraw. Preserve a copy of the source. Bring the design down to three to six broad masses. Give the open field about two thirds of the image. Place the strongest silhouette toward the bottom or an outer edge.

* **Tidal flats** — keep the shape of the channel. Merge small ripples into continuous washes. Keep just one or two soft glints.
* **Plaster courtyard** — keep the step and doorway proportions. Consolidate stone grain and pitting. Retain a single strip of grazing light.
* **Fogbound coast** — group trees and cliffs into long, low silhouettes. Merge the far ridge with atmospheric haze.
* **Reeds** — put the bank low in the frame. Reduce seed heads to a few simple strokes and remove isolated bright drops.

A starting brief for an image editor follows.

> Use the supplied image as the composition reference. Preserve framing, major shapes and time of day. Create a single full-bleed 16:10 matte study. Group small textures into softly joined tonal fields. Simplify secondary shadows. Retain delicate gradients and a few recognizable, asymmetrical edge details. Leave a calm reading area in the central two thirds. Remove bright discs, isolated highlights, lettering, frames and extraneous objects. Return one uninterrupted image.

Check at thumbnail size and at 100%. Blurring alone leaves unwanted subjects visible. Redraw or remove conspicuous shapes before adding softness. Compare against [Summer Bank](../docs/still-hours/studies/11-summer-bank-d090.webp) and [Clearing](../docs/still-hours/studies/09-clearing-s067.webp).

## 3. Prepare the plate and the masks

The input plate carries luminance. It can be color or grayscale. The tool reads luminance after orientation correction. Export masks as opaque grayscale PNGs in the same crop, ideally at identical dimensions. White applies a role, black preserves the existing field, and gray blends. Transparent areas are flattened against black, so use white subjects if exporting with alpha. A black silhouette on clear pixels gives an empty mask.

| Layer | Source | Typical treatment at 2560 px |
| --- | --- | --- |
| Atmosphere | Entire plate | Start with blur 8–16 px and contrast 0.55–0.75. |
| Distant form | Soft ridge, broad shadow | Base mask at 0.25–0.50 opacity and 15–35 px feather. |
| Foreground | Step, bank or near ridge | Base mask at 0.50–0.80 opacity and 3–9 px feather. |
| Secondary color | Reflected water or plaster | Accent mask at 0.10–0.35 opacity with a wide feather. |
| Edge light | Short, low highlight | Light mask at 0.10–0.30 opacity. Keep it out of the text lane. |

The masks are applied in array order. A later mask can cover an earlier one. Keep feathering proportional to the intended depth. Prevent a sharp cutout against the sky. Reuse identical registration for every layer. Adjust the tonal structure of the plate when a subject disappears in multiple palettes.

## 4. Write the recipe

Use a recent Node runtime supported by the locked Sharp package. Install with `npm ci` in the repository root. Use a private working directory for the image, masks and JSON. All image paths resolve beside the recipe.

```json
{
  "id": "quiet-inlet",
  "collection": "Inlets",
  "title": "Quiet inlet",
  "source": "plate.png",
  "blur": 11,
  "contrast": 0.63,
  "layers": [
    {"file":"headland.png","role":"base","opacity":0.48,"feather":18},
    {"file":"shallows.png","role":"accent","opacity":0.24,"feather":24},
    {"file":"lip.png","role":"light","opacity":0.17,"feather":5}
  ]
}
```

An empty layers array is valid. The [working starter](../examples/recipe.json) uses the existing Headland study. Choose an unused lowercase slug with words separated by hyphens. Keep titles short and human-readable. Use an existing collection name to group related scenes. Reserve All and Studies for the interface.

## 5. Understand the recoloring

The engine uses each palette’s ordered colors. Sky supplies midtones, base anchors shadows, light carries brighter values and accent distinguishes local surfaces. With two colors the light becomes a tint of sky. With fewer than four the accent falls back to light. The layer tool uses the first four positions. Additional palette entries remain available in the catalogue and in custom renderers.

The plate is resampled and softened. Contrast compresses its grayscale range around the midpoint. A continuous three-stop ramp maps dark pixels to a shaded base, midtones to sky and high values to tinted light. Each mask applies a regional ramp around its assigned color while retaining the plate’s shading. Local opacity is mask value multiplied by layer opacity. This preserves the shape across palettes while allowing different hue relationships. Bright and dark roles may have unusual perceived brightness in a particular combination. Inspect the extremes.

## 6. Proof, batch and register

```sh
npm run render -- examples/recipe.json
npm run render -- examples/recipe.json C001 C005 C331 D090 D105 S025
npm run render -- examples/recipe.json --all
```

A normal run writes six proofs. The second command chooses explicit IDs. The third renders the entire set under build/ without changing the site. Review a pale palette, a dark one, a warm/cool pair, a low-contrast pair and one with many swatches. Compare the original crop, a narrow phone, a centered block of body copy and the transitions between two frames. Look for banding, added symbols, hard seams, halos, repeated texture, missing edges and attention-grabbing highlights. Iterate on the plate and masks before hand-correcting individual variants.

When the full composition is approved for the catalogue, run the following with your own recipe.

```sh
npm run render -- path/to/recipe.json --publish
npm run check
git diff --check
git status --short
```

Here `--publish` means local registration. It renders every palette from the recipe, rejects a duplicate scene ID, copies each WebP exclusively, then replaces the JSON manifest last. A caught error rolls back files created during registration. A process crash can leave a build/.render-lock directory or unregistered files. Confirm the process has stopped, compare the manifest with the working tree, and move only files from that failed run to a scratch directory before retrying. Never erase an existing series to clear a collision.

Serve docs/ locally. Check that the new filter appears, an exact ID shows the new view, an exported kit works offline and existing favorites load. Update the README counts and examples if the number of scenes changes. Review the diff for private sources and credentials. Commit the manifest, intended WebPs, permitted source notes and relevant docs together. Publishing main triggers the public site.

## 7. Add one study instead

Save a web-ready 16:10 WebP under docs/still-hours/studies/ using lowercase ASCII and hyphens. Append a record to the studies array of catalog.json with an existing palette id, a relative file such as studies/quiet-inlet-d105.webp, a title and a collection. Run the checker. Keep the full scene list unchanged. Add a new hero choice only when its overlay contrast works on both narrow and wide screens.

## 8. Recreate the procedural families

The C++17 sources in tools/render use Clang vector types and libjpeg. On an Apple Silicon Mac with Homebrew jpeg-turbo and webp installed, run the following from the repository root. Each render.txt row contains a palette ID, deterministic seed, three flags and the ordered HEX colors. Shard 0 of 1 selects every input row. A width divisible by 16 preserves the output ratio.

```sh
mkdir -p build/native/art/{Sky,Land,Form} build/native/{Tides,Courts}
clang++ -std=c++17 -O3 -ffast-math -I/opt/homebrew/include tools/render/original/prints.cpp /opt/homebrew/lib/libjpeg.a -o build/native/original
clang++ -std=c++17 -O3 -ffast-math -I/opt/homebrew/include tools/render/fields/fields.cpp /opt/homebrew/lib/libjpeg.a -o build/native/fields
cd build/native
head -n 1 ../../tools/render/original/render.txt | ./original 0 1 2560
head -n 1 ../../tools/render/fields/render.txt | ./fields 0 1 2560
cwebp -q 76 -m 4 Tides/C001-low-water.jpg -o C001-low-water.webp
```

Replace the one-line inputs with the complete tables for a full run. Sky, Land and Form go to art/. The remaining six images go to Tides and Courts. Compare representative output to the checked-in WebPs. Compiler math and encoder versions may introduce small differences.

## 9. Maintain live color comparison

The browser worker uses the same two C++ renderers as the offline tools. The comparison keeps the source seed and original night, water and woodland flags. The active palette supplies an ordered array of two to nine colors. The compiled module is checked in, so visitors need no compiler. After editing either renderer, rebuild from the repository root with Zig 0.13.0 and run the parity test.

```sh
sh tools/render/build-compare.sh
node tests/compare.mjs
```

If Zig is outside PATH, set ZIG to its executable. Keep the mode order in docs/compare.js aligned with tools/render/compare.cpp. The worker uses a single reusable RGB buffer per page. Keep its width cap and row storage consistent. New image-only scenes and standalone studies use the tonal fallback until a dedicated procedural mode exists. Verify the changed artwork in both the comparison and an extracted web kit.

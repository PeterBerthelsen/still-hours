# Color and artwork sources

## Palette numbering

The publisher’s [Volume I](https://www.seigensha.com/books/978-4-86152-247-5/) and [Volume II](https://www.seigensha.com/books/978-4-86152-772-2/) are the references. IDs follow the digital transcriptions used for this catalogue.

| ID range | Group | Count |
| --- | --- | ---: |
| C001–C348 | Classic | 348 |
| S001–S072 | Seasonal, six per month | 72 |
| D073–D233 | Design examples | 161 |

[Haishoku’s data notes](https://thefutureissolo.com/colors/about/) and [digital palette data](https://thefutureissolo.com/colors/data/v1/wada.json), [Matt DesLauriers’ dictionary](https://github.com/mattdesl/dictionary-of-colour-combinations) and [Daan Van Cauteren’s Sanzo Color](https://github.com/wassilyevich/sanzo-color) informed the local mapping. See [license notices](../THIRD_PARTY_NOTICES.txt).

The source tables contain 159 and 171 color records with 152 shared HEX values. This gives 178 distinct screen values. The second volume lists 172 physical chips. The digital mapping uses the available 171 records and follows the correction to D151 that includes Rainette Green. Nineteen estimated conversions carry an estimate flag. Repeated colors can occur in many palettes.

## What a match means

For each source swatch, convert gamma-encoded sRGB to linear RGB and then to OKLab. Rank a palette by its minimum squared distance from the input color. Exact ties retain catalogue order. Sorting by light or dark uses a simple weighted mean of swatch channels. These are design aids. Measure contrast on the final composite behind actual text.

The original artwork is procedural. Color roles and scene names are contemporary interpretations. The 14 standalone studies were created and refined with ImageGen, using source palettes and earlier composition studies. They are distributed as web-optimized derivatives. The complete series are WebP encodings of the 2560 × 1600 JPEG renders.

When adding a source, record its author, usage permission, original dimensions, palette IDs, mask conventions and edits. Keep private references outside the public tree.

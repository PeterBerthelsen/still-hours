---
name: create-still-hours
description: Prepare an approved image as a quiet layered background and render one study or a complete Sanzo Wada series for Still Hours.
---

Read AGENTS.md and guides/authoring.md from the repository root. Keep a record of the source, rights, crop, intended reading area, scene slug, masks and settings. Stay within the requested scope, especially for single studies.

1. Inspect the source and the Summer Bank and Clearing references. Set an open center, choose three to six masses, merge busy detail and remove isolated high-contrast objects. Preserve the composition in a single 16:10 image.
2. Export a plate and optional aligned masks. Name each layer by function. Create a recipe following examples/recipe.json and the layer table in the guide.
3. Install locked authoring dependencies and run proofs with npm run render -- path/to/recipe.json. Evaluate light, dark and saturated outliers, portrait crop and text readability. Document changes to the plate and masks.
4. For a requested complete series, render all 581 locally. Register with --publish only when the user wants the new scene in the catalogue. Run npm run check. Validate the gallery and an offline kit. Preserve existing assets.
5. Report scene count, path, palette coverage, outliers and whether registration or deployment occurred. Keep private reference files out of commits.

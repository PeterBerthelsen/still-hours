---
name: integrate-still-hours
description: Install a static, rotating or palette-matched Still Hours background in an existing web product.
---

Read AGENTS.md, guides/integration.md and docs/still-hours/AGENTS.md. Identify the host app's layout, asset base path, theme state, preferences and build commands.

1. Choose a fixed set or runtime matching based on the product request. Use StillHours.nearest with the brand HEX and shortlist palettes by actual contrast behind text. Keep source IDs in metadata.
2. Copy the smallest complete folder into host static assets. Keep notices. Install a single decorative layer behind the app shell. Use the app's existing theme controls and avoid remounting across route or sidebar changes.
3. Load the classic engine once. Use the provided playlist or pass relative files. Release resources on teardown. Respect manual rotation, reduced motion and visibility.
4. Confirm desktop and mobile layouts, readability during fades, missing images, interaction with dialogs and keyboard, state persistence and an offline or production-base-path test.
5. Report the exact host changes, selected palettes, files, timing and verification. Do not copy the host's private configuration back into the catalogue.

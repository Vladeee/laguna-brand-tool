# Laguna brand tool

A page for choosing the colours, layout and photo style of a cafe and coworking brand, and seeing six materials and story mockups change live.

Plain HTML, CSS and JavaScript. There is nothing to build: open `index.html` through any web server, or `python3 -m http.server`.

| File | What it does |
| --- | --- |
| `app.js` | Interface, drafts, variants, approved versions |
| `engine.js` | Draws every material on a canvas |
| `color.js` | Colour schemes and contrast |
| `store.js` | Keeps everything in the visitor's browser |

Styles are not shared between people. Move one with "Save style file" and "Open style file" under Versions.

The Block Berthold fonts and the photos are not free to reuse.

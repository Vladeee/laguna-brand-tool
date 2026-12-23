# Laguna brand tool

An editable brandbook for a cafe and coworking: core, voice, logo, colour, type, photo, graphics, layout and materials. Slides sit on a canvas, and everything is edited in place or in the panel on the right.

Plain HTML, CSS and JavaScript. There is nothing to build: open `index.html` through any web server, or `python3 -m http.server`.

| File | What it does |
| --- | --- |
| `state.js` | The brand being edited, undo, saving, style files |
| `slides.js` | The brandbook slides, section by section |
| `panels.js` | Settings for each section and selected part |
| `controls.js` | Sliders, fields, colour picker, dialogs |
| `app.js` | Canvas, zoom, navigation, presenting |
| `engine.js` | Draws every material on a canvas |
| `layouts.js` | The four other compositions: Open air, Two blocks, Letterpress, Label |
| `color.js` | Colour schemes and contrast |
| `wada.js` | Colour combinations from Sanzo Wada's book |
| `store.js` | Keeps everything in the visitor's browser |

After changing a script or a style sheet, raise the `?v=` number in `index.html`, so browsers load the new files.

Styles are not shared between people. Move one with "Save style file" and "Open style file" in the menu.

The Block Berthold fonts and the photos are not free to reuse.

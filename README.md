# Laguna brand tool

A tool for tuning the brand of a cafe and coworking on its real materials: A4 prints and Instagram.

Plain HTML, CSS and JavaScript. There is nothing to build: open `index.html` through any web server, or `python3 -m http.server`.

| File | What it does |
| --- | --- |
| `state.js` | The brand being edited, undo, saving, style files |
| `slides.js` | The brandbook slides, section by section |
| `panels.js` | Settings for each section and selected part |
| `controls.js` | Sliders, fields, colour picker, dialogs |
| `app.js` | Canvas, zoom, navigation, presenting |
| `engine.js` | Defaults, photos, contrast and the drawing helpers |
| `layouts.js` | The materials, print (A4) and digital (Instagram), in five compositions |
| `color.js` | Colour schemes and contrast |
| `wada.js` | Colour combinations from Sanzo Wada's book |
| `store.js` | Keeps everything in the visitor's browser |

On the left you choose a material, on the right you set it up: first its own content and background, then the grid, type, colour, logo and photo settings. Those are set for all materials at once in Everything, and any material can override any of them. A blue name marks such an override, a click on it goes back to the shared value.

Two rules hold for every material: all text starts on one left margin, and a sheet is either one photo from edge to edge or one solid colour.

After changing a script or a style sheet, raise the `?v=` number in `index.html`, so browsers load the new files.

Styles are not shared between people. Move one with "Save style file" and "Open style file" in the menu.

The Block Berthold fonts and the photos are not free to reuse.

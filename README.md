# Laguna brand tool

A tool for tuning the brand of a cafe and coworking on its real materials: A4 prints and Instagram.

Plain HTML, CSS and JavaScript. There is nothing to build: open `index.html` through any web server, or `python3 -m http.server`.

| File | What it does |
| --- | --- |
| `state.js` | The brand being edited, undo, saving, style files |
| `slides.js` | The views on the canvas: templates, mockups and guides |
| `panels.js` | The two tabs on the right: template and styles |
| `controls.js` | Fields, sliders, colour picker |
| `app.js` | Canvas, zoom, navigation |
| `engine.js` | Themes, photos, contrast and the drawing helpers |
| `layouts.js` | The templates, print (A4) and Instagram, in five arrangements |
| `color.js` | Colour schemes and contrast |
| `wada.js` | Colour combinations from Sanzo Wada's book |
| `store.js` | Keeps everything in the visitor's browser |

The tool has two kinds of things. **Templates** are on the left: prints and Instagram. **Styles** are what they are set in: five text styles, five colours, a layout with its grid, and the look of photos and backgrounds. A **theme** (1 to 7 at the top) is a full set of styles.

The panel on the right has a tab for each. Styles change every template. The tab of a template holds its content and background, and may change any style for that template only; such a value is blue, can be given back to the style, or can be made the style for all. A click on a text of a template opens its style.

Two rules hold for every template: all text starts on one left margin, and a sheet is either one photo from edge to edge or one solid colour.

After changing a script or a style sheet, raise the `?v=` number in `index.html`, so browsers load the new files.

Styles are not shared between people. Move one with "Save style file" and "Open style file" in the menu.

The Block Berthold fonts and the photos are not free to reuse.

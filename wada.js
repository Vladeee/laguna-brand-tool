// Colour combinations from Sanzo Wada, "A Dictionary of Color Combinations". The number is the one in the book.
// Data: github.com/mattdesl/dictionary-of-colour-combinations, MIT License, (c) 2020 Matt DesLauriers. The choice and the roles are ours.
// Each entry: main, second, accent, light, dark. A dash keeps the brand's own light or dark.
const WADA = [
  ['Red', [[241, 'DD4027 547076 C5A56E FFEFAE -'], [179, 'DD4027 1C4286 F3A257 - -'], [232, 'CC1236 EEB480 CC1236 - 051230'], [228, 'A62C37 B6BFC1 A62C37 FFEFAE -'], [200, 'A62C37 719470 C1C494 - -'], [137, 'C55347 648F7B FDC57E - -']]],
  ['Green', [[219, '719470 004F46 EB5324 - -'], [162, '8FA071 D46D7A B984AF - -'], [135, '437742 97ACC8 437742 F5ECC2 -'], [348, '437742 C1C494 501345 - 253122'], [217, '1A7444 D8A37B 802626 - -'], [341, '437742 F48067 A5C8D1 - 253122']]],
  ['Sea', [[208, '007190 099197 007190 F5ECC2 -'], [167, '064F6E C2AE93 A7D4E4 - -'], [161, '005B8D EEB480 7C4226 - -'], [151, '064F6E F99D1B 064F6E F5ECC2 -'], [140, '007190 F3A257 007190 - 34454C'], [178, '099197 EBD3A2 A5C8D1 - -']]],
  ['Earth', [[263, 'AE5224 B5DECC EEB480 - 34454C'], [190, 'D96629 EBD3A2 D96629 - 111314'], [246, 'A84222 F8B6BA FDC57E F5ECC2 -'], [207, 'A36752 B4CDC2 A36752 - 111314'], [296, '71502F D8A37B 71502F F5ECC2 34454C'], [303, 'F15A30 B6BFC1 F15A30 FBE6A0 253122']]],
  ['Rose', [[165, 'F27291 E0B3B6 6D4145 - -'], [147, 'F27291 B5DECC 82241F - -'], [231, '793327 E0B3B6 5A82B3 - -']]]
];
const WADA_NAMES = {"F8B6BA": "Corinthian Pink", "E0B3B6": "Cameo Pink", "F48067": "Grenadine Pink", "F27291": "Spinel Red", "D46D7A": "Old Rose", "EB5324": "Jasper Red", "DD4027": "Red Orange", "C55347": "Etruscan Red", "AE5224": "Burnt Sienna", "CC1236": "Carmine", "A84222": "Brick Red", "A62C37": "Carmine Red", "7C4226": "Brown", "793327": "Hay's Russet", "82241F": "Vandyke Red", "802626": "Pale Burnt Lake", "6D4145": "Vistoris Lake", "F5ECC2": "Sulpher Yellow", "FFEFAE": "Pale Lemon Yellow", "FBE6A0": "Naples Yellow", "EBD3A2": "Ivory Buff", "EEB480": "Pinkish Cinnamon", "FDC57E": "Cinnamon Buff", "F3A257": "Golden Yellow", "D8A37B": "Ochraceous Salmon", "C5A56E": "Isabella Color", "C1C494": "Olive Buff", "C2AE93": "Ecru", "F99D1B": "Yellow Orange", "F15A30": "Peach Red", "D96629": "English Red", "A36752": "Sudan Brown", "71502F": "Pale Raw Umber", "B5DECC": "Turquoise Green", "B4CDC2": "Glaucous Green", "8FA071": "Rainette Green", "719470": "Chromium Green", "648F7B": "Pistachio Green", "1A7444": "Diamine Green", "437742": "Cossack Green", "253122": "Deep Slate Olive", "A7D4E4": "Pale King's Blue", "A5C8D1": "Light Glaucous Blue", "97ACC8": "Salvia Blue", "099197": "Green Blue", "5A82B3": "Olympic Blue", "007190": "Antwarp Blue", "005B8D": "Helvetia Blue", "547076": "Dark Medici Blue", "004F46": "Dusky Green", "1C4286": "Deep Lyons Blue", "064F6E": "Vandar Poel's Blue", "051230": "Deep Indigo", "B984AF": "Lilac", "501345": "Cotinga Purple", "B6BFC1": "Neutral Gray", "34454C": "Slate Color", "111314": "Black"};
const wadaColors = v => Object.fromEntries(v.split(' ').map((c, i) => [['main', 'second', 'accent', 'light', 'dark'][i], c === '-' ? DEFAULT.themes[0].colors[['main', 'second', 'accent', 'light', 'dark'][i]] : '#' + c]));
// A locked colour stays as it is, so the owner can keep the main colour and try company for it.
const useWada = v => change(s => { const c = wadaColors(v); for (const k in c) if (!st.locks[k]) s.colors[k] = c[k]; s.art.depth = 0; });
function wadaPanel() {
  const cards = [], rows = WADA.map(([name, list]) => h('div.wada', null, h('span', null, name), h('div', null, list.map(([n, v]) => {
    const c = wadaColors(v), book = [...new Set(v.split(' '))].filter(x => x !== '-'), names = book.map(x => WADA_NAMES[x]).join(', ');
    const b = h('button', { type: 'button', title: `No. ${n}: ${names}`, 'aria-label': `Combination ${n}: ${names}`, onclick: () => useWada(v) }, h('div', null, book.map(x => h('i', { style: { background: '#' + x } }))), h('em', null, String(n)));
    cards.push([b, c]); return b;
  }))));
  follow(() => cards.forEach(([b, c]) => b.setAttribute('aria-pressed', String(Object.keys(c).every(k => st.locks[k] || c[k] === cur().colors[k])))));
  const swap = h('button', { type: 'button', onclick: () => change(s => { const c = s.colors; [c.main, c.second] = [c.second, c.main]; }) }, 'Swap first two'), back = h('button', { type: 'button', onclick: () => change(s => { const t = DEFAULT.themes[s.pal]; s.colors = clone(t.colors); s.art.depth = t.art.depth; }) }, 'Original');
  return group('', h('div.duo', null, back, swap), rows, hint('Sanzo Wada, A Dictionary of Color Combinations. Numbers as in the book. Lock a colour to keep it.'));
}

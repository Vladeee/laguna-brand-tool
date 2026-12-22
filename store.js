'use strict';
// Browser storage for the plain website. Same calls as the shared database of the Claude version,
// but everything stays in this browser: other people and devices do not see it.
const BrowserStore = (() => {
  const KEY = 'laguna-brand-tool', subs = new Set(), read = () => JSON.parse(localStorage.getItem(KEY) || '{}');
  const write = fn => { const all = read(); fn(all); localStorage.setItem(KEY, JSON.stringify(all)); subs.forEach(f => f()); };
  const snap = (all, path) => ({ id: path.split('/').pop(), exists: path in all, data: () => all[path], metadata: { fromCache: false } });
  const doc = path => ({
    get: async () => snap(read(), path),
    set: async v => write(all => { all[path] = v; }),
    delete: async () => write(all => { delete all[path]; }),
    onSnapshot(next, err) { const f = () => { try { next(snap(read(), path)); } catch (e) { err?.(e); } }; subs.add(f); setTimeout(f); return () => subs.delete(f); }
  });
  const list = name => { const all = read(); return { docs: Object.keys(all).filter(k => k.startsWith(name + '/')).map(k => snap(all, k)) }; };
  const collection = name => ({ get: async () => list(name), onSnapshot(next, err) { const f = () => { try { next(list(name)); } catch (e) { err?.(e); } }; subs.add(f); setTimeout(f); return () => subs.delete(f); } });
  addEventListener('storage', e => { if (e.key === KEY) subs.forEach(f => f()); });
  function open() { try { localStorage.setItem(KEY + '-test', '1'); localStorage.removeItem(KEY + '-test'); read(); return { doc, collection }; } catch (e) { return null; } }
  return { open };
})();

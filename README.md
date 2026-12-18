# STEP viewer (iPhone / iPad / desktop browser)

A static web app. Open .step/.stp (also .iges, .brep) files; parsing runs on the device
with OCCT compiled to WebAssembly (occt-import-js 0.0.23), rendering with three.js r186.

## Use it
Live at https://thesquiguy.github.io/STEP-phone/ (GitHub Pages from `main`, no build step).
On the iPhone: open the link in Safari > Share > Add to Home Screen.
After the first visit it works offline (sw.js caches every file).

## Controls
- One finger: orbit around the point you touch (orange dot). Stops dead when you lift.
- Two fingers: pinch zooms toward the point between your fingers, drag pans.
- Double-tap a part: zoom to it. Double-tap empty space: fit all.
- Mouse: left-drag orbit, right-drag pan, wheel or trackpad pinch zooms to the cursor.
- "Tap to": Select / Hide / Ghost (see-through) / Cut (section on the tapped face, hatched caps). Undo undoes hide/ghost.
- Parts: tree with show/hide and ghost per assembly or body, filter.
- Recent files reopen instantly: the finished mesh is cached on the phone (IndexedDB).

## Engine
occt-js 0.1.7 (OCCT 7.9.3, WebAssembly). The .wasm ships gzipped (4.1 MB), is compiled once at launch and
handed to a pre-started worker, so opening a file goes straight to parsing. Each file runs in a fresh worker
that is thrown away afterwards, which frees all WASM memory.

## Files
index.html (app), worker.js (parse worker), occt-js.js + occt-js.wasm(.gz) (CAD kernel), three.module.js,
three.core.js, sw.js + manifest.webmanifest + icons (installable app),
sample-assembly.stp (CAx-IF as1 test assembly).

## Licenses
three.js (MIT), occt-js and Open CASCADE Technology (LGPL-2.1 with OCCT exception), unmodified,
see `licenses/`. Sample file: CAx-IF test model as1-oc-214 from the occt-import-js test set (Viktor Kovacs).

# STEP viewer (iPhone / iPad / desktop browser)

A static web app. Open .step/.stp (also .iges, .brep) files; parsing runs on the device
with OCCT compiled to WebAssembly (occt-import-js 0.0.23), rendering with three.js r186.

## Use it
Live at https://thesquiguy.github.io/STEP-phone/ (GitHub Pages from `main`, no build step).
On the iPhone: open the link in Safari > Share > Add to Home Screen.
After the first visit it works offline (sw.js caches every file).

## Controls
- One finger: free 360° tumble. Two fingers: pinch zoom and pan.
- "Tap to": Select / Hide / Ghost (see-through) / Cut (section on the tapped face, hatched caps). Undo undoes hide/ghost.
- Parts: tree with show/hide and ghost per assembly or body, filter.
- Mesh quality: Coarse for big files. If iOS kills the tab mid-parse, the app notices on reload and switches to Coarse.

## Files
index.html (app), worker.js (parse worker), occt-import-js.js/.wasm (CAD kernel), three.module.js,
three.core.js, TrackballControls.js, sw.js + manifest.webmanifest + icons (installable app),
sample-assembly.stp (CAx-IF as1 test assembly).

## Licenses
three.js (MIT), occt-import-js and Open CASCADE Technology (LGPL-2.1 with OCCT exception), unmodified,
see `licenses/`. Sample file: CAx-IF test model as1-oc-214 from the occt-import-js test set.

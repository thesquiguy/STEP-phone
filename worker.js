// CAD worker: holds one OCCT engine instance (occt-js, OCCT 7.9.3 compiled to WebAssembly).
// The page compiles the .wasm once and hands the compiled module to each new worker,
// so a fresh worker is ready in a fraction of a second. After one file is parsed the page
// terminates this worker (WASM memory never shrinks) and starts the next one in the background.
importScripts('occt-js.js');

let occtP = null;
const say = (stage, extra) => postMessage(Object.assign({ stage }, extra || {}));

onmessage = async ({ data }) => {
  if (data.type === 'init') {
    try {
      const opts = { locateFile: p => p };
      if (data.module) {
        opts.instantiateWasm = (imports, ok) => {
          WebAssembly.instantiate(data.module, imports).then(inst => ok(inst, data.module), e => say('error', { engine: true, message: String(e) }));
          return {};
        };
      } else opts.wasmBinary = data.bytes;
      occtP = OcctJS(opts);
      await occtP;
      say('ready');
    } catch (e) {
      say('error', { engine: true, message: 'The CAD engine failed to start (' + ((e && e.message) || e) + ').' });
    }
    return;
  }
  if (data.type !== 'parse') return;
  try {
    const occt = await occtP;
    say('read');
    let buf;
    if (data.file) buf = new Uint8Array(await data.file.arrayBuffer());
    else buf = new Uint8Array(await (await fetch(data.url)).arrayBuffer());

    say('parse');
    const t0 = performance.now();
    const params = Object.assign({ rootMode: 'one-shape', linearUnit: 'millimeter', readNames: true, readColors: true }, data.params || {});
    let r = occt.ReadFile(data.format, buf, params);
    buf = null;
    if (!r || !r.success) throw new Error((r && r.error) || 'The file could not be read as ' + data.format.toUpperCase() + '.');
    const parseMs = performance.now() - t0;

    say('pack');
    const transfer = [];
    const geos = r.geometries.map((g, i) => {
      const pos = new Float32Array(g.positions);
      const nrm = g.normals && g.normals.length === g.positions.length ? new Float32Array(g.normals) : null;
      const idx = pos.length / 3 < 65536 ? Uint16Array.from(g.indices) : new Uint32Array(g.indices);
      const base = col(g.color);
      // Consecutive B-rep faces with the same colour become one draw group.
      const groups = [];
      let coloured = false;
      for (const f of g.faces || []) {
        const c = col(f.color) || base;
        if (!same(c, base)) coloured = true;
        const gr = groups[groups.length - 1];
        if (gr && gr.start + gr.count === f.firstIndex && same(gr.color, c)) gr.count += f.indexCount;
        else groups.push({ start: f.firstIndex, count: f.indexCount, color: c });
      }
      // Real B-rep edges (polylines) packed as line segments.
      let segs = 0;
      for (const e of g.edges || []) segs += Math.max(0, e.points.length / 3 - 1);
      const edges = new Float32Array(segs * 6);
      let o = 0;
      for (const e of g.edges || []) {
        const p = e.points;
        for (let k = 0; k + 5 < p.length; k += 3) {
          edges[o++] = p[k]; edges[o++] = p[k + 1]; edges[o++] = p[k + 2];
          edges[o++] = p[k + 3]; edges[o++] = p[k + 4]; edges[o++] = p[k + 5];
        }
      }
      transfer.push(pos.buffer, idx.buffer, edges.buffer);
      if (nrm) transfer.push(nrm.buffer);
      r.geometries[i] = null;
      return { name: g.name || '', color: base, pos, nrm, idx, edges, groups: coloured ? groups : null };
    });
    postMessage({ stage: 'done', roots: r.rootNodes || [], geos, stats: r.stats || null, parseMs }, transfer);
  } catch (e) {
    say('error', { message: (e && e.message) || String(e) });
  }
};

function col(c) { return c ? [c.r, c.g, c.b] : null; }
function same(a, b) {
  if (!a || !b) return a === b;
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

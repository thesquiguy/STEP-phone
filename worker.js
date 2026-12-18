// Parses one CAD file off the main thread, then hands back compact typed arrays.
// The page terminates this worker after each file, which frees the whole WASM heap.
importScripts('occt-import-js.js');

const say = (stage, extra) => postMessage(Object.assign({ stage }, extra || {}));

onmessage = async ({ data }) => {
  try {
    say('engine');
    const occt = await occtimportjs({ locateFile: p => p });

    say('read');
    let buf = new Uint8Array(await data.file.arrayBuffer());

    say('parse');
    const fmt = data.format; // 'step' | 'iges' | 'brep'
    let r = occt.ReadFile(fmt, buf, fmt === 'brep' ? null : data.params);
    buf = null;
    if (!r || !r.success) throw new Error('The file could not be read as ' + fmt.toUpperCase() + '.');

    say('pack');
    const transfer = [];
    const meshes = r.meshes.map((m, i) => {
      const pos = new Float32Array(m.attributes.position.array);
      const nrm = m.attributes.normal ? new Float32Array(m.attributes.normal.array) : null;
      const idxSrc = m.index.array;
      const idx = pos.length / 3 < 65536 ? new Uint16Array(idxSrc) : new Uint32Array(idxSrc);
      // Merge consecutive B-rep faces with the same colour into draw groups.
      const base = m.color || null;
      const groups = [];
      let coloured = false;
      for (const f of m.brep_faces || []) {
        const c = f.color || base;
        if (f.color) coloured = true;
        const start = f.first * 3, count = (f.last - f.first + 1) * 3;
        const g = groups[groups.length - 1];
        if (g && g.start + g.count === start && same(g.color, c)) g.count += count;
        else groups.push({ start, count, color: c });
      }
      transfer.push(pos.buffer, idx.buffer);
      if (nrm) transfer.push(nrm.buffer);
      // Free the big JS arrays from the result as we go.
      r.meshes[i] = null;
      return { name: m.name || '', color: base, pos, nrm, idx, groups: coloured && groups.length > 1 ? groups : null, faces: (m.brep_faces || []).length };
    });
    postMessage({ stage: 'done', root: r.root, meshes }, transfer);
  } catch (e) {
    postMessage({ stage: 'error', message: (e && e.message) || String(e) });
  }
};

function same(a, b) {
  if (!a || !b) return a === b;
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

/* ============================================================
   ORA GYM — editor de imagem (posicionar e dar zoom) e capas
   personalizáveis: perfil, espaço de cada esporte e foto do post.
   ============================================================ */

/* Enquadrar uma imagem: arrastar para posicionar, pinça ou controle para zoom.
   Resolve com um JPEG recortado no formato pedido (ou null se cancelar). */
function imageCropper(src, { aspect = 4 / 5, round = false, title = 'Ajustar imagem', out = 1080, hint = '' } = {}) {
  return new Promise(resolve => {
    const ov = document.createElement('div'); ov.className = 'crp'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', title);
    ov.innerHTML = `<div class="crp-top"><button class="btn btn-ghost btn-sm" data-crx>Cancelar</button><b>${esc(title)}</b><button class="btn btn-white btn-sm" data-crok>Pronto</button></div>
      <div class="crp-stage"><div class="crp-frame ${round ? 'round' : ''}" style="aspect-ratio:${aspect};--ar:${aspect}"><img alt="" draggable="false"><div class="crp-grid"></div></div></div>
      <div class="crp-bot"><div class="crp-zoom">${icon('image', 16)}<input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom">${icon('image', 22)}</div>
        <p class="muted small" style="text-align:center;margin:10px 0 0">${hint || 'Arraste para posicionar · use dois dedos ou o controle para dar zoom'}</p>
        <button class="link" data-crreset style="display:block;margin:10px auto 0">Centralizar</button></div>`;
    document.body.appendChild(ov); A(ov, [{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
    const frame = $('.crp-frame', ov), img = $('img', frame), range = $('input[type=range]', ov);
    let iw = 1, ih = 1, fw = 1, fh = 1, s0 = 1, z = 1, tx = 0, ty = 0;
    const clamp2 = () => { const sc = s0 * z; tx = Math.min(0, Math.max(fw - iw * sc, tx)); ty = Math.min(0, Math.max(fh - ih * sc, ty)); };
    const draw = () => { clamp2(); img.style.transform = `translate(${tx}px,${ty}px) scale(${s0 * z})`; };
    const fit = () => { const r = frame.getBoundingClientRect(); fw = r.width; fh = r.height; s0 = Math.max(fw / iw, fh / ih); };
    const center = () => { fit(); z = 1; range.value = 1; tx = (fw - iw * s0) / 2; ty = (fh - ih * s0) / 2; draw(); };
    const zoomTo = (nz, px = fw / 2, py = fh / 2) => { nz = Math.min(4, Math.max(1, nz)); const sc = s0 * z, nsc = s0 * nz; const ix = (px - tx) / sc, iy = (py - ty) / sc; z = nz; tx = px - ix * nsc; ty = py - iy * nsc; range.value = z; draw(); };
    img.onload = () => { iw = img.naturalWidth; ih = img.naturalHeight; img.style.width = iw + 'px'; img.style.height = ih + 'px'; center(); };
    img.src = src;
    const onResize = () => { const cx = (fw / 2 - tx) / (s0 * z), cy = (fh / 2 - ty) / (s0 * z); fit(); tx = fw / 2 - cx * s0 * z; ty = fh / 2 - cy * s0 * z; draw(); };
    window.addEventListener('resize', onResize);
    const P = new Map(); let last = null;
    frame.addEventListener('pointerdown', e => { frame.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); last = null; });
    frame.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; const prev = P.get(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]);
      if (P.size === 1) { tx += e.clientX - prev[0]; ty += e.clientY - prev[1]; draw(); return; }
      const [a, b] = [...P.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); const r = frame.getBoundingClientRect(); const mx = (a[0] + b[0]) / 2 - r.left, my = (a[1] + b[1]) / 2 - r.top;
      if (last) { tx += mx - last.mx; ty += my - last.my; zoomTo(z * d / last.d, mx, my); } last = { d, mx, my }; });
    const up = e => { P.delete(e.pointerId); last = null; }; frame.addEventListener('pointerup', up); frame.addEventListener('pointercancel', up);
    frame.addEventListener('wheel', e => { e.preventDefault(); const r = frame.getBoundingClientRect(); zoomTo(z * (e.deltaY < 0 ? 1.08 : 1 / 1.08), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    frame.addEventListener('dblclick', () => zoomTo(z > 1.6 ? 1 : 2));
    range.oninput = () => zoomTo(+range.value);
    const close = v => { window.removeEventListener('resize', onResize); A(ov, [{ opacity: 1 }, { opacity: 0 }], { duration: 180 }).finished.then(() => ov.remove(), () => ov.remove()); resolve(v); };
    $('[data-crx]', ov).onclick = () => close(null);
    $('[data-crreset]', ov).onclick = center;
    $('[data-crok]', ov).onclick = () => { const sc = s0 * z; const W = out, H = Math.round(out * fh / fw); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high'; g.drawImage(img, -tx / sc, -ty / sc, fw / sc, fh / sc, 0, 0, W, H); let q = .86, d = c.toDataURL('image/jpeg', q); while (d.length > 850000 && q > .5) { q -= .08; d = c.toDataURL('image/jpeg', q); } close(d); };
    document.addEventListener('keydown', function k(e) { if (!ov.isConnected) return document.removeEventListener('keydown', k); if (e.key === 'Escape') { e.stopPropagation(); close(null); } });
  });
}
/* escolher foto + enquadrar */
async function pickAndCrop(opts) { const raw = await chooseImage(2000, .9); if (!raw) return null; const out = await imageCropper(raw, opts); return out ? { out, raw } : null; }
const shrinkData = async (src, max = 1600) => { const im = await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = src; }); const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); let q = .82, d = c.toDataURL('image/jpeg', q); while (d.length > 850000 && q > .5) { q -= .08; d = c.toDataURL('image/jpeg', q); } return d; };

/* ---------- capas personalizáveis ---------- */
const coverOf = key => (API.me && API.me.covers && API.me.covers[key]) || null;
const CoverCache = {};
const coverSrc = key => { const c = coverOf(key); return c && c.img ? CoverCache[c.img] || null : null; };
async function loadCovers() { const cs = (API.me && API.me.covers) || {}; await Promise.all(Object.values(cs).filter(c => c && c.img && !CoverCache[c.img]).map(async c => { const d = await API.getImage(c.img).catch(() => null); if (d) CoverCache[c.img] = d; })); }
async function coverSheet(key, { aspect, label }) {
  const cv = coverOf(key);
  Sheet.open(`<h3 class="h2">${esc(label)}</h3><p class="muted small" style="margin:6px 0 14px">Escolha uma foto sua e ajuste o enquadramento e o zoom.</p>
    <div class="stack" style="gap:8px"><button class="list-item press" style="text-align:left" data-cvnew><span class="ico">${icon('image', 20)}</span><div class="h3">Escolher nova foto</div></button>
    ${cv && cv.src ? `<button class="list-item press" style="text-align:left" data-cvadj><span class="ico">${icon('expand', 20)}</span><div class="h3">Reposicionar ou dar zoom</div></button>` : ''}
    ${cv ? `<button class="list-item press" style="text-align:left" data-cvdel><span class="ico">${icon('refresh', 20)}</span><div class="h3">Voltar para a foto padrão</div></button>` : ''}</div>`,
    (w, close) => w.addEventListener('click', async e => {
      const save = async (out, srcId) => { const t = document.createElement('div'); t.className = 'busy-veil'; t.innerHTML = '<div class="spinner"></div><div class="muted small" style="margin-top:14px">Salvando capa…</div>'; document.body.appendChild(t);
        try { const img = await API.putImage(out); const covers = { ...((API.me && API.me.covers) || {}) }; const old = covers[key]; covers[key] = { img, src: srcId, ts: Date.now() }; CoverCache[img] = out; await API.updateProfile({ covers });
          if (old && old.img && API.removeImage) API.removeImage(old.img).catch(() => {}); if (old && old.src && old.src !== srcId && API.removeImage) API.removeImage(old.src).catch(() => {});
          toast('Capa atualizada'); refreshCovers(); } catch (x) { toast(errMsg(x), 'x'); } t.remove(); };
      if (e.target.closest('[data-cvnew]')) { close(); const r = await pickAndCrop({ aspect, title: 'Ajustar capa', out: 1440 }); if (!r) return; let srcId = null; try { srcId = await API.putImage(await shrinkData(r.raw, 1800)); } catch (x) {} await save(r.out, srcId); }
      if (e.target.closest('[data-cvadj]')) { close(); const raw = await API.getImage(cv.src); if (!raw) return toast('Foto original não encontrada — escolha uma nova', 'x'); const out = await imageCropper(raw, { aspect, title: 'Ajustar capa', out: 1440 }); if (out) await save(out, cv.src); }
      if (e.target.closest('[data-cvdel]')) { close(); const covers = { ...((API.me && API.me.covers) || {}) }; const old = covers[key]; covers[key] = null; try { await API.updateProfile({ covers }); if (old && API.removeImage) { old.img && API.removeImage(old.img).catch(() => {}); old.src && API.removeImage(old.src).catch(() => {}); } toast('Foto padrão restaurada'); refreshCovers(); } catch (x) { toast(errMsg(x), 'x'); } }
    }), { label });
}
function refreshCovers() { const top = Nav.stack[Nav.stack.length - 1]; if (top) { const sc = Screens[top.id]; sc.onReturn ? sc.onReturn(top.el, top.params) : null; } else Nav.refresh(); if (Nav.side && Nav.side.innerHTML) Nav.buildSide(); }
document.addEventListener('click', e => { const b = e.target.closest('[data-cover]'); if (!b) return; e.preventDefault(); e.stopPropagation();
  const key = b.dataset.cover; const root = b.closest('.layer') || b.closest('#pane > *') || document; const host = root.querySelector(`.scene[data-slot="${key}"]`) || b.parentElement; const r = host.getBoundingClientRect(); const aspect = r.width && r.height ? Math.max(.45, Math.min(2.6, r.width / r.height)) : 4 / 5;
  coverSheet(key, { aspect, label: key === 'profile' ? 'Capa do perfil' : `Capa de ${SPORTS[key] ? SPORTS[key].name : 'esporte'}` }); }, true);

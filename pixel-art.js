/* =========================================================
   pixel-art.js — semua pixel art yang digambar dengan kode.
   1) Pemandangan di bagian atas tiap halaman:
        forest   = hutan lentera   (Beranda)
        bridge   = jembatan taman  (Geografi)
        mushroom = hutan jamur     (Hewan)
        islands  = laut malam      (Negara)
        library  = perpustakaan    (Five-letter words)
        dusk     = senja           (Lainnya)
      Halaman memilih pemandangannya lewat:
        <canvas class="scene-canvas" data-scene="bridge">
   2) Ikon lentera kecil di kotak "Fact of the day"

   Semuanya digambar di <canvas> berukuran kecil (misalnya
   200 × 110 piksel) yang lalu DIBESARKAN oleh CSS dengan
   "image-rendering: pixelated", jadi pikselnya tetap tajam.
   ========================================================= */

// ---- Palet warna ----
const C = {   // hutan lentera
  night:  '#13201b', deep:   '#1a2f24', forest: '#24452f',
  moss:   '#3d6b3f', leaf:   '#6b8f3a', lime:   '#a8c94a',
  pale:   '#c9d77a', cream:  '#f3e7b3', glow:   '#fff6d5',
  trunk:  '#1d2a2a', trunk2: '#2a3a33',
  bark:   '#5a3a22', bark2:  '#7a5230',
  plank1: '#8a5f2c', plank2: '#b8893f', plank3: '#d9a95a',
  lamp:   '#f2c14e', lampHot:'#fff1b0', iron:   '#2b1d12',
  flower: '#e07a4a', pink:   '#f0b8c8', blue:   '#8fc1d4',
};
const B = {   // jembatan taman di sore hari (gelap, aksen lila)
  sky: '#2c4656', skyHi: '#3f6070', dark: '#0e1c16',
  g1: '#1c3524', g2: '#2b5230', g3: '#45713a', g4: '#6a913d', yel: '#b9a648',
  lil: '#9a76b0', lilHi: '#c9a3dc', pur: '#5e4580', purDk: '#3a2b4e',
  pink: '#e8b4cc', white: '#efe9f2',
  water: '#1c3833', water2: '#132824', shine: '#6f97a0', shine2: '#4a6f78',
};
const M = {   // hutan jamur (ungu)
  void: '#120f22', ink: '#1c1733', deep: '#2e2660', purple: '#4b3f8f',
  mid: '#6a5cb8', lav: '#8f7fd6', light: '#b8a9f0', mist: '#d9d0ff',
  moss: '#8e9a2f', moss2: '#6b7a22', moss3: '#b5c24a',
  cap: '#f4a640', capHi: '#ffd27a', capDk: '#c46a3a', glow: '#ffe27a',
  pink: '#e07a8a', stem: '#e9e3ff', stem2: '#b8a9f0',
};
const O = {   // laut malam dan pulau (Negara)
  sky0: '#0b1426', sky1: '#13203a', sky2: '#1c3156', sky3: '#2c4a8a', sky4: '#4a6fb0',
  moon: '#fff3c4', moonDk: '#e6d79a', far: '#16283f',
  sea: '#0f2a44', sea2: '#0b1f35', seaHi: '#2c5a8a', shine: '#a9d4ff',
  sand: '#d9b26a', sand2: '#b08a4a', grass: '#2f6a4a',
  trunk: '#5a3a22', trunk2: '#7a5230', palm: '#1f4a3a', palm2: '#3d7a4a', foam: '#cfe6ff',
};
const D = {   // senja
  top: '#2e2660', p1: '#4b3f8f', p2: '#7d5a9c', p3: '#b48ac4', p4: '#f2c6dc', p5: '#ffe0a3',
  sun: '#fff3c4', hill1: '#5e4580', hill2: '#3a3158', hill3: '#2a2440', night: '#1c1733',
  grass: '#3d5a3f', grass2: '#2f4a3a', yel: '#e6c34a', pink: '#f2c6dc', lil: '#b48ac4',
};

// ---- Angka acak yang "tetap" ----
// Dengan "seed" yang sama, urutan angkanya selalu sama,
// jadi pemandangannya terlihat sama setiap kali halaman dibuka.
function makeRandom(seed) {
  return function () {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (n) => makeRandom(n * 9973 + 1)();

// ---- Dithering ----
// Trik klasik pixel art: dua warna "dicampur" dengan pola kotak-kotak
// supaya peralihannya halus tanpa menambah warna baru.
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const dither = (x, y) => BAYER[((y % 4) + 4) % 4][((x % 4) + 4) % 4] / 16;

// ---- Alat gambar dasar: titik, kotak, gumpalan bulat ----
function painter(ctx) {
  const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const rect = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  };
  const blob = (bx, by, r, col) => {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++)
        if (x * x + y * y <= r * r - dither(Math.round(bx + x), Math.round(by + y)) * r) px(bx + x, by + y, col);
  };
  // Cahaya berpendar (titik-titik yang makin jarang ke pinggir)
  const halo = (hx, hy, R, inner, outer, strength = 0.55) => {
    for (let y = -R; y <= R; y++)
      for (let x = -R; x <= R; x++) {
        const d = Math.sqrt(x * x + y * y) / R;
        if (d < 1 && dither(Math.round(hx + x), Math.round(hy + y)) < (1 - d) * strength)
          px(hx + x, hy + y, d < 0.45 ? inner : outer);
      }
  };
  return { px, rect, blob, halo };
}

// ---- Jamur (dipakai di hutan jamur dan senja) ----
function drawMushroom(p, x, baseY, capW, stemH, glowing) {
  const stemW = Math.max(2, Math.round(capW * 0.24));
  const capH = Math.max(2, Math.round(capW * 0.42));
  const top = Math.round(baseY - stemH);
  if (glowing) p.halo(x, top - capH / 2, Math.round(capW * 1.1), M.glow, M.cap, 0.5);
  p.rect(x - stemW / 2, top, stemW, stemH, M.stem);
  p.rect(x + stemW / 2 - Math.max(1, stemW * 0.35), top, Math.max(1, stemW * 0.35), stemH, M.stem2);
  for (let dy = 0; dy <= capH; dy++) {                       // tudung setengah lingkaran
    const hw = (capW / 2) * Math.sqrt(1 - (dy / (capH + 1)) ** 2);
    for (let dx = -hw; dx <= hw; dx++) {
      const X = Math.round(x + dx), Y = top - dy;
      let col = M.cap;
      if (dy === 0) col = X % 2 ? M.stem : M.capDk;            // bintik-bintik di bawah tudung
      else if (hash(X * 131 + Y * 7) < 0.16) col = M.capHi;    // totol
      else if (dy > capH * 0.6 && dx < 0) col = M.capHi;       // kilap di atas
      else if (dx > hw * 0.6) col = M.pink;                    // bayangan di sisi kanan
      p.px(X, Y, col);
    }
  }
}


/* =========================================================
   PEMANDANGAN 1: HUTAN LENTERA (Beranda)
   ========================================================= */
function drawForest(ctx, W, H) {
  const { px, rect, blob, halo } = painter(ctx);
  const rand = makeRandom(7);
  const s = Math.max(0.6, W / 200);
  const cx = W / 2, glowY = H * 0.48, ground = Math.round(H * 0.6);
  const pathHalf = (y) => W * 0.025 + Math.pow(Math.max(0, (y - ground) / (H - ground)), 1.3) * W * 0.26;

  // Latar: cahaya terang di tengah, makin gelap ke pinggir
  const ramp = [C.glow, C.cream, C.pale, C.lime, C.leaf, C.moss, C.forest, C.deep, C.night];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = (x - cx) / (W * 0.3), dy = (y - glowY) / (H * 0.4);
      px(x, y, ramp[Math.min(ramp.length - 1, Math.floor(Math.sqrt(dx * dx + dy * dy) * 3 + dither(x, y)))]);
    }

  // Batang pohon jauh dan tengah
  for (let i = 0; i < W / 7; i++) {
    const x = rand() * W;
    if (Math.abs(x - cx) >= W * 0.04) rect(x, 0, 1 + Math.floor(rand() * 2), ground + 2, C.moss);
  }
  for (let i = 0; i < W / 14; i++) {
    let x = rand() * W;
    if (Math.abs(x - cx) < W * 0.1) x += (x < cx ? -1 : 1) * W * 0.12;
    const w = (3 + Math.floor(rand() * 3)) * s;
    rect(x, 0, w, ground + 4, C.forest);
    rect(x < cx ? x + w - 1 : x, 0, 1, ground + 4, C.moss);
  }

  // Tanah berumput
  const grass = [C.lime, C.leaf, C.moss, C.forest];
  for (let y = ground; y < H; y++) {
    const t = (y - ground) / (H - ground);
    for (let x = 0; x < W; x++)
      px(x, y, grass[Math.min(3, Math.floor(t * 1.2 + (Math.abs(x - cx) / (W / 2)) * 1.6 + dither(x, y)))]);
  }

  // Jalan setapak dari papan kayu
  let lastId = -1;
  for (let y = ground + 1; y < H; y++) {
    const t = (y - ground) / (H - ground), hw = pathHalf(y);
    const wob = Math.sin(y * 0.15) * W * 0.01 * t;
    const L = Math.round(cx - hw + wob), R = Math.round(cx + hw + wob);
    const id = Math.floor(Math.pow(t, 0.7) * 12), seam = id !== lastId; lastId = id;
    for (let x = L; x <= R; x++) {
      let col;
      if (x === L || x === R) col = C.bark;
      else if (seam) col = C.plank1;
      else {
        const r = hash(id * 31 + Math.floor((x - L) / Math.max(3, hw * 0.6)));
        col = r < 0.35 ? C.plank3 : r < 0.85 ? C.plank2 : C.plank1;
      }
      px(x, y, col);
    }
  }

  // Batang pohon dekat
  const nearTrunk = (x, w) => {
    rect(x, 0, w, H, C.trunk);
    for (let k = 0; k < (w * H) / 6; k++) px(x + rand() * w, rand() * H, rand() < 0.5 ? C.trunk2 : C.bark);
    const edge = Math.round(x < cx ? x + w - 1 : x);
    for (let y = 0; y < H; y++) if (rand() < 0.7) px(edge, y, C.bark2);
  };
  nearTrunk(W * 0.03, W * 0.07); nearTrunk(W * 0.14, W * 0.035);
  nearTrunk(W * 0.90, W * 0.07); nearTrunk(W * 0.825, W * 0.035);

  // Kanopi daun dan sulur
  for (let i = 0; i < W * 0.8; i++) {
    const x = rand() * W, side = Math.abs(x - cx) / (W / 2);
    blob(x, rand() * H * (0.12 + 0.3 * side) - 3, (2 + rand() * 5) * s, [C.night, C.deep, C.forest][Math.floor(rand() * 3)]);
  }
  for (let i = 0; i < W * 0.6; i++) {
    const x = rand() * W, side = Math.abs(x - cx) / (W / 2);
    px(x, rand() * H * (0.12 + 0.3 * side), rand() < 0.5 ? C.leaf : C.moss);
  }
  for (let i = 0; i < W / 10; i++) {
    const x = Math.round(rand() * W), top = rand() * H * 0.15, len = 5 + rand() * H * 0.25;
    for (let y = top; y < top + len; y++) {
      px(x, y, C.moss);
      if (rand() < 0.25) px(x + (rand() < 0.5 ? -1 : 1), y, C.leaf);
    }
  }

  // Semak, pakis, bunga
  for (let i = 0; i < W * 0.5; i++) {
    const y = ground + rand() * (H - ground), x = rand() * W;
    if (Math.abs(x - cx) < pathHalf(y) + 2) continue;
    const r = (1 + rand() * 4 * ((y - ground) / (H - ground) + 0.3)) * s;
    blob(x, y, r, [C.deep, C.forest, C.moss][Math.floor(rand() * 3)]);
    for (let dx = -r + 1; dx < r; dx += 2) px(x + dx, y - Math.sqrt(r * r - dx * dx), C.leaf);
  }
  for (let i = 0; i < W / 10; i++) {
    const y = ground + (0.3 + rand() * 0.7) * (H - ground), dir = rand() < 0.5 ? -1 : 1;
    const x = cx + dir * (pathHalf(y) + 3 + rand() * W * 0.15);
    for (let k = 0; k < 6 * s + rand() * 5; k++) {
      const fx = x + dir * k, fy = y - k * 0.6 + k * k * 0.03;
      px(fx, fy, C.lime);
      if (k % 2 === 0) px(fx, fy - 1, C.leaf);
    }
  }
  const flowers = [C.flower, C.pink, C.cream, C.blue];
  for (let i = 0; i < W * 0.4; i++) {
    const y = ground + 2 + rand() * (H - ground), x = rand() * W;
    if (Math.abs(x - cx) < pathHalf(y) + 1) continue;
    const col = flowers[Math.floor(rand() * flowers.length)];
    px(x, y, col);
    if ((y - ground) / (H - ground) > 0.5) {
      px(x - 1, y, col); px(x + 1, y, col); px(x, y - 1, col); px(x, y + 1, col); px(x, y, C.lamp);
    }
  }

  // Lentera
  const LANTERN = ['..k..', '.kkk.', 'kyhyk', 'khhhk', 'kyhyk', 'kkkkk', '..k..'];
  const lc = { k: C.iron, y: C.lamp, h: C.lampHot };
  const lantern = (x, baseY, u, postH) => {
    const w = 5 * u, h = 7 * u, top = Math.round(baseY - postH - h), lx = Math.round(x - w / 2);
    halo(Math.round(x), Math.round(top + h / 2), 7 * u, C.lampHot, C.lamp);
    rect(x - u / 2, top + h, u, postH, C.iron);
    LANTERN.forEach((row, r) => [...row].forEach((ch, c) => { if (lc[ch]) rect(lx + c * u, top + r * u, u, u, lc[ch]); }));
  };
  const near = Math.max(1, Math.round(W / 100));
  lantern(cx - W * 0.09, ground + H * 0.08, 1, H * 0.08);
  lantern(cx + W * 0.09, ground + H * 0.08, 1, H * 0.08);
  lantern(cx - W * 0.26, H * 0.92, near, H * 0.22);
  lantern(cx + W * 0.26, H * 0.92, near, H * 0.22);
}


/* =========================================================
   PEMANDANGAN 2: JEMBATAN TAMAN (Geografi)
   Jembatan lengkung ungu di atas kolam, dedaunan hijau-kuning,
   bunga teratai. Partikel: kelopak bunga yang berjatuhan.
   ========================================================= */
function drawBridge(ctx, W, H) {
  const { px, rect, blob } = painter(ctx);
  const rand = makeRandom(21);
  const s = Math.max(0.6, W / 200);
  const cx = W / 2;
  const waterY = Math.round(H * 0.64);

  // Langit
  rect(0, 0, W, waterY, B.sky);
  for (let y = 0; y < waterY; y++)
    for (let x = 0; x < W; x++) if (dither(x, y) < 0.25 && y < H * 0.25) px(x, y, B.skyHi);

  // Pepohonan di belakang jembatan
  for (let i = 0; i < W * 0.7; i++) {
    const x = rand() * W, y = H * 0.3 + rand() * (waterY - H * 0.3);
    blob(x, y, (2 + rand() * 4) * s, [B.g2, B.g3, B.g4, B.g3, B.yel][Math.floor(rand() * 5)]);
  }

  // Air kolam
  for (let y = waterY; y < H; y++)
    for (let x = 0; x < W; x++) px(x, y, dither(x, y) < 0.3 ? B.water2 : B.water);
  for (let i = 0; i < W * 0.4; i++) {                       // pantulan cahaya di air
    const y = waterY + 2 + rand() * (H - waterY - 2);
    rect(rand() * W, y, (3 + rand() * 10) * s, 1, [B.shine, B.shine2, B.g3, B.g4][Math.floor(rand() * 4)]);
  }

  // Jembatan lengkung
  const xL = Math.round(W * 0.03), xR = Math.round(W * 0.97);
  const railTop = (x) => H * 0.3 + Math.pow((x - cx) / (W * 0.47), 2) * H * 0.2;   // tinggi di tengah, turun ke ujung
  const postH = Math.round(7 * s), deckH = Math.max(2, Math.round(3 * s));
  const aw = W * 0.3, apex = railTop(cx) + postH + deckH + Math.round(5 * s);
  const archTop = (x) => {
    const u = (x - cx) / aw;
    return Math.abs(u) < 1 ? waterY - Math.sqrt(1 - u * u) * (waterY - apex) : waterY;
  };
  const postGap = Math.max(6, Math.round(W * 0.07)), postW = Math.max(1, Math.round(s));

  for (let x = xL; x <= xR; x++) {
    const top = Math.round(railTop(x)), deckY = top + postH, faceBottom = Math.round(archTop(x));
    // pantulan jembatan di air (terbalik, samar)
    for (let y = deckY; y < faceBottom; y++) {
      const ry = 2 * waterY - y;
      if (ry < H && dither(x, ry) < 0.4) px(x, ry, (y - deckY) % 4 === 0 ? B.lil : B.purDk);
    }
    // sisi jembatan dari batu
    for (let y = deckY + deckH; y < faceBottom; y++) {
      const row = (y - deckY) >> 2;
      px(x, y, (y - deckY) % 4 === 0 || (x + row * 3) % 7 === 0 ? B.purDk : B.pur);
    }
    // bayangan di bawah lengkungan
    if (faceBottom < waterY)
      for (let y = faceBottom; y < faceBottom + 3 * s; y++) if (dither(x, y) < 0.5) px(x, y, B.dark);
    // lantai jembatan
    for (let k = 0; k < deckH; k++) px(x, deckY + k, k === 0 ? B.lilHi : B.lil);
    // pegangan atas dan tengah
    px(x, top, B.lilHi); px(x, top + 1, B.lil);
    px(x, top + Math.round(postH / 2), B.pur);
    // tiang-tiang
    if ((x - xL) % postGap < postW) rect(x, top, 1, postH, B.lil);
  }

  // Dedaunan atas (ada celah langit di tengah)
  const gapX = cx + W * 0.06, gapY = H * 0.06;
  for (let i = 0; i < W * 1.4; i++) {
    const x = rand() * W, side = Math.abs(x - cx) / (W / 2);
    const y = rand() * H * (0.22 + 0.3 * side) - 4;
    const gx = (x - gapX) / (W * 0.17), gy = (y - gapY) / (H * 0.22);
    if (gx * gx + gy * gy < 1) continue;
    const pal = side > 0.6 ? [B.dark, B.g1, B.g2, B.g3] : [B.g2, B.g3, B.g4, B.yel];
    blob(x, y, (2 + rand() * 5) * s, pal[Math.floor(rand() * 4)]);
  }
  for (let i = 0; i < W * 0.3; i++) px(rand() * W, rand() * H * 0.35, rand() < 0.5 ? B.pink : B.lilHi);

  // Pohon di kiri-kanan, sampai ke tepi kolam
  for (let i = 0; i < W * 0.6; i++) {
    const left = rand() < 0.5, x = left ? rand() * W * 0.15 : W - rand() * W * 0.15;
    blob(x, rand() * H, (2 + rand() * 4) * s, [B.dark, B.g1, B.g2, B.g3][Math.floor(rand() * 4)]);
  }

  // Daun teratai dan bunganya
  for (let i = 0; i < W * 0.3; i++) {
    const y = waterY + 4 + rand() * (H - waterY - 4), x = rand() * W;
    const t = (y - waterY) / (H - waterY), r = Math.max(1, Math.round((1 + t * 3) * s));
    for (let dy = -Math.ceil(r / 2); dy <= Math.ceil(r / 2); dy++)
      for (let dx = -r; dx <= r; dx++)
        if ((dx / r) ** 2 + (dy / (r / 2 + 0.5)) ** 2 <= 1) px(x + dx, y + dy, dy < 0 ? B.g4 : B.g3);
    if (rand() < 0.5) {
      const col = [B.pink, B.lilHi, B.white, B.lil][Math.floor(rand() * 4)];
      px(x - 1, y - 1, col); px(x + 1, y - 1, col); px(x, y - 2, col); px(x, y - 1, B.yel);
    }
  }

  // Semak bunga di pojok bawah
  for (let i = 0; i < W * 0.6; i++) {
    const left = rand() < 0.5, x = left ? rand() * W * 0.3 : W - rand() * W * 0.3;
    const y = H - rand() * H * 0.2 * (1 - Math.abs(x - cx) / W);
    blob(x, y, (1 + rand() * 3) * s, [B.g1, B.g2, B.water2][Math.floor(rand() * 3)]);
    const col = [B.pink, B.lil, B.white, B.lilHi][Math.floor(rand() * 4)];
    rect(x, y - 1, 2, 1, col);
  }
}


/* =========================================================
   PEMANDANGAN 3: HUTAN JAMUR (Hewan)
   Hutan ungu malam hari, lingkaran lumut, jamur yang bercahaya.
   Partikel: kunang-kunang kuning.
   ========================================================= */
function drawMushroomForest(ctx, W, H) {
  const p = painter(ctx);
  const { px, rect, blob } = p;
  const rand = makeRandom(33);
  const s = Math.max(0.6, W / 200);
  const cx = W / 2;

  // Latar ungu, terang di tengah
  const ramp = [M.mist, M.light, M.lav, M.mid, M.purple, M.deep, M.ink, M.void];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = (x - cx) / (W * 0.28), dy = (y - H * 0.42) / (H * 0.5);
      px(x, y, ramp[Math.min(7, Math.floor(Math.sqrt(dx * dx + dy * dy) * 2.6 + dither(x, y)))]);
    }

  // Batang-batang pohon di kejauhan
  for (let i = 0; i < W / 8; i++) {
    const x = rand() * W, w = (1 + rand() * 3) * s;
    rect(x, 0, w, H * 0.8, Math.abs(x - cx) < W * 0.22 ? M.light : M.mid);
  }
  for (let i = 0; i < W / 14; i++) {
    let x = rand() * W;
    if (Math.abs(x - cx) < W * 0.12) x += (x < cx ? -1 : 1) * W * 0.15;
    const w = (3 + rand() * 3) * s;
    rect(x, 0, w, H * 0.85, M.deep);
    rect(x < cx ? x + w - 1 : x, 0, 1, H * 0.85, M.purple);
  }

  // Tanah, dengan gundukan lumut bercahaya di tengah
  const g = Math.round(H * 0.74);
  for (let y = g; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = (x - cx) / (W * 0.28), dy = (y - H * 0.9) / (H * 0.15);
      const d = Math.sqrt(dx * dx + dy * dy) + dither(x, y) * 0.25;
      px(x, y, d < 0.35 ? M.glow : d < 0.55 ? M.capHi : d < 0.8 ? M.moss3 : d < 1.05 ? M.moss : (dither(x, y) < 0.5 ? M.ink : M.deep));
    }

  // Batang pohon dekat, berlumut
  const nearTrunk = (x, w) => {
    rect(x, 0, w, H, M.void);
    for (let k = 0; k < (w * H) / 6; k++) px(x + rand() * w, rand() * H, rand() < 0.6 ? M.ink : M.deep);
    const edge = Math.round(x < cx ? x + w - 1 : x);
    for (let y = 0; y < H; y++) if (rand() < 0.5) px(edge, y, rand() < 0.5 ? M.moss2 : M.moss);
  };
  nearTrunk(0, W * 0.07); nearTrunk(W * 0.93, W * 0.07);
  nearTrunk(W * 0.1, W * 0.03); nearTrunk(W * 0.87, W * 0.03);

  // Kanopi gelap dengan daun ungu
  for (let i = 0; i < W * 0.9; i++) {
    const x = rand() * W, side = Math.abs(x - cx) / (W / 2);
    blob(x, rand() * H * (0.1 + 0.28 * side) - 3, (2 + rand() * 5) * s, [M.void, M.ink, M.deep][Math.floor(rand() * 3)]);
  }
  for (let i = 0; i < W * 0.5; i++) {
    const x = rand() * W, side = Math.abs(x - cx) / (W / 2);
    px(x, rand() * H * (0.1 + 0.28 * side), rand() < 0.5 ? M.lav : M.mid);
  }

  // Lingkaran lumut yang membingkai tengah
  const rx = W * 0.34, ry = H * 0.44, ccy = H * 0.52;
  for (let a = 0; a < Math.PI * 2; a += 0.5 / Math.max(rx, ry)) {
    if (Math.sin(a) < -0.6) continue;                          // bagian paling atas dibiarkan terbuka
    if (hash(Math.floor(a * 18)) < 0.2) continue;               // ada celah-celahnya
    const x = cx + Math.cos(a) * rx, y = ccy + Math.sin(a) * ry;
    for (let k = 0; k < 2 * s; k++) px(x + (rand() - 0.5) * 2, y + k, [M.moss, M.moss2, M.moss3][Math.floor(rand() * 3)]);
  }
  for (let i = 0; i < W / 10; i++) {                           // lumut yang menggantung
    const x = Math.round(rand() * W), top = rand() * H * 0.2, len = 4 + rand() * H * 0.3;
    for (let y = top; y < top + len; y++) if (rand() < 0.8) px(x, y, rand() < 0.6 ? M.moss2 : M.moss);
  }

  // Jamur: dua yang tinggi di kiri-kanan, beberapa kecil yang bercahaya di tengah
  drawMushroom(p, W * 0.17, H * 0.78, W * 0.13, H * 0.32, false);
  drawMushroom(p, W * 0.84, H * 0.66, W * 0.15, H * 0.36, false);
  drawMushroom(p, cx - W * 0.13, H * 0.86, W * 0.06, H * 0.1, true);
  drawMushroom(p, cx - W * 0.04, H * 0.89, W * 0.08, H * 0.14, true);
  drawMushroom(p, cx + W * 0.06, H * 0.85, W * 0.05, H * 0.08, true);
  drawMushroom(p, cx + W * 0.15, H * 0.88, W * 0.06, H * 0.11, true);
  drawMushroom(p, cx + W * 0.27, H * 0.9, W * 0.045, H * 0.07, true);
}


/* =========================================================
   PEMANDANGAN 4: SENJA (Lainnya)
   Gabungan keduanya: langit ungu-merah muda, bukit dan
   pohon cemara, jamur bercahaya. Partikel: bintang + kunang-kunang.
   ========================================================= */
function drawDusk(ctx, W, H) {
  const p = painter(ctx);
  const { px, rect, halo } = p;
  const rand = makeRandom(55);
  const s = Math.max(0.6, W / 200);
  const cx = W / 2, horizon = H * 0.62;

  // Langit berlapis
  const sky = [D.top, D.p1, D.p2, D.p3, D.p4, D.p5];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      px(x, y, sky[Math.max(0, Math.min(5, Math.floor((y / horizon) * 5.6 + dither(x, y) - 0.3)))]);

  // Matahari terbenam
  const sx = cx + W * 0.18, sr = Math.round(H * 0.11);
  halo(sx, horizon - 2, sr * 2.2, D.sun, D.p5, 0.6);
  for (let dy = -sr; dy <= 0; dy++)
    for (let dx = -sr; dx <= sr; dx++) if (dx * dx + dy * dy <= sr * sr) px(sx + dx, horizon - 2 + dy, D.sun);

  // Awan tipis
  for (let i = 0; i < 7; i++) {
    const y = H * (0.12 + rand() * 0.35), x = rand() * W, len = W * (0.08 + rand() * 0.16);
    const col = rand() < 0.5 ? D.p4 : D.p3;
    rect(x, y, len, 1, col);
    rect(x + len * 0.2, y - 1, len * 0.5, 1, col);
  }

  // Bukit berlapis, dengan siluet pohon cemara
  const hills = (base, amp, col, ph, trees, treeSize) => {
    const hy = (x) => base + Math.sin(x * 0.03 / s + ph) * amp + Math.sin(x * 0.011 / s + ph * 2) * amp * 1.5;
    for (let x = 0; x < W; x++) rect(x, hy(x), 1, H, col);
    for (let i = 0; i < trees; i++) {
      const tx = rand() * W, ty = hy(tx), th = (treeSize + rand() * treeSize) * s;
      for (let r = 0; r < th; r++) {
        const w = Math.round(r * 0.4);
        rect(tx - w, ty - th + r, w * 2 + 1, 1, col);
      }
    }
  };
  hills(H * 0.6, H * 0.025, D.hill1, 1, W / 12, 4);
  hills(H * 0.7, H * 0.035, D.hill2, 4, W / 10, 6);
  hills(H * 0.82, H * 0.03, D.hill3, 7, W / 14, 9);

  // Padang rumput di depan, dengan bunga dan jamur bercahaya
  const fg = Math.round(H * 0.9);
  rect(0, fg, W, H - fg, D.night);
  for (let x = 0; x < W; x++) {
    if (rand() < 0.6) rect(x, fg - rand() * 3 * s, 1, 3 * s, rand() < 0.5 ? D.grass : D.grass2);
    if (rand() < 0.08) px(x, fg + 1 + rand() * (H - fg - 2), [D.pink, D.yel, D.lil][Math.floor(rand() * 3)]);
  }
  drawMushroom(p, W * 0.1, H * 0.98, W * 0.05, H * 0.08, true);
  drawMushroom(p, W * 0.16, H * 0.99, W * 0.035, H * 0.05, true);
  drawMushroom(p, W * 0.86, H * 0.98, W * 0.055, H * 0.09, true);
}


/* =========================================================
   PEMANDANGAN 5: LAUT MALAM DAN PULAU (Negara)
   Bulan, pantulannya di laut, pulau-pulau kecil dengan pohon kelapa.
   Partikel: bintang di langit + kilau di permukaan laut.
   ========================================================= */
function drawIslands(ctx, W, H) {
  const { px, rect, halo } = painter(ctx);
  const rand = makeRandom(77);
  const s = Math.max(0.6, W / 200);
  const horizon = Math.round(H * 0.58);

  // Langit, makin terang ke arah cakrawala
  const sky = [O.sky0, O.sky1, O.sky2, O.sky3];
  for (let y = 0; y < horizon; y++)
    for (let x = 0; x < W; x++)
      px(x, y, sky[Math.max(0, Math.min(3, Math.floor((y / horizon) * 3.6 + dither(x, y) - 0.3)))]);

  // Bulan dengan cahaya di sekelilingnya
  const mx = Math.round(W * 0.72), my = Math.round(H * 0.2), mr = Math.max(3, Math.round(H * 0.08));
  halo(mx, my, mr * 3, O.sky4, O.sky3, 0.45);
  for (let dy = -mr; dy <= mr; dy++)
    for (let dx = -mr; dx <= mr; dx++)
      if (dx * dx + dy * dy <= mr * mr) px(mx + dx, my + dy, hash((mx + dx) * 17 + (my + dy) * 5) < 0.15 ? O.moonDk : O.moon);

  // Awan tipis
  for (let i = 0; i < 5; i++) {
    const y = H * (0.1 + rand() * 0.35), x = rand() * W, len = W * (0.08 + rand() * 0.14);
    rect(x, y, len, 1, O.sky3);
    rect(x + len * 0.25, y - 1, len * 0.4, 1, O.sky3);
  }

  // Pulau-pulau jauh di cakrawala
  for (let i = 0; i < 4; i++) {
    const x = rand() * W, w = (6 + rand() * 14) * s, h = (1 + rand() * 3) * s;
    for (let dx = -w / 2; dx <= w / 2; dx++) {
      const hh = h * Math.sqrt(1 - (dx / (w / 2)) ** 2);
      rect(x + dx, horizon - hh, 1, hh + 1, O.far);
    }
  }

  // Laut dengan ombak kecil
  for (let y = horizon; y < H; y++)
    for (let x = 0; x < W; x++) px(x, y, dither(x, y) < 0.35 ? O.sea2 : O.sea);
  for (let i = 0; i < W * 0.5; i++) {
    const y = horizon + 1 + rand() * (H - horizon);
    rect(rand() * W, y, (2 + rand() * 6) * s * (0.5 + (y - horizon) / (H - horizon)), 1, O.seaHi);
  }

  // Pantulan bulan: garis-garis terang di bawah bulan
  for (let y = horizon + 1; y < H; y++) {
    const t = (y - horizon) / (H - horizon);
    const half = (2 + t * 10) * s;
    if (rand() < 0.55) {
      const w = half * (0.4 + rand() * 0.8);
      rect(mx - w / 2 + (rand() - 0.5) * half, y, w, 1, rand() < 0.3 ? O.moon : O.shine);
    }
  }

  // Pohon kelapa
  const palm = (bx, by, h, dir) => {
    let tx = bx, ty = by;
    for (let k = 0; k < h; k++) {                             // batang melengkung
      tx = bx + Math.sin((k / h) * 1.3) * h * 0.3 * dir;
      ty = by - k;
      rect(tx, ty, Math.max(1, 2 * s), 1, k % 3 === 0 ? O.trunk2 : O.trunk);
    }
    const fronds = [-2.9, -2.4, -1.9, -1.2, -0.6, -0.2];     // arah daun (radian)
    for (const a of fronds) {
      const L = h * (0.55 + rand() * 0.2);
      for (let j = 0; j < L; j++) {
        const fx = tx + Math.cos(a) * j, fy = ty + Math.sin(a) * j + j * j * 0.045;
        px(fx, fy, j % 2 ? O.palm : O.palm2);
        px(fx, fy + 1, O.palm);
      }
    }
    px(tx, ty + 1, O.trunk2); px(tx + 1, ty + 2, O.trunk2);   // kelapa
  };

  // Pulau di depan
  const island = (cx, cy, rx, ry, palms) => {
    for (let dy = -ry; dy <= ry * 0.4; dy++)
      for (let dx = -rx; dx <= rx; dx++) {
        if ((dx / rx) ** 2 + (dy / ry) ** 2 > 1) continue;
        const X = Math.round(cx + dx), Y = Math.round(cy + dy);
        px(X, Y, dy < -ry * 0.55 ? O.grass : dither(X, Y) < 0.3 ? O.sand2 : O.sand);
      }
    for (let dx = -rx - 2; dx <= rx + 2; dx++) if (rand() < 0.6) px(cx + dx, cy + ry * 0.4 + 1, O.foam);   // buih ombak
    palms.forEach(([ox, h, dir]) => palm(cx + ox * rx, cy - ry * 0.6, h * s, dir));
  };
  island(W * 0.16, H * 0.86, W * 0.15, H * 0.09, [[-0.3, 22, 1], [0.25, 16, -1]]);
  island(W * 0.86, H * 0.76, W * 0.08, H * 0.05, [[0, 15, -1]]);
  island(W * 0.6, H * 0.66, W * 0.025, H * 0.02, []);
}


/* =========================================================
   PEMANDANGAN 6: PERPUSTAKAAN (Five-letter words)
   Rak buku, jendela malam dengan bulan sabit, meja dengan
   buku terbuka, lilin, dan pot pakis. Partikel: debu melayang.
   ========================================================= */
const L = {
  wall: '#2a1d14', wall2: '#22170f', wood: '#5a3a22', wood2: '#7a5230', woodDk: '#3a2616',
  sky: '#16213d', sky2: '#22305a', moon: '#fff3c4', star: '#dfe9ff',
  paper: '#f3e7b3', paper2: '#d9c48a', ink: '#6b4a2a', gold: '#e8b86a',
  wax: '#f3e7d3', flame: '#ffd96a', flameHot: '#fff3c4',
  pot: '#c8643b', pot2: '#a8442f', fern: '#4f7a3a', fern2: '#8cc84f',
  books: ['#a8445f', '#e56b8a', '#6f58a8', '#b49ae0', '#3f7a35', '#6fb35a', '#a87a45', '#f2d29b', '#2c4a8a', '#8cc8ff', '#c8643b'],
};

function drawLibrary(ctx, W, H) {
  const { px, rect, halo } = painter(ctx);
  const rand = makeRandom(88);
  const s = Math.max(0.6, W / 200);
  const cx = W / 2;

  // Dinding papan kayu
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) px(x, y, Math.floor(x / (6 * s)) % 2 ? L.wall : L.wall2);

  // Jendela malam di tengah
  const wx0 = Math.round(cx - W * 0.14), wx1 = Math.round(cx + W * 0.14);
  const wy0 = Math.round(H * 0.1), wy1 = Math.round(H * 0.6);
  for (let y = wy0; y < wy1; y++)
    for (let x = wx0; x < wx1; x++) px(x, y, (y - wy0) / (wy1 - wy0) + dither(x, y) * 0.4 > 0.75 ? L.sky2 : L.sky);
  for (let i = 0; i < W * 0.12; i++) px(wx0 + rand() * (wx1 - wx0), wy0 + rand() * (wy1 - wy0) * 0.7, L.star);
  const mx = wx1 - (wx1 - wx0) * 0.28, my = wy0 + (wy1 - wy0) * 0.25, mr = Math.max(3, Math.round(H * 0.07));
  for (let dy = -mr; dy <= mr; dy++)                         // bulan sabit = lingkaran dikurangi lingkaran
    for (let dx = -mr; dx <= mr; dx++) {
      const inMoon = dx * dx + dy * dy <= mr * mr;
      const inBite = (dx + mr * 0.5) ** 2 + (dy - mr * 0.2) ** 2 <= (mr * 0.85) ** 2;
      if (inMoon && !inBite) px(mx + dx, my + dy, L.moon);
    }
  const bar = Math.max(1, Math.round(2 * s));                // bingkai dan kisi jendela
  rect(wx0 - bar, wy0 - bar, wx1 - wx0 + bar * 2, bar, L.woodDk);
  rect(wx0 - bar, wy0, bar, wy1 - wy0, L.woodDk);
  rect(wx1, wy0, bar, wy1 - wy0, L.woodDk);
  rect(cx - bar / 2, wy0, bar, wy1 - wy0, L.woodDk);
  rect(wx0, (wy0 + wy1) / 2, wx1 - wx0, bar, L.woodDk);
  rect(wx0 - bar * 2, wy1, wx1 - wx0 + bar * 4, bar * 2, L.wood2);   // ambang jendela

  // Rak buku di kiri dan kanan
  const shelf = (x0, x1) => {
    rect(x0, 0, x1 - x0, H, L.woodDk);
    const gap = Math.round(H * 0.22);
    for (let top = Math.round(H * 0.04); top + gap < H * 0.85; top += gap) {
      const floor = top + gap;
      let x = x0 + 2 * s;
      while (x < x1 - 3 * s) {
        const w = Math.round((2 + rand() * 2.5) * s);
        if (rand() < 0.08) { x += w; continue; }             // kadang ada celah
        const h = Math.round(gap * (0.55 + rand() * 0.35));
        const col = L.books[Math.floor(rand() * L.books.length)];
        rect(x, floor - h, w, h, col);
        rect(x, floor - h, 1, h, 'rgba(255,255,255,0.18)');  // kilap di sisi kiri
        if (rand() < 0.6) rect(x, floor - h * 0.75, w, 1, L.gold);   // garis emas di punggung buku
        x += w + (rand() < 0.3 ? 1 : 0);
      }
      rect(x0, floor, x1 - x0, Math.max(2, Math.round(2 * s)), L.wood2);   // papan rak
    }
    rect(x0, 0, Math.max(1, s), H, L.wood);
    rect(x1 - Math.max(1, s), 0, Math.max(1, s), H, L.wood);
  };
  shelf(0, W * 0.3);
  shelf(W * 0.7, W);

  // Meja
  const deskY = Math.round(H * 0.8);
  rect(W * 0.22, deskY, W * 0.56, H - deskY, L.wood);
  rect(W * 0.22, deskY, W * 0.56, Math.max(1, s), L.wood2);

  // Buku terbuka di tengah meja
  const bw = Math.round(W * 0.07), bh = Math.round(H * 0.05);
  for (let side = -1; side <= 1; side += 2) {
    for (let k = 0; k < bw; k++) {
      const x = cx + side * k, lift = Math.round(Math.sin((k / bw) * Math.PI) * 1.5);
      rect(x, deskY - bh - lift, 1, bh + lift, k % 5 === 0 ? L.paper2 : L.paper);
      if (k > 2 && k < bw - 2 && k % 2 === 0) for (let ly = 2; ly < bh - 1; ly += 2) px(x, deskY - bh + ly, L.ink);
    }
  }
  rect(cx, deskY - bh - 1, 1, bh + 1, L.paper2);

  // Lilin dengan cahaya
  const lx = Math.round(W * 0.3), lh = Math.round(H * 0.1), lw = Math.max(2, Math.round(2 * s));
  halo(lx, deskY - lh - 3, Math.round(H * 0.2), L.flameHot, L.flame, 0.45);
  rect(lx - lw / 2, deskY - lh, lw, lh, L.wax);
  rect(lx - lw / 2 - 1, deskY - 1, lw + 2, 1, L.gold);
  rect(lx, deskY - lh - 3, 1, 3, L.flame);
  px(lx, deskY - lh - 2, L.flameHot);

  // Pot pakis
  const fx = Math.round(W * 0.7), potH = Math.round(H * 0.07), potW = Math.round(W * 0.035);
  for (let k = 0; k < potH; k++) {
    const w = potW - Math.round((k / potH) * potW * 0.3);
    rect(fx - w, deskY - potH + k, w * 2, 1, k < 2 ? L.pot2 : L.pot);
  }
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.33, len = H * (0.12 + rand() * 0.08);
    for (let j = 0; j < len; j++) {
      const X = fx + Math.cos(a) * j * 1.2, Y = deskY - potH + Math.sin(a) * j + j * j * 0.012;
      px(X, Y, L.fern);
      if (j % 2 === 0) { px(X - 1, Y, L.fern2); px(X + 1, Y, L.fern2); }
    }
  }
}


/* =========================================================
   PARTIKEL YANG BERGERAK
   fireflies = kunang-kunang berkedip
   petals    = kelopak bunga berjatuhan
   stars     = bintang berkelip (diam di tempat)
   ========================================================= */
const SCENES = {
  forest:   { draw: drawForest,         particles: [{ kind: 'fireflies', from: 0.15, to: 0.95, density: 450, colors: [C.lamp, C.glow] }] },
  bridge:   { draw: drawBridge,         particles: [
    { kind: 'petals',    from: 0,   to: 1,    density: 700, colors: [B.pink, B.white, B.lilHi] },
    { kind: 'fireflies', from: 0.3, to: 0.95, density: 900, colors: [B.yel, '#fff3c4'] },
  ] },
  mushroom: { draw: drawMushroomForest, particles: [{ kind: 'fireflies', from: 0.1,  to: 0.95, density: 380, colors: [M.cap, M.glow] }] },
  islands:  { draw: drawIslands,        particles: [
    { kind: 'stars', from: 0,    to: 0.5, density: 350, colors: [O.moon, O.shine] },
    { kind: 'stars', from: 0.62, to: 1,   density: 500, colors: [O.seaHi, O.shine] },
  ] },
  library:  { draw: drawLibrary,        particles: [{ kind: 'petals', from: 0, to: 1, density: 900, colors: ['#8a6a4a', '#e8b86a'] }] },
  dusk:     { draw: drawDusk,           particles: [
    { kind: 'stars',     from: 0,   to: 0.3,  density: 500, colors: [D.sun, D.p4] },
    { kind: 'fireflies', from: 0.6, to: 0.98, density: 700, colors: [D.yel, D.sun] },
  ] },
};

function makeParticles(specs, W, H) {
  const rand = makeRandom(99);
  return specs.map((spec) => ({
    spec,
    items: Array.from({ length: Math.round((W * H) / spec.density) }, () => ({
      x: rand() * W, y: H * spec.from + rand() * H * (spec.to - spec.from),
      phase: rand() * Math.PI * 2, speed: 0.5 + rand(),
      color: spec.colors[Math.floor(rand() * spec.colors.length)],
    })),
  }));
}

function drawParticles(ctx, groups, t, W, H) {
  for (const { spec, items } of groups) {
    const [dim, bright] = spec.colors;
    for (const f of items) {
      if (spec.kind === 'petals') {
        const y = (((f.y + t * f.speed * 6) % H) + H) % H;
        const x = (((f.x + Math.sin(t * f.speed + f.phase) * 4 + t * 2) % W) + W) % W;
        ctx.fillStyle = f.color;
        ctx.fillRect(Math.round(x), Math.round(y), f.speed > 1.1 ? 2 : 1, 1);
        continue;
      }
      const b = (Math.sin(t * f.speed * (spec.kind === 'stars' ? 1.5 : 2) + f.phase) + 1) / 2;
      if (b < (spec.kind === 'stars' ? 0.4 : 0.35)) continue;
      let x = f.x, y = f.y;
      if (spec.kind === 'fireflies') {
        x += Math.sin(t * f.speed * 0.7 + f.phase) * 3;
        y += Math.cos(t * f.speed * 0.5 + f.phase) * 2;
      }
      x = Math.round(x); y = Math.round(y);
      if (b > 0.9) { ctx.fillStyle = dim; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
      ctx.fillStyle = b > 0.7 ? bright : dim;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function startScene(canvas) {
  const scene = SCENES[canvas.dataset.scene] || SCENES.forest;
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let background, particles, W, H;

  function build() {
    const box = canvas.getBoundingClientRect();
    const pixelSize = box.width < 600 ? 3 : 5;               // 1 piksel kanvas = berapa piksel layar
    W = Math.max(60, Math.round(box.width / pixelSize));
    H = Math.max(40, Math.round(box.height / pixelSize));
    canvas.width = W;
    canvas.height = H;
    // Pemandangannya digambar sekali di kanvas tersembunyi...
    background = document.createElement('canvas');
    background.width = W;
    background.height = H;
    scene.draw(background.getContext('2d'), W, H);
    particles = makeParticles(scene.particles, W, H);
    draw(performance.now());
  }

  // ...lalu tiap "frame" cukup ditempel ulang + partikel di atasnya.
  function draw(now) {
    ctx.drawImage(background, 0, 0);
    drawParticles(ctx, particles, now / 1000, W, H);
  }

  let last = 0;
  function loop(now) {
    if (now - last > 100) { last = now; draw(now); }         // ±10 frame per detik, terasa retro
    requestAnimationFrame(loop);
  }

  build();
  let timer;
  window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(build, 200); });
  if (!reduceMotion) requestAnimationFrame(loop);
}


/* =========================================================
   IKON PIXEL DARI TEKS
   Tiap ikon adalah daftar baris teks. Satu huruf = satu piksel.
   Titik (.) = transparan. Coba ubah hurufnya untuk mengedit ikon!
   ========================================================= */
const SPRITE_COLORS = {
  k: '#1d2a2a', d: C.bark, y: C.lamp, w: C.lampHot,
  l: '#8cc84f', G: '#3f7a35',          // pakis: daun terang, batang gelap
  p: '#f2d29b',                        // tapak kaki
  r: '#c8443f', g: '#6fb35a',          // merah (buku, apel), hijau daun apel
  c: '#dfe9ff', s: '#a9bfdc',          // awan
};
const SPRITES = {
  // Ikon kategori di halaman Five-letter words
  fern: [
    '.....l.....',
    '....lGl....',
    '...llGll...',
    '..l.lGl.l..',
    '.llllGllll.',
    '..l..G..l..',
    '.lll.G.lll.',
    'lllllGlllll',
    '..l..G..l..',
    '.....G.....',
    '....GG.....',
  ],
  paw: [
    '..pp...pp..',
    '.pppp.pppp.',
    '..pp...pp..',
    'pp.......pp',
    'pp..ppp..pp',
    '...ppppp...',
    '..ppppppp..',
    '..ppppppp..',
    '...ppppp...',
  ],
  book: [
    'kkkkkkkkkk..',
    'kdrrrrrrrrk.',
    'kdrryyyyrrk.',
    'kdrrrrrrrrk.',
    'kdrrrrrrrrk.',
    'kdrrrrrrrrk.',
    'kdrrrrrrrrk.',
    'kdkkkkkkkkkk',
    'kdwwwwwwwwwk',
    'kkkkkkkkkkkk',
  ],
  apple: [
    '.....dgg..',
    '.....d....',
    '.rrr.rrr..',
    'rrwrrrrrr.',
    'rwrrrrrrr.',
    'rrrrrrrrr.',
    'rrrrrrrrr.',
    '.rrrrrrr..',
    '..rr.rr...',
  ],
  cloud: [
    '....ccc.....',
    '...ccccccc..',
    '.cccccccccc.',
    'cccccccccccc',
    'cccccccccccc',
    '.ssssssssss.',
  ],
  // Lentera di kotak "Fact of the day" (Beranda)
  lantern: [
    '....kkkk....',
    '...k....k...',
    '..kkkkkkkk..',
    '..kdyyyydk..',
    '..kywwwwyk..',
    '..kywwwwyk..',
    '..kywwwwyk..',
    '..kdyyyydk..',
    '..kkkkkkkk..',
    '....kddk....',
  ],
};

function drawSprites() {
  document.querySelectorAll('canvas[data-sprite]').forEach((canvas) => {
    const rows = SPRITES[canvas.dataset.sprite];
    const scale = Number(canvas.dataset.scale || 4);
    const w = Math.max(...rows.map((r) => r.length)), h = rows.length;
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = w * scale + 'px';
    canvas.style.height = h * scale + 'px';
    const ctx = canvas.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (SPRITE_COLORS[ch]) { ctx.fillStyle = SPRITE_COLORS[ch]; ctx.fillRect(x, y, 1, 1); }
    }));
  });
}


// ---- Jalankan semuanya ----
drawSprites();
document.querySelectorAll('canvas.scene-canvas').forEach(startScene);

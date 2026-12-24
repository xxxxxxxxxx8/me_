/**
 * The hero picture, shown as a dump of its own file.
 *
 * The figure is cut into cells, and a closed cell covers its part of the picture with one byte of the
 * real image file, in the colour of the picture underneath. Three things close and open cells:
 * the opening (it prints, then decrypts outwards from the eye), the mouse, and scrolling away.
 * Only cells that change are painted, and nothing runs while nothing changes.
 */
const HEX = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/* The opening, in milliseconds. */
const PER_ROW = 7;
const EYE_AT = 600;
const SPREAD = 1100;
const WORKING = 170; // a cell flickers this long before it opens
const FLASH = 110; // a freshly closed cell stays bright this long

const OPEN = 0, CLOSED = 1, BRIGHT = 2, UNPRINTED = 3;

type Grid = {
  scale: number; cols: number; cw: number; ch: number; n: number;
  x: Int32Array; y: Int32Array; at: Int32Array; far: Float32Array; noise: Float32Array;
  color: string[]; print: Float32Array; open: Float32Array; look: Uint8Array; since: Float64Array;
  cellAt: Int32Array; done: number;
};

/** The first bytes of the picture's own file. It is already in the browser's cache. */
async function fileBytes(url: string): Promise<Uint8Array<ArrayBuffer> | null> {
  try {
    const file = new Uint8Array(await (await fetch(url, { cache: 'force-cache' })).arrayBuffer());
    return file.length ? file.slice(0, 16384) : null;
  } catch {
    return null; // offline or blocked: random bytes stay
  }
}

function measure(canvas: HTMLCanvasElement, img: HTMLImageElement, eye: [number, number]): Grid | null {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h || !img.naturalWidth) return null;
  const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(6e6 / (w * h)));
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const cw = Math.round(clamp(w / 74, 13, 24) * scale), ch = Math.round(cw * 0.8);
  const cols = Math.ceil(canvas.width / cw), rows = Math.ceil(canvas.height / ch);

  // Look at the picture in small, four by four points for each cell. Same crop as object-fit: cover, top centre.
  const probe = document.createElement('canvas');
  probe.width = cols * 4;
  probe.height = rows * 4;
  const p = probe.getContext('2d', { willReadFrequently: true });
  if (!p) return null;
  const fit = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
  const iw = (img.naturalWidth * fit * 4) / cw, ih = (img.naturalHeight * fit * 4) / ch;
  p.imageSmoothingQuality = 'high';
  p.drawImage(img, ((canvas.width / cw) * 4 - iw) / 2, 0, iw, ih);
  const px = p.getImageData(0, 0, probe.width, probe.height).data;

  const cells: { x: number; y: number; at: number; far: number; color: string }[] = [];
  const cellAt = new Int32Array(cols * rows).fill(-1);
  const ex = eye[0] * canvas.width, ey = eye[1] * canvas.height;
  let furthest = 1;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      let r = 0, g = 0, b = 0, a = 0, most = 0;
      for (let dy = 0; dy < 4; dy++) {
        for (let dx = 0; dx < 4; dx++) {
          const i = ((row * 4 + dy) * probe.width + col * 4 + dx) * 4, alpha = px[i + 3]!;
          r += px[i]! * alpha; g += px[i + 1]! * alpha; b += px[i + 2]! * alpha; a += alpha;
          most = Math.max(most, alpha);
        }
      }
      if (most < 24) continue; // no picture here
      r /= a; g /= a; b /= a;
      // The black coat would vanish on black, so dark cells are lifted towards steel.
      const light = 0.2126 * r + 0.7152 * g + 0.0722 * b, lift = clamp((92 - light) / 92, 0, 1);
      const tint = (value: number, steel: number) => Math.round(value + (steel - value) * lift);
      const far = Math.hypot((col + 0.5) * cw - ex, (row + 0.5) * ch - ey);
      furthest = Math.max(furthest, far);
      cellAt[row * cols + col] = cells.length;
      cells.push({ x: col * cw, y: row * ch, at: row * cols + col, far, color: `rgb(${tint(r, 82)} ${tint(g, 97)} ${tint(b, 112)})` });
    }
  }

  const n = cells.length;
  const grid: Grid = {
    scale, cols, cw, ch, n, cellAt, done: 0,
    x: Int32Array.from(cells, (c) => c.x), y: Int32Array.from(cells, (c) => c.y), at: Int32Array.from(cells, (c) => c.at),
    far: Float32Array.from(cells, (c) => c.far / furthest), noise: Float32Array.from(cells, (_, i) => ((i * 2654435761) >>> 0) / 2 ** 32),
    color: cells.map((c) => c.color), print: new Float32Array(n), open: new Float32Array(n), look: new Uint8Array(n), since: new Float64Array(n),
  };
  for (let i = 0; i < n; i++) {
    grid.print[i] = (grid.y[i]! / ch) * PER_ROW + (grid.x[i]! / cw) * 0.8;
    // The square root makes the wave linger at the eye and then run.
    grid.open[i] = EYE_AT + SPREAD * Math.sqrt(grid.far[i]!) + grid.noise[i]! * 130;
    grid.done = Math.max(grid.done, grid.open[i]!);
  }
  return grid;
}

export function startBytes(hero: HTMLElement, opening: boolean, opened: () => void): () => void {
  const figure = hero.querySelector<HTMLElement>('.hero-figure');
  const img = figure?.querySelector('img'), canvas = figure?.querySelector('canvas');
  const label = figure?.querySelector<HTMLElement>('.hero-offset');
  const g = canvas?.getContext('2d');
  if (!figure || !img || !canvas || !label || !g) return () => {};

  const [eyeX = 50, eyeY = 45] = (figure.dataset.eye ?? '').split(' ').filter(Boolean).map(Number);
  let grid: Grid | null = null, bytes = new Uint8Array(1), font = 'monospace';
  let frame = 0, start = 0, tick = 0, stopped = false;
  // The window that follows the mouse: where it is, where it is going, how wide it is, and when it closes again.
  const lens = { x: 0, y: 0, toX: 0, toY: 0, size: 0, until: 0 };

  /** Where the figure sits before anyone scrolls. */
  const restTop = hero.getBoundingClientRect().top + window.scrollY;

  // From here on the script decides when the picture shows, instead of the timer in the stylesheet.
  figure.dataset.state = opening ? 'wait' : 'live';

  const paint = (q: Grid, i: number, look: number, working: boolean) => {
    q.look[i] = look;
    const x = q.x[i]!, y = q.y[i]!;
    if (look === OPEN) return g.clearRect(x, y, q.cw, q.ch);
    g.fillStyle = '#000';
    g.fillRect(x, y, q.cw, q.ch);
    g.fillStyle = look === BRIGHT ? '#fff' : q.color[i]!;
    const byte = working ? (Math.random() * 256) | 0 : bytes[q.at[i]! % bytes.length]!;
    g.fillText(HEX[byte]!, x + q.cw / 2, y + q.ch * 0.54);
  };

  const wake = () => { if (!frame && !stopped) frame = requestAnimationFrame(draw); };

  function draw(now: number) {
    frame = 0;
    const q = grid;
    if (!q) return;
    if (!start) start = now;
    const t = now - start;
    let busy = opening;
    tick++;

    if (opening && t >= EYE_AT - 60 && figure!.dataset.state !== 'live') {
      figure!.dataset.state = 'live'; // every cell is printed by now, so the picture can wait underneath
      figure!.dataset.eyeOpens = '';
    }

    const box = canvas!.getBoundingClientRect();
    // Scrolling away closes the picture again, from the edges to the eye.
    const left = clamp((restTop - box.top - box.height * 0.04) / (box.height * 0.5), 0, 1);
    const cut = 1.14 * (1 - left);

    const reach = clamp(box.width * 0.085, 70, 125) * q.scale;
    const wanted = !opening && now < lens.until ? reach : 0;
    lens.size += (wanted - lens.size) * 0.16;
    lens.x += (lens.toX - lens.x) * 0.32;
    lens.y += (lens.toY - lens.y) * 0.32;
    if (lens.size < 1 && !wanted) lens.size = 0;
    if (lens.size > 0) busy = true;

    for (let i = 0; i < q.n; i++) {
      let look: number, working = false;
      if (opening) {
        if (t < q.print[i]!) look = UNPRINTED;
        else if (t < q.print[i]! + FLASH) look = BRIGHT;
        else if (t < q.open[i]! - WORKING) look = CLOSED;
        else if (t < q.open[i]!) { look = BRIGHT; working = true; } else look = OPEN;
      } else {
        const noise = q.noise[i]!;
        let shut = q.far[i]! + noise * 0.12 > cut;
        if (!shut && lens.size) {
          const dx = q.x[i]! + q.cw / 2 - lens.x, dy = q.y[i]! + q.ch / 2 - lens.y, edge = lens.size * (0.66 + 0.5 * noise);
          shut = dx * dx + dy * dy < edge * edge;
        }
        look = shut ? CLOSED : OPEN;
        if (shut) {
          if (q.look[i] === OPEN) q.since[i] = now;
          if (now - q.since[i]! < FLASH) { look = BRIGHT; busy = true; }
        }
      }
      if (look !== UNPRINTED && (look !== q.look[i] || (working && tick % 3 === i % 3))) paint(q, i, look, working);
    }

    if (opening && t > q.done) {
      opening = false;
      busy = true;
      opened();
    }
    name(q, box);
    if (busy) wake();
  }

  /** The address in the file of the byte under the mouse, the way a hex editor shows it. */
  function name(q: Grid, box: DOMRect) {
    const cell = q.cellAt[Math.floor(lens.toY / q.ch) * q.cols + Math.floor(lens.toX / q.cw)] ?? -1;
    const show = lens.size > 30 * q.scale && performance.now() < lens.until && cell >= 0;
    label!.hidden = !show;
    if (!show) return;
    const at = q.at[cell]!;
    label!.textContent = `${(at % bytes.length).toString(16).padStart(8, '0')}: ${HEX[bytes[at % bytes.length]!]}`;
    const x = lens.toX / q.scale, y = lens.toY / q.scale;
    const flip = box.left + x + 160 > document.documentElement.clientWidth;
    label!.style.transform = `translate(${Math.round(flip ? x - 138 : x + 20)}px, ${Math.round(y + 22)}px)`;
  }

  function move(e: PointerEvent) {
    if (!grid || e.pointerType !== 'mouse') return; // ask the event, since laptops with a touch screen describe themselves badly
    const box = canvas!.getBoundingClientRect();
    lens.toX = (e.clientX - box.left) * grid.scale;
    lens.toY = (e.clientY - box.top) * grid.scale;
    if (!lens.size) { lens.x = lens.toX; lens.y = lens.toY; }
    lens.until = performance.now() + 1100;
    if (!opening) wake();
  }
  const leave = () => { lens.until = 0; wake(); };
  const scroll = () => { if (canvas.getBoundingClientRect().bottom > 0) wake(); };

  function build() {
    grid = measure(canvas!, img!, [eyeX / 100, eyeY / 100]);
    if (!grid) return;
    g!.font = `500 ${Math.round(grid.ch * 0.86)}px ${font}`;
    g!.textAlign = 'center';
    g!.textBaseline = 'middle';
    wake();
  }

  let settle = 0;
  const resized = new ResizeObserver(() => {
    clearTimeout(settle);
    settle = window.setTimeout(() => {
      if (!grid || stopped) return;
      if (canvas.width === Math.round(canvas.clientWidth * grid.scale) && canvas.height === Math.round(canvas.clientHeight * grid.scale)) return;
      if (opening) { opening = false; figure.dataset.state = 'live'; opened(); }
      build();
    }, 150);
  });

  void (async () => {
    // A picture that never arrives must not keep the page waiting for its opening.
    const late = window.setTimeout(() => { if (!grid) { opening = false; figure.dataset.state = 'live'; } }, 6000);
    await img.decode().catch(() => {});
    font = getComputedStyle(canvas).fontFamily;
    await Promise.race([document.fonts.load(`500 12px ${font}`), new Promise((done) => setTimeout(done, 300))]).catch(() => {});
    // Normally this comes straight from the cache. If it does not, start without it and swap it in later.
    bytes = crypto.getRandomValues(new Uint8Array(4096));
    const file = fileBytes(img.currentSrc || img.src).then((real) => { if (real) bytes = real; });
    await Promise.race([file, new Promise((done) => setTimeout(done, 300))]);
    clearTimeout(late);
    if (stopped) return;
    if (window.scrollY > 40 && opening) { opening = false; figure.dataset.state = 'live'; opened(); }
    build();
    if (!grid) figure.dataset.state = 'live';
    hero.addEventListener('pointermove', move);
    hero.addEventListener('pointerleave', leave);
    window.addEventListener('scroll', scroll, { passive: true });
    resized.observe(canvas);
  })();

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    resized.disconnect();
    hero.removeEventListener('pointermove', move);
    hero.removeEventListener('pointerleave', leave);
    window.removeEventListener('scroll', scroll);
  };
}

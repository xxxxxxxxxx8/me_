/**
 * The name, read by the eye.
 *
 * Every letter has a second copy that is written with its own byte: the C is filled with 43 43 43.
 * That copy shows only where light falls on it: a beam that leaves the eye and runs over the name,
 * and a lamp under the mouse. The beam runs three times and then leaves the reader in peace.
 * A tap or a click on the name starts it again.
 */
const PASS = 1700; // one run of the beam, in milliseconds
const PAUSE = 9000;
const PASSES = 3;

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/** Two rows of one byte, yellow on black, to be repeated inside its letter. */
function weave(byte: string, size: number, family: string): { image: string; size: string } {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  if (!g) return { image: 'none', size: 'auto' };
  const scale = Math.min(window.devicePixelRatio || 1, 2), font = `700 ${size * scale}px ${family}`;
  g.font = font;
  const step = Math.ceil(g.measureText(`${byte} `).width), row = Math.round(size * scale * 1.12);
  canvas.width = step;
  canvas.height = row * 2;
  g.fillStyle = '#000';
  g.fillRect(0, 0, step, row * 2);
  g.font = font; // a new size resets the canvas
  g.textBaseline = 'middle';
  g.fillStyle = '#f4ea2a';
  g.fillText(byte, 0, row / 2);
  // The second row starts half a byte later, and what leaves on the right comes back on the left.
  g.fillText(byte, step / 2, row * 1.5);
  g.fillText(byte, -step / 2, row * 1.5);
  return { image: `url(${canvas.toDataURL()})`, size: `${step / scale}px ${(row * 2) / scale}px` };
}

export function startName(hero: HTMLElement): { begin: () => void; stop: () => void } {
  const name = hero.querySelector<HTMLElement>('.handle');
  const codes = [...hero.querySelectorAll<HTMLElement>('.glyph-code')];
  const eye = hero.querySelector<HTMLElement>('.hero-eye');
  if (!name || !codes.length) return { begin: () => {}, stop: () => {} };

  let em = 0, frame = 0, timer = 0, passes = 0, beamFrom = 0, stopped = false, ready = false;
  const lamp = { x: 0, y: 0, toX: 0, toY: 0, size: 0, on: false };

  /** Where every letter starts, and what it is written with at this size. */
  function measure() {
    const box = name!.getBoundingClientRect(), family = getComputedStyle(hero).getPropertyValue('--mono') || 'monospace';
    em = parseFloat(getComputedStyle(name!).fontSize);
    for (const code of codes) {
      const own = code.getBoundingClientRect(), pattern = weave(code.dataset.byte ?? '', clamp(em * 0.068, 8, 15), family);
      code.style.setProperty('--from-x', `${own.left - box.left}px`);
      code.style.setProperty('--from-y', `${own.top - box.top}px`);
      code.style.backgroundImage = pattern.image;
      code.style.backgroundSize = pattern.size;
    }
    ready = true;
  }

  const wake = () => { if (!frame && !stopped) frame = requestAnimationFrame(draw); };

  function draw(now: number) {
    frame = 0;
    let busy = false;

    if (beamFrom) {
      const t = clamp((now - beamFrom) / PASS, 0, 1), start = name!.offsetWidth + em * 0.1, tail = em * 1.5;
      name!.style.setProperty('--beam', `${start - ease(t) * (start + tail)}px`);
      if (t < 1) busy = true;
      else { beamFrom = 0; name!.style.removeProperty('--beam'); }
    }

    const wanted = lamp.on ? em * 0.46 : 0;
    lamp.size += (wanted - lamp.size) * 0.18;
    lamp.x += (lamp.toX - lamp.x) * 0.34;
    lamp.y += (lamp.toY - lamp.y) * 0.34;
    if (Math.abs(wanted - lamp.size) < 0.5) lamp.size = wanted;
    if (lamp.size !== wanted || (lamp.on && Math.hypot(lamp.toX - lamp.x, lamp.toY - lamp.y) > 0.5)) busy = true;
    name!.style.setProperty('--lamp', `${lamp.size}px`);
    name!.style.setProperty('--lamp-x', `${lamp.x}px`);
    name!.style.setProperty('--lamp-y', `${lamp.y}px`);

    name!.toggleAttribute('data-lit', busy || lamp.size > 0);
    if (busy) wake();
  }

  function pass() {
    if (beamFrom || !ready) return;
    measure();
    beamFrom = performance.now();
    eye?.animate([{ opacity: 0 }, { opacity: 0.95, offset: 0.3 }, { opacity: 0 }], { duration: 1500, easing: 'ease-out' });
    wake();
  }

  /** The next run, once somebody can see it and the mouse is not already on the name. */
  function plan(wait: number) {
    clearTimeout(timer);
    if (stopped || passes >= PASSES) return;
    timer = window.setTimeout(() => {
      const box = name!.getBoundingClientRect();
      if (document.hidden || box.bottom < 60 || box.top > innerHeight - 60 || lamp.on) return plan(3000);
      passes++;
      pass();
      plan(PAUSE);
    }, wait);
  }

  function move(e: PointerEvent) {
    if (!ready || e.pointerType !== 'mouse') return;
    const box = name!.getBoundingClientRect();
    lamp.toX = e.clientX - box.left;
    lamp.toY = e.clientY - box.top;
    if (!lamp.size) { measure(); lamp.x = lamp.toX; lamp.y = lamp.toY; } // the window may have another size by now
    lamp.on = true;
    wake();
  }
  const leave = () => { lamp.on = false; wake(); };

  return {
    begin() {
      if (stopped || ready) return;
      measure();
      name.addEventListener('pointermove', move);
      name.addEventListener('pointerleave', leave);
      name.addEventListener('click', pass);
      plan(450);
    },
    stop() {
      stopped = true;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      name.removeAttribute('data-lit');
      name.removeEventListener('pointermove', move);
      name.removeEventListener('pointerleave', leave);
      name.removeEventListener('click', pass);
    },
  };
}

import { sha256 } from './sha256.ts';

// For learning only. It is not constant-time, so it must never hold real money.
export type Point = { x: bigint; y: bigint } | null;
export type Signature = { r: bigint; s: bigint; v: 0 | 1 };

export const P = 2n ** 256n - 2n ** 32n - 977n;
export const N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
export const G = {
  x: 0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n,
  y: 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n,
};

export const toHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
export const fromHex = (s: string) => Uint8Array.from(s.replace(/^0x/, '').match(/../g) ?? [], (x) => parseInt(x, 16));
export const utf8 = (s: string) => new TextEncoder().encode(s);
export const toBig = (b: Uint8Array) => BigInt('0x' + (toHex(b) || '0'));
export const bytes32 = (n: bigint) => fromHex(n.toString(16).padStart(64, '0'));
const join = (...parts: Uint8Array[]) => Uint8Array.from(parts.flatMap((p) => [...p]));
const mod = (a: bigint, m: bigint) => ((a % m) + m) % m;

export function inverse(a: bigint, m: bigint): bigint {
  let [r0, r1, t0, t1] = [m, mod(a, m), 0n, 1n];
  while (r1) { const q = r0 / r1; [r0, r1, t0, t1] = [r1, r0 - q * r1, t1, t0 - q * t1]; }
  return mod(t0, m);
}
function power(b: bigint, e: bigint, m: bigint) {
  let out = 1n;
  for (; e; e >>= 1n, b = (b * b) % m) if (e & 1n) out = (out * b) % m;
  return out;
}

export function add(a: Point, b: Point): Point {
  if (!a) return b;
  if (!b) return a;
  if (a.x === b.x && mod(a.y + b.y, P) === 0n) return null;
  const slope = a.x === b.x ? 3n * a.x * a.x * inverse(2n * a.y, P) : (b.y - a.y) * inverse(b.x - a.x, P);
  const x = mod(slope * slope - a.x - b.x, P);
  return { x, y: mod(slope * (a.x - x) - a.y, P) };
}
export function multiply(k: bigint, point: Point = G): Point {
  let out: Point = null;
  for (let p = point; k; k >>= 1n, p = add(p, p)) if (k & 1n) out = add(out, p);
  return out;
}

const M = 2n ** 64n - 1n;
const ROUNDS = ['1', '8082', '800000000000808a', '8000000080008000', '808b', '80000001', '8000000080008081', '8000000000008009', '8a', '88', '80008009', '8000000a',
  '8000808b', '800000000000008b', '8000000000008089', '8000000000008003', '8000000000008002', '8000000000000080', '800a', '800000008000000a', '8000000080008081',
  '8000000000008080', '80000001', '8000000080008008'].map((x) => BigInt('0x' + x));
const TURN = [1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 2, 14, 27, 41, 56, 8, 25, 43, 62, 18, 39, 61, 20, 44].map(BigInt);
const PLACE = [10, 7, 11, 17, 18, 3, 5, 16, 8, 21, 24, 4, 15, 23, 19, 13, 12, 2, 20, 14, 22, 9, 6, 1];
const rotl = (x: bigint, n: bigint) => ((x << n) | (x >> (64n - n))) & M;

/** Ethereum's Keccak-256. The later SHA-3 standard pads with 0x06 instead of 0x01, so its results differ. */
export function keccak256(data: Uint8Array): Uint8Array {
  const s = Array<bigint>(25).fill(0n), padded = new Uint8Array((Math.floor(data.length / 136) + 1) * 136);
  padded.set(data);
  padded[data.length]! |= 1;
  padded[padded.length - 1]! |= 0x80;
  for (let at = 0; at < padded.length; at += 136) {
    for (let i = 0; i < 17; i++) s[i]! ^= toBig(padded.slice(at + i * 8, at + i * 8 + 8).reverse());
    for (const round of ROUNDS) {
      const c = [0, 1, 2, 3, 4].map((x) => s[x]! ^ s[x + 5]! ^ s[x + 10]! ^ s[x + 15]! ^ s[x + 20]!);
      for (let i = 0; i < 25; i++) s[i]! ^= c[(i + 4) % 5]! ^ rotl(c[(i + 1) % 5]!, 1n);
      let last = s[1]!;
      PLACE.forEach((to, i) => { [last, s[to]] = [s[to]!, rotl(last, TURN[i]!)]; });
      for (let y = 0; y < 25; y += 5) {
        const row = s.slice(y, y + 5);
        for (let x = 0; x < 5; x++) s[y + x] = row[x]! ^ (~row[(x + 1) % 5]! & M & row[(x + 2) % 5]!);
      }
      s[0]! ^= round;
    }
  }
  return join(...s.slice(0, 4).map((lane) => fromHex(lane.toString(16).padStart(16, '0')).reverse()));
}

export function checksum(address: string): string {
  const low = address.toLowerCase().replace(/^0x/, ''), hash = toHex(keccak256(utf8(low)));
  return '0x' + [...low].map((c, i) => (parseInt(hash[i]!, 16) > 7 ? c.toUpperCase() : c)).join('');
}
export const addressOf = (point: Point) => {
  if (!point) throw new Error('The point at infinity has no address.');
  return checksum(toHex(keccak256(join(bytes32(point.x), bytes32(point.y))).slice(12)));
};

function hmac(key: Uint8Array, ...parts: Uint8Array[]) {
  const block = new Uint8Array(64);
  block.set(key.length > 64 ? sha256(key) : key);
  return sha256(join(block.map((b) => b ^ 0x5c), sha256(join(block.map((b) => b ^ 0x36), ...parts))));
}
/** RFC 6979: the nonce comes from the key and the message, so no random number can go wrong. */
export function nonceFor(hash: Uint8Array, key: bigint): bigint {
  const seed = join(bytes32(key), bytes32(mod(toBig(hash), N)));
  let v = new Uint8Array(32).fill(1), k = new Uint8Array(32);
  for (const step of [0, 1]) { k = hmac(k, v, Uint8Array.of(step), seed) as typeof k; v = hmac(k, v) as typeof v; }
  for (;;) {
    v = hmac(k, v) as typeof v;
    const n = toBig(v);
    if (n > 0n && n < N) return n;
    k = hmac(k, v, Uint8Array.of(0)) as typeof k; v = hmac(k, v) as typeof v;
  }
}

/** Pass a nonce only to show what goes wrong. */
export function sign(hash: Uint8Array, key: bigint, nonce = nonceFor(hash, key)): Signature {
  const point = multiply(nonce)!, r = mod(point.x, N);
  const s = mod(inverse(nonce, N) * (toBig(hash) + r * key), N), high = s > N / 2n;
  return { r, s: high ? N - s : s, v: Number((point.y & 1n) ^ (high ? 1n : 0n)) as 0 | 1 };
}
export function verify(hash: Uint8Array, { r, s }: Signature, pub: Point): boolean {
  if (!pub || r <= 0n || r >= N || s <= 0n || s >= N) return false;
  const w = inverse(s, N), point = add(multiply(mod(toBig(hash) * w, N)), multiply(mod(r * w, N), pub));
  return point !== null && mod(point.x, N) === r;
}
export function recover(hash: Uint8Array, { r, s, v }: Signature): Point {
  const root = power(mod(r ** 3n + 7n, P), (P + 1n) / 4n, P), y = Number(root & 1n) === v ? root : P - root;
  const w = inverse(r, N);
  return add(multiply(mod(-toBig(hash) * w, N)), multiply(mod(s * w, N), { x: r, y }));
}

/** Two signatures with the same r were made with the same nonce. That is enough to get the key. */
export function stealKey(hash1: Uint8Array, a: Signature, hash2: Uint8Array, b: Signature, pub: Point): bigint | null {
  if (a.r !== b.r) return null;
  // Wallets may flip s to N - s, so try both signs.
  for (const s2 of [b.s, N - b.s]) {
    if (a.s === s2) continue;
    const nonce = mod((toBig(hash1) - toBig(hash2)) * inverse(a.s - s2, N), N);
    const key = mod((a.s * nonce - toBig(hash1)) * inverse(a.r, N), N), found = multiply(key);
    if (found && pub && found.x === pub.x && found.y === pub.y) return key;
  }
  return null;
}

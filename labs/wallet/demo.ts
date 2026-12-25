// node --experimental-strip-types --no-warnings labs/wallet/demo.ts
import { addressOf, keccak256, multiply, sign, stealKey, utf8, verify } from '../../src/demos/wallet/wallet.ts';

const key = 0xc0ffeen, pub = multiply(key), hex = (n: bigint) => '0x' + n.toString(16); // a toy key, never use it
const one = keccak256(utf8('pay Bob 1')), two = keccak256(utf8('pay Eve 2'));
const a = sign(one, key, 12345n), b = sign(two, key, 12345n); // the mistake: the same nonce twice
console.log('address    ', addressOf(pub));
console.log('r, first   ', hex(a.r));
console.log('r, second  ', hex(b.r));
console.log('both valid ', verify(one, a, pub) && verify(two, b, pub));
console.log('stolen key ', hex(stealKey(one, a, two, b, pub)!));

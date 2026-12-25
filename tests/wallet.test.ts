import assert from 'node:assert/strict';
import test from 'node:test';
import { addressOf, checksum, keccak256, multiply, N, recover, sign, stealKey, toHex, utf8, verify } from '../src/demos/wallet/wallet.ts';
import { sha256 } from '../src/demos/wallet/sha256.ts';

test('SHA-256 matches the FIPS 180-4 examples', () => {
  assert.equal(toHex(sha256(utf8('abc'))), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(toHex(sha256(utf8(''))), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(toHex(sha256(utf8('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'))), '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1');
});
test('Keccak-256 of nothing is the hash Ethereum uses for empty code', () => {
  assert.equal(toHex(keccak256(utf8(''))), 'c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470');
});
test('addresses match the EIP-55 examples', () => {
  for (const a of ['0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed', '0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359', '0xdbF03B407c01E7cD3CBea99509d93f8DDDC8C6FB', '0xD1220A0cf47c7B9Be7A2E6BA89F429762e7b9aDb']) {
    assert.equal(checksum(a.toLowerCase()), a);
  }
  assert.equal(addressOf(multiply(1n)), '0x7E5F4552091A69125d5DfCb7b8C2659029395Bdf');
});
test('signatures match the well-known RFC 6979 vector for key 1', () => {
  const hash = sha256(utf8('Satoshi Nakamoto')), sig = sign(hash, 1n);
  assert.equal(sig.r.toString(16), '934b1ea10a4b3c1757e2b0c017d0b6143ce3c9a7e6a4a49860d7a6ab210ee3d8');
  assert.equal(sig.s.toString(16), '2442ce9d2b916064108014783e923ec36b49743e2ffa1c4496f01a512aafd9e5');
});
test('a signature verifies, gives back the public key, and breaks when anything changes', () => {
  const key = N - 5n, pub = multiply(key), hash = keccak256(utf8('pay 1')), sig = sign(hash, key);
  assert.ok(verify(hash, sig, pub));
  assert.deepEqual(recover(hash, sig), pub);
  assert.ok(!verify(keccak256(utf8('pay 2')), sig, pub));
  assert.ok(!verify(hash, { ...sig, s: sig.s + 1n }, pub));
});
test('one repeated nonce gives away the key, two different ones do not', () => {
  const key = 0xc0ffeen, pub = multiply(key), a = keccak256(utf8('a')), b = keccak256(utf8('b'));
  assert.equal(stealKey(a, sign(a, key, 12345n), b, sign(b, key, 12345n), pub), key);
  assert.equal(stealKey(a, sign(a, key), b, sign(b, key), pub), null);
});

---json
{
  "slug": "wallet-from-scratch",
  "name": "Wallet from scratch",
  "group": "blockchain",
  "summary": "Keys, addresses and signatures the way Ethereum uses them, and how one repeated number gives the private key away.",
  "stack": ["TypeScript", "secp256k1", "Keccak-256"],
  "url": "",
  "status": "published",
  "sort": 22
}
---
![A terminal. Two signatures have the same value r and both are valid. The last line prints the stolen key, 0xc0ffee.](/shots/projects/wallet-demo.webp#1104x299 "Same r twice, and the private key falls out.")

**This is for learning and must never hold real money.** For example, the time a signature takes depends on the secret key, and an attacker can measure time.

A wallet is one secret number. Multiply a fixed point on a curve by it and you get the public key. The last 20 bytes of the public key's hash are the address. I wrote each step in plain TypeScript: the curve arithmetic, Keccak-256, addresses, signing, checking, and getting the public key back from a signature.

## One number, used twice

Every signature needs a fresh secret number, the nonce `k`. The signature is the pair `r` and `s`, where `r` comes only from `k`, `z` is the hash of the message and `d` is the private key:

```text
s1 = (z1 + r*d) / k
s2 = (z2 + r*d) / k

k = (z1 - z2) / (s1 - s2)
d = (s1*k - z1) / r
```

With the same `k` in both, subtracting one line from the other removes the key. What is left gives `k`, and `k` gives the key. Everyone can see the mistake, because both signatures have the same `r`.

The demo does this with a toy key. The fix is RFC 6979: calculate `k` from the key and the message, so two different messages don't share one.

## How I know it is right

| Part | Checked against |
| --- | --- |
| SHA-256 | The examples from FIPS 180-4 |
| Keccak-256 | The hash Ethereum uses for empty code |
| Addresses | Four examples from [EIP-55](https://eips.ethereum.org/EIPS/eip-55), and the known address of key 1 |
| Signatures | The secret number that [RFC 6979](https://www.rfc-editor.org/rfc/rfc6979) gives for key 1 and the message "Satoshi Nakamoto", as listed in the [tests of python-ecdsa](https://github.com/tlsfuzzer/python-ecdsa/blob/master/src/ecdsa/test_pyecdsa.py) |

## Run it

```console
$ node --experimental-strip-types labs/wallet/demo.ts
$ node --experimental-strip-types --test tests/wallet.test.ts
```

Seed phrases are not in it yet.

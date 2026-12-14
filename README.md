# Shor Thing

A hands-on primer for Q-day: the cryptography a chain like Base runs on today, what a quantum computer does to it, and the NIST post-quantum schemes that replace it.

**Original site:** https://brianbland.github.io/shor-thing/

Open `index.html` to start. Use **Next step** or select one of the 24 challenges. Each step includes a short lesson, a hint and an activity. Solve it to see what the result means. Open **Go deeper** for the full chapter. The browser saves your current step and solved challenges when local storage is available.

1. **Today's cryptography**: hashes, signatures, elliptic curves and ECDSA, seed phrases and key trees, and where each sits in a rollup.
2. **Quantum computing**: qubits and interference, Shor, Grover, and what quantum computers can't do (including "what if P = BQP?").
3. **Q-day**: which keys are exposed, and how far away the machines are.
4. **Post-quantum cryptography**: ML-DSA, ML-KEM, FN-DSA (Falcon) and SLH-DSA, and what they cost a chain.

This is an unofficial explainer. It is not a roadmap and not security advice.

## Run it

It is a static page with no build step and no dependencies.

```sh
python3 -m http.server   # then open http://localhost:8000
```

## Check it

`test/selfcheck.js` plays every challenge in the page and checks the toys give the right answers. Run it in headless Chrome (Node 22 or later):

```sh
node test/run.mjs
```

or open `index.html?selfcheck` and read the browser console. To check the deployed copy:

```sh
URL=https://brianbland.github.io/shor-thing/ node test/run.mjs
```

## Layout

| Path | What |
|---|---|
| `index.html` | All the prose and markup |
| `css/style.css` | Styles; light and dark |
| `js/cx.js` | SHA-256, secp256k1, BIP-32 and toy-curve helpers. Not constant-time; never use with real keys |
| `js/toys.js`, `js/primer.js` | The interactive figures and challenges |
| `js/lat.js` | Lattice maths with no DOM: a toy ML-DSA, LLL reduction, the attack on noisy equations, 3D helpers |
| `js/mldsa-sample.js` | A real ML-DSA-44 public key and signature, shown as bytes |
| `js/sha3.js` | [js-sha3](https://github.com/emn178/js-sha3) 0.9.3 by Chen, Yi-Cyuan, MIT licence |

## The sample key

`js/mldsa-sample.js` holds a public key and signature made with OpenSSL (3.5 or later) from a public test seed. To make them again:

```sh
openssl genpkey -algorithm ML-DSA-44 -pkeyopt hexseed:000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f -out k.pem
openssl pkey -in k.pem -pubout -outform DER | tail -c 1312 | base64   # the public key; the same every time
printf 'send 1 ETH to alice' > msg.bin                                 # no trailing newline
openssl pkeyutl -sign -inkey k.pem -in msg.bin -out sig.bin            # a signature; different every time
base64 < sig.bin
```

To check the signature that is in the file, base64-decode its `sig` field into `sig.bin`, then:

```sh
openssl pkey -in k.pem -pubout -out pub.pem
openssl pkeyutl -verify -pubin -inkey pub.pem -in msg.bin -sigfile sig.bin
```

The self-check pins the SHA-256 of both, so an edit to the sample fails it.

## Corrections

Facts and standard statuses are as of December 2026. If something is wrong or out of date, please open an issue.

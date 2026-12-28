# Alpha Sieve

**Live: https://sjgant80-hub.github.io/alpha-sieve/**

The instrument that says “I can't tell”, and proves why.

Drop in prices, ticks, a macro series or a company filing. Alpha Sieve finds the cycles the series holds, chooses them in
one window of time and tries them in a later one, and stands three independent readers against each other. When two of
them share no support, their product in sixteen dimensions is exactly zero and the answer is **NO READ**. Everything runs
in the browser, on your own machine, offline after the first load. Every result leaves as a signed receipt that anyone can
check with one file and no network.

There is no order path: no broker, no keys, nothing that places, sizes or routes anything.

## The sealed run

`CLAIMS.md` was written, hashed into `SEAL.json` and pushed before any sealed series was read. It fixes twelve real
series, the two windows, the dial's rule, 1,999 copies of each null, every bound, and thirteen rulings with a prediction
for each. The record is `data/run.json`, and the page works every ruling out from it again.

## Run it yourself

```
node --test test/*.test.mjs                  # the tests
node scripts/seal.mjs --check                # nothing sealed has moved
node scripts/run.mjs series us-payrolls --rehearse out   # one reading, on a development series
```

Node 22 or later. No packages to install.

## What it stands on

The spectrum, the dial's rule, the rigidity layer and the refusal are [fifth-number](https://github.com/sjgant80-hub/fifth-number)'s,
imported and not edited. The receipt's shape and hash are [dual-map](https://github.com/sjgant80-hub/dual-map)'s, the
signature is [ai-sovereign-identity](https://github.com/sjgant80-hub/ai-sovereign-identity)'s, the replay file is LIGHT, the
document readers are docdec and [seed-laptop](https://github.com/sjgant80-hub/seed-laptop)'s, the device ladder is
konomi-mesh's, the dice are [konomi-colony](https://github.com/sjgant80-hub/konomi-colony)'s, the shell is the
[house standard](https://github.com/sjgant80-hub/house-standard), and every kernel is gated by
[witness](https://github.com/sjgant80-hub/witness). `vendor/ORGANS.json` names the commit and the SHA-256 of every file.

Every data file is named in `data/sources.json` with its publisher, its licence, its address, the day it was fetched and
its SHA-256.

## Credits

Powered by the Konomi architecture, created by Thomas Frumkin.

DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.

Built by Kar for AI Native Solutions. MIT licence for the code; the data keeps its publishers' licences.

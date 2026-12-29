# Alpha Sieve

**Live: https://sjgant80-hub.github.io/alpha-sieve/**

The instrument that says “I can't tell”, and proves why.

Drop in prices, ticks, a macro series or a company filing, one file or a whole folder. Alpha Sieve finds the cycles the
series holds, and the hours, weekdays or months when it moves most. It chooses them in one window of time, tries them in a
later one, and stands three independent readers against each other. When two of them share no support, their product in
sixteen dimensions is exactly zero and the answer is **NO READ**. Everything runs in the browser, on your own machine,
offline after the first load. Every result leaves as a signed receipt that anyone can check with one file and no network.

There is no order path: no broker, no keys, nothing that places, sizes or routes anything.

## The sealed runs

Before each run its claims were written, hashed with every kernel it rests on into a seal and pushed, and only then was any
of its series or filings read. No bound moves after a run, and a ruling that falls stays in its record. The page works every ruling
out from the records again.

**Round two** (`CLAIMS-2.md`, `SEAL-2.json`, `data/run-2.json`): eighteen rulings on twelve fresh series, run in public on
GitHub's own machines. It tries again the two rulings that fell in round one, and asks when a series moves most.

<!-- rulings -->
| | Ruling | Predicted | Count | Verdict |
|---|---|---|---|---|
| 1 | Cycles outlive copies with the same spectrum | MEASURED | 6 of 12 | **MEASURED** |
| 2 | Cycles outlive copies with the same values too | MEASURED | 6 of 12 | **MEASURED** |
| 3 | Cycles outlive real moves, reshuffled in blocks | MEASURED | 6 of 12 | **MEASURED** |
| 4 | Shuffle a series, and no cycle lives | MET | 12 of 12 | **MET** |
| 5 | On a matched random walk, no cycle lives | MET | 12 of 12 | **MET** |
| 6 | What is found earlier arrives later, at its size | MEASURED | 5 of 6 | **VOID** |
| 7 | Against a low-discrepancy search with as many looks | none, as sealed | 3 of 6 | **WINS** |
| 8 | It refuses if and only if the product is zero | MET | 45,624 of 45,624 | **MET** |
| 9 | Same bar, same verdict, same hash | MET | 36 of 36 | **MET** |
| 10 | Two readers set at odds: always NO READ | MET | 91,248 of 91,248 | **MET** |
| 11 | A receipt rejects one altered digit, its signature’s name included | MET | 117,643 of 117,643 | **MET** |
| 12 | The rebuilt rigidity layer holds on market series | MEASURED | 10 of 12 | **MEASURED** |
| 13 | Too short a series is never answered | MET | 1,523 of 1,524 | **NOT MET** |
| 14 | The calendar’s rhythm comes back later | MEASURED | 8 of 12 | **MEASURED** |
| 15 | Noise stays within its false-alarm limit | MET | 1,466 of 1,476 | **MET** |
| 16 | The layer makes the calendar foretell more | MEASURED | 5 of 9 | **MEASURED** |
| 17 | The layer against a running average | none, as sealed | 2 of 9 | **TIES** |
| 18 | A real trade tape goes in whole | MET | 46,289 of 46,289 | **MET** |
<!-- /rulings -->

**The third run** (`CLAIMS-3.md`, `SEAL-3.json`, `data/run-3.json`): the two rulings that fell in round two, each with its
cause put right, and the findings looked for again, on twelve more series nobody here had read.

<!-- third -->
| | Ruling | Predicted | Count | Verdict |
|---|---|---|---|---|
| 6 | What is found earlier arrives later, at its size | MEASURED | 6 of 6 | **MEASURED** |
| 13 | Too short a series is never answered | MET | 37,324 of 37,324 | **MET** |
| 1 | Cycles outlive copies with the same spectrum | MEASURED | 7 of 12 | **MEASURED** |
| 2 | Cycles outlive copies with the same values too | MEASURED | 7 of 12 | **MEASURED** |
| 3 | Cycles outlive real moves, reshuffled in blocks | MEASURED | 6 of 12 | **MEASURED** |
| 14 | The calendar’s rhythm comes back later | MEASURED | 8 of 12 | **MEASURED** |
<!-- /third -->

**The fourth run** (`CLAIMS-4.md`, `SEAL-4.json`, `data/run-4.json`): does it read a set of accounts as the people who filed it
do? Every set of British accounts published for one day and every American annual report listed on another, held against the
tags their filers put on them.

<!-- fourth -->
| | Ruling | Predicted | Count | Verdict |
|---|---|---|---|---|
| 19 | What it reads off British accounts is what the filer’s own tag says | MET | 42,470 of 42,544 | **MET** |
| 20 | The lines British filers tagged for both years are found | MET | 38,749 of 39,268 | **MET** |
| 21 | What it reads off American annual reports is what the filer’s own tag says | MET | 3,490 of 3,572 | **MET** |
| 22 | The lines American filers tagged for both years are found | MET | 3,002 of 3,125 | **MET** |
| 23 | A filing with two years in it gives at least one line | MET | 18,764 of 18,951 | **MET** |
<!-- /fourth -->

**The fifth run** (`CLAIMS-5.md`, `SEAL-5.json`, `data/run-5.json`): does it read a PDF as it reads the web page? Every filing of two
other days, printed to PDF by Chrome and read off the paper, held against the same tags.

<!-- fifth -->
| | Ruling | Predicted | Count | Verdict |
|---|---|---|---|---|
| 24 | What it reads off a print of British accounts is what the filer’s own tag says | MET | 54,400 of 54,459 | **MET** |
| 25 | The lines British filers tagged for both years are found on paper | MET | 49,678 of 50,347 | **MET** |
| 26 | What it reads off a print of American annual reports is what the filer’s own tag says | MET | 1,949 of 2,022 | **NOT MET** |
| 27 | The lines American filers tagged for both years are found on paper | MET | 1,684 of 1,802 | **MET** |
| 28 | A print with two years in it gives at least one line | MET | 24,383 of 24,637 | **MET** |
| 29 | What it reads off the web page it reads off its print | MET | 59,519 of 59,563 | **MET** |
<!-- /fifth -->

**Round one** (`CLAIMS.md`, `SEAL.json`, `data/run.json`): thirteen rulings on twelve series. Eleven held.

Five checks were made after the runs, and change nothing in them: whether the answer holds still from bar to bar
(`data/steady.json`), how often the next move went the lamp's way (`data/lamp.json`), what the textbook's own test says of the same series (`data/textbook.json`), what a futures history
stitched from contracts does to a reading (`data/rolls.json`), and why the fourth run found two kinds of British line less often
(`data/missed.json`).

Every ruling that did not hold is on the page and in `paper/alpha-sieve-paper.pdf`, with its cause, what was done about it
and how it went when it was tried again.

## Run it yourself

```
node --test test/*.test.mjs                  # the tests
node scripts/seal.mjs --check                # nothing sealed has moved
node scripts/vendor.mjs --check              # every borrowed file is byte for byte the commit it names
node scripts/check-page.mjs                  # the page walked in Chrome with the network recorded
node scripts/check-release.mjs               # a visitor who comes back after a release, played in Chrome
node verify.mjs receipt.json data.csv        # any receipt, checked offline and made again from its data
node verify.mjs --read folder --out results  # every file in a folder read with no browser: signed receipts and one table
node scripts/run2.mjs series aud             # one of round two's sealed readings, made again
node scripts/run3.mjs series zar             # one of the third run's
node scripts/lamp.mjs --check                # and the checks made after the runs: lamp, steady, textbook, rolls, missed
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

Every data file is named in `data/sources.json`, `data/sources-2.json` or `data/sources-3.json` with its publisher, its
licence, its address, the day it was fetched and its SHA-256.
Eleven of round one's came through FRED, the St Louis Fed's library: `scripts/publishers.mjs` sets each beside its publisher's
own copy, value by value, and `data/publishers.json` holds the count.

## Credits

Powered by the Konomi architecture, created by Thomas Frumkin.

DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.

Built by Kar for AI Native Solutions. MIT licence for the code; the data keeps its publishers' licences.

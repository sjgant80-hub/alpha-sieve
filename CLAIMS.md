# Alpha Sieve: what will be tried, and what would count, written before the sealed run

This file is hashed into `SEAL.json` with every kernel, the runner, the list that pins every data file and the list that
pins every borrowed organ. The seal is committed and pushed before any sealed series is read. The rulings are worked out
by `src/rulings.mjs` from the record of the run and from nothing else. No bound moves after the run. A ruling that fails
stays on the page, at the same size as the rulings that hold.

## The question

The engine (`fifth-number`) has one dial and a refusal, and until now it had only ever been fed prime numbers and the
zeros of the zeta function. This round changes one thing: what goes in. Real prices, real economic releases, real
balance sheets and real filings take their place, and everything downstream of the data is the engine as it stands.

Does the instrument find repeating structure in series it has never seen, does that structure turn up again later in
time, and does it say NO READ when it should?

## The named cause this round fixes

The engine's own ledger says its best number, 88 times better than a plain random generator, was measured against a weak
control, and that against a proper low-discrepancy sequence it loses: 0.0063 against 0.0048. The cause was the control.
So every control here is a strong one, matched to the series it is tried on, and the losing comparison is printed beside
the winning one.

## The twelve sealed series

Hourly German day-ahead power price (SMARD) · WTI crude oil, daily · Henry Hub gas, daily · dollar-yen rate, daily · US
ten-year yield, daily · US unemployment rate, monthly, unadjusted · US housing starts, monthly, unadjusted · US consumer
prices, monthly, unadjusted · UK retail sales volume, monthly, unadjusted · total deposits of JPMorgan Chase, of Wells
Fargo and of Bank of America, quarterly, from the banks' own regulatory filings.

Each is pinned by SHA-256 in `data/sources.json` with its publisher, its licence, its address and the day it was
fetched. All twelve are reported, whatever they show: three of twelve is written as three of twelve.

Three filings are read and gated, and none of them is a sealed series: the FDIC's 2024 financial statements, the Federal
Reserve Banks' 2024 combined financial statements and the FDIC's 2025 financial statements.

**What has been seen of the sealed series.** The first and last value of the unemployment rate (4.0 and 3.8) and the
first quarter of JPMorgan's deposits, while checking the addresses answered. The loader was run over every file and
printed column names, date formats, row counts and first dates. No sealed value has been analysed.

## The two windows

A price becomes log returns; a rate that can reach zero becomes differences. The last 2n moves of a series are cut into
two windows of n: the validation window, then the test window, strictly later. n is the largest the series allows, to at
most 2,048 moves and at least 64, in a whole number of segments. Below 64 the instrument refuses.

## The dial

One dial, sigma, the width of the window the spectrum is taken through, set to 0.3, 0.45, 0.6, 0.8 or 1.2 half-windows.
The engine's own rule picks it (`selectSigma`: the best AUC, and on a tie the setting whose copies reach least high). The
score is the whole trial in small, inside the validation window: each half foretells the other, forty copies of each kind
stand against each period, and a setting is worth what it scores against the kind that is hardest on it. The test window
is not an argument of that function.

## A reading, and what a peak must survive

Peaks are found in the validation window. The engine's least squares gives each its size and its beat; the waves run on,
unchanged, into the test window. A phase-randomised copy has exactly the same spectrum as the data, so no peak can ever
stand above its own copies on height. What a copy cannot keep is the beat. So the thing that is tried is the carried
height: the part of a peak's height that arrives in the test window on the beat the validation window gave it.

Every peak is tried against 1,999 copies of the test window of each kind:

| copy | keeps | destroys |
| --- | --- | --- |
| phase-randomised, in 8 segments (4 below 256 moves) | the spectrum of every segment, exactly | the beat |
| IAAFT, in the same segments, 8 rounds | the values exactly, the spectrum closely | the beat |
| block bootstrap, blocks of n^1/3, n^1/2 and n/8 moves | real moves in real runs | what is longer than a block |

Each period is measured against its own copies' usual height, and the bar is set by the tallest period in each copy, so
twelve tries do not buy twelve chances. A peak lives when it beats all three kinds at the 0.01 level. For the block
bootstrap the hardest of the three lengths is the one that counts.

## The arms

The instrument · a phase-randomised, an IAAFT and a block-bootstrap null · the series shuffled · a random walk with the
same volatility and length · a low-discrepancy search with the same number of looks at the spectrum, and a blind
low-discrepancy spread that picks its best on the validation window · the dial held at the setting furthest from the one
that was chosen. The two low-discrepancy arms and the wrong dial get the instrument's own treatment from the moment they
have their periods.

## The thirteen rulings

With twelve series and a 0.01 level, luck gives three or more series a surviving peak less than once in a thousand runs.
That is where the 3 in rulings 1 to 3 comes from (`atLeast`, chance 0.001).

| | ruling | what would count | predicted |
| --- | --- | --- | --- |
| 1 | peaks survive phase randomisation | at least 3 of 12 series have one | MEASURED |
| 2 | peaks survive IAAFT | at least 3 of 12 | MEASURED |
| 3 | peaks survive the block bootstrap | at least 3 of 12, at the hardest block length | MEASURED, and the hardest |
| 4 | a shuffled series yields no surviving peak | none in any of the 12 sealed copies, and among 480 more no more than luck allows at the level (13) | MET |
| 5 | a matched random walk yields no surviving peak | the same | MET |
| 6 | what the dial found in the earlier window arrives in the later one | in every series with a surviving peak, and at least 3 of them, the waves arrive at between a third of the promised size and three times it | MEASURED: this decides whether anyone should trust it |
| 7 | the instrument against the stronger of the two low-discrepancy arms | the mean gap in the share of the test window foretold: above 0.01 it wins, below -0.01 it loses, between them it ties | none. It is reported as it falls |
| 8 | the seam refuses if and only if the product vanishes | no mismatch between the product and the projector on any pair of readers at any test bar, in any filing, or at any of the 972 states two readers can be in, with both answers present | MET |
| 9 | the same readers on the same bar give the same verdict and the same hash | every series read again in a fresh Node process and again in Chrome: the same receipt hash and the same hash over every bar's receipt | MET |
| 10 | two readers set in contradiction always give NO READ | every pair, both ways round, at every test bar | MET |
| 11 | the receipt rejects a single altered digit | every digit of one receipt, and a spread of digits through the other eleven | MET |
| 12 | the rigidity layer holds on market series | the engine's four fixed rules hold on more than half the series | VOID. The ledger says its large windows run over-rigid, and on development series markets ran under-rigid |
| 13 | the engine never answers a series too short for its window | each series' first 1 to 127 moves refused, its first 128 answered | MET |

A series with no surviving peak has nothing to carry forward: it is counted as unpaired in rulings 6 and 7 and named, and
it is never dropped.

## Reported beside the rulings, with no prediction

What the dial held wrong would have found. How often noise raises a false alarm, out of 480 shuffles and 480 walks. How
strong a wave must be before the instrument sees it, and how long a drifting wave must keep its beat before the
instrument mistakes it for a steady one (40 runs at each of five strengths, windows of 512 moves). What each filing says.

## When the run stops

The run is one pass over the list: twelve readings, twelve repeats in Node, twelve in Chrome, forty-one shuffles and
forty-one walks of each series, the altered digits, the filings, the two reach tables, then the record. The dice are
fixed by the seed 20261228, so a part that is interrupted is run again and gives the same answer. Nothing is added after
the record is read. If a part cannot be made to finish, its ruling is left unpaired and the page says so.

## What was changed on the development series, before this was sealed

Five series were used to build it and are never counted: euro-dollar, US gasoline, US payrolls, US industrial production
and Frost Bank's deposits, with the British power price that opens the page. On them:

- the dial was first scored against shuffled copies. That is a weak control, the very mistake this round exists to fix,
  and it chose badly. It is now scored against the same strong copies the test window faces;
- the score first took the hardest kind for each period, which punished settings with more periods. It now takes the
  hardest kind after averaging, over both halves;
- one bar for all periods let a tall noisy period hide a small steady one. Each period is now measured against its own
  copies first;
- the level was moved from 0.005 to 0.01, after 358 noise readings at 0.005 gave no false alarm and 462 at 0.01 gave one;
- the factor of three in ruling 6 was set after surviving waves arrived at 0.84, 0.47 and 0.38 of their promised size.
  0.38 is close to the edge, so this ruling can fail;
- the risk reader signed one side when both of its limits had been passed. It now signs nothing.

## What the design leaves out

A page of a filing that is only a picture is named and not read: no reader of scanned pages in this estate has passed a
gate. An encrypted PDF is refused. A filing gives the gate two numbers a line, which is too short for a spectrum, so a
filing is gated and never charted. No openly licensed tick file was found, so the tick reader is tried on made ticks and
labelled so.

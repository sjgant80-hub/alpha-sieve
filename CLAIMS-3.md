# Alpha Sieve, the third sealed run: two rulings fell in round two, and are tried again with their causes put right

This file is hashed into `SEAL-3.json` with every kernel, the runner, the list that pins every data file and the list that
pins every borrowed organ. The seal is committed and pushed before any series of this run is read. The rulings are worked
out by `src/rulings3.mjs` from the record of the run and from nothing else. No bound moves after the run. A ruling that
fails stays on the page.

Round two's claims, seal, record and table stay where they are, with the two that fell in them. Nothing here changes what
they say.

## What fell, and the cause

**Ruling 6: what the dial found in the earlier window arrives in the later one at its size.** Five of the six series where
a cycle lived kept the promise. On the US Treasury's cash 0.271 of the promised size arrived, under the floor of a third.
Its three cycles kept their beat and lived. What had changed was the whole series: the balance had grown, so its usual move
in the later window was 0.317 of what it had been. The promise was stated as a size, when what a cycle can promise is how
much of its market's movement it is.

**Ruling 13: the engine never answers a series too short for its window.** It refused 1,523 of 1,524. It answered UK public
borrowing cut down to its first 128 rows. A file does not say whether its numbers are levels or moves, so the instrument
judges from the numbers. The first 128 rows were judged to be moves, 128 of them and exactly enough. The whole file is
judged to be levels, which would have made 127.

## What was put right

**The ruler** (`src/size.mjs`). The size that arrives is measured in the usual move of the window it arrives in, against
the size promised in the usual move of the window it was found in. A window's usual move is the mean size of its moves
about their mean. Both go in the receipt with what arrived, and the check of a receipt works the last out from the first
two. The bar has not moved: between a third of the promised size and three times it.

**The start** (`src/enough.mjs`). A series whose way nobody has named is answered only when it is long enough whichever way
it is taken. That is one row more than before, and only for a file that does not say what it holds.

**The loader** (`src/open.mjs`). Found while this list was being put together. One of the twelve files has a single column
of numbers and its name has the word volume in it. The loader keeps such a column for the volume beside a price, so it
turned the file away for having no numbers. Now, when it is all there is, it is read.

Nothing else in the instrument has changed. In a rehearsal, round two's twelve series were read again with all three in
place. Each gave the receipt round two's sealed run gave it, digit for digit, but for the size.

## The twelve sealed series

Great Britain's electricity demand, half-hourly · South African rand, daily · New York Harbor heating oil, daily · money
lent overnight to euro-area banks, daily · US public debt, daily · gasoline supplied in the United States, weekly ·
speculators' net position in euro futures, weekly · euro-area consumer prices, monthly, unadjusted · Italian industrial
production, monthly, unadjusted · average weekly pay in Great Britain, monthly, unadjusted · the UK's balance of trade in
goods, monthly · total deposits of PNC Bank, quarterly, from its own regulatory filings.

Each is pinned by SHA-256 in `data/sources-3.json` with its publisher, its licence, its address and the day it was
fetched. Each was fetched from its own publisher. All twelve are reported, whatever they show.

**What has been seen of them.** Titles, column names, row counts, first and last dates and the gaps between dates; whether
the loader reads each as levels or as moves, which also says whether a series ever falls to zero or below; and the shape of
the euro-area lending file with every digit masked, while finding out why it was turned away. No value of any of them has
been printed, plotted or analysed.

## The six rulings

They keep the numbers they already have.

| | ruling | what would count | predicted |
| --- | --- | --- | --- |
| 6 | what the dial found arrives at its size, in each window's own usual move | in every series with a surviving peak, and at least 3 of them, at between a third of the promised size and three times it | MEASURED |
| 13 | the engine never answers a series too short for its window, whichever way its moves are taken | every length up to one move short of 128, for each of the ways its moves can be taken: chosen from the numbers, as differences, as they are and, where it is never zero or below, as logs; and every stretch of 128 rows anywhere in it, its way chosen from the numbers. All refused, and for each way one move more answered | MET |
| 1 | peaks survive phase randomisation | at least 3 of 12 series have one | MEASURED |
| 2 | peaks survive IAAFT | at least 3 of 12 | MEASURED |
| 3 | peaks survive the block bootstrap | at least 3 of 12, at the hardest block length | MEASURED |
| 14 | the calendar's rhythm in the size of the moves arrives in later time | at least 3 of 12 series have a living hand | MEASURED |

The first two are what this run is for. The other four are what the instrument claims to find, looked for in twelve series
more, by the code that round two sealed.

**Beside the first two, with no prediction:** how many of the same series round two's own ruler would have passed, and how
many of the same short pieces round two's own start would have answered.

## What the corrected ruler does on series already seen

On the thirty series of the first two rounds a cycle lives on fifteen. As the size stood, what arrived ran from 0.27 to
1.41 of what was promised, and one was under the floor. In each window's own usual move it runs from 0.57 to 1.38, and none
is outside. That is what the prediction for ruling 6 rests on. On round two's own twelve both rulings now hold: 6 of 6,
and every short piece refused. Those twelve were seen first, so that counts for nothing here.

## Where the run is made, and when it stops

In public, on GitHub's own machines, from the commit that holds the seal, one machine for each series
(`.github/workflows/run-3.yml`). Its log is there for anybody to read. Each series' receipt is signed with a key made on
its machine and gone with it.

One reading of each series and every short length of it, then the record. The dice are fixed by the same seed as before, so
a part that is interrupted is run again and gives the same answer. Nothing is added after the record is read.

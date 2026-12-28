# Alpha Sieve, round two: what will be tried, and what would count, written before the sealed run

This file is hashed into `SEAL-2.json` with every kernel, the runner, the list that pins every data file and the list that
pins every borrowed organ. The seal is committed and pushed before any sealed series of this round is read. The rulings
are worked out by `src/rulings2.mjs` from the record of the run and from nothing else. No bound moves after the run. A
ruling that fails stays on the page, at the same size as the rulings that hold.

Round one's claims, seal, record and table stay where they are, its two reds among them.

## The two named causes this round fixes

**The receipt.** Round one altered 88,112 digits and two got through. Both were in the name written beside the signature,
`ML-DSA-44`, which was under neither hash and was not signed. Now the signature is made over that name and over the key as
well as over the hash of the receipt, and a receipt is checked as the text it was saved as. Nothing in the file is
unsigned, and nothing in it is unread.

**The rigidity layer.** Round one's layer held on none of twelve series. The engine's pin straightens a set of points by
moving them. On a market it took the busy and quiet spells for drift, moved every point to iron them out, and ironed out
the cycles with them. The fix it named: the earlier window's cycles become a condition the pin must keep, and the target
evenness is learned from that window.

## What is new in the substrate

**The moves stay where they are.** The pin still runs, unchanged. What it does to the points is read as a pace, how busy
the market was just then, and each move's size is weighed by that pace. No move is moved.

**The calendar comes first.** The shape of the calendar in the size of the moves (which hour, which weekday, which day of
the month, which month) is lifted out before the pin runs, so the pin cannot take it for drift, and is all still there
afterwards. Of the ten settings of the pin, one that costs any hand of the calendar more than one standard error of what
it carries with no pin at all is out, judged inside the earlier window alone. Of the rest, the one with the evenest clock
is chosen. If none is left, there is no pin.

**The pulse: when it moves.** The spectrum says which way a series is due to go. The pulse says when it moves most. Each
hand of the calendar is read off the date itself. The earlier window teaches the shape of the sizes round it, with the
busy and quiet spells weighed out by the layer. The shape is carried over the wall, unchanged, and tried in the later
window by the same judge the peaks face: 999 phase-randomised copies, 999 IAAFT copies and 999 block bootstraps at each
of three block lengths, every copy put through the same layer as the data, the bar set by the tallest hand in each copy,
and a hand lives when it beats all three kinds at the 0.01 level. A hand is tried when the earlier window sees it go
round at least four times.

## The twelve sealed series

Half-hourly New Zealand power price · Australian dollar, daily · Mexican peso, daily · Mont Belvieu propane, daily ·
euro-area ten-year yield, daily · the US Treasury's cash in hand, daily · new US claims for unemployment insurance,
weekly, unadjusted · US natural gas in storage, weekly · speculators' net position in gold futures, weekly · German
industrial production, monthly, unadjusted · UK public sector borrowing, monthly, unadjusted · total deposits of U.S.
Bank, quarterly, from its own regulatory filings.

And one tape: 46,289 bids and offers accepted in Great Britain's balancing market from 14 to 18 December 2026, each with
its minute, its price, its volume and its side. Round one found no trade tape that may be passed on. This is one.

Each is pinned by SHA-256 in `data/sources-2.json` with its publisher, its licence, its address and the day it was
fetched. Each was fetched from its own publisher. All twelve are reported, whatever they show.

**What has been seen of them.** While finding the files: one row and part of a second of the claims file (Alaska, two
weeks of February 1986); the first three columns, with no price, of two New Zealand rows; the names of the fields and the
flags of one offer and one bid on the tape, how many of each were accepted in one half-hour of 10 December, and that
offers carry a positive volume and bids a negative one. The loader was run over every file and printed column names,
row counts, dates, gaps between dates, and whether it reads the numbers as prices, levels or moves, which also says
whether a series ever falls to zero. US goods imports was going to be one of the twelve. The page that carries it was
printed whole while its address was being checked, with January 2022 to October 2026 on it, so it was dropped and German
industrial production took its place. No sealed value has been analysed.

## The eighteen rulings

One to ten and thirteen are round one's own questions, put to twelve series it never saw, by round one's own sealed code
and with round one's own bounds (`CLAIMS.md`).

| | ruling | what would count | predicted |
| --- | --- | --- | --- |
| 1 | peaks survive phase randomisation | at least 3 of 12 series have one | MEASURED |
| 2 | peaks survive IAAFT | at least 3 of 12 | MEASURED |
| 3 | peaks survive the block bootstrap | at least 3 of 12, at the hardest block length | MEASURED |
| 4 | a shuffled series yields no surviving peak | none in any of the 12 sealed copies, and no more than 13 in 480 others | MET |
| 5 | a matched random walk yields no surviving peak | the same | MET |
| 6 | what the dial found in the earlier window arrives in the later one | in every series with a surviving peak, and at least 3 of them, at between a third of the promised size and three times it | MEASURED |
| 7 | the instrument against the stronger of two low-discrepancy arms | the mean gap in the share of the later window foretold, 0.01 either way a tie | none. It is reported as it falls |
| 8 | the seam refuses if and only if the product vanishes | no mismatch at any later bar or at any of the 972 states, with both answers present | MET |
| 9 | the same readers on the same bar give the same verdict and the same hash | every series read again in a fresh process, in Chrome and on Windows: the same receipt, pulse and all, to the last digit | MET |
| 10 | two readers set in contradiction always give NO READ | every pair, both ways round, at every later bar | MET |
| 11 | the receipt rejects a single altered digit, the signature's own label included | every character of one receipt, and a spread of characters through the other eleven. Every digit must be refused; what happens to the other characters is reported beside it | MET |
| 12 | the rebuilt rigidity layer holds on market series | its five rules, below, hold on more than half the series, and on more than half of those with a living rhythm, of which there must be at least 3 | MEASURED |
| 13 | the engine never answers a series too short for its window | each series' first 1 to 127 moves refused, its first 128 answered | MET |
| 14 | the calendar's rhythm in the size of the moves arrives in later time | at least 3 of 12 series have a living hand | MEASURED |
| 15 | noise has no rhythm | shuffles, random walks and storms, 492 of each: no kind raises more false alarms than luck allows at the 0.01 level (13) | MET |
| 16 | with the pin the calendar foretells more than with no pin | over the hands that live in either, the pin wins on more than half the series, at least 3 of them, by 0.01 or more on average in the share of the later sizes' variance foretold | MEASURED |
| 17 | the pin against a running average | the same measure against what a desk would do first: divide each move by the average size of the moves around it, at the width that serves the earlier window best | none. It is reported as it falls |
| 18 | a real trade tape goes in whole | every trade counted once, in the bar of its own minute; the price and volume of every bar as added up by hand; the same receipt in a fresh process, in Chrome and on Windows | MET |

A series with no living hand has nothing to compare: it is counted as unpaired in rulings 16 and 17, and named.

**The five rules of the layer (ruling 12).** The later clock's count over twenty ticks varies by 2 or less, a tenth of
what chance would give (*rigid*). It is within a factor of two of the earlier clock's, either way (*even*). The two
clocks' laws of spacing are within 0.1 of each other, or, in a short window, within what luck alone reaches one time in a
hundred (*alike*). Every hand of the calendar that lives with no pin lives with it (*kept*). No hand carries less than it
does with no pin by more than one standard error (*carried*). The target evenness is the earlier window's own.

A layer that does nothing is held to the same five rules, and the number of series it holds on is printed beside the
result. So is the engine's own set of four rules on the same twelve series, untouched, which is what round one tried.

**Storms (ruling 15)** are the hardest noise for a calendar. Markets bunch their big moves together, and a run of busy
weeks can pass for a rhythm. A storm is the series' own moves dealt out whole in a random order, under busy and quiet
spells as deep and as long as the series' own, laid down by dice. There is no calendar anywhere in it.

## Reported beside the rulings, with no prediction

What the dial held wrong would have found. How often a storm fools the spectrum. How strong a weekday rhythm must be
before the pulse sees it: 40 made series at each of four strengths, where the weekday accounts for 1, 2, 5 and 10 per
cent of the variance of the sizes, windows of 512 moves, spells laid over them. What becomes of every altered character
that is not a digit.

## Where the run is made, and when it stops

In public, on GitHub's own machines, from the commit that holds the seal: one Linux machine for each series and a Windows
one for the last repeat (`.github/workflows/run-2.yml`). Its log is there for anybody to read. Each series' receipt is
signed with a key made on its machine and gone with it.

One pass over the list: twelve readings, twelve with no pin and with the running average, twelve repeats in a fresh
process, twelve in Chrome and twelve on Windows, forty-one shuffles, forty-one walks and forty-one storms of each series,
the altered characters, the four strengths, the tape read four times, then the record. The dice are fixed by the seed 20261228, so a part that is
interrupted is run again and gives the same answer. Nothing is added after the record is read. If a part cannot be made
to finish, its ruling is left unpaired and the page says so.

## What was changed on the development series, before this was sealed

The eighteen series of round one were used to build this and are never counted again. On them:

- the copies of the later window were first tried without going through the layer, and noise raised 6 false alarms in 56.
  Every copy now goes through the layer as the data did;
- the first storms had a calendar left in them, in the order of the signs and in where the spells fell, and raised 18
  false alarms in 100 on one series. The moves are now dealt out whole and the spells laid down by dice: 8 in 844;
- two ways of choosing the pin were compared, the evenest clock among those that keep the calendar, and the one whose two
  halves of the earlier window foretell each other best. They came out level, and the first was kept;
- the rule book had four rules for the layer. A layer that does nothing passed them on 11 of the 18 series, which is a
  weak control. The fifth rule, *rigid*, was added, and it passes on none;
- the last digit of a tick's time differed between Node and Chrome, and once that changed a count. The ticks are now
  settled to ten digits before anything is counted on them;
- the running average came out close to the pin: behind on nine series, ahead on five, 0.003 apart on average. So ruling
  17 has no prediction.

With all of that done, a hand of the calendar lived on 10 of the 18, and the layer held its five rules on 15 of the 18.

## What the design leaves out

A forecast of how big the next move will be was built and tried on the development series. It helped the monthly
releases, tied on the currencies and lost on German power, so it is not in the product. A page of a filing that is only a
picture is still named and not read, for round one's reason. The tape covers five days, so the minute of the hour is the
only hand of the calendar it can be tried on.

# Alpha Sieve, the fourth sealed run: does it read a set of accounts as the people who filed it do?

This file is hashed into `SEAL-4.json` with the line reader, its judge, its rule book, the runner and its workflow. The seal
is committed and pushed before any filing of this run is opened. The rulings are worked out by `src/rulings4.mjs` from the
record of the run and from nothing else. No bound moves after the run. A ruling that fails stays on the page.

The first three runs, their claims, seals, records and tables stay where they are. Nothing here changes what they say.

## What fell, and the cause

**A filing dropped on the page was read badly, and nobody had measured it.** A reader who had never seen the page asked how
well it takes lines out of a filing. Until then three filings had been tried, all of them reports by American public bodies.
So it was tried on real ones. Of 2,092 sets of British accounts filed on one day it found a line it could use in 17. In
Apple's annual report for 2024 it took the sales of one region, 167,045, for the company's, 391,035.

There were five causes. The cells of a row came apart when each held a block of its own. A bracket with a space in it lost
its minus sign. Dates such as 5.4.26 were not seen as years. British names (turnover, creditors, shareholders' funds) were
not known. And the first table that fitted was believed, whoever's figures it held.

## What was put right

`src/accounts.mjs` is a new reader. A row of a table is one line, however its cells are built. A heading is read for the year
of each column, however it is written, and a line counts only when it ends in one figure for every column. A line that could be
read two ways is left out. It knows the names used in both countries. A loss is a loss with or without a bracket round it.

An annual report prints many tables: summaries, segments, percentages, subsidiaries, the parent by itself. The first table with
two of the wanted lines is taken as the statement. Another is read only when it repeats one of its lines, or when it carries on
from one that does, since a statement may run over three pages. A total printed with no name takes the name of its heading, when
the lines under that heading come to it.

A page is what a person sees on it. What its style hides is not read, so nothing hidden in a filing can stand in for a figure.

The reader before it, `src/filing.mjs`, stays as it was, so a receipt made with it can still be repeated.

## The judge

Accounts filed as web pages carry a tag on every figure, put there by the people who filed them. It says what the figure is,
whose it is and for which year. The reader never looks at a tag. `src/tagged.mjs` does, and says of each line the reader took:

* **right**: its amounts carry a tag with the right name, for the whole company, for the whole of the newest year and the one
  before it, and a loss is a loss; or the same two amounts carry such a tag somewhere else in the filing;
* **other**: they carry a tag that says something else. For an American report, where the law has every figure of a statement
  tagged, a line with no tag also counts against the reader when the filer tagged that name with other amounts;
* **no tag to judge by**: its amounts carry none, and the same two are not tagged under that name anywhere. Many British groups
  tag only the parent company's own sheet. These are counted and reported, and are in neither share.

The names that count as right are fixed in the judge. An odd tag counts against the reader, whoever's slip it is: a sheet whose
net assets are tagged as something else is counted as read wrongly. Where a page prints a deficit in brackets and its tag calls it
a surplus, the page is believed: it is what was signed. British software often tags cash that went out as if it had come in, and
there the page's own brackets and words are believed. Last year's figure as it was stated then is last year's figure, unless this
year's accounts give another.

A line is there to be found when the filer tagged it, under its own name, for the whole company and both years, with amounts above
nothing. It is found when the reader took it and it was right. What is owed within a year and what is owed later are looked for in
both countries.

## The filings

**British:** every set of accounts in the file that Companies House published for 25 December 2026,
`Accounts_Bulk_Data-2026-12-25.zip`. **American:** every annual report on form 10-K in the SEC's index of filings disseminated
on 26 February 2026. No sample is taken and none is left out.

**What has been seen of them.** Of the British file: its address, its size (183,291,431 bytes) and the time it was last
changed. Of the American day: its index, of which only the number of lines for form 10-K was read (357, a report by several
companies together being listed once for each). No filing of either day has been opened.

## The five rulings

| | ruling | what would count | predicted |
| --- | --- | --- | --- |
| 19 | what is read off British accounts is what the filer's own tag says it is | at least 99% of the lines that can be judged | MET |
| 20 | the lines British filers tagged for both years are found | at least 95% of them | MET |
| 21 | what is read off American annual reports is what the filer's own tag says it is | at least 97% of the lines that can be judged | MET |
| 22 | the lines American filers tagged for both years are found | at least 90% of them | MET |
| 23 | a filing with two years in it gives at least one line | at least 95% of them, in each country | MET |

**Beside each, with no prediction:** what the page's first reader makes of the same filings.

## The rehearsals

The whole run was rehearsed in public, on days that are not the sealed ones. The first rehearsal broke: a fault planted by the
mutation gate had been committed with the reader, and a download did not stop where it should. Both were put right. After each of
the others the causes behind the misses were put right too, so the numbers below are of the reader as it was then. They count for
nothing here. They are what the predictions rest on.

| rehearsal, and the day read | had it been seen? | right | found | gave a line | the first reader gave a line |
| --- | --- | --- | --- | --- | --- |
| 2, British, 26 December | yes, it was built on it | 3,674 of 3,678, 99.89% | 3,312 of 3,340, 99.16% | 1,748 of 1,756 | 17 |
| 2, American, 19 February | half of it | 1,259 of 1,284, 98.05% | 1,080 of 1,139, 94.82% | 136 of 138 | 110 |
| 3, British, 22 December | no | 88,839 of 89,033, 99.78% | 81,752 of 84,036, 97.28% | 40,602 of 41,290 | 548 |
| 3, American, 20 February | no | 1,001 of 1,022, 97.95% | 861 of 910, 94.62% | 108 of 108 | 88 |
| 4, British, 24 December | no | 90,230 of 90,457, 99.75% | 83,091 of 84,195, 98.69% | 39,417 of 39,798 | 481 |
| 4, American, 24 February | no | 1,645 of 1,675, 98.21% | 1,406 of 1,475, 95.32% | 162 of 163 | 92 |
| 5, British, 24 December again | yes, by the fourth | 91,083 of 91,185, 99.89% | 83,084 of 84,194, 98.68% | 39,401 of 39,798 | 481 |
| 5, American, 24 February again | yes, by the fourth | 1,645 of 1,675, 98.21% | 1,406 of 1,475, 95.32% | 162 of 163 | 92 |

After the third, totals with no name, statements over several pages and two periods ending in one year were read, and the judge was
made stricter: it looks for what is owed within a year in both countries. After the fourth, one cause was behind 126 of the 227
British lines read wrongly: text the page hides. Some accounts hide the sheet's date beside the date they print, and a nought beside
a dash. So a first year's accounts were taken to have two years in them, and the number of a note was taken for an amount. That is
what the rule about hidden text puts right. The American bounds were then raised, from 95% right and 85% found to 97% and 90%.
The fifth read the days of the fourth again with that rule in: 102 British lines were wrong where 227 had been, and no American
count moved.

Parts of 23 December were read while the reader was being built. That day is in no table.

## What it does not read

Named here so that nobody takes silence for a reading: a profit that stands only in a statement of changes in equity, a statement of
nine columns, a heading written "Mar 26 Mar 25", a name a company has made for itself ("Revenue from tenants"), and a statement
carried onto a page that has no title.

## Where the run is made, and when it stops

In public, on GitHub's own machines, from the commit that holds the seal (`.github/workflows/run-4.yml`). Its log is there for
anybody to read. The British file is taken from Companies House and each American report from the SEC, during the run. The
SHA-256 of the file and of the index go in the record.

No filing goes into the record, and no amount or person in one. It has how many there were, how each kind of line was judged,
and the number under which anybody can look up every filing where something went wrong.

Every filing is read once, by both readers, and then the record is made. Companies House keeps a day's file for about a week,
so this run cannot be made again from the same address later. Nothing is added after the record is read.

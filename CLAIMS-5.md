# Alpha Sieve, the fifth sealed run: does it read a print of a set of accounts as it reads the web page?

This file is hashed into `SEAL-5.json` with what mends a print, its judge, its rule book, the runner and its workflow, with the
list that pins the PDF reader, and with the line reader and the judge of the fourth run, unchanged. The seal is committed and
pushed before any filing of this run is opened. The rulings are worked out by `src/rulings5.mjs` from the record of the run and
from nothing else. No bound moves after the run. A ruling that fails stays on the page.

The first four runs, their claims, seals, records and tables stay where they are. Nothing here changes what they say.

## What fell, and the cause

**A set of accounts dropped as a PDF lost lines, and nobody had counted them.** The fourth run read every filing as the web page
it was filed as. Most people keep accounts as PDFs. So 150 of the British filings that had been used already were printed to PDF
and read again. Of 229 lines their filers had tagged for both years, the web page gave all 229 and the print gave 204.

Every cause is something that paper does to a page:

* **A long name wraps.** "Creditors: amounts falling due within one" stands on one line, the figures on the next and "year" on a
  third. The number of a note is left behind on the first of them, or stands on a line of its own.
* **A sentence comes in pieces**, and a piece of one passes for a title ("consolidated statements of operations") or for a
  heading of years ("December 31, 2025 and 2024, the unamortized"). A web page has a paragraph on one line.
* **A name with two years in it** wraps before them. "Shares outstanding at 2025 and 2024" passed for a heading and cut the
  balance sheet in two.
* **A heading of columns wraps.** "Unrestricted Restricted" stands over "funds funds Total funds". Over narrow columns it stands
  so tall that the title is out of reach of its years. The last line of "2025 Increase (Decrease) from 2024" reads "2025 from
  2024", and what had changed passed for last year's figure.
* **This year and last year change places.** Each date of a heading wraps by itself. "30 September 2026" beside "31 March 2025"
  is printed as "30 September 31 March 2025" and under it "2026". A year that was restated has that word under it, so it stands
  higher than the year beside it. And a piece of a long caption passes for a heading with last year first: "December 31, 2024; 0
  shares issued and outstanding as of December 31, 2025 and December 31, 2024". This is the worst of them: it turns the answer
  round.
* **A name swallows the heading under it.** "Total assets" over "EQUITY" was read as the equity.
* **A raised (1)** lifts the figures of its row above their name.
* **A narrow column leaves no gap** between two figures, or sends a closing bracket to the next line.
* **A table with last year on its left** has the name between its two figures. When the name wraps, one figure goes with each
  half.
* **A title that is on the web page is hidden from the printer** by some accounting packages.
* **A page is wider than the paper.** Its last column is cut in half, or before its decimals, and half a figure looks like a
  whole one.

## What was put right

`src/printed.mjs` puts a page back together before the line reader sees it. A name is joined to its row only where its next word
had no room, or where the page would make no sense otherwise. A sentence is one line again, and so is a heading. The pages are
read as one run of lines, so a statement is not cut where the paper ends. A table with no title is taken for a balance sheet,
for a profit and loss account or for a cash-flow statement, only when none was found by name, and only by lines that together
stand in no other table. A page that runs off the paper is not read, and is named.

Where the two years of a heading stand on different lines, its words are dealt out to the two columns in every way there is, and
a way counts only when it leaves two whole dates. Where more than one does, it is the one with a date that is printed above the
table, the sheet's own. Where years stand one over the other and nothing else tells, this year is taken to be the first column.
Running text that names the older year first is no heading.

The line reader itself, `src/accounts.mjs`, is the one the fourth run sealed and tried, to the byte.

## The judge

Every filing is taken as the web page it was filed as and printed to PDF by Chrome, on A4 for the British and on Letter for the
American, with its scripts off and no way to reach the network. The PDF is then read as the page reads a PDF that is dropped on
it.

The filers' tags are on the web page and not on the print. So each line read off the paper is first found on the web page, and
is then judged there by the fourth run's judge, `src/tagged.mjs`, unchanged. What it calls right, other and "no tag to judge by"
is written in `CLAIMS-4.md`.

**Finding it** is `src/onpaper.mjs`. The line's words and figures must run on the web page in the same order with nothing
between them, and a row must end there, or go on with one or two pairs of figures more: the sums in the next columns. Where a
line stands on the web page more than once, the first on paper is the first there, and so on. Spaces, money signs and brackets
do not count, because a style sheet draws them; the filer's tag says which sign is right. A dash is a figure, nil, where no word
follows it. A raised mark or a note's number may be missing on either side.

A line that stands nowhere on the web page counts against the reader, whatever its figures are. A few web pages give their words
in another order than the eye sees them. There a line read rightly off the paper counts as wrong.

## The filings

**British:** every set of accounts in the file that Companies House published for 19 December 2026,
`Accounts_Bulk_Data-2026-12-19.zip`. **American:** every annual report on form 10-K in the SEC's index of filings disseminated
on 25 February 2026. No sample is taken and none is left out. A filing that Chrome cannot print in two tries is named in the
record.

**What has been seen of them.** Of the British file: its address, its size (257,114,928 bytes) and the time it was last changed.
Of the American day: nothing. No filing of either day has been opened.

## The six rulings

| | ruling | what would count | predicted |
| --- | --- | --- | --- |
| 24 | what is read off a print of British accounts is what the filer's own tag says it is | at least 99% of the lines that can be judged | MET |
| 25 | the lines British filers tagged for both years are found on paper | at least 95% of them | MET |
| 26 | what is read off a print of American annual reports is what the filer's own tag says it is | at least 97% of the lines that can be judged | MET |
| 27 | the lines American filers tagged for both years are found on paper | at least 90% of them | MET |
| 28 | a print with two years in it gives at least one line | at least 95% of them, in each country | MET |
| 29 | what is read off the web page is read off its print | at least 97% of the lines, in each country | MET |

The first five are the fourth run's five, with its five bounds, asked of paper.

**Beside each, with no prediction:** what the same print gave before it was mended.

## The rehearsals

The whole run was rehearsed in public, on days that are not the sealed ones. All of them had been read before as web pages, by
the fourth run or its rehearsals; that is why they are rehearsals. After each of the first five, the causes behind the misses
were put right, so the numbers below are of the organ as it was then. The fifth and the sixth read the second's days again, and
the sixth is of the organ as it is sealed here. They count for nothing. They are what the predictions rest on.

| rehearsal, and the day read | right | found | gave a line | the web page's lines on paper | the same print before: right, found |
| --- | --- | --- | --- | --- | --- |
| 1, British, 26 December | 3,663 of 3,664, 99.97% | 3,303 of 3,349, 98.62% | 1,739 of 1,756 | 3,911 of 3,948, 99.06% | 92.83%, 83.51% |
| 1, American, 20 February | 1,100 of 1,115, 98.65% | 957 of 994, 96.27% | 108 of 108 | 1,118 of 1,131, 98.85% | 97.96%, 87.82% |
| 2, British, 25 December | 42,045 of 42,407, 99.14% | 38,393 of 39,270, 97.76% | 18,426 of 18,608 | 44,804 of 45,113, 99.31% | 88.19%, 78.87% |
| 2, American, 26 February | 3,446 of 3,550, 97.07% | 2,959 of 3,125, 94.68% | 341 of 343 | 3,541 of 3,578, 98.96% | 96.23%, 87.43% |
| 3, British, 22 December | 90,984 of 91,142, 99.82% | 83,152 of 84,128, 98.83% | 40,893 of 41,290 | 96,471 of 96,605, 99.86% | 99.72%, 89.12% |
| 3, American, 24 February | 1,638 of 1,668, 98.20% | 1,399 of 1,475, 94.84% | 162 of 163 | 1,671 of 1,679, 99.52% | 97.22%, 89.53% |
| 4, British, 24 December | 91,140 of 91,261, 99.86% | 83,150 of 84,198, 98.75% | 39,433 of 39,798 | 97,022 of 97,115, 99.90% | 99.75%, 88.66% |
| 4, American, 19 February | 1,410 of 1,430, 98.60% | 1,222 of 1,264, 96.67% | 136 of 138 | 1,429 of 1,456, 98.14% | 98.00%, 90.58% |
| 5, British, 25 December again | 42,509 of 42,593, 99.80% | 38,790 of 39,268, 98.78% | 18,446 of 18,608 | 45,075 of 45,113, 99.91% | 99.62%, 88.46% |
| 5, American, 26 February again | 3,476 of 3,555, 97.77% | 2,988 of 3,127, 95.55% | 341 of 343 | 3,552 of 3,578, 99.27% | 96.38%, 87.59% |
| 6, British, 25 December again | 42,510 of 42,594, 99.80% | 38,790 of 39,268, 98.78% | 18,446 of 18,608 | 45,076 of 45,113, 99.91% | 99.62%, 88.46% |
| 6, American, 26 February again | 3,477 of 3,555, 97.80% | 2,989 of 3,127, 95.58% | 341 of 343 | 3,553 of 3,578, 99.30% | 96.38%, 87.59% |

Wrapped names were put together before the first. It showed the sentences in pieces, the share capital that cut a balance sheet
in two, the raised (1), the headings too tall for their titles and the titles that were not printed. The second showed the
note's number on a line of its own, figures with no gap, last year on the left, and the page wider than the paper. It also
showed that the judge asked for brackets a web page's text does not have. The third showed this year and last year changing
places, in 18 of its 44,852 British filings. The fourth showed that in none of its 42,157. It showed four new causes, each in
one American report of 139: what had changed in a year read as last year's figure, a heading that says "as adjusted", a heading
in words that swallowed the years under it, and a last column cut before its decimals. The last small ones came from the fourth
and the fifth: a closing bracket set apart, a note numbered 5.1, "EQUITY" under "Total assets", a cash-flow statement with no
title, and the long caption that turned one line of one American report round.

In the first four and in the sixth the mutation gate found planted faults that the tests of `src/printed.mjs` let through. The
tests were completed after each, and no such fault is left: 230 planted, 230 caught.

## What this does not say

These prints are made by a browser. A report set by a printer, in two columns and with pictures, is laid out by hand and is not
what was counted here. Three such reports are among the page's examples, and give the lines they gave before. A scanned page is
a picture: it is named, and not read.

What the line reader leaves out on the web page it leaves out on paper: `CLAIMS-4.md` has the list. On paper it also leaves out,
or gets wrong, and it is known:

* a page that was cut off at the edge of the paper: it is named, and gives nothing;
* two figures with no gap between them behind a name, where the first digit of the second may be a note's: "153,864308,488";
* a heading printed across the rows of its table;
* a statement whose title was not printed and that lacks the lines by which it would be known without one;
* a group beside its company, four columns to a row, when the cells wrap.

## Where the run is made, and when it stops

In public, on GitHub's own machines, from the commit that holds the seal (`.github/workflows/run-5.yml`). Its log is there for
anybody to read. The British file is taken from Companies House and each American report from the SEC, during the run. The
SHA-256 of the file and of the index go in the record.

No filing goes into the record, and no amount or person in one. It has how many there were, how each kind of line was judged,
and the number under which anybody can look up every filing where something went wrong.

Every filing is printed and read once, and then the record is made. Companies House keeps a day's file for about a week, so this
run cannot be made again from the same address later. Nothing is added after the record is read.

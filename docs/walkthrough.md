# Read cold, by six buyers

On 28 December 2026 the live page was read once, from the top, in six roles: a commodities quant, a hedge fund's chief
risk officer, an investment firm's CTO, a broker's compliance lead, a CFO who doubts every saving, and an econometrician
who distrusts spectral analysis of prices. The first reading was made by machine, in role; each role listed what it needed
and could not find, and every line it did not follow. Then the whole page was read again word by word with that list in
hand, and every control was pressed in Chrome, as a laptop and as a phone. This is what came out of it and what was done.

| Who | What was missing or unclear | What the page does now |
|---|---|---|
| all six | what a "sealed run" is | says it first: the rules were written down, hashed and published, then the data was read |
| all six | what σ is and who sets it | says so at the dial, in step two of Start here and in How it works |
| risk, compliance | what MEASURED, VOID, MET and NOT MET mean | one line above the rulings, as the sealed claims define them |
| risk, technology, compliance | how the twelve series were chosen, and whether any was left out | a hard question of its own: chosen by name before any was analysed, twelve in and twelve reported |
| trader | "a steady wave holding", in the table of weak waves | two tables, each with its own words |
| trader | whether a living cycle is worth anything | the heading gives the share of the later window it foretold, and a hard question gives it series by series |
| technology | "the receipt says which" | the receipt records the rung it was made on |
| technology, econometrician | what the rigidity layer does, and its four rules | both are set out where that ruling failed |
| technology | what "nothing is sent" means for data protection | no processing agreement to sign, no sub-processor to list, no transfer to assess |
| compliance | "the run began after that was public", "pinned", "the counter" | each said in full |
| compliance | what goes in the model file | the paper, the sealed claims, the record and the tests, named in one place |
| finance | what FALLING means | step four of Start here gives each word of the lamp its meaning |
| econometrician | whether six of twelve is luck, and whether the releases are seasonally adjusted | both answered: luck does it less than once in a thousand runs, and every release is the unadjusted one |
| the second reading | which browser it is tested in | Chrome, named |
| the second reading | an analyst dropping a folder had the first file read and the rest ignored | several files, or a whole folder, are read in turn into a tray, and leave as one zip with a table and the verifier |

## Every control, pressed

`node scripts/check-page.mjs` opens the page in Chrome with the network recorded and uses it as a stranger would: its own
CSV, Excel sheet, ticks, Word and web filing, a folder with an unreadable file in it, a folder of receipts with one
touched, noise, the dial by hand, every export, every expander, and the whole of it again with the network off. It runs on
every push, as a laptop and as a phone, and the same script walks the live address:

```
node scripts/check-page.mjs https://sjgant80-hub.github.io/alpha-sieve/
node scripts/check-page.mjs https://sjgant80-hub.github.io/alpha-sieve/ --phone
```

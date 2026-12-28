# fifth-number — the red ledger (`rsi-fifth-number`), final

Every red raised in rounds 1–8, how it ended, and the evidence. Rules each round ran under were fixed before the run; each outcome below is against its own rule.

| red | named cause | outcome | round | evidence |
|---|---|---|---|---|
| **r1** | primes/zeros as a φ-cut quasicrystal: the φ-cut's rank-2 module cannot host the rank-∞ ln p module and has no GUE repulsion | **DISPROVEN / LEARNED** | 9, 10 | same data, same 79 terms, same protocol: golden-module field test R² **−0.352** vs log-prime **0.967** on a fresh range (position error 0.229 vs 0.014 spacings); control works. Round 9's rule was INCONCLUSIVE (its null clause overfit) and was replaced, not relaxed. |
| r2 | a rank-k module contains every smooth number; the explicit formula supports prime powers only | **GREEN** | 6 | learned prime-power field: prime powers ≤ 29 (incl. 4, 8, 9, 16, 25, 27) at 103–1707× background, composites ≤ 15×, AUC 1.000 |
| r3 | window design does not extrapolate; GUE noise costs peak height | **GREEN** | 4 | axis-modulated Gaussian window selected on a validation band: test-band AUC 1.000 (was 0.37); the "cost" was a Debye–Waller density effect, measured |
| r4 | long-range rigidity: Σ²(20) 2.55 vs GUE 0.52 | **GREEN** | 5 | gap-space counting-function pin: Σ²(20) 0.507 vs 0.525 on held-out kicks, KS 0.045, peaks 3 851×, test AUC 0.974 |
| r5 | sparse regime: kick + pin drop prime peaks to 2.6–3.9× at the zeros' density | **GREEN** | 6 | field learned from zeros (fit t<1000, 79 prime-power terms, held-out R² 0.972): weakest peak 784× at 0.87 pts/unit, KS 0.048, Σ²(20) 0.33, median position error 0.011 spacings out to t = 3000. A physics-only long-range log-gas arm failed the same rule (peaks 1.8×, Σ²(20) 3.55). |
| r6 | hard prime-power cutoff, given start index, tests to t = 3000 only | **GREEN** | 7, 8 | explicit-formula prior with taper to 10⁶ (tail tabulated), zero finder to t = 8000, start index derived: median error **0.0031** spacings at t ∈ [3000, 6000] against the fixed 0.005 (round 7 alone: 0.0078, RED); 100 % within 0.25; KS 0.032; weakest peak 7 441×. **Sealed range t ∈ [6000, 8000), never scored before: median 0.0036, 100 % within 0.25, KS 0.036, weakest peak 2 240× — every rule holds.** |

## What is NOT a red, and is stated as a limit
* Ground truth for rounds 6–10 is the repo's own Riemann–Siegel zero finder, validated against the cited first five zeros, the cited counts N(100), N(200), N(1000), and the cited 1000th zero (to 10⁻⁶). Tested to t = 6000.
* The dense, signed-weight point sets of rounds 3–5 reproduce the zeros' *statistics*, not their sparsity; the learned field of rounds 6–8 is the object that does, and it is an incommensurately modulated lattice (the explicit formula, learned), **not** a cut-and-project window set.
* Round 10's corrected rule was written after seeing round 9's numbers; it was applied to a test range round 9 never scored.
* r1 is falsified for the specific golden-module field (≤ 79 terms, heights ≤ 40, one free scale); it does not exclude every conceivable φ-window.

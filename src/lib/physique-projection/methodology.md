# Physique projection methodology

Illustrative, public-facing model for the ØVERR1DE Shred Calculator
(Physique Projection tool). This is **not** a medical assessment, coaching
prescription, or guarantee of results.

Projections are **mathematical estimates** based on assumed weekly rates. They are
not guaranteed outcomes and do not prescribe individual weight-loss rates.

**Model status:** provisional uncapped percentage-of-remaining-body-weight
scenarios. Suitability for unrestricted public use — especially at higher starting
weights, where absolute weekly kilograms rise — remains under review before launch
framing is finalised.

## Canonical units

- Mass stored as kilograms.
- Height stored as centimetres.
- Body fat stored as percentage of total body weight (0–100).

Display units (kg / lb / st·lb, cm / ft·in) are presentation only. Switching units must
not change the underlying physical measurements.

## Weight-loss mode (By Weight)

Inputs:

- Current weight (kg)
- Target weight (kg) — absolute goal body weight
- Height (cm)

Adult eligibility is handled outside the calculator interface (not collected as an input).

Derived:

- Goal weight = entered target weight
- Total desired weight loss = current weight − target weight

## Body-composition mode (By Body Fat)

Assumes lean body mass remains unchanged during fat loss (illustrative only).

```
leanBodyMass = currentWeight × (1 − currentBodyFat% / 100)
projectedWeight = leanBodyMass / (1 − targetBodyFat% / 100)
fatMassReduction = currentWeight − projectedWeight
```

Body fat values are estimates. The UI must not imply precision.

Unsupported assumptions (see audit):

- No allowance for lean-mass change, water, glycogen, or training phase.
- Self-estimated body fat treated as an input, not a measurement.
- Sex sets selectable target BF minima (male **8%** / female **12%**). These are input
  bounds, **not** recommended or universally appropriate targets.
- Soft suitability advisory floors (male 10% / female 16%) do **not** change weekly
  rates or withhold mathematical scenario weeks. Below those floors the UI notes that
  a personalised coaching timeframe still requires individual assessment.

## Timeframe model (single engine)

**Both By Weight and By Body Fat** use the same calculation engine and the same weekly
rates across the full selectable body-fat range (subject to hard suitability gates).
The displayed timeframe and the projection graph are derived from that shared
methodology — they must not diverge.

Weekly reduction is modelled as a percentage of **remaining total body weight**,
recalculated each week as weight falls (not a fixed percentage of the original start
weight, and not a percentage of the remaining deficit alone).

| Scenario | Weekly rate of remaining body weight |
| --- | --- |
| Slow | 0.50% |
| Middle | 0.75% |
| Fast | 1.00% |

These are **illustrative mathematical scenarios**, not recommended individual rates
and not selectable “speed” options.

There are **no** alternative weekly rates, body-fat-dependent tapering formulas, or
sex-specific rate tables.

**No absolute kilogram weekly cap** is applied in this provisional model. Absolute
weekly change therefore scales with body weight (e.g. 1% of 90 kg ≈ 0.9 kg; 1% of
160 kg ≈ 1.6 kg). Scenario ordering remains slow ≥ middle ≥ fast in weeks
because the rates themselves are ordered and compound identically each week.

Each week:

```
loss = min(currentWeight × rate, currentWeight − goalWeight)
currentWeight -= loss
```

Iteration stops when weight is within 0.05 kg of goal, or at a 260-week ceiling.
Estimated durations are **complete weeks**.

Displayed timeframe = `minWeeks`–`maxWeeks` from the fast and slow scenarios
(middle sits between them). When min and max are equal, the UI shows a single value
(e.g. `1 Week`), never `1–1 Weeks`. Never a single guaranteed completion date.

Graph series use the same rates, step rule, and week counts as the timeframe model:
the central Ice Teal line is the middle scenario; the shaded band is fast–slow.
Series endpoints must agree with `weeksToGoal` for the same inputs.

When weight-loss and body-composition modes resolve to the same start/goal weights,
they must share the same timeframe.

### Guidance cross-check (for suitability review)

Approximate external references used when judging the provisional rates — not
copied as product claims:

- **General population (ACSM-style absolute guidance):** often cited as roughly
  ≤ ~0.9–1.0 kg (≈ 2 lb) per week for safe, sustainable loss.
- **Athletic / sports nutrition (ISSN-style % guidance):** gradual loss around
  **0.5–1.0% of body weight per week** is commonly discussed for better lean-mass
  retention versus more aggressive cuts.
- **Sport/exercise clinical (NATA):** weight-loss goals often ~0.5–0.9 kg/week and
  should not exceed about **1.5% of body weight per week**.

Implication for this tool: the 0.50 / 0.75 / 1.00% band is consistent with common
sports-nutrition percentage framing, but at higher starting weights the **fast**
scenario’s absolute kilograms can exceed typical general-population absolute
ceilings. Code exposes `requiresProfessionalRateReview(startKg)` when the faster
scenario’s first-week loss exceeds 1 kg — for review flagging only; it does **not**
change gating UI.

A legacy 1 kg weekly cap (`FASTER_WEEKLY_CAP_KG`) is retained in code for comparison
only and is **not** applied while `PUBLIC_MODEL_APPLIES_WEEKLY_KG_CAP` is false.

## Suitability gates

Hard gates — no projection when any of the following apply:

- Explicit non-adult eligibility signal from a caller that collects age outside this UI (`isAdultConfirmed: false`)
- Height outside 140–220 cm
- Current weight outside 40–200 kg
- Goal weight below the height-based BMI ≈ 18.5 floor (or absolute 40 kg)
- Target weight not at least ~1 kg below current weight, or total loss above 35% of current weight
- Body-composition mode without male/female selection
- Current estimated body fat outside 8–50%
- Body-fat targets that are inverted, outside selectable minima (male 8% / female 12%), or above the supported target maximum
- Circumstances where automated weight-loss guidance is inappropriate

### Soft suitability (body-composition mode)

Separate from the mathematical engine. When composition and timeframe maths succeed
but the target sits below the advisory floor (male 10% / female 16%):

- Full shared results layout still shows weeks, three-scenario graph, and composition bars
- A suitability note states that a personalised coaching timeframe requires individual
  assessment; mathematical scenarios remain theoretical
- Selectable lean minima are not framed as recommended targets

When gated for hard suitability failures, the UI offers a supportive explanation and an
apply CTA for individual assessment.

## Privacy

- Unit preferences may be remembered in `localStorage` (`overr1de.physique.units`).
- Personal physique measurements are **not** persisted without explicit consent.
- Measurements must not be sent to analytics.

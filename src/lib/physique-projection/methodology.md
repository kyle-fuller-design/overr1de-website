# Physique projection methodology

Illustrative, public-facing model for the ØVERR1DE Shred Planner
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
- Desired weight loss (kg)
- Height (cm)

Adult eligibility is handled outside the calculator interface (not collected as an input).

Derived:

- Goal weight = current weight − desired loss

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
- Sex sets selectable target BF minima (male 8% / female 12%) and separate floors for
  automated timeframe estimates (male 10% / female 16%).
  Composition maths may run across the full selectable range when other gates pass.
  Targets below the timeframe floor omit an automated week range pending individual
  assessment. Exceptionally lean targets are not presented as universally safe,
  recommended, or sustainable.

## Timeframe model (single engine)

**Both By Weight and By Body Fat** eligible automated projections use the same
calculation engine and the same weekly rates. The displayed timeframe and the
projection graph are derived from that shared methodology — they must not diverge.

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
Estimated durations are **complete weeks** (any remaining deficit past the epsilon
requires another full week).

Displayed timeframe = `minWeeks`–`maxWeeks` from the fast and slow scenarios
(middle sits between them). When min and max are equal, the UI shows a single value
(e.g. `1 Week`), never `1–1 Weeks`. Never a single guaranteed completion date.

Graph series use the same rates, step rule, and week counts as the timeframe model:
the central Ice Teal line is the middle scenario; the shaded band is fast–slow.
Series endpoints must agree with `weeksToGoal` for the same inputs.

When weight-loss and body-composition modes resolve to the same start/goal weights
**and** the body-composition target is at or above the timeframe floor, they must share
the same timeframe.

There is **no separate advanced rate band**. Exceptionally lean selectable targets
do not receive an automated week range from this model.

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
change gating UI. Existing eligibility checks and assessment fallbacks remain the
product safeguards until this model is approved for public launch.

A legacy 1 kg weekly cap (`FASTER_WEEKLY_CAP_KG`) is retained in code for comparison
only and is **not** applied while `PUBLIC_MODEL_APPLIES_WEEKLY_KG_CAP` is false.

## Suitability gates

No composition or weight-loss projection when any of the following apply:

- Explicit non-adult eligibility signal from a caller that collects age outside this UI (`isAdultConfirmed: false`)
- Height outside 140–220 cm
- Current weight outside 40–200 kg
- Goal weight below the height-based BMI ≈ 18.5 floor (or absolute 40 kg)
- Desired loss below a meaningful minimum (~1 kg) or above 35% of current weight
- Body-composition mode without male/female selection
- Current estimated body fat outside 8–50%
- Body-fat targets that are inverted, outside selectable minima (male 8% / female 12%), or above the supported target maximum
- Circumstances where automated weight-loss guidance is inappropriate

### Timeframe suitability (body-composition mode)

Separate from the gates above. When composition maths succeeds but the target sits
below the sex-aware timeframe floor (male 10% / female 16%):

- Projected weight, fat mass, and lean mass are still returned
- Automated week-range estimation is withheld (the 0.50 / 0.75 / 1.00% engine is
  not applied to these targets)
- The shared results panel and graph component stay in place (no alternate graph design)
- The three-scenario week graph remains inactive until an eligible timeframe exists
- The timeframe slot communicates that assessment is required rather than inventing weeks
- Broader health / suitability caveats remain in the methodology disclosure

When gated for hard suitability failures, the UI offers a supportive explanation and an
apply CTA for individual assessment.

## Privacy

- Unit preferences may be remembered in `localStorage` (`overr1de.physique.units`).
- Personal physique measurements are **not** persisted without explicit consent.
- Measurements must not be sent to analytics.

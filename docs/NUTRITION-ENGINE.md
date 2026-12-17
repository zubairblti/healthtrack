# Nutrition engine status

The first target rules are deterministic. They use the eligible adult profile and registered goals from the calculation engine and persist an effective date, input snapshot, calculation version, rule version, nutrient values and source URLs. Saving the same inputs again on the same local day reuses the latest identical snapshot. [Calculation methods](MEDICAL-SAFETY.md)

The reference module currently covers iron, calcium, magnesium, zinc, vitamin D and vitamin B12 alongside energy, protein, carbohydrate, fat and fiber. The age and sex rules follow the NIH Office of Dietary Supplements references listed with each saved result. The food magnesium target omits the upper limit that applies to supplemental magnesium. Blood test results never increase a nutrient target or trigger a supplement suggestion.

The starter planner generates one or seven days by scoring catalog starch, protein and side combinations at discrete portions. It uses saved profile constraints and current target values, reports energy infeasibility, and weights repeated choices down. The solver is greedy and can miss feasible alternatives. It refuses automatic planning for recorded allergies or intolerances until ingredient safety can be verified. Dietary patterns and halal preferences require compatible metadata. The planner does not infer those properties for prepared foods.

The diary snapshots actual portions separately from planned amounts and displays known nutrient subtotals when data is incomplete. Recipe estimates scale reported per-100 g values by ingredient weight and divide totals by recipe servings. They do not adjust for cooking retention unless that capability is added with sourced factors.

Remaining engine work includes complete DRI coverage, more detailed ingredient verification and clinical exclusions, broader recipe optimization, substitutions, meal locks, regeneration for selected meals or days, and evaluation against a larger catalog.

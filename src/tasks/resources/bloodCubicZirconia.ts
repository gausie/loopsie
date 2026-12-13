import { $skills, BloodCubicZirconia } from "libram";

import type { LoopsieTask } from "../../engine";

const bczItemSkills = $skills`BCZ: Prepare Spinal Tapas, BCZ: Craft a Pheromone Cocktail, BCZ: Create Blood Thinner`;

/** Ascending wipes our stats anyway, so turn whatever's left into items that survive the gash */
export const spendStatsWithBcz = (): LoopsieTask => ({
  name: "Spend Stats with BCZ",
  ready: BloodCubicZirconia.have,
  completed: () =>
    bczItemSkills.every((skill) => BloodCubicZirconia.availableCasts(skill, 0) === 0),
  do: () => {
    for (const skill of bczItemSkills) {
      if (
        BloodCubicZirconia.availableCasts(skill, 0) > 0 &&
        !BloodCubicZirconia.castDownTo(skill, 0)
      ) {
        throw `Couldn't cast ${skill}`;
      }
    }
  },
});

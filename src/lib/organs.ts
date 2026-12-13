import { inebrietyLimit, myAdventures, myFamiliar, myInebriety } from "kolmafia";
import { $familiar, have } from "libram";

export const stooper = $familiar`Stooper`;

/** Liver limit, counting the extra point Stooper gives even if it is not currently out */
export function stooperInebrietyLimit(): number {
  return inebrietyLimit() + Number(have(stooper) && myFamiliar() !== stooper);
}

export function stooperDrunk(): boolean {
  return myInebriety() >= stooperInebrietyLimit();
}

/** Stooper is holding the last point of liver, so swapping it out would leave us overdrunk */
export function stooperHoldingLiver(): boolean {
  return have(stooper) && myInebriety() === stooperInebrietyLimit();
}

export function overdrunk(): boolean {
  return myInebriety() > stooperInebrietyLimit();
}

export function doneAdventuring(): boolean {
  return myAdventures() === 0 || overdrunk();
}

import { type Item, mallPrice } from "kolmafia";
import { SongBoom } from "libram";

/** What one costs in the mall. Nothing listed comes back as zero or less, which would look free */
export function buyPrice(item: Item): number {
  const listed = mallPrice(item);
  return listed > 0 ? listed : Infinity;
}

/** Meat a fight gets from SongBoom, if it's playing Total Eclipse or can still be switched to it */
export const songboomMeat = (): number =>
  SongBoom.have() &&
  (SongBoom.songChangesLeft() > 0 || SongBoom.song() === "Total Eclipse of Your Meat")
    ? 25
    : 0;

/** A turn of +1% Meat Drop, valued as garbo does at Barf Mountain so we agree with what it does */
export const meatDropValue = (): number => (250 + songboomMeat()) / 100;

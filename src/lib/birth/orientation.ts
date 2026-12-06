// Förvald orientering när kunden ändrar antalet barn (7 dec 2026): väljer
// kunden tre barn blir liggande format förval, eftersom tre barn står bredvid
// varandra och får bäst plats på bredden. Byttes orienteringen automatiskt och
// kunden går tillbaka till färre barn, återgår tavlan till stående. Har kunden
// själv bytt orientering efteråt rör vi den inte.
import { BIRTH_LANDSCAPE_FROM_CHILDREN } from "./types";

export type BirthOrientation = "portrait" | "landscape";

export function orientationForChildCount(args: {
  prevCount: number;
  nextCount: number;
  orientation: BirthOrientation;
  allowed: readonly string[];
  /** Bytte vi själva till liggande när barnen blev tre? */
  autoLandscape: boolean;
}): { orientation: BirthOrientation; autoLandscape: boolean } {
  const { prevCount, nextCount, orientation, allowed, autoLandscape } = args;
  const from = BIRTH_LANDSCAPE_FROM_CHILDREN;
  if (nextCount >= from && prevCount < from) {
    if (orientation === "portrait" && allowed.includes("landscape")) {
      return { orientation: "landscape", autoLandscape: true };
    }
    return { orientation, autoLandscape: false };
  }
  if (nextCount < from && autoLandscape) {
    if (orientation === "landscape" && allowed.includes("portrait")) {
      return { orientation: "portrait", autoLandscape: false };
    }
    return { orientation, autoLandscape: false };
  }
  return { orientation, autoLandscape };
}

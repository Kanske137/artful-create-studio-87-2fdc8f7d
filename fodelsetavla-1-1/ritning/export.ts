import { writeFileSync } from "node:fs";
import { curve } from "./brush";
import * as P from "./poser";
import { strokesOf } from "./stilar";
const out: Record<string, unknown> = {};
for (const n of Object.keys(P.POLY)) {
  const pose = (P as never)[n] as P.PoseArt | undefined;
  const head = pose ? [strokesOf(pose, []).find((s) => s.id === "skull")!.p] : [];
  out[n] = [...head, ...P.POLY[n]!].map((p) => curve(p, 3, true));
}
writeFileSync("polys.json", JSON.stringify(out));

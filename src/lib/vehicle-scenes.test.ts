import { describe, expect, it } from "vitest";
import {
  SYNTHETIC_VEHICLES,
  VEHICLE_ENGINES,
  VEHICLE_SCENES,
  VEHICLE_TEST_MAX_SEK,
  buildVehicleScenePrompt,
  vehicleEngineInput,
} from "./vehicle-scenes";

describe("vehicle scenes", () => {
  it("fyller i fordonet i varje prompt och bevarar lacken där stilen ska", () => {
    for (const scene of VEHICLE_SCENES) {
      for (const kind of scene.kinds) {
        const prompt = buildVehicleScenePrompt(kind, scene);
        expect(prompt).not.toContain("{v}");
        expect(prompt).toContain(kind === "car" ? "the very same car" : "the very same motorcycle");
        expect(prompt.includes("identical paint colour")).toBe(scene.keepsPaint);
        expect(prompt.includes("No people")).toBe(!scene.hasRider);
        expect(prompt).toContain("Keep the licence plate exactly as in the photo");
        expect(prompt).not.toContain("blank plate");
      }
    }
  });

  it("ger filnamn som testfunktionen godkänner", () => {
    const runId = Date.now().toString(36);
    for (const v of SYNTHETIC_VEHICLES) {
      for (const s of VEHICLE_SCENES) {
        for (const e of VEHICLE_ENGINES) {
          expect(`fordon-${runId}-${v.id}-${s.id}-${e.id}`).toMatch(/^[a-z0-9-]{1,80}$/);
        }
      }
    }
  });

  it("skickar fotot i rätt fält för varje motor", () => {
    expect(vehicleEngineInput("nbpro", "u", "p")).toMatchObject({ image_input: ["u"], aspect_ratio: "3:4" });
    expect(vehicleEngineInput("seedream", "u", "p")).toMatchObject({ image_input: ["u"], max_images: 1 });
    expect(vehicleEngineInput("kontext", "u", "p")).toMatchObject({ input_image: "u" });
  });

  it("förvalet (alla testfordon, fyra stilar, två motorer) håller sig under taket", () => {
    const perImage = (id: string) => VEHICLE_ENGINES.find((e) => e.id === id)!.costSek;
    const images = SYNTHETIC_VEHICLES.length * 4;
    const cost = images * (perImage("nbpro") + perImage("seedream"));
    expect(cost).toBeLessThanOrEqual(VEHICLE_TEST_MAX_SEK);
  });
});

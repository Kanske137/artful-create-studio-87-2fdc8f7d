// Scenstilar för bil- och MC-tavlor (pilot 2026-12-06). I dag friläggs fordonet
// och får en målad yta på mörk bakgrund, vilket Akram tycker blir för tråkigt
// jämfört med konkurrenterna. Här genereras i stället en hel scen runt kundens
// eget fordon (studio, neonnatt, solnedgång, racingposter …) i ett steg.
//
// Används av adminsidan /admin/fordonstest för att jämföra motorer och stilar
// innan något ändras i kundflödet. Promptarna ligger här så att de vinnande
// stilarna kan flyttas till mallarna oförändrade.

export type VehicleKind = "car" | "mc";

export interface VehicleScene {
  id: string;
  /** Namn i adminytan (och senare i editorn). */
  label: string;
  /** Vilka fordon stilen passar. */
  kinds: VehicleKind[];
  /** Behåller stilen fordonets lackfärg? (Ritningen gör det inte.) */
  keepsPaint: boolean;
  /** Stilen har en förare i bild. */
  hasRider?: boolean;
  /** Själva scenen. {v} ersätts med "car" eller "motorcycle". */
  scene: string;
}

export const VEHICLE_SCENES: VehicleScene[] = [
  {
    id: "studio",
    label: "Studio",
    kinds: ["car", "mc"],
    keepsPaint: true,
    scene:
      "Scene: a dark, high-end automotive photo studio. Seamless black background, a glossy black floor with a clean mirror reflection of the {v}, dramatic rim lights tracing every body line, one long soft strip light reflecting along the bodywork, a faint haze in the air and deep, rich shadows. Premium advertising photography, photorealistic.",
  },
  {
    id: "neon",
    label: "Neonnatt",
    kinds: ["car", "mc"],
    keepsPaint: true,
    scene:
      "Scene: a rain-soaked city street at night. The wet asphalt mirrors pink, cyan and amber neon light from blurred, unreadable signs, with light rain, soft mist and bokeh city lights in the background, and the {v}'s own lights switched on. Cinematic teal and magenta colour grade, moody film-still look, photorealistic.",
  },
  {
    id: "golden",
    label: "Solnedgång",
    kinds: ["car", "mc"],
    keepsPaint: true,
    scene:
      "Scene: an empty winding road through the mountains at golden hour. A low warm sun behind the {v} gives a glowing rim light and long shadows, with a subtle lens flare and a dramatic sky of orange and violet clouds. The background is softly blurred as in a panning shot so the {v} looks fast, while the {v} itself is pin-sharp. Epic magazine cover photo, photorealistic.",
  },
  {
    id: "race",
    label: "Racingposter",
    kinds: ["car", "mc"],
    keepsPaint: true,
    scene:
      "Style: a bold vintage motorsport poster illustration. Flat screen-printed colours built from the {v}'s own paint colour plus off-white and deep black, strong diagonal speed lines and graphic shapes sweeping behind it, halftone dot texture and subtle paper grain. The {v} is drawn crisp with confident ink outlines and dramatic perspective, as if racing past. 1960s and 70s race poster aesthetic.",
  },
  {
    id: "synthwave",
    label: "Retro 80-tal",
    kinds: ["car", "mc"],
    keepsPaint: true,
    scene:
      "Scene: a retro 1980s synthwave world. A huge striped sunset sun on the horizon, a glowing magenta grid floor running into the distance, palm tree silhouettes and a starry gradient sky from deep violet to hot pink, with chrome highlights and neon reflections on the {v}'s bodywork, a soft glow and light film grain. Stylised world, but the {v} itself stays realistic and faithful.",
  },
  {
    id: "blueprint",
    label: "Ritning",
    kinds: ["car", "mc"],
    keepsPaint: false,
    scene:
      "Style: an elegant technical blueprint drawing. The {v} is drawn in precise thin white and pale-blue lines on deep blue blueprint paper with faint grid lines, construction lines, dimension arrows and a few small detail sketches around it. No readable text or numbers. Clean engineering illustration.",
  },
  {
    id: "vintage",
    label: "Vintagereklam",
    kinds: ["car", "mc"],
    keepsPaint: true,
    scene:
      "Style: a 1960s vintage advertisement painting. Warm, muted gouache colours, a sunlit coastal road with cypress trees and the sea behind, soft brush texture and an aged paper feel, with the {v} painted faithfully and polished. Nostalgic, elegant mid-century illustration.",
  },
  {
    id: "track",
    label: "Banracing",
    kinds: ["mc"],
    keepsPaint: true,
    hasRider: true,
    scene:
      "Scene: the motorcycle leaning hard into a fast bend on a race track, ridden by a rider in plain black racing leathers and a helmet with a dark tinted visor, so no face is visible. Panning-shot motion blur in the background and on the wheels, red and white kerbs, late-afternoon light, the bike and rider sharp. Dramatic motorsport photography, photorealistic.",
  },
];

const NOUN: Record<VehicleKind, string> = { car: "car", mc: "motorcycle" };

const IDENTITY: Record<VehicleKind, { paint: string; noPaint: string }> = {
  car: {
    paint:
      "same make, model, generation and body style, the identical paint colour and finish, the same wheels and rims, headlights, grille, mirrors, trim, decals and any visible modifications",
    noPaint:
      "same make, model, generation and body style, the same wheels and rims, headlights, grille, mirrors, trim and any visible modifications",
  },
  mc: {
    paint:
      "same make and model, the identical paint colour and finish on the tank and bodywork, the same frame, engine, exhaust, wheels, seat, handlebars, lights and any visible modifications",
    noPaint:
      "same make and model, the same frame, engine, exhaust, wheels, seat, handlebars, lights and any visible modifications",
  },
};

/** Hela prompten för ett fordon i en scen. */
export function buildVehicleScenePrompt(kind: VehicleKind, scene: VehicleScene): string {
  const v = NOUN[kind];
  const identity = scene.keepsPaint ? IDENTITY[kind].paint : IDENTITY[kind].noPaint;
  const people = scene.hasRider
    ? "The rider is the only person in the image."
    : "No people in the image.";
  return [
    `Use the attached photo as the exact reference for the ${v}. Keep it the very same ${v}: ${identity}. Do not redesign or restyle it and keep its real proportions. Replace any licence plate with a clean blank plate.`,
    scene.scene.split("{v}").join(v),
    `Composition: a portrait-format poster. The ${v} is large and sharp in the lower two-thirds of the frame, filling about three quarters of the width, seen from a low, dynamic three-quarter angle on the same side as in the photo. Keep the top quarter of the image calm and fairly dark, with no important details, so a title can be printed there.`,
    `High detail, crisp clean edges, print quality. No added text, letters, numbers or logos anywhere, and no watermark. ${people}`,
  ].join("\n\n");
}

export type VehicleEngine = "nbpro" | "nb2" | "seedream" | "kontext";

export const VEHICLE_ENGINES: Array<{
  id: VehicleEngine;
  label: string;
  /** Modellen i easel-swap-test-funktionens lista. */
  model: string;
  /** Ungefärligt pris per bild i kronor (Replicate, ~10 kr/USD). */
  costSek: number;
}> = [
  { id: "nbpro", label: "Nano Banana Pro 2K", model: "google/nano-banana-pro", costSek: 1.5 },
  { id: "nb2", label: "Nano Banana 2 2K", model: "google/nano-banana-2", costSek: 1.0 },
  { id: "seedream", label: "Seedream 4.5 2K", model: "bytedance/seedream-4.5", costSek: 0.4 },
  { id: "kontext", label: "Flux Kontext Pro (dagens motor)", model: "black-forest-labs/flux-kontext-pro", costSek: 0.4 },
];

/** Modellens input för ett fordonsfoto och en prompt, stående 3:4. */
export function vehicleEngineInput(engine: VehicleEngine, photoUrl: string, prompt: string): Record<string, unknown> {
  switch (engine) {
    case "nbpro":
    case "nb2":
      return { prompt, image_input: [photoUrl], resolution: "2K", aspect_ratio: "3:4", output_format: "jpg" };
    case "seedream":
      return {
        prompt,
        image_input: [photoUrl],
        size: "2K",
        aspect_ratio: "3:4",
        sequential_image_generation: "disabled",
        max_images: 1,
      };
    case "kontext":
      return {
        prompt,
        input_image: photoUrl,
        aspect_ratio: "3:4",
        output_format: "jpg",
        safety_tolerance: 2,
        prompt_upsampling: false,
      };
  }
}

/** Fiktiva testfordon, skapade med Nano Banana 2 — inga kunders bilar. */
export const SYNTHETIC_VEHICLES: Array<{ id: string; label: string; kind: VehicleKind; prompt: string }> = [
  {
    id: "volvo-240-rod",
    label: "Volvo 240, röd",
    kind: "car",
    prompt:
      "Candid smartphone photo of a red 1988 Volvo 240 sedan parked on a residential street in a Swedish suburb, overcast daylight, three-quarter front view from standing height, a wheelie bin and a hedge in the background, slightly crooked framing. Realistic everyday photo.",
  },
  {
    id: "golf-gti-vit",
    label: "VW Golf GTI, vit",
    kind: "car",
    prompt:
      "Candid smartphone photo of a white 2019 Volkswagen Golf GTI hatchback parked in a gravel driveway next to a red wooden Swedish house, bright daylight, three-quarter front view, a garden hose and bicycles in the background. Realistic everyday photo.",
  },
  {
    id: "xc60-svart",
    label: "Volvo XC60, svart",
    kind: "car",
    prompt:
      "Candid smartphone photo of a black 2022 Volvo XC60 SUV in a supermarket parking lot, cloudy afternoon, three-quarter rear view, shopping trolleys and other parked cars in the background. Realistic everyday photo.",
  },
  {
    id: "porsche-911-gron",
    label: "Porsche 911 (1972), grön",
    kind: "car",
    prompt:
      "Candid smartphone photo of a dark green 1972 Porsche 911 parked on a gravel area by a lake, late afternoon light, side three-quarter view, a wooden jetty and birch trees in the background. Realistic everyday photo.",
  },
  {
    id: "sportster-svart",
    label: "Harley-Davidson Sportster, svart",
    kind: "mc",
    prompt:
      "Candid smartphone photo of a matte black Harley-Davidson Sportster motorcycle on its side stand in front of an open garage, daylight, side view, a lawnmower and shelves with tools in the background. Realistic everyday photo.",
  },
  {
    id: "ducati-monster-rod",
    label: "Ducati Monster, röd",
    kind: "mc",
    prompt:
      "Candid smartphone photo of a red Ducati Monster motorcycle parked on a city sidewalk in Stockholm, overcast, three-quarter front view, parked bicycles and a shop window in the background. Realistic everyday photo.",
  },
];

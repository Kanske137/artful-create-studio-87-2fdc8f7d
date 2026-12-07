// Edge function: face-swap / background-removal for the editor's aiPhoto
// layer. ALL model calls go through Replicate (migrerat från Lovable AI
// Gateway 2026-07-21 för kostnadskontroll — en leverantör, en faktura,
// spend limits). Routed by `subjectKind`:
//
//   subjectKind === "human"
//     → Replicate `cdingram/face-swap` (dedicated human face-swap model;
//       structured input_image/swap_image; works very well on people).
//       Tar inga prompter — adminens swapPrompt används inte på denna väg.
//
//   subjectKind === "pet"
//     → Replicate `google/nano-banana-2` (Nano Banana 2 / Gemini 3.1 Flash
//       Image — samma modell som tidigare via Lovable, samma prompter).
//       Multi-image edit: reference scene + customer pet photo. Animals don't
//       have the facial-landmark structure that face-swap models depend on,
//       so a general identity-aware editor produces much better results for
//       both cats and dogs.
//
//   subjectKind === "removeBackground"
//     → Replicate `google/nano-banana-2`. SINGLE image: customer's photo.
//       The model removes the background, places the subject on a white
//       backdrop and surrounds it with a soft watercolor/dot ring. An
//       optional AI style preset (sent as removeBackgroundStylePrompt) is
//       applied to the SUBJECT only; the background-removal + dot-ring
//       effect is enforced regardless.
//
// Inputs (JSON body):
//   referenceImageUrl  — admin's curated body/scene image (REQUIRED for
//                        human/pet, ignored for removeBackground)
//   faceImageUrl       — customer's uploaded photo (always REQUIRED)
//   prompt             — admin's free-text instruction
//   subjectKind        — human | pet | removeBackground
//   designId           — used for the output filename
//   removeBackgroundStyleId / removeBackgroundStylePrompt /
//   removeBackgroundStyleLabel — optional, only used in removeBackground mode
//
// Always returns HTTP 200. On recoverable errors the body is
// { error, fallback: true, userMessage } so the client can show a friendly
// toast instead of crashing on a non-2xx.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import {
  NANO_BANANA_MODEL,
  runNanoBanana,
  fitForUpload,
  readImageSize,
  nearestNanoAspect,
  probeImageAspect,
} from "../_shared/replicate.ts";
import { checkGenerationGate } from "../_shared/subscriber-gate.ts";
import {
  IDENTITY_REPAINT_PROMPT,
  SINGLE_PASS_PROVIDER,
  isAdminRequest,
  parsePortraitTestEngine,
  productionEngineFor,
  runIdentityRepaint,
  type SinglePassEngine,
} from "../_shared/portrait-engines.ts";
// Deploy-markör 2026-07-21: analytics-loggning (generations-tabellen) aktiv.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Replicate human face-swap model. Pinned to a specific version for stability.
const FACE_SWAP_MODEL_VERSION = "cdingram/face-swap:d1d6ea8c8be89d664a07a457526f7128109dee7030fdac424788d762c71ed111";
const FACE_SWAP_MODEL_NAME = "cdingram/face-swap";

// ---------- Hybrid identity pass (2026-08-02) ----------
// cdingram byter ENDAST ansiktsregionen — frisyr, piercings/smycken, glasögon
// och hudton på hals/händer följer inte med. Efter swappen körs därför ett
// Nano Banana 2-korrigeringspass som får cdingram-resultatet (bild #1) +
// kundens foto (bild #2) och ENBART justerar identitetsattributen. Eftersom
// kompositionen redan är låst av cdingram undviker vi NB2:s klassiska svagheter
// (omritad bakgrund, "inklistrat" ansikte). A/B-validerad 2026-08-02 på 6/6
// testfall (flint+glasögon, genusbyte, dreadlocks, fräknar m.m.).
// Misslyckas passet efter retries används cdingram-resultatet som förut —
// hellre dagens kvalitet än ett fel. Avstängbart via ?hybrid=off (test/debug).
//
// Prompten härdad 2026-09-03 efter två kundklagomål på order #1325
// (drottning- + renässansposter):
//   (a) NB2 KOMPONERADE OM bilden — den blandade in kundfotots närbilds-
//       beskärning och zoomade in referensen ~1,5× så kronan/axlarna hamnade
//       utanför bild. Därav FRAMING-blocket högst upp + den explicita
//       "image #2 är ENBART identitetsreferens, dess beskärning är irrelevant".
//   (b) Örhänge/smycken som satt på REFERENSKONSTVERKET (t.ex. venetianska
//       ädlingens guldörhänge) följde med fast kunden inte bar något — regel 3
//       säger nu att ansikts-/öronsmycken ska matcha kundfotot EXAKT, inklusive
//       att tas BORT när fotot saknar dem. Kostymens smycken (halsband,
//       brosch, krage) räknas INTE dit och lämnas orörda.
const HYBRID_IDENTITY_PROMPT = [
  "Image #1 is a portrait artwork where a face swap has already been performed. Image #2 is a photograph of the actual person, provided ONLY as an identity reference.",
  "This is a LOCAL RETOUCH of image #1, not a re-composition. Reproduce image #1 exactly as it is and change ONLY the identity details listed below.",
  "FRAMING - ABSOLUTE RULE: never zoom in, zoom out, crop, pan, rotate, mirror or re-center. The head, body, headwear and every object in image #1 must keep exactly the same size, position and margins to all four edges as in image #1. Nothing that is fully visible in image #1 (crown, hat, hair, shoulders, arms, hands, props, furniture, background) may be enlarged, pushed out of frame or cut off at any edge. The framing, crop, camera distance, pose, background and lighting of image #2 are IRRELEVANT and must never influence the output.",
  "Corrections to make - identity only:",
  "1. Hair: transfer the exact hairstyle, hair color and hair length from image #2 - including whether the hair is worn loose or tied up - adapted naturally around/under any headwear in image #1. If the person in image #2 is bald, make them bald in image #1.",
  "2. Transfer the facial hair (or lack of it) from image #2.",
  "3. Accessories on the face, ears and head must match image #2 EXACTLY: glasses, earrings, ear/nose/lip/eyebrow piercings and any other facial jewelry. Add ONLY what is clearly visible in image #2. If image #2 shows no glasses, no earrings and no piercings, the output must have none either - REMOVE any earring, piercing or glasses that the person wears in image #1. NEVER invent accessories that image #2 does not show.",
  "4. Adjust ALL visible skin in image #1 (face, neck, ears, hands) to the same skin tone as in image #2.",
  "Keep EVERYTHING ELSE in image #1 completely unchanged: headwear/crown, clothing, the costume's own jewelry (necklaces, chains, brooches, collars), background, props, lighting, art style, composition, framing and aspect ratio.",
  "The result must remain ONE coherent artwork in the exact art style of image #1 - no photo-collage look.",
  "Return ONE single edited image with the same aspect ratio AND the same framing as image #1.",
].join("\n");

// Identitetstestet (motorerna nbpro/nb2/seedream i ett steg, endast admin)
// ligger i _shared/portrait-engines.ts.

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ---------- analytics: generations-logg (Fas 2) ----------
// Loggar varje generering till `generations`-tabellen (service role). Får
// ALDRIG påverka själva genereringen — alla fel sväljs och loggas bara.
function genLogDb() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}

async function genLogStart(row: Record<string, unknown>): Promise<string | null> {
  try {
    const id = crypto.randomUUID();
    const { error } = await genLogDb()
      .from("generations")
      .insert({ id, ...row });
    if (error) throw new Error(error.message);
    return id;
  } catch (e) {
    console.warn("[gen-log] start failed:", e instanceof Error ? e.message : e);
    return null;
  }
}

async function genLogEnd(id: string | null, patch: Record<string, unknown>): Promise<void> {
  if (!id) return;
  try {
    const { error } = await genLogDb()
      .from("generations")
      .update({ ...patch, completed_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw new Error(error.message);
  } catch (e) {
    console.warn("[gen-log] end failed:", e instanceof Error ? e.message : e);
  }
}

function fallbackResponse(userMessage: string, internal: string) {
  console.error(`[face-swap] fallback: ${internal}`);
  return jsonResponse({
    error: internal,
    fallback: true,
    userMessage,
  });
}

// ---------- Route 1: Replicate human face-swap ----------
async function runReplicateFaceSwap(params: {
  referenceImageUrl: string;
  faceImageUrl: string;
  designId: string;
}): Promise<
  { ok: true; bytes: Uint8Array; contentType: string; outputUrl: string } | { ok: false; response: Response }
> {
  const REPLICATE_API_TOKEN = Deno.env.get("REPLICATE_API_TOKEN");
  if (!REPLICATE_API_TOKEN) {
    return {
      ok: false,
      response: fallbackResponse(
        "Tjänsten är tillfälligt otillgänglig. Försök igen senare.",
        "REPLICATE_API_TOKEN not configured",
      ),
    };
  }

  const start = await fetch(`https://api.replicate.com/v1/predictions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REPLICATE_API_TOKEN}`,
      "Content-Type": "application/json",
      Prefer: "wait=30",
    },
    body: JSON.stringify({
      version: FACE_SWAP_MODEL_VERSION.split(":")[1],
      input: {
        input_image: params.referenceImageUrl,
        swap_image: params.faceImageUrl,
      },
    }),
  });

  let prediction = await start.json();
  if (!start.ok) {
    console.error("[face-swap] replicate start failed", prediction);
    return {
      ok: false,
      response: fallbackResponse(
        "Vi kunde inte skapa bilden just nu. Försök igen om en stund.",
        `Replicate start failed: ${prediction?.detail ?? start.status}`,
      ),
    };
  }

  const deadline = Date.now() + 90_000;
  while (
    prediction.status !== "succeeded" &&
    prediction.status !== "failed" &&
    prediction.status !== "canceled" &&
    Date.now() < deadline
  ) {
    await new Promise((r) => setTimeout(r, 1500));
    const poll = await fetch(prediction.urls.get, {
      headers: { Authorization: `Bearer ${REPLICATE_API_TOKEN}` },
    });
    prediction = await poll.json();
  }

  if (prediction.status !== "succeeded") {
    const errStr = String(prediction.error ?? "").toLowerCase();
    const noFace =
      errStr.includes("no face") || errStr.includes("face not detected") || errStr.includes("could not detect");
    return {
      ok: false,
      response: fallbackResponse(
        noFace
          ? "Vi kunde inte hitta något ansikte i din bild. Prova en annan bild med tydligt ansikte och bra ljus."
          : "Vi kunde inte skapa bilden den här gången. Prova en annan bild eller försök igen.",
        `Replicate ${prediction.status}: ${prediction.error || "timeout"}`,
      ),
    };
  }

  const output = Array.isArray(prediction.output) ? prediction.output[0] : prediction.output;
  if (!output) {
    return {
      ok: false,
      response: fallbackResponse(
        "Vi kunde inte hitta något tydligt ansikte i din bild. Prova en annan bild med tydligt ansikte och bra ljus.",
        "Replicate succeeded but produced no output URL",
      ),
    };
  }

  const imgRes = await fetch(output);
  if (!imgRes.ok) {
    return {
      ok: false,
      response: fallbackResponse(
        "Vi kunde inte hämta den genererade bilden. Försök igen.",
        `Replicate image fetch failed ${imgRes.status}`,
      ),
    };
  }
  const bytes = new Uint8Array(await imgRes.arrayBuffer());
  const contentType = imgRes.headers.get("content-type") ?? "image/jpeg";
  return { ok: true, bytes, contentType, outputUrl: output };
}

// ---------- Shared helper: call Nano Banana 2 via Replicate ----------
// Sends `promptText` plus an arbitrary number of input images to
// google/nano-banana-2 (see _shared/replicate.ts). Returns either the
// downloaded image bytes or a Response wrapping a friendly error.
//
// Resilience: Nano Banana kan returnera transient 429/5xx eller sakna bild i
// svaret. Vi auto-retry:ar EXAKT samma payload upp till 2 gånger med
// exponentiell backoff (4s, 8s) så kunden inte behöver trigga om manuellt.
async function callNanoBananaOnce(params: {
  promptText: string;
  imageUrls: string[];
  resolution?: "2K" | "4K";
  aspectRatio?: string | null;
  model?: string;
}): Promise<
  | { ok: true; bytes: Uint8Array; contentType: string; outputUrl: string }
  | { ok: false; retriable: boolean; status: number; reason: string; userMessage: string }
> {
  const r = await runNanoBanana({
    promptText: params.promptText,
    imageUrls: params.imageUrls,
    resolution: params.resolution,
    aspectRatio: params.aspectRatio,
    model: params.model,
  });
  if (r.ok) return r;
  console.error("[face-swap] replicate nano-banana error:", r.reason);
  return {
    ok: false,
    retriable: r.retriable,
    status: r.status,
    reason: r.reason,
    userMessage:
      r.status === 429
        ? "AI-tjänsten är överbelastad just nu. Vänta 10–15 sekunder och försök igen."
        : "Vi kunde inte skapa bilden just nu. Försök igen om en stund.",
  };
}

async function callNanoBanana(params: {
  promptText: string;
  imageUrls: string[];
  resolution?: "2K" | "4K";
  aspectRatio?: string | null;
  model?: string;
}): Promise<
  { ok: true; bytes: Uint8Array; contentType: string; outputUrl: string } | { ok: false; response: Response }
> {
  // Backoff schedule between retries (ms). Total worst-case extra latency: 12s.
  const BACKOFF_MS = [4000, 8000];
  const MAX_ATTEMPTS = BACKOFF_MS.length + 1; // 1 initial + 2 retries

  let lastFail: { reason: string; userMessage: string; status: number } | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const result = await callNanoBananaOnce({
      promptText: params.promptText,
      imageUrls: params.imageUrls,
      resolution: params.resolution,
      aspectRatio: params.aspectRatio,
      model: params.model,
    });

    if (result.ok) {
      if (attempt > 1) {
        console.log(`[face-swap] succeeded on retry attempt ${attempt}/${MAX_ATTEMPTS}`);
      }
      return result;
    }

    lastFail = {
      reason: result.reason,
      userMessage: result.userMessage,
      status: result.status,
    };

    if (!result.retriable || attempt === MAX_ATTEMPTS) break;

    const wait = BACKOFF_MS[attempt - 1];
    console.log(
      `[face-swap] retriable failure (${result.reason}) — backing off ${wait}ms ` +
        `before attempt ${attempt + 1}/${MAX_ATTEMPTS}`,
    );
    await new Promise((r) => setTimeout(r, wait));
  }

  return {
    ok: false,
    response: fallbackResponse(
      lastFail?.userMessage ?? "Vi kunde inte skapa bilden just nu. Försök igen om en stund.",
      `${lastFail?.reason ?? "unknown"} (after ${MAX_ATTEMPTS} attempts)`,
    ),
  };
}

// ---------- Route 1b: identitetsomålning i ett steg (admin-test) ----------
async function runHumanSinglePass(params: {
  engine: SinglePassEngine;
  referenceImageUrl: string;
  faceImageUrl: string;
}): Promise<
  { ok: true; bytes: Uint8Array; contentType: string; outputUrl: string } | { ok: false; response: Response }
> {
  const r = await runIdentityRepaint({
    engine: params.engine,
    promptText: IDENTITY_REPAINT_PROMPT,
    referenceImageUrl: params.referenceImageUrl,
    photoUrls: [params.faceImageUrl],
  });
  if (r.ok) return r;
  return {
    ok: false,
    response: fallbackResponse("Vi kunde inte skapa bilden just nu. Försök igen om en stund.", r.reason),
  };
}

// ---------- Route 2: pet face/identity transfer (cats + dogs) ----------
// (Human-swappen går via Route 1 / cdingram — den prompt-baserade
// human-varianten togs bort vid Replicate-migrationen 2026-07-21 eftersom
// Nano Banana-vägen gav för många misslyckade/inadekvata swappar.)
async function runPetSwap(params: { referenceImageUrl: string; faceImageUrl: string; adminPrompt: string }) {
  const adminPromptLine = params.adminPrompt?.trim()
    ? `Additional styling guidance from the artist: ${params.adminPrompt.trim()}`
    : "";

  const promptText = [
    `You are editing image #1 (the reference scene). Image #2 is a photograph of the customer's own pet (for example a dog, a cat or a rabbit).`,
    `Image #2 is provided ONLY as an identity reference — its framing, crop, camera distance, pose, background and lighting are IRRELEVANT and must never influence the output.`,
    `Replace the WHOLE animal in image #1 — head and body — with the specific pet from image #2, so that the owner instantly recognises their own pet. Copy exactly from image #2:`,
    `- fur colour and pattern over the whole body (patches, stripes, spots, socks, blaze, chest markings);`,
    `- eye colour, nose colour, ear shape and position, muzzle length and shape;`,
    `- coat length and texture, breed traits and body proportions.`,
    `If the artist guidance below mentions only the face or head, the body must still get the fur colour and markings from image #2 — never keep the original animal's fur on the body.`,
    `FRAMING — ABSOLUTE RULE: never zoom in, zoom out, crop, pan, rotate, mirror or re-center. The animal, its headwear/costume and every object in image #1 must keep exactly the same size, position and margins to all four edges as in image #1. Nothing that is fully visible in image #1 (crown, hat, ears, body, props, background) may be enlarged, pushed out of frame or cut off at any edge.`,
    `Keep EVERYTHING ELSE from image #1 unchanged: the costume/clothing, props, background, lighting, camera angle, art style, composition, framing, and aspect ratio. Do not change the pose unless required to make the new pet fit naturally.`,
    `Return ONE single edited image (NOT a collage, NOT side-by-side, NOT a comparison). Output must have the same aspect ratio as image #1.`,
    adminPromptLine,
  ]
    .filter(Boolean)
    .join("\n");

  // Samma formatfälla som i human-hybriden: två inputbilder gör
  // "match_input_image" tvetydigt och outputen kan följa kundens foto. Lås
  // formatet till referensscenen (bild #1).
  const refAspect = await probeImageAspect(params.referenceImageUrl);
  const aspectRatio = refAspect ? nearestNanoAspect(refAspect) : null;
  console.log(
    `[face-swap] pet swap aspectRatio=${aspectRatio ?? "match_input_image"} ` +
      `(referens ${refAspect ? refAspect.toFixed(3) : "okänd"})`,
  );

  return callNanoBanana({
    promptText,
    imageUrls: [params.referenceImageUrl, params.faceImageUrl],
    resolution: "4K",
    aspectRatio,
  });
}

// ---------- Route 3: remove background + dot/splatter ring ----------
// Single-image edit. The customer's photo is the only input. The admin
// reference image is intentionally NOT used — this mode is meant to work
// even when the template has no reference. An optional `stylePrompt`
// (from the template's AI style presets) is applied to the SUBJECT only;
// the background-removal + dot-ring effect is enforced regardless.
// ---------- Route 3e: hela fotot i vald stil (Foto till konst, 7 dec 2026) ----------
// Ingen friläggning: motivet, bakgrunden och omgivningen behålls och hela bilden
// målas om i kundens stil. Gör att landskap, hus och stadsvyer fungerar.
async function runWholeImageStyle(params: {
  faceImageUrl: string;
  adminPrompt: string;
  stylePrompt: string | null;
  styleLabel: string | null;
  targetAspectRatio: number | null;
}) {
  const style = params.stylePrompt?.trim()
    ? params.stylePrompt.trim()
    : "a soft watercolor painting with delicate brush strokes and gentle washes";
  const aspect =
    params.targetAspectRatio && params.targetAspectRatio > 0 ? nearestNanoAspect(params.targetAspectRatio) : null;
  const promptText = [
    `Repaint the WHOLE input photo as a work of art in the style described below, including the background, sky and surroundings.`,
    `Keep the composition and everything in the scene: the same people, animals, buildings, landscape and objects, with their identity, faces, proportions and positions. Do not remove, add or move anything.`,
    params.adminPrompt?.trim() ? `Guidance from the artist (composition only): ${params.adminPrompt.trim()}` : "",
    `Style: ${style}`,
    aspect
      ? `Return ONE single image with an aspect ratio of about ${aspect}. Extend or trim the edges of the scene naturally so the main subject stays complete. No collage, no frame, no text.`
      : `Return ONE single image with the same aspect ratio as the input. No collage, no frame, no text.`,
  ]
    .filter(Boolean)
    .join("\n");
  console.log(`[runWholeImageStyle] style="${params.styleLabel ?? "(standard)"}" aspectRatio=${aspect ?? "match_input_image"}`);
  return callNanoBanana({
    promptText,
    imageUrls: [params.faceImageUrl],
    resolution: "4K",
    aspectRatio: aspect,
  });
}

// Hela scener runt kundens eget fordon i ett steg (bil- och MC-postern,
// 2026-12-08). Ingen friläggning: fordonet behålls och placeras i den scen
// som stilens prompt beskriver; {v} i prompten byts mot fordonet. Samma
// regler som i fordonstestet (src/lib/vehicle-scenes.ts): samma fordon,
// registreringsskylten kvar, ingen annan text.
const VEHICLE_IDENTITY: Record<"car" | "mc", string> = {
  car: "same make, model, generation and body style, the identical paint colour and finish, the same wheels and rims, headlights, grille, mirrors, trim, decals and any visible modifications",
  mc: "same make and model, the identical paint colour and finish on the tank and bodywork, the same frame, engine, exhaust, wheels, seat, handlebars, lights and any visible modifications",
};

async function runVehicleScene(params: {
  faceImageUrl: string;
  stylePrompt: string | null;
  styleLabel: string | null;
  targetAspectRatio: number | null;
  vehicleKind?: "car" | "mc" | null;
}) {
  const kind: "car" | "mc" = params.vehicleKind === "mc" ? "mc" : "car";
  const v = kind === "mc" ? "motorcycle" : "car";
  const scene = (
    params.stylePrompt?.trim() ||
    "Style: a bold vintage motorsport poster illustration. Flat screen-printed colours built from the {v}'s own paint colour plus off-white and deep black, strong diagonal speed lines and graphic shapes sweeping behind it, halftone dot texture and subtle paper grain. The {v} is drawn crisp with confident ink outlines and dramatic perspective, as if racing past."
  )
    .split("{v}")
    .join(v);
  const aspect =
    params.targetAspectRatio && params.targetAspectRatio > 0 ? nearestNanoAspect(params.targetAspectRatio) : null;
  const promptText = [
    `Use the attached photo as the exact reference for the ${v}. Keep it the very same ${v}: ${VEHICLE_IDENTITY[kind]}. Do not redesign or restyle it and keep its real proportions. Keep the licence plate exactly as in the photo, with the same characters.`,
    scene,
    `Composition: a poster. The ${v} is large and sharp, filling about three quarters of the width, seen from a low, dynamic three-quarter angle on the same side as in the photo, with the whole ${v} inside the frame.`,
    `High detail, crisp clean edges, print quality. Apart from the licence plate, no added text, letters, numbers or logos anywhere, and no watermark. No people in the image.`,
    aspect
      ? `Return ONE single image with an aspect ratio of about ${aspect}. No collage, no frame.`
      : `Return ONE single image. No collage, no frame.`,
  ].join("\n\n");
  console.log(`[runVehicleScene] kind=${kind} style="${params.styleLabel ?? "(standard)"}" aspectRatio=${aspect ?? "match_input_image"}`);
  return callNanoBanana({
    promptText,
    imageUrls: [params.faceImageUrl],
    resolution: "4K",
    aspectRatio: aspect,
  });
}

async function runRemoveBackground(params: {
  faceImageUrl: string;
  adminPrompt: string;
  stylePrompt: string | null;
  styleLabel: string | null;
  targetAspectRatio: number | null;
  backdropColor: string | null;
  fillFrame: boolean;
  preserveSubjectColors: boolean;
  designId: string;
  fluxStylePrompt: string | null;
  subjectKind: "removeBackground";
  simpleStyleMode: boolean;
  styleInstruction: string | null;
  /** Måla om hela fotot i vald stil i stället för att frilägga (Foto till konst). */
  wholeImage?: boolean;
  /** Hel scen runt kundens fordon (bil- och MC-postern). */
  sceneMode?: boolean;
  vehicleKind?: "car" | "mc" | null;
}) {
  if (params.sceneMode) return runVehicleScene(params);
  if (params.wholeImage) return runWholeImageStyle(params);

  // Detect whether the chosen AI style is a watercolor style. The colorful
  // dot/splatter ring is ONLY appropriate for watercolor — for any other
  // style (pencil sketch, line-art, oil, cartoon, vector, etc.) the dots
  // would clash visually, so we suppress them and rely on a soft pigment-
  // free fade-out instead.
  const styleHaystack = `${params.stylePrompt ?? ""} ${params.styleLabel ?? ""}`.toLowerCase();
  const isWatercolorStyle =
    !params.stylePrompt?.trim() || // default (no style picked) = watercolor dots
    /water\s*colou?r|akvarell|aquarelle/.test(styleHaystack);

  const backdropHex = params.backdropColor ?? "#FFFFFF";
  const backdropIsWhite = backdropHex.toUpperCase() === "#FFFFFF";

  const adminPromptLine = params.adminPrompt?.trim()
    ? isWatercolorStyle
      ? `HIGH-PRIORITY artist guidance for the dot/splatter color tones and density (this overrides any conflicting default below): ${params.adminPrompt.trim()}`
      : `HIGH-PRIORITY artist guidance (this overrides any conflicting default below — apply only where compatible with the chosen style, do NOT use it as an excuse to add watercolor dots or splatters): ${params.adminPrompt.trim()}`
    : "";

  const preserveColorsLine = params.preserveSubjectColors
    ? `PRESERVE SUBJECT COLORS — keep the subject's original colors, hue, saturation, paint/material tone and lighting exactly as in the input photo. Any artistic style applied later is a SURFACE TREATMENT only and must NOT shift the subject's base colors (e.g. a red car must stay the same red, skin tone must stay the same).`
    : "";

  const styleBlock = params.stylePrompt?.trim()
    ? [
        `Apply the following artistic style to THE SUBJECT itself (not to the background):`,
        params.stylePrompt.trim(),
        isWatercolorStyle
          ? `IMPORTANT: regardless of the style above, the background must remain the configured backdrop with the organic, asymmetric watercolor splatter described below — NEVER arranged as a ring, circle, halo or border. Do NOT bring back the original photo background. Do NOT extend the style into the background — only the subject is restyled.`
          : `IMPORTANT: the background must remain the configured backdrop with NOTHING on it — no watercolor dots, no paint splatters, no droplets, no pigment flecks, no colored marks of any kind. Do NOT bring back the original photo background. Do NOT extend the style into the background — only the subject is restyled. The chosen style is NOT watercolor, so the decorative dot/splatter ring must be completely omitted.`,
      ].join("\n")
    : "";

  // Step 2 — backdrop instruction parameterised by hex color.
  const backdropInstruction = backdropIsWhite
    ? `2. Place the subject on a backdrop that is PURE WHITE — exact RGB (255,255,255) / hex #FFFFFF. The background must be perfectly neutral white with ZERO tint: no cream, no beige, no ivory, no off-white, no warm/cool cast, no subtle gradient, no paper texture, no vignette, no shadow halo around the subject. The pure-white backdrop must extend cleanly all the way to all four edges of the output image.`
    : `2. Place the subject on a backdrop that is exactly the solid color ${backdropHex}. The backdrop must be perfectly flat and uniform — no gradient, no texture, no vignette, no shadow halo around the subject — and must extend cleanly to all four edges of the output image. Do not introduce any other color in the background.`;

  const surroundColorPhrase = backdropIsWhite ? "pure white (#FFFFFF)" : `the backdrop color ${backdropHex}`;

  const ringInstruction = isWatercolorStyle
    ? `3. Add loose, organic watercolor splatter and irregular paint droplets close around the subject only — scattered naturally and asymmetrically, varied in size, hand-painted feel. Default tones: warm earthy colors (amber, rust, soft brown, hint of pink). Keep the splatter concentrated near the subject and fading out naturally into the surrounding ${surroundColorPhrase}. CRITICAL: do NOT arrange the splatter into any ring, circle, oval, halo, wreath or border formation around the subject. No evenly spaced or evenly distributed dots. No geometric framing of the subject. The splatter must look like spontaneous, random paint marks — never a decorative outline.`
    : `3. Do NOT add any watercolor dots, paint splatters, droplets, pigment flecks or colored marks around the subject. The area surrounding the subject must be completely empty ${surroundColorPhrase}. The splatter decoration is reserved exclusively for the watercolor style and must be entirely omitted for the chosen style.`;

  const edgeInstruction = isWatercolorStyle
    ? `4. CRITICAL EDGE TREATMENT — applies to the ENTIRE silhouette on ALL FOUR sides equally: the subject must NOT have a hard, clean cut-out silhouette against the backdrop. The full perimeter should softly dissolve and feather into loose watercolor washes, gentle pigment bleeds, wispy translucent edges, and a few stray paint droplets that flow organically into the surrounding ${surroundColorPhrase}. The fade must be visibly symmetrical on top, bottom, left and right. Keep the subject's key features and important details crisp and in focus. No sharp masking artifacts, no visible cut-out outline, no halo or fringe of off-color pixels around the subject.`
    : `4. CRITICAL EDGE TREATMENT — applies to the ENTIRE silhouette on ALL FOUR sides equally: the subject must NOT have a hard, clean cut-out silhouette against the backdrop. The full perimeter must softly feather and fade into the surrounding ${surroundColorPhrase} using ONLY techniques native to the chosen style (e.g. softened pencil strokes for sketch, dissolving line-work for line-art, loose brushstrokes for painting styles) — NEVER by adding watercolor washes, paint splatters or colored droplets. The fade must be visibly symmetrical on all four sides. Keep the subject's key features and important details crisp and in focus. No sharp masking artifacts, no visible cut-out outline, no halo or fringe of off-color pixels around the subject.`;

  // Step 5 — framing. Either "fill the frame" (legacy) OR "preserve framing".
  const framingInstruction = params.fillFrame
    ? isWatercolorStyle
      ? `5. FILL THE FRAME — the subject must be SCALED UP to fill as much of the output image as possible while keeping the soft watercolor feathered edge intact on all four sides. Aim for the subject (including its dissolving watercolor halo) to occupy roughly 90-95% of the output canvas, leaving only a thin (~2-5%) sliver of ${surroundColorPhrase} at the very outer edge. DO NOT leave large empty backdrop margins around the subject. The watercolor splatter should fade from full intensity at the subject down to nothing within that thin outer sliver, with no hard splatters touching or bleeding off any of the four edges — and NEVER forming a ring or oval around the subject.`
      : `5. FILL THE FRAME — the subject must be SCALED UP to fill as much of the output image as possible while keeping a soft style-native feathered edge on all four sides. Aim for the subject to occupy roughly 90-95% of the output canvas, leaving only a thin (~2-5%) sliver of ${surroundColorPhrase} at the very outer edge. DO NOT leave large empty backdrop margins around the subject. Nothing should touch or bleed off any of the four edges, and the soft fade from styled subject into the backdrop must look symmetrical on all four sides.`
    : `5. PRESERVE EXACT FRAMING — the subject must keep the SAME position, scale, rotation, perspective and crop as it has in the input photo. Do NOT zoom in, zoom out, re-center, re-crop, rotate, mirror or otherwise re-frame the subject. The only thing that changes from input to output is the background (replaced with the configured backdrop) and, where applicable, the surface treatment from the chosen art style. Empty backdrop margins around the subject are EXPECTED and CORRECT — do not try to fill them by enlarging the subject.`;

  function aspectLabel(ar: number): string {
    const candidates: Array<{ label: string; value: number }> = [
      { label: "1:1", value: 1 },
      { label: "4:5", value: 4 / 5 },
      { label: "3:4", value: 3 / 4 },
      { label: "2:3", value: 2 / 3 },
      { label: "9:16", value: 9 / 16 },
      { label: "5:4", value: 5 / 4 },
      { label: "4:3", value: 4 / 3 },
      { label: "3:2", value: 3 / 2 },
      { label: "16:9", value: 16 / 9 },
    ];
    let best = candidates[0];
    let bestDiff = Math.abs(ar - best.value);
    for (const c of candidates) {
      const d = Math.abs(ar - c.value);
      if (d < bestDiff) {
        best = c;
        bestDiff = d;
      }
    }
    return best.label;
  }

  const aspectInstruction =
    params.targetAspectRatio && params.targetAspectRatio > 0
      ? params.fillFrame
        ? `Return ONE single edited image with an output aspect ratio of approximately ${aspectLabel(params.targetAspectRatio)} (width:height ≈ ${params.targetAspectRatio.toFixed(3)}). The whole subject must be visible and SCALED UP to fill the output frame as much as possible. Never stretch or distort the subject. No collage, no side-by-side, no before/after comparison.`
        : `Return ONE single edited image with an output aspect ratio of approximately ${aspectLabel(params.targetAspectRatio)} (width:height ≈ ${params.targetAspectRatio.toFixed(3)}). Keep the subject's original position and scale from the input — do NOT enlarge it to fill the new aspect ratio; simply extend the backdrop as needed. No collage, no side-by-side.`
      : params.fillFrame
        ? `Return ONE single edited image with the same aspect ratio as the input. The subject must fill the frame as much as possible. No collage, no side-by-side, no before/after comparison.`
        : `Return ONE single edited image with the same aspect ratio as the input. Keep the subject's original position and scale. No collage, no side-by-side.`;

  // Style-neutral motif/isolation block from the template config. Inserted
  // BEFORE the customer's chosen style so style words always win at the end.
  // MUST NOT contain artistic style language — that's the customer's choice.
  const fluxMotifBlock = params.fluxStylePrompt?.trim() ?? "";

  const promptText = [
    `Edit the input photo:`,
    `1. Isolate the main subject in the photo and COMPLETELY REMOVE the original background.`,
    preserveColorsLine,
    adminPromptLine,
    fluxMotifBlock,
    backdropInstruction,
    ringInstruction,
    edgeInstruction,
    framingInstruction,
    `6. Keep the subject's identity, shape, surfaces, colors and proportions exactly as in the input photo unless an artistic style is specified below.`,
    styleBlock,
    aspectInstruction,
  ]
    .filter(Boolean)
    .join("\n");

  // simpleStyleMode: short Kontext-Pro instruction, then bg-remove. Skips
  // ALL the legacy prompt construction below.
  if (params.simpleStyleMode) {
    const instructionRaw = (params.styleInstruction?.trim() || params.stylePrompt?.trim()) ?? "";
    if (instructionRaw.length > 0) {
      console.log(
        `[runRemoveBackground] simpleStyleMode active — routing to kontext-simple ` +
          `styleLabel="${params.styleLabel}" instruction="${instructionRaw}"`,
      );
      return callKontextSimpleStyle({
        faceImageUrl: params.faceImageUrl,
        instruction: instructionRaw,
        designId: params.designId,
      });
    }
    console.warn(
      `[runRemoveBackground] simpleStyleMode=true but no styleInstruction/prompt — falling back to Nano-Banana`,
    );
  }

  const fluxEnabled = Deno.env.get("FLUX_REMOVEBG_ENABLED") === "true";
  const useFlux =
    params.subjectKind === "removeBackground" &&
    typeof params.fluxStylePrompt === "string" &&
    params.fluxStylePrompt.trim().length > 0 &&
    fluxEnabled;

  // Build a SEPARATE compact prompt for Flux Kontext Pro. Flux follows the
  // first concrete instruction it sees, so the 4300-char Nano-Banana prompt
  // (with "PRESERVE SUBJECT COLORS", "keep colors exactly", "FILL THE FRAME
  // 90-95%", etc.) drowns out the customer's style. Style words MUST come
  // last so they win. Backdrop is mid-grey #7f7f7f (validated against
  // 851-labs/background-remover); the bg-remover step strips it and returns
  // RGBA, so the customer-facing backdropColor still applies in
  // snapshot/preview.
  const styleLabelLower = (params.styleLabel ?? "").toLowerCase();
  const styleHaystackForBridge = `${styleLabelLower} ${(params.stylePrompt ?? "").toLowerCase()}`;
  const bridge = /water\s*colou?r|akvarell|aquarelle/.test(styleHaystackForBridge)
    ? "soft watercolor painting, wet-on-wet washes, pigment bleed, visible paper grain, not a photo"
    : /oil|olja|oljemålning|impasto/.test(styleHaystackForBridge)
      ? "oil painting, impasto, brush strokes, canvas texture, not a photo"
      : /sketch|skiss|pencil|graphite/.test(styleHaystackForBridge)
        ? "pencil drawing, graphite strokes, paper grain, cross hatching, not a photo"
        : /line|linje|ink|kontur/.test(styleHaystackForBridge)
          ? "black ink line drawing, minimal fill, white paper, not a photo"
          : /pop[\s-]?art|warhol/.test(styleHaystackForBridge)
            ? "flat comic poster, halftone, hard outlines, saturated color blocks, not a photo"
            : /vintage|retro|aged/.test(styleHaystackForBridge)
              ? "screen printed 1950s poster illustration, flat shapes, limited palette, grain, not a photo"
              : "artistic illustration, painterly surface, not a photo";

  const fluxBase =
    "The subject is the main object in the input photo. Preserve its structure, " +
    "proportions and overall composition so it stays recognizable as the same subject. " +
    "Keep the subject at the EXACT same orientation, facing direction, angle and " +
    "position as in the input photo. NEVER mirror, flip, rotate or re-angle it. " +
    "Do not output a mirror image. If the subject faces left in the input it must " +
    "face left in the output; if it faces right it must face right. " +
    "Completely isolate the subject on a perfectly flat mid-grey (#7f7f7f) studio backdrop. " +
    "ABSOLUTELY NO landscape, NO sky, NO trees, NO foliage, NO bushes, NO grass, NO ground, " +
    "NO shadow, NO surroundings, NO people, NO vehicles, NO text, NO watermark. " +
    "The area outside the subject silhouette must be a single solid flat #7f7f7f, nothing else.";

  const fluxStyleTail = params.stylePrompt?.trim()
    ? [
        bridge,
        "Render the subject in the following art style. Apply it fully to the subject while keeping its structure and identity recognizable. The style is a SURFACE TREATMENT only — it must not change the subject's orientation, facing direction, position or scale:",
        params.stylePrompt.trim(),
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  const fluxMotifLine = params.fluxStylePrompt?.trim() ?? "";
  const fluxPromptText = [fluxMotifLine ? `${fluxBase} ${fluxMotifLine}` : fluxBase, fluxStyleTail]
    .filter(Boolean)
    .join("\n\n");

  console.log("[runRemoveBackground] config", {
    designId: params.designId,
    backdropHex,
    fillFrame: params.fillFrame,
    preserveSubjectColors: params.preserveSubjectColors,
    isWatercolorStyle,
    styleLabel: params.styleLabel,
    targetAspectRatio: params.targetAspectRatio,
    promptLength: promptText.length,
    fluxPromptLength: fluxPromptText.length,
    fluxEnabled,
    hasFluxStylePrompt: !!params.fluxStylePrompt?.trim(),
    useFlux,
  });

  if (useFlux) {
    console.log("[runRemoveBackground] fluxPromptText\n" + fluxPromptText);
    return callFluxRemoveBg({
      faceImageUrl: params.faceImageUrl,
      promptText: fluxPromptText,
      designId: params.designId,
    });
  }

  console.log("[runRemoveBackground] promptText\n" + promptText);
  // Enda inputbilden är kundens foto, så "match_input_image" ger kundfotots
  // format — inte lagrets. Har klienten skickat lagrets mått låser vi formatet
  // dit i stället, så cover-renderingen slipper beskära resultatet.
  const rbAspect =
    params.targetAspectRatio && params.targetAspectRatio > 0
      ? nearestNanoAspect(params.targetAspectRatio)
      : null;
  console.log(`[runRemoveBackground] aspectRatio=${rbAspect ?? "match_input_image"}`);
  return callNanoBanana({
    promptText,
    imageUrls: [params.faceImageUrl],
    resolution: "4K",
    aspectRatio: rbAspect,
  });
}

// ---------- Route 3b: Flux Kontext Pro → 851-labs background-remover ----------
// Gated by env FLUX_REMOVEBG_ENABLED === "true" AND a non-empty
// defaults.fluxStylePrompt on the layer. Mirrors the validated diag6 pipeline.
// Returns the bg-remover's RGBA PNG bytes RAW — no Canvas, no flatten, no
// JPEG — so the caller's existing upload (~line 803-820) preserves alpha.
const FLUX_KONTEXT_MODEL = "black-forest-labs/flux-kontext-pro";
const BG_REMOVER_VERSION = "a029dff38972b5fda4ec5d75d7d1cd25aeff621d2cf4946a41055d7db66b80bc";

async function pollReplicate(
  predictionId: string,
  token: string,
  maxAttempts: number,
  shortMs: number,
  longMs: number,
): Promise<{ ok: true; output: string } | { ok: false; reason: string }> {
  for (let i = 1; i <= maxAttempts; i++) {
    await new Promise((r) => setTimeout(r, i < 5 ? shortMs : longMs));
    const r = await fetch(`https://api.replicate.com/v1/predictions/${predictionId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const j = await r.json();
    const status = j?.status;
    if (status === "succeeded") {
      const out = Array.isArray(j.output) ? j.output[0] : j.output;
      if (typeof out === "string" && out.length > 0) {
        return { ok: true, output: out };
      }
      return { ok: false, reason: "Empty output" };
    }
    if (status === "failed" || status === "canceled") {
      return { ok: false, reason: `${status}: ${j?.error ?? "(no error)"}` };
    }
  }
  return { ok: false, reason: "timeout" };
}

async function callFluxRemoveBg(params: {
  faceImageUrl: string;
  promptText: string;
  designId: string;
}): Promise<
  { ok: true; bytes: Uint8Array; contentType: string; outputUrl: string } | { ok: false; response: Response }
> {
  const REPLICATE_API_TOKEN = Deno.env.get("REPLICATE_API_TOKEN");
  if (!REPLICATE_API_TOKEN) {
    return {
      ok: false,
      response: fallbackResponse(
        "Tjänsten är tillfälligt otillgänglig. Försök igen senare.",
        "REPLICATE_API_TOKEN not configured (flux path)",
      ),
    };
  }

  console.log(`[flux-removebg] start designId=${params.designId}`);

  // Step 1: Flux Kontext Pro — restyle / isolate against flat backdrop.
  const fluxStart = await fetch(`https://api.replicate.com/v1/models/${FLUX_KONTEXT_MODEL}/predictions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REPLICATE_API_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      input: {
        input_image: params.faceImageUrl,
        prompt: params.promptText,
        output_format: "png",
        safety_tolerance: 2,
        prompt_upsampling: false,
        aspect_ratio: "match_input_image",
      },
    }),
  });
  const fluxJson = await fluxStart.json();
  if (!fluxStart.ok || !fluxJson?.id) {
    return {
      ok: false,
      response: fallbackResponse(
        "Vi kunde inte skapa bilden just nu. Försök igen om en stund.",
        `Flux start failed: ${fluxStart.status} ${JSON.stringify(fluxJson).slice(0, 300)}`,
      ),
    };
  }
  const fluxPoll = await pollReplicate(fluxJson.id, REPLICATE_API_TOKEN, 120, 3000, 6000);
  if (!fluxPoll.ok) {
    return {
      ok: false,
      response: fallbackResponse("Vi kunde inte skapa bilden den här gången. Försök igen.", `Flux ${fluxPoll.reason}`),
    };
  }
  const fluxUrl = fluxPoll.output;
  console.log(`[flux-removebg] flux done designId=${params.designId} url=${fluxUrl}`);

  // Step 2: 851-labs/background-remover — RGBA PNG cutout.
  const bgStart = await fetch(`https://api.replicate.com/v1/predictions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REPLICATE_API_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      version: BG_REMOVER_VERSION,
      input: {
        image: fluxUrl,
        format: "png",
        background_type: "rgba",
      },
    }),
  });
  const bgJson = await bgStart.json();
  if (!bgStart.ok || !bgJson?.id) {
    return {
      ok: false,
      response: fallbackResponse(
        "Vi kunde inte skapa bilden just nu. Försök igen om en stund.",
        `BG-remover start failed: ${bgStart.status} ${JSON.stringify(bgJson).slice(0, 300)}`,
      ),
    };
  }
  const bgPoll = await pollReplicate(bgJson.id, REPLICATE_API_TOKEN, 90, 2000, 4000);
  if (!bgPoll.ok) {
    return {
      ok: false,
      response: fallbackResponse(
        "Vi kunde inte skapa bilden den här gången. Försök igen.",
        `BG-remover ${bgPoll.reason}`,
      ),
    };
  }
  const cutoutUrl = bgPoll.output;

  // Fetch the RGBA bytes raw — no decode, no re-encode, alpha preserved.
  const cutoutResp = await fetch(cutoutUrl);
  if (!cutoutResp.ok) {
    return {
      ok: false,
      response: fallbackResponse(
        "Vi kunde inte hämta den genererade bilden. Försök igen.",
        `BG-remover fetch ${cutoutResp.status}`,
      ),
    };
  }
  const ab = await cutoutResp.arrayBuffer();
  const bytes = new Uint8Array(ab);
  const contentType = cutoutResp.headers.get("content-type") ?? "image/png";
  console.log(
    `[flux-removebg] done designId=${params.designId} bytes=${bytes.byteLength} ` +
      `contentType=${contentType} url=${cutoutUrl}`,
  );
  return { ok: true, bytes, contentType, outputUrl: cutoutUrl };
}

// ---------- Route 3d: simpleStyleMode — flux-kontext-pro with a tiny ----------
// Empirically, Kontext preserves geometry and applies style perfectly when
// the prompt is a SHORT instruction (e.g. "make this in oil styling"). Long
// prompts make Kontext interpret the text as "recreate against this" and the
// geometry drifts. So this branch sends ONLY `instruction` as the text input
// — no base prompt, no isolation rules, no negative — then runs the standard
// 851-labs background-remover on the Kontext output.
async function callKontextSimpleStyle(params: {
  faceImageUrl: string;
  instruction: string;
  designId: string;
}): Promise<
  { ok: true; bytes: Uint8Array; contentType: string; outputUrl: string } | { ok: false; response: Response }
> {
  const REPLICATE_API_TOKEN = Deno.env.get("REPLICATE_API_TOKEN");
  if (!REPLICATE_API_TOKEN) {
    return {
      ok: false,
      response: fallbackResponse(
        "Tjänsten är tillfälligt otillgänglig. Försök igen senare.",
        "REPLICATE_API_TOKEN not configured (kontext-simple)",
      ),
    };
  }

  console.log(`[kontext-simple] start designId=${params.designId} instruction="${params.instruction}"`);

  // Step 1: flux-kontext-pro with ONLY the short instruction.
  const fluxStart = await fetch(`https://api.replicate.com/v1/models/${FLUX_KONTEXT_MODEL}/predictions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REPLICATE_API_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      input: {
        input_image: params.faceImageUrl,
        prompt: params.instruction,
        output_format: "png",
        safety_tolerance: 2,
        prompt_upsampling: false,
        aspect_ratio: "match_input_image",
      },
    }),
  });
  const fluxJson = await fluxStart.json();
  if (!fluxStart.ok || !fluxJson?.id) {
    return {
      ok: false,
      response: fallbackResponse(
        "Vi kunde inte skapa bilden just nu. Försök igen om en stund.",
        `Kontext-simple start failed: ${fluxStart.status} ${JSON.stringify(fluxJson).slice(0, 300)}`,
      ),
    };
  }
  const fluxPoll = await pollReplicate(fluxJson.id, REPLICATE_API_TOKEN, 120, 3000, 6000);
  if (!fluxPoll.ok) {
    return {
      ok: false,
      response: fallbackResponse(
        "Vi kunde inte skapa bilden den här gången. Försök igen.",
        `Kontext-simple ${fluxPoll.reason}`,
      ),
    };
  }
  const styledUrl = fluxPoll.output;
  console.log(`[kontext-simple] flux done designId=${params.designId} url=${styledUrl}`);

  // Step 2: 851-labs/background-remover — RGBA PNG cutout from the styled image.
  const bgStart = await fetch(`https://api.replicate.com/v1/predictions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REPLICATE_API_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      version: BG_REMOVER_VERSION,
      input: {
        image: styledUrl,
        format: "png",
        background_type: "rgba",
      },
    }),
  });
  const bgJson = await bgStart.json();
  if (!bgStart.ok || !bgJson?.id) {
    return {
      ok: false,
      response: fallbackResponse(
        "Vi kunde inte skapa bilden just nu. Försök igen om en stund.",
        `Kontext-simple BG-remover start failed: ${bgStart.status} ${JSON.stringify(bgJson).slice(0, 300)}`,
      ),
    };
  }
  const bgPoll = await pollReplicate(bgJson.id, REPLICATE_API_TOKEN, 90, 2000, 4000);
  if (!bgPoll.ok) {
    return {
      ok: false,
      response: fallbackResponse(
        "Vi kunde inte skapa bilden den här gången. Försök igen.",
        `Kontext-simple BG-remover ${bgPoll.reason}`,
      ),
    };
  }
  const cutoutUrl = bgPoll.output;
  const cutoutResp = await fetch(cutoutUrl);
  if (!cutoutResp.ok) {
    return {
      ok: false,
      response: fallbackResponse(
        "Vi kunde inte hämta den genererade bilden. Försök igen.",
        `Kontext-simple BG-remover fetch ${cutoutResp.status}`,
      ),
    };
  }
  const ab = await cutoutResp.arrayBuffer();
  const bytes = new Uint8Array(ab);
  const contentType = cutoutResp.headers.get("content-type") ?? "image/png";
  console.log(
    `[kontext-simple] done designId=${params.designId} bytes=${bytes.byteLength} ` +
      `contentType=${contentType} url=${cutoutUrl}`,
  );
  return { ok: true, bytes, contentType, outputUrl: cutoutUrl };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  // Parse query params early — used for the Flux test-stub (Fas 0) and the
  // ?engine= test-override (Fas 1).
  const reqUrl = new URL(req.url);
  const engineParam = reqUrl.searchParams.get("engine");
  const stubParam = reqUrl.searchParams.get("stub");
  const stubUrlParam = reqUrl.searchParams.get("stubUrl");
  // Hybrid-passet är default PÅ för human — ?hybrid=off stänger av (debug).
  const hybridEnabled = reqUrl.searchParams.get("hybrid") !== "off";

  let genId: string | null = null;
  const genT0 = Date.now();
  try {
    const body = await req.json();
    const referenceImageUrl: string | undefined = body?.referenceImageUrl;
    const faceImageUrl: string | undefined = body?.faceImageUrl;
    const prompt: string = typeof body?.prompt === "string" ? body.prompt : "";
    const subjectKindRaw: string = typeof body?.subjectKind === "string" ? body.subjectKind : "human";
    // Accept the new vocabulary AND the old one — the client may be a stale
    // cached bundle still sending cat/dog/other. Map them to "pet".
    const normalizedKind: string =
      subjectKindRaw === "cat" || subjectKindRaw === "dog" || subjectKindRaw === "other" ? "pet" : subjectKindRaw;
    const subjectKind = (["human", "pet", "removeBackground"].includes(normalizedKind) ? normalizedKind : "human") as
      | "human"
      | "pet"
      | "removeBackground";
    const designId: string = typeof body?.designId === "string" ? body.designId : crypto.randomUUID();

    // -------- Fas 0 stub: skip all models, return a known transparent PNG --
    // Trigger: ?engine=flux&stub=1 with subjectKind=removeBackground.
    // Source: ?stubUrl=<https://...> OR env FACE_SWAP_DIAG_TRANSPARENT_PNG_URL.
    // Purpose: verify that the editor + print pipeline composites the per-layer
    // backdropColor under a truly-transparent AI result. Default flow untouched.
    if (engineParam === "flux" && stubParam === "1" && subjectKind === "removeBackground") {
      const stubUrl = stubUrlParam ?? Deno.env.get("FACE_SWAP_DIAG_TRANSPARENT_PNG_URL") ?? "";
      if (!stubUrl) {
        return fallbackResponse(
          "Stub-URL saknas.",
          "stub mode: no ?stubUrl= and FACE_SWAP_DIAG_TRANSPARENT_PNG_URL not set",
        );
      }
      console.log(`[face-swap] stub mode: designId=${designId} stubUrl=${stubUrl}`);
      try {
        const r = await fetch(stubUrl);
        if (!r.ok) {
          return fallbackResponse("Kunde inte hämta stub-bilden.", `stub fetch ${r.status}`);
        }
        const ab = await r.arrayBuffer();
        const bytes = new Uint8Array(ab);
        const contentType = r.headers.get("content-type") ?? "image/png";
        const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
        const ext = contentType.includes("png") ? "png" : "jpg";
        const path = `${designId}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("print-files")
          .upload(path, bytes, { contentType, upsert: true });
        if (upErr) {
          return fallbackResponse("Kunde inte spara stub-bilden.", `stub upload failed: ${upErr.message}`);
        }
        const { data: pub } = supabase.storage.from("print-files").getPublicUrl(path);
        const printFileUrl = pub.publicUrl;
        console.log(`[face-swap] stub done → printFileUrl=${printFileUrl}`);
        return jsonResponse({
          output: printFileUrl,
          previewUrl: printFileUrl,
          printFileUrl,
          replicateOutputUrl: stubUrl,
          usedFaceImageUrl: faceImageUrl ?? null,
          modelUsed: "stub-passthrough",
          route: "remove-bg-stub",
        });
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        return fallbackResponse("Stub-fel.", `stub mode error: ${msg}`);
      }
    }

    const removeBackgroundStylePrompt: string | null =
      typeof body?.removeBackgroundStylePrompt === "string" ? body.removeBackgroundStylePrompt : null;
    const removeBackgroundStyleLabel: string | null =
      typeof body?.removeBackgroundStyleLabel === "string" ? body.removeBackgroundStyleLabel : null;
    const removeBackgroundStyleId: string | null =
      typeof body?.removeBackgroundStyleId === "string" ? body.removeBackgroundStyleId : null;

    // Validation: faceImageUrl is always required. referenceImageUrl is
    // required only for human + pet routes.
    if (!faceImageUrl) {
      return jsonResponse({ error: "faceImageUrl required" }, 400);
    }
    if (subjectKind !== "removeBackground" && !referenceImageUrl) {
      return jsonResponse({ error: "referenceImageUrl required for this subjectKind" }, 400);
    }

    // Motortest för personporträtt (se _shared/portrait-engines.ts), bara för
    // admin. "current" = dagens kedja; övriga målar om i ett steg.
    const requestedEngine = subjectKind === "human" ? parsePortraitTestEngine(body?.humanEngine) : null;
    const testEngine = requestedEngine && (await isAdminRequest(req)) ? requestedEngine : null;
    // Produktion: Nano Banana Pro för kung, drottning och parporträtt (avgörs
    // av målningen). Adminens test-val går före.
    const productionEngine =
      !testEngine && subjectKind === "human" ? await productionEngineFor(referenceImageUrl) : null;
    const singlePassEngine: SinglePassEngine | null = testEngine
      ? testEngine !== "current"
        ? testEngine
        : null
      : productionEngine;

    // Fas 4: prenumerant-gate — EN gratis generering per enhet, därefter
    // e-postkrav. Kollas FÖRE modellanrop; 200-svar med code + userMessage
    // enligt funktionens fallback-konvention (gamla bundlar visar texten).
    // Adminens motortest räknas inte mot gaten.
    const gate = testEngine
      ? { allowed: true as const }
      : await checkGenerationGate(typeof body?.sessionKey === "string" ? body.sessionKey : null);
    if (!gate.allowed) {
      return jsonResponse({
        error: "subscriber-gate",
        code: gate.code,
        fallback: true,
        userMessage: gate.userMessage,
      });
    }

    const fluxEnabledHandler = Deno.env.get("FLUX_REMOVEBG_ENABLED") === "true";
    const hasFluxStyle = typeof body?.fluxStylePrompt === "string" && body.fluxStylePrompt.trim().length > 0;
    const simpleStyleMode: boolean = subjectKind === "removeBackground" && body?.simpleStyleMode === true;
    const sceneMode: boolean = subjectKind === "removeBackground" && body?.sceneMode === true;
    const vehicleKind: "car" | "mc" | null =
      body?.vehicleKind === "mc" ? "mc" : body?.vehicleKind === "car" ? "car" : null;
    const wholeImage: boolean = subjectKind === "removeBackground" && !sceneMode && body?.wholeImage === true;
    const styleInstruction: string | null =
      typeof body?.styleInstruction === "string" && body.styleInstruction.trim().length > 0
        ? body.styleInstruction.trim()
        : null;
    const willUseSimple =
      !sceneMode &&
      simpleStyleMode &&
      (!!styleInstruction ||
        (typeof body?.removeBackgroundStylePrompt === "string" && body.removeBackgroundStylePrompt.trim().length > 0));
    const willUseFlux =
      !sceneMode && !wholeImage && !willUseSimple && subjectKind === "removeBackground" && fluxEnabledHandler && hasFluxStyle;
    const route =
      subjectKind === "human"
        ? singlePassEngine
          ? `human-${singlePassEngine}`
          : hybridEnabled
          ? "human-cdingram+nb2"
          : "human-cdingram"
        : subjectKind === "pet"
          ? "pet-nano-banana"
          : sceneMode
            ? "vehicle-scene-nano-banana"
            : wholeImage
            ? "whole-image-nano-banana"
            : willUseSimple
            ? "remove-bg-simple"
            : willUseFlux
              ? "remove-bg-flux"
              : "remove-bg-nano-banana";
    const modelUsed =
      subjectKind === "human"
        ? singlePassEngine
          ? SINGLE_PASS_PROVIDER[singlePassEngine]
          : hybridEnabled
          ? `${FACE_SWAP_MODEL_NAME}+${NANO_BANANA_MODEL}`
          : FACE_SWAP_MODEL_NAME
        : !sceneMode && !wholeImage && (willUseSimple || willUseFlux)
          ? "black-forest-labs/flux-kontext-pro+851-labs/background-remover"
          : NANO_BANANA_MODEL;

    genId = await genLogStart({
      session_key: typeof body?.sessionKey === "string" ? body.sessionKey : null,
      design_id: designId,
      subject_kind: subjectKind,
      provider: modelUsed,
      style_id: removeBackgroundStyleId,
      style_label: removeBackgroundStyleLabel,
      input_image_url: faceImageUrl,
      reference_image_url: referenceImageUrl ?? null,
    });

    console.log(
      `[face-swap] start route=${route} model=${modelUsed} ` +
        `subjectKind=${subjectKind} designId=${designId} ` +
        `referenceImage=${referenceImageUrl ?? "(none)"} faceImage=${faceImageUrl} ` +
        `removeBgStyleId=${removeBackgroundStyleId ?? "(none)"} ` +
        `simpleStyleMode=${simpleStyleMode} styleInstruction="${styleInstruction ?? ""}" ` +
        `adminPrompt="${prompt.slice(0, 120)}"`,
    );

    const targetAspectRatio: number | null =
      typeof body?.targetAspectRatio === "number" && isFinite(body.targetAspectRatio) && body.targetAspectRatio > 0
        ? body.targetAspectRatio
        : null;

    const backdropColor: string | null =
      typeof body?.backdropColor === "string" && /^#([0-9a-fA-F]{6})$/.test(body.backdropColor)
        ? body.backdropColor.toUpperCase()
        : null;
    const fillFrame: boolean = typeof body?.fillFrame === "boolean" ? body.fillFrame : true;
    const preserveSubjectColors: boolean =
      typeof body?.preserveSubjectColors === "boolean" ? body.preserveSubjectColors : true;
    const fluxStylePrompt: string | null =
      typeof body?.fluxStylePrompt === "string" && body.fluxStylePrompt.trim().length > 0 ? body.fluxStylePrompt : null;

    // Ett steg (Nano Banana Pro m.fl.). Misslyckas produktionsmotorn körs
    // dagens kedja som reserv — kunden ska hellre få dagens bild än ett fel.
    let usedSinglePass = false;
    let fellBackFrom: SinglePassEngine | null = null;
    let singlePass: Awaited<ReturnType<typeof runHumanSinglePass>> | null = null;
    if (subjectKind === "human" && singlePassEngine) {
      singlePass = await runHumanSinglePass({
        engine: singlePassEngine,
        referenceImageUrl: referenceImageUrl!,
        faceImageUrl,
      });
      usedSinglePass = singlePass.ok;
      if (!singlePass.ok && productionEngine) {
        fellBackFrom = singlePassEngine;
        console.warn(`[face-swap] ${singlePassEngine} misslyckades designId=${designId} — reserv: dagens kedja`);
      }
    }

    let result =
      singlePass && (singlePass.ok || !fellBackFrom)
        ? singlePass
        : subjectKind === "human"
        ? await runReplicateFaceSwap({
            referenceImageUrl: referenceImageUrl!,
            faceImageUrl,
            designId,
          })
        : subjectKind === "pet"
          ? await runPetSwap({
              referenceImageUrl: referenceImageUrl!,
              faceImageUrl,
              adminPrompt: prompt,
            })
          : await runRemoveBackground({
              faceImageUrl,
              adminPrompt: prompt,
              stylePrompt: removeBackgroundStylePrompt,
              styleLabel: removeBackgroundStyleLabel,
              targetAspectRatio,
              backdropColor,
              fillFrame,
              preserveSubjectColors,
              designId,
              fluxStylePrompt,
              subjectKind: "removeBackground",
              simpleStyleMode: wholeImage || sceneMode ? false : simpleStyleMode,
              styleInstruction,
              wholeImage,
              sceneMode,
              vehicleKind,
            });

    if (!result.ok) {
      // Spara den faktiska orsaken (fallbackResponse lägger den i `error`) så
      // att editorns analys visar varför genereringen misslyckades, i stället
      // för en generisk text. Läses från en klon; svaret till kunden är oförändrat.
      let reason = "model fallback (se funktionsloggar)";
      try {
        const body = await result.response.clone().json();
        if (body && typeof body.error === "string" && body.error.trim()) {
          reason = `model fallback: ${body.error}`.slice(0, 500);
        }
      } catch {
        /* behåll den generiska texten */
      }
      await genLogEnd(genId, {
        status: "failed",
        duration_ms: Date.now() - genT0,
        error: reason,
      });
      return result.response;
    }

    // Hybrid identity pass för human: NB2 justerar frisyr/glasögon/smycken/
    // hudton mot kundens foto. Misslyckas passet behålls cdingram-resultatet
    // (graceful degradation) — genereringen felar aldrig på det här steget.
    if (subjectKind === "human" && hybridEnabled && !usedSinglePass) {
      // Lås passets bildformat till KONSTVERKETS (cdingram-resultatet = bild
      // #1). Med "match_input_image" och två inputbilder följde outputen
      // kundens telefonfoto i stället — 9:16 i stället för 4:5 — och lagrets
      // cover-rendering klippte bort ~40 % av höjden (order #1325).
      const baseDims = readImageSize(result.bytes);
      const baseAspect = baseDims && baseDims.h > 0 ? baseDims.w / baseDims.h : null;
      const passAspect = baseAspect ? nearestNanoAspect(baseAspect) : null;
      console.log(
        `[face-swap] hybrid pass designId=${designId} baseDims=${baseDims ? `${baseDims.w}x${baseDims.h}` : "(unknown)"} ` +
          `aspectRatio=${passAspect ?? "match_input_image"}`,
      );

      const pass = await callNanoBanana({
        promptText: HYBRID_IDENTITY_PROMPT,
        imageUrls: [result.outputUrl, faceImageUrl],
        resolution: "4K",
        aspectRatio: passAspect,
      });
      if (pass.ok) {
        // Skyddsnät: driver formatet ändå iväg (modellen kan ignorera flaggan)
        // är cdingram-resultatet det säkra valet — rätt komposition väger
        // tyngre än identitetsputsen.
        const passDims = readImageSize(pass.bytes);
        const passAspectActual = passDims && passDims.h > 0 ? passDims.w / passDims.h : null;
        const drift =
          baseAspect && passAspectActual ? Math.abs(passAspectActual - baseAspect) / baseAspect : 0;
        if (drift > 0.06) {
          console.warn(
            `[face-swap] hybrid NB2 pass ändrade bildformatet ${baseAspect?.toFixed(3)} → ` +
              `${passAspectActual?.toFixed(3)} (${(drift * 100).toFixed(0)} %) designId=${designId} — ` +
              `kasserar passet och använder cdingram-resultatet`,
          );
        } else {
          result = { ok: true, bytes: pass.bytes, contentType: pass.contentType, outputUrl: pass.outputUrl };
          console.log(`[face-swap] hybrid NB2 identity pass done designId=${designId}`);
        }
      } else {
        console.warn(`[face-swap] hybrid NB2 pass failed designId=${designId} — using cdingram result as-is`);
      }
    }

    // Sanity-check dimensions to catch collages / weirdly-shaped outputs.
    // When a targetAspectRatio was provided, allow any ratio reasonably close
    // to the target (the layer might legitimately be very tall or very wide).
    const dims = readImageSize(result.bytes);
    if (dims) {
      const ratio = dims.w / Math.max(1, dims.h);
      console.log(
        `[face-swap] outputDimensions=${dims.w}x${dims.h} aspectRatio=${ratio.toFixed(2)} ` +
          `targetAspectRatio=${targetAspectRatio?.toFixed(2) ?? "(none)"}`,
      );
      // Default safe band; widen to match the target when one is provided.
      let minRatio = 0.45;
      let maxRatio = 2.2;
      if (targetAspectRatio && targetAspectRatio > 0) {
        minRatio = Math.min(minRatio, targetAspectRatio * 0.5);
        maxRatio = Math.max(maxRatio, targetAspectRatio * 2.0);
      }
      if (ratio > maxRatio || ratio < minRatio) {
        await genLogEnd(genId, {
          status: "failed",
          duration_ms: Date.now() - genT0,
          error: `Suspicious output dimensions ${dims.w}x${dims.h}`,
        });
        return fallbackResponse(
          "AI-modellen returnerade en ogiltig bild. Prova att skapa igen, eller använd en tydligare bild.",
          `Suspicious output dimensions ${dims.w}x${dims.h} — likely a collage`,
        );
      }
    }

    // Upload to print-files so the customer gets a stable public URL.
    // 4K-outputs kan överskrida bucketens storleksgräns → JPEG-fallback.
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const fitted = fitForUpload(result.bytes, result.contentType);
    const ext = fitted.contentType.includes("png") ? "png" : "jpg";
    const path = `${designId}.${ext}`;

    const { error: upErr } = await supabase.storage
      .from("print-files")
      .upload(path, fitted.bytes, { contentType: fitted.contentType, upsert: true });
    if (upErr) {
      await genLogEnd(genId, {
        status: "failed",
        duration_ms: Date.now() - genT0,
        error: `Print upload failed: ${upErr.message}`,
      });
      return fallbackResponse(
        "Vi kunde inte spara den genererade bilden. Försök igen.",
        `Print upload failed: ${upErr.message}`,
      );
    }

    const { data: pub } = supabase.storage.from("print-files").getPublicUrl(path);
    const printFileUrl = pub.publicUrl;
    console.log(`[face-swap] done route=${route} → printFileUrl=${printFileUrl} ` + `aiOutputUrl=${result.outputUrl}`);

    const finalModel = fellBackFrom
      ? `${FACE_SWAP_MODEL_NAME}+${NANO_BANANA_MODEL} (reserv efter ${fellBackFrom})`
      : modelUsed;
    await genLogEnd(genId, {
      status: "succeeded",
      duration_ms: Date.now() - genT0,
      output_image_url: printFileUrl,
      ...(fellBackFrom ? { provider: finalModel } : {}),
    });

    return jsonResponse({
      output: printFileUrl,
      previewUrl: printFileUrl,
      printFileUrl,
      replicateOutputUrl: result.outputUrl,
      usedReferenceImageUrl: referenceImageUrl,
      usedFaceImageUrl: faceImageUrl,
      modelUsed: finalModel,
      route: fellBackFrom ? `human-cdingram+nb2 (reserv efter ${fellBackFrom})` : route,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("[face-swap] error:", msg);
    await genLogEnd(genId, {
      status: "failed",
      duration_ms: Date.now() - genT0,
      error: msg,
    });
    return fallbackResponse("Något gick fel. Försök igen om en stund.", msg);
  }
});

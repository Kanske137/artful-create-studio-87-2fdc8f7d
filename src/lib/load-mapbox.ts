// Kartbiblioteket väger lika mycket som hela resten av editorn, men bara
// kartmallarna behöver det. Därför laddas det först när en karta ska visas
// eller tryckas, så att alla andra mallar öppnas snabbare på mobilen.
import type mapboxgl from "mapbox-gl";
import { getMapboxToken } from "@/lib/mapbox";

export type MapboxLib = typeof mapboxgl;

/** Biblioteket med nyckeln satt. Kastar om nyckeln eller filen inte går att hämta. */
export async function loadMapbox(): Promise<MapboxLib> {
  const [token, lib] = await Promise.all([getMapboxToken(), import("mapbox-gl"), import("mapbox-gl/dist/mapbox-gl.css")]);
  if (!token) throw new Error("Mapbox token missing");
  lib.default.accessToken = token;
  return lib.default;
}

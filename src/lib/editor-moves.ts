// Editorns egna kartflyttar (vald plats, byte av stil), åtskilda från kundens.
//
// Kartbiblioteket räknar ut en flygtur med rutan som fanns när turen började. Ändras
// rutan under tiden – kunden byter stil, eller tangentbordet fälls ner på mobilen –
// landar platsen vid sidan av mitten. Då visar editorn ett annat område än trycket,
// som ritas från den valda platsen.
import type mapboxgl from "mapbox-gl";

export interface MapView {
  center: [number, number];
  zoom: number;
}

type MovableMap = Pick<mapboxgl.Map, "flyTo" | "jumpTo" | "stop">;

export class EditorMoves {
  private target: MapView | null = null;
  private jumping = false;

  flyTo(map: MovableMap, view: MapView) {
    // En pågående tur avslutas först, annars räknas den nya som kundens egen flytt.
    map.stop();
    this.target = view;
    map.flyTo({ ...view, duration: 800 });
  }

  /** Rutan har fått ny storlek: pågår en flygtur går kartan direkt till målet. */
  resized(map: MovableMap) {
    if (!this.target) return;
    this.jumping = true;
    try {
      map.jumpTo(this.target);
    } finally {
      this.jumping = false;
      this.target = null;
    }
  }

  /** Kartan har stannat. Sant om det var editorn som flyttade den, inte kunden. */
  ended(): boolean {
    if (this.jumping) return true;
    const own = this.target !== null;
    this.target = null;
    return own;
  }
}

import { describe, expect, it } from "vitest";
import { EditorMoves, type MapView } from "./editor-moves";

const STOCKHOLM: MapView = { center: [18.0686, 59.3293], zoom: 12 };
const NARA: MapView = { center: [18.0686, 59.3293], zoom: 12.4 };

/** Som Mapbox: turen siktar på mitten av rutan som fanns när den började. */
class FakeMap {
  /** Avstånd i px mellan platsen och rutans mitt när kartan har stannat. */
  off = [0, 0];
  view: MapView = STOCKHOLM;
  own: boolean[] = [];
  private flight: { view: MapView; aim: [number, number] } | null = null;
  constructor(private moves: EditorMoves, private size: [number, number]) {}

  flyTo(o: unknown) {
    this.stop();
    this.flight = { view: o as MapView, aim: [this.size[0] / 2, this.size[1] / 2] };
    return this as never;
  }
  jumpTo(o: unknown) {
    this.stop();
    this.view = o as MapView;
    this.off = [0, 0];
    this.own.push(this.moves.ended());
    return this as never;
  }
  stop() {
    if (this.flight) this.land();
    return this as never;
  }
  resize(size: [number, number]) {
    this.size = size;
    this.moves.resized(this as never);
  }
  /** Flygturen är framme. */
  land() {
    const f = this.flight!;
    this.flight = null;
    this.view = f.view;
    this.off = [f.aim[0] - this.size[0] / 2, f.aim[1] - this.size[1] / 2];
    this.own.push(this.moves.ended());
  }
  get flying() {
    return this.flight !== null;
  }
  drag() {
    this.stop();
    this.own.push(this.moves.ended());
  }
}

const setup = () => {
  const moves = new EditorMoves();
  const map = new FakeMap(moves, [517, 541]);
  return { moves, map };
};

describe("kartan efter byte av stil", () => {
  it("har platsen i mitten även när rutan ändras under flygturen", () => {
    const { moves, map } = setup();
    moves.flyTo(map as never, NARA);
    map.resize([615, 820]);
    expect(map.flying).toBe(false);
    expect(map.off).toEqual([0, 0]);
    expect(map.view.center).toEqual(NARA.center);
    expect(map.view.zoom).toBe(12.4);
    // Inget av stoppen är kundens: platsens namn och läge i butiken rörs inte.
    expect(map.own.every(Boolean)).toBe(true);
  });

  it("rör inte kartan när rutan ändras utan flygtur", () => {
    const { map } = setup();
    map.resize([615, 820]);
    expect(map.own).toEqual([]);
  });

  it("flyger klart när rutan är oförändrad, och räknar turen som editorns", () => {
    const { moves, map } = setup();
    moves.flyTo(map as never, NARA);
    expect(map.flying).toBe(true);
    map.land();
    expect(map.off).toEqual([0, 0]);
    expect(map.own).toEqual([true]);
  });

  it("räknar även den andra turen som editorns när kunden byter stil snabbt", () => {
    const { moves, map } = setup();
    moves.flyTo(map as never, NARA);
    moves.flyTo(map as never, STOCKHOLM);
    map.land();
    expect(map.own).toEqual([true, true]);
  });

  it("räknar en flytt efteråt som kundens", () => {
    const { moves, map } = setup();
    moves.flyTo(map as never, NARA);
    map.resize([615, 820]);
    map.own = [];
    map.drag();
    expect(map.own).toEqual([false]);
  });
});

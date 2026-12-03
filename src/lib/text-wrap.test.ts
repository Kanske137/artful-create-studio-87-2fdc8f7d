import { describe, expect, it } from "vitest";
import { wrapPieceLines } from "./text-wrap";

type P = { text: string; k: string };
// Varje tecken är 10 px brett — förutsägbart att räkna på.
const measure = (_p: P, s: string) => s.length * 10;
const texts = (lines: P[][]) => lines.map((l) => l.map((p) => p.text).join(""));

describe("wrapPieceLines", () => {
  it("lämnar rader som får plats orörda", () => {
    const lines = [[{ text: "Stockholm", k: "a" }]];
    const out = wrapPieceLines(lines, measure, 200);
    expect(out[0]).toBe(lines[0]);
    expect(texts(out)).toEqual(["Stockholm"]);
  });

  it("bryter vid mellanslag som editorn (Stockholm Marathon på två rader)", () => {
    const out = wrapPieceLines([[{ text: "Stockholm Marathon", k: "a" }]], measure, 120);
    expect(texts(out)).toEqual(["Stockholm", "Marathon"]);
  });

  it("packar så många ord som får plats per rad", () => {
    const out = wrapPieceLines([[{ text: "New York City Marathon", k: "a" }]], measure, 130);
    expect(texts(out)).toEqual(["New York City", "Marathon"]);
  });

  it("behåller hårda radbrytningar", () => {
    const out = wrapPieceLines([[{ text: "Rad ett", k: "a" }], [], [{ text: "Rad tre", k: "a" }]], measure, 500);
    expect(texts(out)).toEqual(["Rad ett", "", "Rad tre"]);
  });

  it("bryter inom ett ord bara när ordet ensamt inte får plats", () => {
    const out = wrapPieceLines([[{ text: "ab Halvmaratonloppet", k: "a" }]], measure, 80);
    expect(texts(out)).toEqual(["ab", "Halvmara", "tonloppe", "t"]);
  });

  it("behåller stilen per bit över radbrytningen", () => {
    const out = wrapPieceLines(
      [[{ text: "Göteborgs", k: "fet" }, { text: "varvet halvmaraton", k: "tunn" }]],
      measure,
      150,
    );
    expect(texts(out)).toEqual(["Göteborgsvarvet", "halvmaraton"]);
    expect(out[0].map((p) => p.k)).toEqual(["fet", "tunn"]);
    expect(out[1].map((p) => p.k)).toEqual(["tunn"]);
  });

  it("gör inget om bredden saknas", () => {
    const lines = [[{ text: "Hej på dig", k: "a" }]];
    expect(wrapPieceLines(lines, measure, 0)).toBe(lines);
  });
});

describe("tal hålls ihop med ordet efter (Aperol-receptet)", () => {
  it("glueNumbers byter bara mellanslaget efter ett fristående tal", async () => {
    const { glueNumbers } = await import("./text-typography");
    expect(glueNumbers("3 CL SODAVATTEN  ·  1 APELSINSKIVA  ·  IS")).toBe(
      "3 CL SODAVATTEN  ·  1 APELSINSKIVA  ·  IS",
    );
    expect(glueNumbers("ALICE 15.10.2024")).toBe("ALICE 15.10.2024");
    expect(glueNumbers("59.329°N 18.069°E")).toBe("59.329°N 18.069°E");
    expect(glueNumbers("Stockholm 2024")).toBe("Stockholm 2024");
  });

  it("siffran hamnar inte ensam sist på en rad i tryckfilen", async () => {
    const { displayText } = await import("./text-typography");
    const text = displayText({ uppercase: true }, "3 cl sodavatten · 1 apelsinskiva");
    expect(text.length).toBe("3 cl sodavatten · 1 apelsinskiva".length);
    const out = wrapPieceLines([[{ text, k: "a" }]], measure, 190);
    expect(texts(out).some((l) => l.endsWith(" 1"))).toBe(false);
    expect(texts(out).some((l) => l.startsWith("1 APELSINSKIVA"))).toBe(true);
  });
});

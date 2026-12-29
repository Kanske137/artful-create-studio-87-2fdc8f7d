import { describe, expect, it } from "vitest";
import { nameFromParam } from "./name-param";

describe("nameFromParam", () => {
  it("släpper igenom vanliga namn", () => {
    expect(nameFromParam("Alice")).toBe("Alice");
    expect(nameFromParam("Åsa Örn")).toBe("Åsa Örn");
    expect(nameFromParam("Anna-Karin")).toBe("Anna-Karin");
    expect(nameFromParam("O\u2019Brien")).toBe("O\u2019Brien");
  });

  it("sätter ihop tecken med separat accent", () => {
    expect(nameFromParam("A\u030asa")).toBe("Åsa");
  });

  it("tar bort siffror, tecken och extra mellanslag", () => {
    expect(nameFromParam("  Bo   Ek!  ")).toBe("Bo Ek");
    expect(nameFromParam("<b>Uno</b> 1")).toBe("bUnob");
    expect(nameFromParam("- Nina -")).toBe("Nina");
  });

  it("ger tom text när inget namn finns", () => {
    expect(nameFromParam("")).toBe("");
    expect(nameFromParam("123 !!")).toBe("");
  });

  it("kortar långa texter", () => {
    expect(nameFromParam("A".repeat(80))).toHaveLength(30);
  });
});

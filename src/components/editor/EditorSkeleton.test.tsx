// Startvyn finns på två ställen: i index.html (syns innan koden har laddats) och
// i React. De ska se likadana ut och ha samma text på alla språk.
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import i18n from "@/i18n";
import { EditorSkeleton } from "./EditorSkeleton";

const html = readFileSync("index.html", "utf8");

describe("startvyn", () => {
  it("är samma i index.html som i editorn", async () => {
    await i18n.changeLanguage("sv");
    const markup = renderToStaticMarkup(<EditorSkeleton />);
    expect(html).toContain(`<div id="root">${markup}</div>`);
  });

  it("har samma text på alla språk", async () => {
    for (const lang of ["en", "da", "fi", "de", "fr"]) {
      await i18n.changeLanguage(lang);
      expect(html).toContain(`${lang}: "${i18n.t("common.preparing")}"`);
    }
    await i18n.changeLanguage("sv");
  });

  it("laddar typsnitten före editorns kod, men efter startvyn", () => {
    const boot = html.indexOf('class="boot"');
    const fonts = html.indexOf("fonts.googleapis.com/css2");
    const main = html.indexOf("/src/main.tsx");
    expect(boot).toBeGreaterThan(0);
    expect(fonts).toBeGreaterThan(boot);
    expect(main).toBeGreaterThan(fonts);
  });
});

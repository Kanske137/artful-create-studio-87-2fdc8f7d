import { describe, expect, it } from "vitest";
import { detectBot } from "./bot-detect";

describe("detectBot", () => {
  it("känner igen Googles robotar", () => {
    expect(
      detectBot(
        "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.204 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      ),
    ).toBe("Googlebot");
    expect(
      detectBot(
        "Mozilla/5.0 (X11; Linux x86_64; Storebot-Google/1.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      ),
    ).toBe("Storebot-Google");
    expect(
      detectBot(
        "Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)",
      ),
    ).toBe("Google-InspectionTool");
    expect(detectBot("AdsBot-Google (+http://www.google.com/adsbot.html)")).toBe("AdsBot-Google");
  });

  it("känner igen andra robotar", () => {
    expect(detectBot("Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)")).toBe("Bingbot");
    expect(detectBot("Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)")).toBe("AhrefsBot");
    expect(detectBot("Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)")).toBe("OpenAI");
    expect(detectBot("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0.0.0 Safari/537.36")).toBe("HeadlessChrome");
    expect(detectBot("Mozilla/5.0 (compatible; MJ12bot/v1.4.8; http://mj12bot.com/)")).toBe("Okänd robot");
    expect(detectBot("Mozilla/5.0 (compatible; SomeCrawler/1.0)")).toBe("Okänd robot");
  });

  it("släpper igenom vanliga webbläsare", () => {
    expect(
      detectBot(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
      ),
    ).toBeNull();
    expect(
      detectBot(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      ),
    ).toBeNull();
    // Pinterest-appen (inte roboten) och mobilmärket Cubot är människor.
    expect(
      detectBot(
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 [Pinterest/Android]",
      ),
    ).toBeNull();
    expect(
      detectBot(
        "Mozilla/5.0 (Linux; Android 11; CUBOT_X30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
      ),
    ).toBeNull();
  });

  it("räknar automatiserade webbläsare som robotar", () => {
    expect(detectBot("Mozilla/5.0 (Windows NT 10.0) Chrome/131.0.0.0 Safari/537.36", true)).toBe(
      "Automatiserad webbläsare",
    );
  });
});

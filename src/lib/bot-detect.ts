// Känner igen robotar (sökmotorer, Shopping-kontroller, SEO- och AI-crawlers)
// som renderar produktsidan med JavaScript och därmed laddar editorn.
// Sedan slutet av november står de för den stora majoriteten av
// editor-sessionerna, så de märks (device = "bot") och kan döljas i admin.
//
// Ren funktion utan beroenden så att den kan testas. Namngivna robotar först
// (mer specifika före mindre specifika), sedan generiska mönster.

const NAMED: Array<[RegExp, string]> = [
  [/Storebot-Google/i, "Storebot-Google"],
  [/Google-InspectionTool/i, "Google-InspectionTool"],
  [/AdsBot-Google/i, "AdsBot-Google"],
  [/Mediapartners-Google/i, "Mediapartners-Google"],
  [/GoogleOther/i, "GoogleOther"],
  [/Google-Read-Aloud/i, "Google-Read-Aloud"],
  [/APIs-Google/i, "APIs-Google"],
  [/Googlebot/i, "Googlebot"],
  [/Chrome-Lighthouse/i, "Lighthouse"],
  [/bingbot/i, "Bingbot"],
  [/BingPreview/i, "BingPreview"],
  [/Applebot/i, "Applebot"],
  [/Yandex(?:Bot|RenderResourcesBot|Images)/i, "Yandex"],
  [/Baiduspider/i, "Baidu"],
  [/DuckDuckBot/i, "DuckDuckBot"],
  [/facebookexternalhit|facebookcatalog|meta-externalagent/i, "Meta"],
  [/Pinterestbot/i, "Pinterestbot"],
  [/AhrefsBot/i, "AhrefsBot"],
  [/SemrushBot/i, "SemrushBot"],
  [/PetalBot/i, "PetalBot"],
  [/GPTBot|OAI-SearchBot|ChatGPT-User/i, "OpenAI"],
  [/ClaudeBot|Claude-User|Claude-SearchBot/i, "Anthropic"],
  [/PerplexityBot|Perplexity-User/i, "Perplexity"],
  [/Bytespider/i, "Bytespider"],
  [/HeadlessChrome/i, "HeadlessChrome"],
];

// "Xbot/1.2", ordet "bot" fristående, crawler/spider. Inte t.ex. mobilmärket
// Cubot ("CUBOT_X30"), där "bot" sitter ihop med andra bokstäver.
const GENERIC = /[a-z0-9]bot\/|\bbot\b|crawler|spider/i;

/** Robotens namn, eller null för en vanlig webbläsare. */
export function detectBot(userAgent: string, webdriver = false): string | null {
  const ua = userAgent ?? "";
  for (const [re, name] of NAMED) if (re.test(ua)) return name;
  if (GENERIC.test(ua)) return "Okänd robot";
  if (webdriver) return "Automatiserad webbläsare";
  return null;
}

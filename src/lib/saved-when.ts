/** "i går", "för 3 dagar sedan" på kundens språk. */
export function savedWhen(savedAt: number, lang: string, now = Date.now()): string {
  const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(savedAt) - midnight(now)) / 86_400_000);
  return new Intl.RelativeTimeFormat(lang, { numeric: "auto" }).format(days, "day");
}

// Delar av editorn (kartor, 3D-vyn, admin) laddas först när de behövs. Har en ny
// version publicerats medan sidan stod öppen finns den gamla filen inte kvar.
// Då laddas sidan om, högst en gång per minut så att det aldrig blir en slinga.
const KEY = "arthena.reloaded_at";
const PAUSE_MS = 60_000;

export function reloadOnStaleChunk(reload: () => void = () => window.location.reload()): void {
  window.addEventListener("vite:preloadError", (e) => {
    try {
      const last = Number(sessionStorage.getItem(KEY) ?? 0);
      if (Date.now() - last < PAUSE_MS) return;
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch {
      return; // Utan lagring går det inte att skydda sig mot en slinga.
    }
    e.preventDefault();
    reload();
  });
}

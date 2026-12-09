// Configurações persistentes do jogador.
const KEY = 'ultimo-turno:settings:v1';

export const QUALITY = {
  baixo: { dpr: 0.75, shadows: false, lights: 4,  dust: 0,    aniso: 2 },
  medio: { dpr: 1.0,  shadows: true,  lights: 7,  dust: 220,  aniso: 8 },
  alto:  { dpr: 1.15, shadows: true,  lights: 10, dust: 420,  aniso: 16 }
};

export const settings = {
  quality: 'medio',
  fov: 78,
  sens: 1,
  volMaster: 0.8,
  volSfx: 0.9,
  invertY: false
};

export function loadSettings() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) Object.assign(settings, JSON.parse(raw));
  } catch (e) { /* armazenamento bloqueado: usa os padrões */ }
  return settings;
}

export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) { /* ignora */ }
}

export function quality() { return QUALITY[settings.quality] || QUALITY.medio; }
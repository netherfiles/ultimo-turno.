// Configurações persistentes do jogador.
const KEY = 'ultimo-turno:settings:v1';

// Cada perfil controla resolução de renderização, sombras, número de luzes
// reais e partículas. O perfil é aplicado na hora, sem recarregar a página.
export const QUALITY = {
  baixo: { renderScale: 0.7,  maxPixels: 900000,  shadows: false, shadowTouch: false, pointShadow: false, flashShadow: false, lights: 5,  dust: 0,   aniso: 2 },
  medio: { renderScale: 1.0,  maxPixels: 2200000, shadows: true,  shadowTouch: false, pointShadow: true,  flashShadow: false, lights: 9,  dust: 180, aniso: 8 },
  alto:  { renderScale: 1.25, maxPixels: 3600000, shadows: true,  shadowTouch: true,  pointShadow: true,  flashShadow: true,  lights: 12, dust: 360, aniso: 16 }
};

export const settings = {
  quality: 'medio',
  fov: 78,
  sens: 1,
  volMaster: 0.8,
  volSfx: 0.9,
  invertY: false
};

// Sombra em celular custa caro: no perfil médio ela só liga se o aparelho
// for forte ou se o jogador escolher "alto".
export function effectiveShadows(q, touch) {
  return !!q.shadows && (!touch || !!q.shadowTouch);
}

// Padrão conforme o aparelho: celular modesto começa em "baixo" para não
// engasgar; aparelho com 6 GB ou mais começa em "médio".
export function detectQuality(touch) {
  if (!touch) return 'medio';
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  return (cores <= 4 || mem <= 3) ? 'baixo' : 'medio';
}

function clamp(n, min, max, fallback) {
  n = Number(n);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        if (QUALITY[saved.quality]) settings.quality = saved.quality;
        settings.fov = clamp(saved.fov, 60, 110, settings.fov);
        settings.sens = clamp(saved.sens, 0.2, 3, settings.sens);
        settings.volMaster = clamp(saved.volMaster, 0, 1, settings.volMaster);
        settings.volSfx = clamp(saved.volSfx, 0, 1, settings.volSfx);
        settings.invertY = !!saved.invertY;
      }
    }
  } catch (e) { /* armazenamento bloqueado: usa os padrões */ }
  return settings;
}

export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) { /* ignora */ }
}

export function quality() {
  return QUALITY[settings.quality] || QUALITY.medio;
}

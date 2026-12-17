// Mantiene al día la app instalada.
// Si la versión nueva llega apenas se abre la app, recarga una vez; si la persona ya la está usando,
// no la interrumpe: verá los cambios la próxima vez que la abra.
const SAFE_RELOAD_MS = 8000;

export function setupAutoUpdate() {
  if (!('serviceWorker' in navigator)) return;
  const openedAt = Date.now();
  const hadPreviousVersion = Boolean(navigator.serviceWorker.controller);
  let touched = false;
  let reloaded = false;
  window.addEventListener('pointerdown', () => { touched = true; }, {once: true, capture: true});

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadPreviousVersion || reloaded || touched || Date.now() - openedAt > SAFE_RELOAD_MS) return;
    reloaded = true;
    window.location.reload();
  });

  // En el celular la app puede pasar días en segundo plano: al volver, busca si hay versión nueva
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => undefined);
    }
  });
}

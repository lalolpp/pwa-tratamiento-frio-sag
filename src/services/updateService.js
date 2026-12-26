function waitForControllerChange(timeoutMs = 12000) {
  return new Promise((resolve) => {
    if (!navigator.serviceWorker || !navigator.serviceWorker.controller) {
      resolve(false);
      return;
    }
    const timer = setTimeout(() => {
      navigator.serviceWorker.removeEventListener('controllerchange', onChange);
      resolve(false);
    }, timeoutMs);
    function onChange() {
      clearTimeout(timer);
      resolve(true);
    }
    navigator.serviceWorker.addEventListener('controllerchange', onChange);
  });
}

function waitForWorkerInstalled(worker) {
  if (!worker || worker.state === 'installed' || worker.state === 'activated' || worker.state === 'redundant') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const onState = () => {
      if (worker.state === 'installed' || worker.state === 'activated' || worker.state === 'redundant') {
        worker.removeEventListener('statechange', onState);
        resolve();
      }
    };
    worker.addEventListener('statechange', onState);
  });
}

export async function checkForUpdate() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { status: 'offline' };
  }

  const hasServiceWorker = 'serviceWorker' in navigator && location.hostname !== 'localhost';
  if (!hasServiceWorker) {
    return { status: 'reload' };
  }

  let reg = null;
  try {
    reg = await navigator.serviceWorker.getRegistration();
  } catch {
    reg = null;
  }
  if (!reg) return { status: 'reload' };

  let hasNew = !!(reg.waiting || reg.installing);
  if (!hasNew) {
    try {
      await reg.update();
    } catch {
      return { status: 'offline' };
    }
    hasNew = !!(reg.waiting || reg.installing);
  }
  if (!hasNew) return { status: 'current' };

  const worker = reg.waiting || reg.installing;
  const controllerChanged = waitForControllerChange();
  await waitForWorkerInstalled(worker);
  if (worker && worker.state === 'installed') {
    try {
      worker.postMessage({ type: 'SKIP_WAITING' });
    } catch {
      // El service worker nuevo se activa solo con skipWaiting en install.
    }
  }
  await controllerChanged;
  return { status: 'updated' };
}

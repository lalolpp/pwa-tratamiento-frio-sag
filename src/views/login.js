import { hasPin, setPin, verifyPin, unlock, resetPin } from '../auth/localAuth.js';

export function renderLogin(container) {
  const isSetup = !hasPin();

  container.innerHTML = `
    <div class="min-h-screen flex items-center justify-center p-4" style="background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 40%, #1e40af 70%, #2563eb 100%);">
      <div class="fixed inset-0 overflow-hidden pointer-events-none">
        <div class="absolute -top-40 -right-40 w-80 h-80 rounded-full opacity-20" style="background: radial-gradient(circle, #3b82f6, transparent);"></div>
        <div class="absolute -bottom-40 -left-40 w-80 h-80 rounded-full opacity-15" style="background: radial-gradient(circle, #60a5fa, transparent);"></div>
      </div>

      <div class="w-full max-w-md relative z-10 fade-in-up">
        <div class="text-center mb-8">
          <div class="inline-flex items-center justify-center w-56 p-3 rounded-2xl mb-6 scale-in bg-white" style="box-shadow: 0 8px 30px rgba(59,130,246,0.4);">
            <img src="/logo-gamalier.png" alt="GAMALIER Software & Automatización" class="w-full h-auto object-contain" />
          </div>
          <h1 class="text-3xl font-bold text-white">Evaluador de Tratamientos de Frío</h1>
        </div>

        <div class="glass-card-static" style="padding: 2rem;">
          <form id="pinForm" class="space-y-5">
            <div>
              <label class="label">${isSetup ? 'Crea tu PIN de acceso' : 'Ingresa tu PIN'}</label>
              <input type="password" id="pin" inputmode="numeric" pattern="[0-9]*" class="glass-input text-center text-2xl tracking-[0.5em] letter-spacing" placeholder="••••" maxlength="4" required />
            </div>
            <div id="pinConfirmWrap" class="${isSetup ? '' : 'hidden'}">
              <label class="label">Confirma el PIN</label>
              <input type="password" id="pinConfirm" inputmode="numeric" pattern="[0-9]*" class="glass-input text-center text-2xl tracking-[0.5em]" placeholder="••••" maxlength="4" />
            </div>
            <div id="error-message" class="hidden text-sm p-3 rounded-xl" style="background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.2); color: #f87171;"></div>
            <button type="submit" id="pinBtn" class="btn-primary w-full flex items-center justify-center gap-2">
              <span>${isSetup ? 'Guardar PIN' : 'Entrar'}</span>
            </button>
          </form>

          <div id="resetWrap" class="text-center mt-4">
            <button id="resetPinBtn" class="text-white/30 hover:text-white/60 text-xs transition-colors">¿Olvidaste tu PIN? Restablecer</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const form = document.getElementById('pinForm');
  const errorMsg = document.getElementById('error-message');

  function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.classList.remove('hidden');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errorMsg.classList.add('hidden');

    const pin = document.getElementById('pin').value;

    if (isSetup) {
      const confirm = document.getElementById('pinConfirm').value;
      if (pin.length < 4) return showError('El PIN debe tener 4 dígitos');
      if (pin !== confirm) return showError('Los PIN no coinciden');
      setPin(pin);
    } else {
      if (!verifyPin(pin)) return showError('PIN incorrecto');
    }

    unlock();
    window.location.hash = '#/';
  });

  document.getElementById('resetPinBtn')?.addEventListener('click', () => {
    if (confirm('¿Restablecer el PIN? La app abrirá sin pedir PIN y podrás crear uno nuevo.')) {
      resetPin();
      window.location.hash = '#/login';
    }
  });
}

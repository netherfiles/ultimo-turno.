// Controles de toque para celular e tablet: direcional, olhar, botões.
export function isTouchDevice() {
  return (('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0)
    && window.matchMedia('(hover: none)').matches;
}

export class TouchControls {
  constructor(opts) {
    this.enabled = false;
    this.move = { x: 0, y: 0 };
    this.sprint = false;
    this.onLook = opts.onLook || (() => {});
    this.onInteract = opts.onInteract || (() => {});
    this.onToggleFlash = opts.onToggleFlash || (() => {});
    this.onCrouch = opts.onCrouch || (() => {});
    this.onPause = opts.onPause || (() => {});
    this.onDrop = opts.onDrop || (() => {});
    this.onSprint = opts.onSprint || (() => {});
    this._stickId = null;
    this._lookId = null;
    this._lx = 0; this._ly = 0;
    this._down = new Map();   // pointerId -> botão pressionado
    this._flashState = null;
    this._crouchState = null;
    this._build();
  }

  _build() {
    const layer = document.createElement('div');
    layer.id = 'touch';
    layer.innerHTML = `
      <div id="tlook"></div>
      <div id="tstick"><div id="tknob"></div></div>
      <div id="tbtns">
        <div class="trow">
          <button class="tbtn" id="tbRun" aria-label="Correr">Correr</button>
          <button class="tbtn" id="tbCrouch" aria-label="Agachar">Agachar</button>
        </div>
        <div class="trow">
          <button class="tbtn" id="tbLight" aria-label="Lanterna">Lanterna</button>
          <button class="tbtn" id="tbUse" aria-label="Usar">Usar</button>
          <button class="tbtn" id="tbDrop" aria-label="Soltar">Soltar</button>
        </div>
        <button class="tbtn" id="tbPause" aria-label="Pausar">Pausa</button>
      </div>`;
    document.body.appendChild(layer);
    this.el = layer;
    this.stick = layer.querySelector('#tstick');
    this.knob = layer.querySelector('#tknob');
    this.runBtn = layer.querySelector('#tbRun');
    this.btnUse = layer.querySelector('#tbUse');
    this.btnLight = layer.querySelector('#tbLight');
    this.btnCrouch = layer.querySelector('#tbCrouch');

    // Nada de menu de contexto, seleção ou zoom por toque longo.
    layer.addEventListener('contextmenu', (e) => e.preventDefault());
    layer.addEventListener('gesturestart', (e) => e.preventDefault());

    // direcional
    const downStick = (e) => {
      if (!this.enabled || this._stickId !== null) return;
      this._stickId = e.pointerId;
      this._capture(this.stick, e.pointerId);
      this._stickAt(e);
      e.preventDefault();
    };
    const moveStick = (e) => {
      if (e.pointerId !== this._stickId) return;
      this._stickAt(e);
      e.preventDefault();
    };
    const upStick = (e) => {
      if (e.pointerId !== this._stickId) return;
      this._stickId = null;
      this.move.x = 0; this.move.y = 0;
      this.knob.style.transform = 'translate(0px,0px)';
    };
    this.stick.addEventListener('pointerdown', downStick);
    this.stick.addEventListener('pointermove', moveStick);
    this.stick.addEventListener('pointerup', upStick);
    this.stick.addEventListener('pointercancel', upStick);
    this.stick.addEventListener('lostpointercapture', upStick);

    // olhar (arrastar em qualquer ponto livre)
    const lookEl = layer.querySelector('#tlook');
    lookEl.addEventListener('pointerdown', (e) => {
      if (!this.enabled || this._lookId !== null) return;
      this._lookId = e.pointerId;
      this._lx = e.clientX; this._ly = e.clientY;
      // Captura o ponteiro: sem isso, arrastar o dedo sobre o direcional ou
      // um botão deixava o olhar travado até recarregar a página.
      this._capture(lookEl, e.pointerId);
      e.preventDefault();
    });
    lookEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this._lookId) return;
      const dx = e.clientX - this._lx;
      const dy = e.clientY - this._ly;
      this._lx = e.clientX; this._ly = e.clientY;
      if (dx || dy) this.onLook(dx, dy);
      e.preventDefault();
    }, { passive: false });
    const endLook = (e) => { if (e.pointerId === this._lookId) this._lookId = null; };
    lookEl.addEventListener('pointerup', endLook);
    lookEl.addEventListener('pointercancel', endLook);
    lookEl.addEventListener('lostpointercapture', endLook);

    // Rede de segurança: solturas fora da área de toque sempre chegam aqui.
    const releaseAll = (e) => {
      if (e.pointerId === this._lookId) this._lookId = null;
      if (e.pointerId === this._stickId) upStick(e);
      const b = this._down.get(e.pointerId);
      if (b) this._releaseButton(e.pointerId, b);
      if (e.pointerId === this._runId) this._setSprint(false);
    };
    window.addEventListener('pointerup', releaseAll, { passive: true });
    window.addEventListener('pointercancel', releaseAll, { passive: true });
    window.addEventListener('blur', () => this.reset());

    // botões
    const press = (sel, fn, toggle) => {
      const b = layer.querySelector(sel);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      b.addEventListener('pointerdown', (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        e.stopPropagation();
        this._down.set(e.pointerId, b);
        if (!toggle) b.classList.add('down');
        this._capture(b, e.pointerId);
        fn(b);
      });
      const release = (e) => {
        if (this._down.get(e.pointerId) !== b) return;
        this._releaseButton(e.pointerId, b);
      };
      b.addEventListener('pointerup', release);
      b.addEventListener('pointercancel', release);
      b.addEventListener('lostpointercapture', release);
      return b;
    };
    press('#tbUse', () => this.onInteract());
    press('#tbDrop', () => this.onDrop());
    press('#tbLight', () => this.onToggleFlash(), true);
    press('#tbCrouch', () => this.onCrouch(), true);
    press('#tbPause', () => this.onPause());

    // Correr fica pressionado enquanto o dedo estiver no botão.
    this._runId = null;
    const runOn = (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      e.stopPropagation();
      this._runId = e.pointerId;
      this.runBtn.classList.add('down');
      this.runBtn.classList.add('act');
      this._capture(this.runBtn, e.pointerId);
      this._setSprint(true);
    };
    const runOff = (e) => {
      if (this._runId !== e.pointerId) return;
      this._setSprint(false);
    };
    this.runBtn.addEventListener('pointerdown', runOn);
    this.runBtn.addEventListener('pointerup', runOff);
    this.runBtn.addEventListener('pointercancel', runOff);
    this.runBtn.addEventListener('lostpointercapture', runOff);
  }

  _capture(el, id) {
    try { el.setPointerCapture(id); } catch (err) { /* ponteiro sintético */ }
  }

  _releaseButton(id, b) {
    this._down.delete(id);
    b.classList.remove('down');
    if (b === this.runBtn) this._setSprint(false);
  }

  _setSprint(on) {
    on = !!on;
    this.runBtn.classList.toggle('act', on);
    if (on) this.runBtn.classList.add('down');
    else { this.runBtn.classList.remove('down'); this._runId = null; }
    if (this.sprint === on) return;
    this.sprint = on;
    this.onSprint(on);
  }

  _stickAt(e) {
    const r = this.stick.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const max = Math.max(1, r.width / 2 - 16);
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx * max / len; dy = dy * max / len; }
    this.knob.style.transform = `translate(${dx}px,${dy}px)`;
    this.move.x = dx / max;
    this.move.y = -dy / max;
  }

  // Zera todo o estado de entrada. Usado ao pausar, trocar de tela ou
  // girar o aparelho: evita andar/correr/olhar travado.
  reset() {
    this._lookId = null;
    this._stickId = null;
    this._runId = null;
    this.move.x = 0; this.move.y = 0;
    this.knob.style.transform = 'translate(0px,0px)';
    for (const [id, b] of this._down) b.classList.remove('down');
    this._down.clear();
    this._setSprint(false);
  }

  enable(on) {
    this.enabled = on !== false;
    this.el.classList.toggle('on', this.enabled);
    if (!this.enabled) this.reset();
  }

  flashState(on) {
    on = !!on;
    if (this._flashState === on) return;
    this._flashState = on;
    this.btnLight.classList.toggle('act', on);
    this.btnLight.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  crouchState(on) {
    on = !!on;
    if (this._crouchState === on) return;
    this._crouchState = on;
    this.btnCrouch.classList.toggle('act', on);
    this.btnCrouch.textContent = on ? 'Levantar' : 'Agachar';
    this.btnCrouch.setAttribute('aria-label', on ? 'Levantar' : 'Agachar');
    this.btnCrouch.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}

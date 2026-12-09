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
    this.onPause = opts.onPause || (() => {});\n    this.onDrop = opts.onDrop || (() => {});
    this.onSprint = opts.onSprint || (() => {});
    this._stickId = null;
    this._lookId = null;
    this._lx = 0; this._ly = 0;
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
          <button class="tbtn" id="tbRun">Correr</button>
          <button class="tbtn" id="tbCrouch">Agachar</button>
        </div>
        <div class="trow">
          <button class="tbtn" id="tbLight">Lanterna</button>
          <button class="tbtn" id="tbUse">Usar</button>\n          <button class="tbtn" id="tbDrop">Soltar</button>
        </div>
        <button class="tbtn" id="tbPause">Pausa</button>
      </div>`;
    document.body.appendChild(layer);
    this.el = layer;
    this.stick = layer.querySelector('#tstick');
    this.knob = layer.querySelector('#tknob');

    // direcional
    const downStick = (e) => {
      if (this._stickId !== null) return;
      this._stickId = e.pointerId;
      try { this.stick.setPointerCapture(e.pointerId); } catch (err) { /* ponteiro sintético */ }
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

    // olhar (arrastar em qualquer ponto livre)
    const lookEl = layer.querySelector('#tlook');
    lookEl.addEventListener('pointerdown', (e) => {
      if (this._lookId !== null) return;
      this._lookId = e.pointerId;
      this._lx = e.clientX; this._ly = e.clientY;
    });
    lookEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this._lookId) return;
      const dx = e.clientX - this._lx;
      const dy = e.clientY - this._ly;
      this._lx = e.clientX; this._ly = e.clientY;
      this.onLook(dx, dy);
    });
    const endLook = (e) => { if (e.pointerId === this._lookId) this._lookId = null; };
    lookEl.addEventListener('pointerup', endLook);
    lookEl.addEventListener('pointercancel', endLook);

    // botões
    const press = (id, fn) => {
      const b = layer.querySelector(id);
      b.style.touchAction = 'none';
      b.style.userSelect = 'none';
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        b.classList.add('act');
        fn();
      });
      const off = () => b.classList.remove('act');
      b.addEventListener('pointerup', off);
      b.addEventListener('pointercancel', off);
      b.addEventListener('pointerleave', off);
      return b;
    };
    this.btnUse = press('#tbUse', () => this.onInteract());\n    press('#tbDrop', () => this.onDrop());
    this.btnLight = press('#tbLight', () => this.onToggleFlash());
    this.btnCrouch = press('#tbCrouch', () => this.onCrouch());
    press('#tbPause', () => this.onPause());

    const runBtn = layer.querySelector('#tbRun');
    const runOn = (e) => {
      e.preventDefault();
      runBtn.classList.add('act');
      this.sprint = true;
      this.onSprint(true);
    };
    const runOff = () => {
      runBtn.classList.remove('act');
      this.sprint = false;
      this.onSprint(false);
    };
    runBtn.addEventListener('pointerdown', runOn);
    runBtn.addEventListener('pointerup', runOff);
    runBtn.addEventListener('pointercancel', runOff);
    runBtn.addEventListener('pointerleave', runOff);
  }

  _stickAt(e) {
    const r = this.stick.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const max = r.width / 2 - 16;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx * max / len; dy = dy * max / len; }
    this.knob.style.transform = `translate(${dx}px,${dy}px)`;
    this.move.x = dx / max;
    this.move.y = -dy / max;
  }

  enable(on) {
    this.enabled = on !== false;
    this.el.classList.toggle('on', this.enabled);
    if (!this.enabled) {
      this.move.x = 0; this.move.y = 0;
      this.sprint = false;
      this.onSprint(false);
    }
  }

  flashState(on) {
    this.btnLight.classList.toggle('act', !!on);
  }

  crouchState(on) {
    this.btnCrouch.classList.toggle('act', !!on);
    this.btnCrouch.textContent = on ? 'Levantar' : 'Agachar';
    this.btnCrouch.setAttribute('aria-label', on ? 'Levantar' : 'Agachar');
  }
}
// HUD: objetivo, relógio do turno, aviso de interação, stamina e documentos.
export class HUD {
  constructor() {
    this.el = {
      hud: document.getElementById('hud'),
      obj: document.getElementById('objt'),
      clock: document.getElementById('ck'),
      prompt: document.getElementById('prompt'),
      promptText: document.getElementById('pt'),
      promptKey: document.getElementById('pk'),
      bar: document.getElementById('bar'),
      barFill: document.getElementById('bari'),
      flash: document.getElementById('flash'),
      toast: document.getElementById('toast'),
      cross: document.getElementById('cross'),
      note: document.getElementById('note'),
      noteTitle: document.getElementById('ntitle'),
      noteSub: document.getElementById('nsub'),
      noteBody: document.getElementById('nbody'),
      danger: document.getElementById('danger'),
      alert: document.getElementById('alert')
    };
    this.minutes = 23 * 60 + 52; // 23:52
    this._acc = 0;
    this._toastT = 0;
    this._prompt = null;
    this._promptKey = null;
    this._flash = null;
    this._danger = -1;
    this.lastClock = '';
    this.onNoteClose = null;
    this.inventoryEl=document.getElementById('inventory');
    const noteClose = document.getElementById('nClose');
    if (noteClose) noteClose.addEventListener('click', () => { if (this.onNoteClose) this.onNoteClose(); });
  }

  show(v) { this.el.hud.classList.toggle('on', v); }

  setObjective(text) { this.el.obj.textContent = text; }
  setInventory(items) {
    if(!this.inventoryEl)return;
    this.inventoryEl.innerHTML='';
    for(let i=0;i<7;i++){
      const slot=document.createElement('div');slot.className='invslot'+(items[i]?' filled':'');
      slot.innerHTML='<b>'+(i+1)+'</b><span>'+(items[i]?items[i].brand+'<small>'+items[i].productName+'</small>':'Vazio')+'</span>';
      this.inventoryEl.appendChild(slot);
    }
    this.inventoryEl.setAttribute('aria-label','Inventário '+items.length+' de 7 itens');
  }

  setName(name) { this.playerName = name; }

  prompt(label, key) {
    const name = label || null;
    const k = key || 'E';
    const domOn = this.el.prompt.classList.contains('on');
    if (name === this._prompt && k === this._promptKey && domOn === !!name) return;
    this._prompt = name;
    this._promptKey = k;
    this.el.prompt.classList.toggle('on', !!name);
    this.el.cross.classList.toggle('hot', !!name);
    if (name) {
      this.el.promptText.textContent = name;
      this.el.promptKey.textContent = k;
    }
  }

  toast(text, seconds) {
    this.el.toast.textContent = text;
    this.el.toast.classList.add('on');
    this._toastT = seconds || 3;
  }

  setDanger(v) {
    const t = Math.max(0, Math.min(1, v));
    // Evita escrever no DOM a cada quadro quando o valor não mudou.
    const step = Math.round(t * 20) / 20;
    if (step === this._danger) return;
    this._danger = step;
    if (this.el.danger) this.el.danger.style.opacity = (step * 0.9).toFixed(2);
    if (this.el.alert) this.el.alert.classList.toggle('on', step > 0.64);
  }

  setAlert(text) {
    if (!this.el.alert) return;
    if (text) {
      this.el.alert.textContent = text;
      this.el.alert.classList.add('on');
    } else {
      this.el.alert.classList.remove('on');
    }
  }

  setFlash(on) {
    on = !!on;
    if (this._flash === on) return;
    this._flash = on;
    this.el.flash.textContent = on ? 'Lanterna ligada' : 'Lanterna desligada';
    this.el.flash.classList.toggle('off', !on);
  }

  update(dt, player) {
    // relógio: 1 minuto do jogo a cada 3,5 s
    this._acc += dt;
    while (this._acc > 3.5) { this._acc -= 3.5; this.minutes = (this.minutes + 1) % 1440; }
    const h = Math.floor(this.minutes / 60), m = this.minutes % 60;
    const clockText = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    if (clockText !== this.lastClock) {
      this.lastClock = clockText;
      this.el.clock.textContent = clockText;
    }

    const st = player.stamina;
    this.el.barFill.style.width = st + '%';
    this.el.bar.classList.toggle('on', st < 99.5);

    if (this._toastT > 0) {
      this._toastT -= dt;
      if (this._toastT <= 0) this.el.toast.classList.remove('on');
    }
  }

  openNote(title, sub, body) {
    this.el.noteTitle.textContent = title;
    this.el.noteSub.textContent = sub;
    this.el.noteBody.textContent = body;
    this.el.note.classList.add('on');
  }
  closeNote() { this.el.note.classList.remove('on'); }
  get noteOpen() { return this.el.note.classList.contains('on'); }

}

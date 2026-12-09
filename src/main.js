// Último Turno — ponto de entrada (Fase 1).
import * as THREE from 'three';
import { buildWorld } from './world.js';
import { Player } from './player.js';
import { Interaction } from './interact.js';
import { HUD } from './hud.js';
import { AudioEngine } from './audio.js';
import { settings, loadSettings, saveSettings, quality, detectQuality, effectiveShadows } from './settings.js';
import { TouchControls, isTouchDevice } from './touch.js';
import { Funcionario } from './monster.js';

loadSettings();

// No celular o padrão depende do aparelho. Aparelho modesto começa em
// "baixo" para o jogo abrir jogável; quem já salvou mantém a escolha.
const touchDevice = isTouchDevice();
if (!localStorage.getItem('ultimo-turno:settings:v1')) {
  settings.quality = detectQuality(touchDevice);
  if (touchDevice) settings.fov = 82;
}

// ------------------------------------------------------------ render
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({
  canvas,
  // MSAA pesa no celular: a resolução já é reduzida pelo perfil.
  antialias: !touchDevice,
  powerPreference: 'high-performance',
  stencil: false
});
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = effectiveShadows(quality(), touchDevice);
renderer.shadowMap.type = touchDevice ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04060a);
scene.fog = new THREE.FogExp2(0x05080c, 0.022);

const camera = new THREE.PerspectiveCamera(settings.fov, 1, 0.05, 160);
// A câmera precisa pertencer à cena para que seus objetos filhos (mãos e lanterna) sejam renderizados.
scene.add(camera);

const hemi = new THREE.HemisphereLight(0x2a3a4a, 0x090a08, 0.5);
scene.add(hemi);
const moon = new THREE.DirectionalLight(0x8fa8c8, 0.35);
moon.position.set(-18, 26, 22);
scene.add(moon);

const world = buildWorld(scene, { quality: quality(), touch: touchDevice });

// Central de CFTV: as oito câmeras são renderizadas somente quando a
// central está aberta, evitando custo extra durante a exploração normal.
let cctvView = false;
let cctvSelected = 0;
let cctvNightVision = false;
let cctvFrame = 0;
const cctvPanel = document.createElement('section');
cctvPanel.id = 'cctvPanel';
cctvPanel.innerHTML = `
  <div class="cctv-shell">
    <header><div><small>MERCADO CENTRAL · SEGURANÇA</small><h2>CENTRAL CFTV</h2></div>
      <button id="cctvClose" aria-label="Fechar">✕</button></header>
    <div class="cctv-status"><span>● ONLINE</span><span id="cctvCamName">CÂMERA 01</span><span id="cctvClock">AO VIVO</span></div>
    <nav id="cctvChoices"></nav>
    <footer><button id="cctvReopen">☷ OCULTAR CÂMERAS</button><button id="cctvNight">☾ VISÃO NOTURNA: DESLIGADA</button></footer>
  </div>`;
document.body.appendChild(cctvPanel);
const cctvChoices = cctvPanel.querySelector('#cctvChoices');
world.cctvFeeds.forEach((feed,i)=>{
  const b=document.createElement('button');
  b.className='cctv-choice'; b.textContent=feed.label;
  b.addEventListener('click',()=>selectCCTV(i));
  cctvChoices.appendChild(b);
});
const cctvStyle=document.createElement('style');
cctvStyle.textContent=`
#cctvPanel{position:fixed;inset:0;z-index:40;display:none;align-items:flex-start;justify-content:flex-start;padding:9px;background:transparent;pointer-events:none;font-family:Segoe UI,Arial,sans-serif}
#cctvPanel.on{display:flex}
.cctv-shell{width:min(340px,calc(100vw - 18px));max-height:calc(100dvh - 18px);overflow:auto;padding:9px 10px;border:1px solid rgba(93,190,194,.5);border-radius:10px;background:rgba(4,12,16,.88);box-shadow:0 5px 22px #0008;backdrop-filter:blur(8px);pointer-events:auto}
.cctv-shell header{display:flex;align-items:center;justify-content:space-between;gap:7px}
.cctv-shell header small{color:#69c9c6;font-size:8px;letter-spacing:.16em}
.cctv-shell h2{font-size:12px;letter-spacing:.07em;color:#e6f4f1;margin-top:3px}
.cctv-shell button{font:600 10px Segoe UI,Arial,sans-serif;color:#d8e8e6;background:#12242a;border:1px solid #31545a;border-radius:6px;padding:8px;cursor:pointer}
.cctv-head-actions{display:flex;gap:5px}
#cctvClose{font-size:15px;padding:4px 9px}
.cctv-status{display:flex;justify-content:space-between;gap:6px;margin:8px 0;color:#8ca6a7;font-size:8px;letter-spacing:.06em}
.cctv-status span:first-child{color:#6ce0a2}
#cctvChoices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
#cctvChoices[hidden]{display:none!important}
.cctv-choice{text-align:left;min-height:34px;font-size:9px!important}
.cctv-choice.active{background:#174b4d;border-color:#65d4c9;color:#fff;box-shadow:inset 3px 0 #65d4c9}
.cctv-shell footer{display:flex;align-items:center;justify-content:flex-start;gap:6px;margin-top:7px}
#cctvNight.active{background:#164d37;border-color:#5ad49a;color:#a8ffd0}
#cctvPanel.viewing .cctv-shell{width:min(280px,calc(100vw - 18px));padding:7px 8px;overflow:visible}
#cctvPanel.viewing .cctv-shell h2,
#cctvPanel.viewing .cctv-status span:first-child,
#cctvPanel.viewing #cctvClock{display:none}
#cctvPanel.viewing .cctv-status{margin:0;font-size:8px;justify-content:flex-start}
#cctvPanel.viewing #cctvChoices{display:none!important}
.cctv-shell footer{flex-wrap:wrap}
#cctvReopen{background:#174b4d!important;border-color:#65d4c9!important}
#cctvPanel.viewing #cctvReopen{font-size:9px;padding:6px 8px}
#cctvPanel.viewing #cctvClose{font-size:13px;padding:3px 7px}
#cctvPanel.viewing footer{margin-top:5px}
@media(max-width:430px){
 .cctv-shell{width:min(310px,calc(100vw - 18px))}
 #cctvPanel.viewing .cctv-shell{max-width:calc(100vw - 18px)}
 .cctv-shell button{padding:7px 8px}
}
`;
document.head.appendChild(cctvStyle);
const cctvName=cctvPanel.querySelector('#cctvCamName');
const cctvNightButton=cctvPanel.querySelector('#cctvNight');
const cctvReopenButton=cctvPanel.querySelector('#cctvReopen');
function selectCCTV(i){
  cctvSelected=(i+world.cctvFeeds.length)%world.cctvFeeds.length;
  cctvName.textContent=world.cctvFeeds[cctvSelected].label;
  [...cctvChoices.children].forEach((b,n)=>b.classList.toggle('active',n===cctvSelected));
  cctvPanel.classList.add('viewing');
  cctvChoices.hidden=true;
  cctvReopenButton.textContent='☷ ABRIR LISTA DE CÂMERAS';
}
function setCCTVNight(on){
  cctvNightVision=!!on;
  canvas.style.filter=cctvNightVision?'grayscale(1) sepia(1) hue-rotate(65deg) saturate(2.2) contrast(1.35) brightness(1.12)':'';
  cctvNightButton.classList.toggle('active',cctvNightVision);
  cctvNightButton.textContent='☾ VISÃO NOTURNA: '+(cctvNightVision?'LIGADA':'DESLIGADA');
}
function openCCTV(){
  cctvView=true; cctvPanel.classList.add('on'); cctvPanel.classList.remove('viewing');
  cctvChoices.hidden=false;
  cctvReopenButton.textContent='☷ OCULTAR LISTA DE CÂMERAS';
  cctvPanel.querySelector('#cctvClock').textContent='● TRANSMISSÃO AO VIVO';
  cctvName.textContent=world.cctvFeeds[cctvSelected].label;
  [...cctvChoices.children].forEach((b,n)=>b.classList.toggle('active',n===cctvSelected));
  if(document.pointerLockElement) { skipUnlockPause=true; document.exitPointerLock(); }
  if(touch.enabled) touch.enable(false);
  interaction.enabled=false; hud.prompt(null);
}
function closeCCTV(){
  cctvView=false; cctvPanel.classList.remove('on');
  setCCTVNight(false);
  if(touchDevice) touch.enable(true); else lockPointer();
  interaction.enabled=true;
}
cctvPanel.querySelector('#cctvClose').addEventListener('click',closeCCTV);
cctvReopenButton.addEventListener('click',()=>{
  const opening=cctvChoices.hidden;
  cctvChoices.hidden=!opening;
  cctvPanel.classList.toggle('viewing',!opening);
  cctvReopenButton.textContent=opening?'☷ OCULTAR LISTA DE CÂMERAS':'☷ ABRIR LISTA DE CÂMERAS';
});
cctvNightButton.addEventListener('click',()=>setCCTVNight(!cctvNightVision));
function updateCCTVFeeds(){
  if(!cctvView || mode!=='play') return;
  if(++cctvFrame%3!==0) return;
  renderer.render(scene,world.cctvFeeds[cctvSelected].camera);
}
const audio = new AudioEngine(settings);
const hud = new HUD();
const player = new Player(camera, world, settings, audio);
player.setQuality(quality(), touchDevice);
scene.add(player.flash);
scene.add(player.flashTarget);
camera.rotation.order = 'YXZ';

const monster = new Funcionario(scene, world, audio);
monster.onCatch = () => endGame();

const interaction = new Interaction(camera, world);
interaction.onHover = (label) => hud.prompt(label, touchDevice ? 'TOQUE' : 'E');
camera.position.set(player.pos.x, player.eye, player.pos.z);
camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');

// ------------------------------------------------------------ estado
let mode = 'menu';            // menu | play | paused | note
let started = false;
let noteOpen = false;
const clock = new THREE.Clock();

const TASKS = [
  { id: 'cracha', text: 'Pegue seu crachá no vestiário, no fundo da loja.' },
  { id: 'ponto', text: 'Bata o ponto na Administração.' },
  { id: 'caixa3', text: 'Abra o caixa 3 e confira o turno.' },
  { id: 'relatorio', text: 'Leia o relatório deixado no corredor 2.' }
];
const END_TEXT = 'Fase 1 concluída. O turno começou — mas a loja não quer que você saia.';
let step = 0;
const inventory=[];
hud.setInventory(inventory);
const done = Object.create(null);

// O objetivo mostra sempre a primeira tarefa ainda pendente, mesmo que
// o jogador resolva outra antes. Assim a ordem nunca fica confusa.
function refreshObjective() {
  const next = TASKS.findIndex(t => !done[t.id]);
  step = next === -1 ? TASKS.length : next;
  hud.setObjective(next === -1 ? END_TEXT : TASKS[next].text);
  return next;
}


function advance(id) {
  if (done[id]) return;
  done[id] = true;
  audio.ui('ok');
  if (refreshObjective() === -1) hud.toast('Fim da Fase 1. Obrigado por jogar o protótipo.', 5);
}

// ------------------------------------------------------------ fluxo
function lockPointer() {
  if (touchDevice || !canvas.requestPointerLock) return;
  try {
    const p = canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => {
      hud.toast('Sem captura do mouse. Arraste com o botão esquerdo para olhar.', 5);
    });
  } catch (e) {
    hud.toast('Sem captura do mouse. Arraste com o botão esquerdo para olhar.', 5);
  }
}

function enterFullscreen() {
  const el = document.documentElement;
  if (!el.requestFullscreen) return;
  el.requestFullscreen().then(() => {
    if (screen.orientation && screen.orientation.lock) {
      screen.orientation.lock('landscape').catch(() => {});
    }
  }).catch(() => {});
}

function startGame() {
  document.getElementById('menu').classList.add('hide');
  refreshObjective();
  hud.setFlash(player.flashOn);
  touch.crouchState(false);
  hud.show(true);
  mode = 'play';
  started = true;
  audio.init();
  audio.applyVolumes();
  if (touchDevice) {
    touch.enable(true);
    enterFullscreen();
    hud.toast('Direcional à esquerda para andar. Arraste a tela para olhar.', 6);
  } else {
    lockPointer();
    hud.toast('Mercado Central · 23:52 · Turno da madrugada', 4.5);
  }
}

function pause() {
  if (mode !== 'play') return;
  mode = 'paused';
  // Solta direcional, olhar e correr: nenhum toque fica preso no pause.
  touch.reset();
  if (document.pointerLockElement) { skipUnlockPause = true; document.exitPointerLock(); }
  document.getElementById('paused').classList.add('on');
}

function resume() {
  if (mode !== 'paused') return;
  document.getElementById('paused').classList.remove('on');
  mode = 'play';
  touch.reset();
  if (touchDevice) {
    touch.enable(true);
    if (audio.ctx && audio.ctx.resume) audio.ctx.resume();
  } else {
    lockPointer();
  }
}

document.getElementById('bPlay').addEventListener('click', startGame);
document.getElementById('bMulti').addEventListener('click', () => {
  hud.toast('Multiplayer chega na Fase 4. O servidor ainda não está publicado.', 4);
});
document.getElementById('bSet').addEventListener('click', () => {
  document.getElementById('settings').classList.add('on');
});
document.getElementById('pResume').addEventListener('click', resume);

document.getElementById('bCred').addEventListener('click', () => {
  document.getElementById('credit').classList.add('on');
});
document.getElementById('cClose').addEventListener('click', () => {
  document.getElementById('credit').classList.remove('on');
});
document.getElementById('sClose').addEventListener('click', () => {
  document.getElementById('settings').classList.remove('on');
  saveSettings();
});

let hadLock = false;
let skipUnlockPause = false;
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas;
  if (locked) hadLock = true;
  else if (skipUnlockPause) skipUnlockPause = false;
  else if (hadLock && mode === 'play' && !noteOpen && !cctvView) pause();
});

// olhar com o mouse: capturado pelo pointer lock ou arrastando
let dragging = false;
canvas.addEventListener('mousedown', () => {
  if (mode === 'play' && document.pointerLockElement !== canvas) dragging = true;
});
window.addEventListener('mouseup', () => { dragging = false; });

document.addEventListener('mousemove', (e) => {
  if (mode !== 'play') return;
  if (document.pointerLockElement !== canvas && !dragging) return;
  player.onMouse(e.movementX || 0, e.movementY || 0);
});

function doInteract() {
  if (cctvView) { closeCCTV(); return; }
  if (noteOpen) { closeNote(); return; }
  if (mode !== 'play') return;
  if (player.hidden) { leaveHide(); return; }
  const obj = interaction.hovered;
  const it = obj && obj.userData.interact;
  const product=interaction.hoveredProduct;
  const id = interaction.act();
  if (id) handleAction(id, it, product);
  else hud.toast('Nada ao alcance. Chegue mais perto.', 1.6);
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyE' && mode === 'play' && cctvView) {
    closeCCTV();
  } else if (e.code === 'KeyE' && mode === 'play' && !noteOpen) {
    doInteract();
  } else if (e.code === 'KeyE' && noteOpen) {
    closeNote();
  }
  if (e.code === 'KeyG' && mode==='play' && !noteOpen) { dropItem(); }
  if (e.code === 'KeyQ' && mode==='play' && world.hasCarriedCart()) { world.dropCarriedCart(player); hud.toast('Carrinho solto.',1.4); }
  if (e.code === 'Escape') {
    if (cctvView) { closeCCTV(); skipUnlockPause = true; }
    else if (noteOpen) closeNote();
    else if (mode === 'play') pause();
  }
});

// controles de toque do celular
const touch = new TouchControls({
  onLook: (dx, dy) => player.onMouse(dx * 1.7, dy * 1.7),
  onInteract: () => doInteract(),
  onToggleFlash: () => {
    player.toggleFlash();
    hud.setFlash(player.flashOn);
    touch.flashState(player.flashOn);
  },
  onCrouch: () => {
    // O mesmo botão sempre alterna Agachar/Levantar, sem herdar o teclado.
    player.setCrouch(!player.toggleCrouch);
    touch.crouchState(player.toggleCrouch);
  },
  onPause: () => pause(),
  onDrop: () => { if(world.hasCarriedCart()){world.dropCarriedCart(player);hud.toast('Carrinho solto.',1.4);} else dropItem(); },
  onSprint: (v) => { player.touchSprint = v; }
});
player.touchMove = touch.move;
if (touchDevice) {
  const th = document.getElementById('touchHint');
  if (th) th.style.display = 'block';
}

// ------------------------------------------------------------ ações
function handleAction(id, it, product) {
  if(id.startsWith('productBatch:') && product){
    if(inventory.length>=7){hud.toast('Inventário cheio: máximo de 7 produtos.',2.5);return;}
    if(product.hidden){hud.toast('Esse produto já foi guardado.',1.5);return;}
    world.setProductVisible(product,false);
    inventory.push(product);hud.setInventory(inventory);
    audio.ui('ok');hud.toast(product.brand+' · '+product.productName+' guardado ('+inventory.length+'/7).',2.2);return;
  }
  if (id === 'cctv:laptop') { openCCTV(); return; }
  if (id.startsWith('cart:')) {
    if(world.hasCarriedCart()){hud.toast('Solte o carrinho atual antes de pegar outro.',1.8);return;}
    const held=world.startCarryCart(Number(id.slice(5)));
    hud.toast(held?'Carrinho na mão. A alça fica presa à sua direita.':'Não foi possível segurar esse carrinho.',2.2);
    return;
  }
  if (id === 'hide') { enterHide(it); return; }
  if (id.startsWith('door:')) {
    const label = id.slice(5);
    const d = world.doors.find(x => x.label === label);
    if (d) {
      d.open = !d.open;
      d.panel.userData.doorOpen = d.open;
      d.autoclose = d.open ? 7 : 0;
      audio.door(d.open);
      hud.prompt(null);
    }
    return;
  }
  if (id === 'cracha') {
    const obj = world.interactables.find(o => o.userData.interact.id === 'cracha');
    if (obj) obj.visible = false;
    audio.paper();
    hud.toast('Crachá do Mercado Central — "Bem-vindo ao turno da madrugada."', 4);
    advance('cracha');
    if (!monster.active) {
      monster.activate();
      audio.growl(0.5);
      setTimeout(() => hud.toast('Alguma coisa arrastou os pés no fundo da loja.', 4.5), 2600);
    }
    return;
  }
  if (id === 'ponto') {
    audio.ui('ok');
    hud.toast('Ponto batido às 23:58.', 3);
    advance('ponto');
    return;
  }
  if (id === 'caixa3') {
    audio.ui('no');
    openNote('Caixa 3 — terminal',
      'Sistema comercial · Mercado Central',
      'TURNO 03 · OPERADOR NÃO IDENTIFICADO\n\n' +
      '23:41 — venda #4482 — 3 itens — R$ 27,90\n' +
      '23:44 — venda #4483 — 1 item — R$ 9,50\n' +
      '23:47 — venda #4484 — 2 itens — R$ 41,20\n' +
      '23:51 — venda #4485 — 1 item — R$ 0,00\n\n' +
      'O último registro não tem operador, nem forma de pagamento.\n' +
      'O comprador passou pelo caixa 3 às 23:51.');
    advance('caixa3');
    return;
  }
  if (id === 'relatorio') {
    audio.paper();
    openNote('Relatório de ocorrência',
      'Folha manuscrita · corredor 2',
      'TURNO 02 — 02:10\n\n' +
      '"A câmera 7 mostrou alguém parado no fim do corredor por onze minutos.\n' +
      'Fui até lá. O corredor estava vazio. A câmera continuou mostrando a pessoa.\n\n' +
      'Quando voltei para a sala, o relógio de ponto marcava 04:00.\n' +
      'Meu turno terminava às 06:00. Não vi mais ninguém.\n\n' +
      'Se você está lendo isto, não confie no corredor 2 depois da meia-noite."\n\n' +
      '— assinatura ilegível');
    advance('relatorio');
    return;
  }
  if (id === 'luz') {
    const off = !world._lightsOff;
    world._lightsOff = off;
    world.setLightsOff(off);
    audio.ui('no');
    hud.toast(off ? 'Você desligou metade das luminárias.' : 'Luzes religadas.', 2.5);
    return;
  }
}

function dropItem(){
  if(!inventory.length){hud.toast('Você não está carregando produtos.',1.8);return;}
  const item=inventory.pop();
  const dir=new THREE.Vector3(0,0,-1).applyEuler(camera.rotation);
  const p={x:player.pos.x+dir.x*.85,y:Math.max(.18,item.h*.5),z:player.pos.z+dir.z*.85};
  world.setProductVisible(item,true,p);hud.setInventory(inventory);
  audio.ui('no');hud.toast(item.productName+' colocado no chão.',1.8);
}

// ------------------------------------------------------------ esconderijo
export function enterHide(it) {
  const spot = (it && it.spot) ? it.spot : new THREE.Vector3(player.pos.x, 0, player.pos.z);
  const yaw = (it && it.yaw != null) ? it.yaw : player.yaw;
  player.hide(spot, yaw);
  touch.crouchState(false);
  hud.prompt('Sair do armário', touchDevice ? 'TOQUE' : 'E');
  hud.toast('Você fecha o armário e prende a respiração.', 3.4);
  audio.ui('ok');
}

function leaveHide() {
  player.unhide();
  touch.crouchState(false);
  hud.prompt(null);
  hud.toast('Você sai do armário.', 2);
  audio.ui('no');
}

// ------------------------------------------------------------ fim de jogo
function endGame() {
  if (mode === 'caught') return;
  mode = 'caught';
  noteOpen = false;
  hud.setDanger(1);
  hud.setAlert(null);
  hud.prompt(null);
  audio.sting();
  audio.setTension(0);
  touch.enable(false);
  if (document.pointerLockElement) document.exitPointerLock();
  document.getElementById('caught').classList.add('on');
}

function restart() {
  inventory.splice(0); hud.setInventory(inventory);
  document.getElementById('caught').classList.remove('on');
  player.reset();
  monster.reset();
  hud.setDanger(0);
  hud.setFlash(player.flashOn);
  touch.crouchState(false);
  mode = 'play';
  hud.toast('O turno recomeça. Ele também.', 4);
  if (touchDevice) touch.enable(true); else lockPointer();
}

document.getElementById('cRetry').addEventListener('click', restart);
document.getElementById('cMenu').addEventListener('click', () => {
  document.getElementById('caught').classList.remove('on');
  document.getElementById('menu').classList.remove('hide');
  hud.show(false);
  hud.setDanger(0);
  inventory.splice(0);hud.setInventory(inventory);
  player.reset();
  monster.deactivate();
  monster.reset();
  touch.enable(false);
  mode = 'menu';
  started = false;
  refreshObjective();
});

// A leitura não solta o mouse: o jogador fecha com E, Esc ou no botão.
function openNote(title, sub, body) {
  mode = 'note';
  noteOpen = true;
  touch.reset();
  hud.openNote(title, sub, body);
}

hud.onNoteClose = () => closeNote();

function closeNote() {
  if (!noteOpen) return;
  noteOpen = false;
  hud.closeNote();
  mode = 'play';
}

// ------------------------------------------------------------ configurações
function bindRange(id, key, fmt, after) {
  const el = document.getElementById(id);
  const out = document.getElementById(id + 'V');
  el.value = settings[key];
  if (out) out.textContent = fmt(settings[key]);
  el.addEventListener('input', () => {
    settings[key] = parseFloat(el.value);
    if (out) out.textContent = fmt(settings[key]);
    if (after) after();
    saveSettings();
  });
}
bindRange('sFov', 'fov', v => Math.round(v), () => {
  camera.fov = settings.fov;
  camera.updateProjectionMatrix();
});
bindRange('sSens', 'sens', v => v.toFixed(2));
bindRange('sVol', 'volMaster', v => Math.round(v * 100) + '%', () => audio.applyVolumes());
bindRange('sSfx', 'volSfx', v => Math.round(v * 100) + '%', () => audio.applyVolumes());

const qSel = document.getElementById('sQ');
qSel.value = settings.quality;

// Aplica o perfil na hora: resolução, sombras, luzes e partículas.
function applyQuality(q) {
  const shadows = effectiveShadows(q, touchDevice);
  const changedShadows = renderer.shadowMap.enabled !== shadows;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.needsUpdate = true;
  if (changedShadows) {
    scene.traverse(o => {
      if (!o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) m.needsUpdate = true;
    });
  }
  world.applyQuality(q);
  player.setQuality(q, touchDevice);
  resize();
}

qSel.addEventListener('change', () => {
  settings.quality = qSel.value;
  saveSettings();
  applyQuality(quality());
  userFacingNote('Qualidade aplicada: ' + qSel.options[qSel.selectedIndex].text + '.');
});
const invEl = document.getElementById('sInv');
invEl.checked = settings.invertY;
invEl.addEventListener('change', () => { settings.invertY = invEl.checked; saveSettings(); });

function userFacingNote(text) { hud.toast(text, 4); }

// ------------------------------------------------------------ resize
function resize() {
  const w = Math.max(1, window.innerWidth || 1);
  const h = Math.max(1, window.innerHeight || 1);
  const q = quality();
  // Escala relativa ao tamanho CSS, com limite de pixels. O tamanho fixo em
  // 720 linhas deixava o celular deitado renderizando 1600x720 sem precisar.
  const budgetScale = Math.sqrt(q.maxPixels / (w * h));
  const scale = Math.max(0.5, Math.min(q.renderScale, budgetScale));
  renderer.setPixelRatio(1);
  renderer.setSize(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)), false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => {
  // Giro de tela: estado do jogo continua, mas nenhum toque fica preso.
  touch.reset();
  resize();
});
resize();

// Aba em segundo plano: pausa o turno e silencia o áudio.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (mode === 'play') pause();
    touch.reset();
    if (audio.ctx && audio.ctx.suspend) audio.ctx.suspend();
  } else if (audio.ctx && audio.ctx.resume && mode === 'play') {
    audio.ctx.resume();
  }
});

// GameSir X5 Lite / controles USB-C Android: mapeamento padrão Android Gamepad.
const gamepadPrev={};
let gamepadLookReady=false;
function updateGamepad(dt){
  const pads=navigator.getGamepads?navigator.getGamepads():[];
  const pad=Array.from(pads).find(p=>p&&p.connected);
  player.gamepadMove={x:0,y:0};
  player.gamepadSprint=false;
  if(!pad)return;
  const dead=(v)=>Math.abs(v)<.16?0:(Math.sign(v)*(Math.abs(v)-.16)/.84);
  const ax=pad.axes||[];
  player.gamepadMove.x=dead(ax[0]||0);
  player.gamepadMove.y=-dead(ax[1]||0);
  const rx=dead(ax[2]||0), ry=dead(ax[3]||0);
  if(rx||ry) player.onMouse(rx*dt*600,ry*dt*600);
  const pressed=(i)=>!!(pad.buttons[i]&&pad.buttons[i].pressed);
  const edge=(i)=>{const now=pressed(i),was=!!gamepadPrev[i];gamepadPrev[i]=now;return now&&!was;};
  player.gamepadSprint=pressed(4)||pressed(5);
  if(edge(0)) doInteract();             // A / Cross: interagir
  if(edge(1)){player.setCrouch(!player.toggleCrouch);touch.crouchState(player.toggleCrouch);}
  if(edge(2)){player.toggleFlash();hud.setFlash(player.flashOn);}
  if(edge(3)) dropItem();
  if(edge(9)){if(mode==='play')pause();}
  if(edge(8)&&world.hasCarriedCart()){world.dropCarriedCart(player);hud.toast('Carrinho solto.',1.4);}
}
window.addEventListener('gamepadconnected',e=>hud.toast('Controle conectado: '+(e.gamepad.id||'GameSir X5 Lite'),2.4));
window.addEventListener('gamepaddisconnected',()=>{player.gamepadMove={x:0,y:0};player.gamepadSprint=false;});

// ------------------------------------------------------------ loop
const uiLight = new THREE.PointLight(0x223344, 6, 12, 2);
uiLight.position.set(0, 3.4, 14);
scene.add(uiLight);

let frames = 0;
let hbTimer = 0;
let interactTimer = 0;
const INTERACT_STEP = touchDevice ? 0.08 : 0.033;
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (mode === 'play') {
    if (!cctvView) {
      updateGamepad(dt);
      player.update(dt);
      world.updateCarriedCart(player, dt);
      // O raio de interação não precisa de 60 Hz; no celular 12 Hz basta
      // para o aviso aparecer e poupa CPU a cada quadro.
      interactTimer -= dt;
      if (interactTimer <= 0) {
        interaction.update();
        interactTimer = INTERACT_STEP;
      }
    } else {
      hud.prompt(null);
    }
    world.update(dt, camera.position);
    updateCCTVFeeds();
    hud.update(dt, player);
    hud.setFlash(player.flashOn);
    if (touch.enabled) touch.flashState(player.flashOn);
    if (monster.active) {
      monster.update(dt, player);
      hud.setDanger(monster.tension);
      audio.setTension(monster.tension);
      hbTimer -= dt;
      if (monster.tension > 0.22 && hbTimer <= 0) {
        audio.heartbeat(monster.tension);
        hbTimer = 1.45 - monster.tension * 0.8;
      }
    }
  } else if (started) {
    world.update(dt * 0.3, camera.position);
  }

  renderer.render(scene, cctvView ? world.cctvFeeds[cctvSelected].camera : camera);
  frames++;
  if (frames === 5) window.__UT_READY__ = true;
}
interaction.enabled = true;
tick();

// Depuração controlada (usada nos testes do projeto).
window.__UT = { inventory, dropItem,
  player, world, hud, camera, scene, renderer, interaction, monster,
  touch, get touchDevice() { return touchDevice; },
  get mode() { return mode; }, get step() { return step; },
  hover() { interaction.update(); return interaction.hovered && interaction.hovered.userData.interact.id; }
};

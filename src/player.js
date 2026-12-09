// Jogador em primeira pessoa: andar, correr, agachar, colisão e lanterna.
import * as THREE from 'three';

const EYE_STAND = 1.68;
const EYE_CROUCH = 1.12;
const RADIUS = 0.34;

export class Player {
  constructor(camera, world, settings, audio) {
    this.camera = camera;
    this.world = world;
    this.settings = settings;
    this.audio = audio;

    this.pos = world.spawn.clone();
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = -0.04;
    this.onGround = true;
    this.height = EYE_STAND;
    this.eye = EYE_STAND;
    this.bob = 0;
    this.distance = 0;

    this.stamina = 100;
    this.sprinting = false;
    this.crouching = false;
    this.crouchHeld = false;
    this.moving = false;

    this.keys = Object.create(null);
    this.toggleCrouch = false;
    this.touchMove = { x: 0, y: 0 };
    this.touchSprint = false;

    this.hidden = false;
    this.hideSpot = new THREE.Vector3();
    this.hideYaw = Math.PI;

    this.flash = new THREE.SpotLight(0xfff0d8, 0, 30, Math.PI / 6.5, 0.7, 1.6);
    this.flash.castShadow = settings.quality === 'alto';
    this.flash.shadow.mapSize.set(1024, 1024);
    this.flash.shadow.bias = -0.0006;
    this.flashTarget = new THREE.Object3D();
    this.flashOn = false;
    this.flash.intensity = 0;
    // Mãos em primeira pessoa: geometria orgânica suave com textura de pele.
    this.handRig = new THREE.Group();
    this.camera.add(this.handRig);
    const skinCanvas=document.createElement('canvas'); skinCanvas.width=128; skinCanvas.height=128;
    const skinCtx=skinCanvas.getContext('2d');
    skinCtx.fillStyle='#bd896d'; skinCtx.fillRect(0,0,128,128);
    for(let i=0;i<900;i++){const x=Math.random()*128,y=Math.random()*128,a=.025+Math.random()*.09;skinCtx.fillStyle=Math.random()>.5?'rgba(255,220,190,'+a+')':'rgba(65,32,25,'+a+')';skinCtx.fillRect(x,y,1.2,1.2);}
    const skinTexture=new THREE.CanvasTexture(skinCanvas); skinTexture.colorSpace=THREE.SRGBColorSpace;
    const skin=new THREE.MeshStandardMaterial({map:skinTexture,color:0xffffff,roughness:.68});
    const nail=new THREE.MeshStandardMaterial({color:0xd5b5a4,roughness:.42});
    const makeHand=(side)=>{
      const group=new THREE.Group(); group.position.set(side*.37,-.34,-.68);
      group.rotation.z=side*.10; this.handRig.add(group);
      const ellipsoid=(parent,pos,scale,mat)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,18),mat);m.position.set(...pos);m.scale.set(...scale);m.castShadow=false;parent.add(m);return m;};
      // Punho e palma com transição arredondada para os dedos.
      const forearm=new THREE.Mesh(new THREE.CapsuleGeometry(.064,.23,5,12),skin);
      forearm.position.set(0,-.17,.11); forearm.rotation.x=-.18; group.add(forearm);
      ellipsoid(group,[0,-.005,-.035],[.105,.135,.052],skin);
      // Quatro dedos com falanges articuladas e unhas discretas.
      const lengths=[.105,.125,.12,.098], offsets=[-.069,-.023,.025,.069];
      for(let i=0;i<4;i++){
        const x=offsets[i], len=lengths[i];
        ellipsoid(group,[x,-.105,-.055],[.022,.052,.025],skin);
        ellipsoid(group,[x,-.165,-.062],[.019,.035,.022],skin);
        ellipsoid(group,[x,-.197,-.065],[.016,.018,.009],nail);
      }
      // Polegar em ângulo, com volume e articulação próprios.
      const thumb=ellipsoid(group,[side*.105,-.045,-.025],[.031,.073,.032],skin);
      thumb.rotation.z=side*.62;
      ellipsoid(group,[side*.135,-.105,-.05],[.025,.045,.025],skin).rotation.z=side*.55;
      const flashlight=new THREE.Group();
      const body=new THREE.Mesh(new THREE.CylinderGeometry(.027,.034,.24,20),new THREE.MeshStandardMaterial({color:0x20282d,roughness:.3,metalness:.78}));
      body.rotation.x=Math.PI/2; flashlight.add(body);
      const bezel=new THREE.Mesh(new THREE.CylinderGeometry(.047,.04,.045,24),new THREE.MeshStandardMaterial({color:0x8e999d,roughness:.24,metalness:.85}));
      bezel.rotation.x=Math.PI/2; bezel.position.z=-.13; flashlight.add(bezel);
      const lens=new THREE.Mesh(new THREE.CircleGeometry(.033,24),new THREE.MeshBasicMaterial({color:0xd9f0ff}));
      lens.position.z=-.155; flashlight.add(lens);
      flashlight.position.set(side*.01,-.06,-.17); flashlight.rotation.x=.12; group.add(flashlight);
      return {group,flashlight};
    };
    this.leftHand=makeHand(-1);
    this.rightHand=makeHand(1);
    this.handRig.renderOrder=3;


    this._onKeyDown = (e) => {
      this.keys[e.code] = true;
      if (e.code === 'KeyF') this.toggleFlash();
      if (e.code === 'KeyC') this.setCrouch(!this.toggleCrouch);
      if (e.code === 'ControlLeft') this.crouchHeld = true;
    };
    this._onKeyUp = (e) => {
      this.keys[e.code] = false;
      if (e.code === 'ControlLeft') this.crouchHeld = false;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  setCrouch(on) {
    this.toggleCrouch = !!on;
    this.crouchHeld = false;
    this.keys.ControlLeft = false;
    this.crouching = !!on;
    // Apply the eye height immediately so a touch toggle can never leave
    // the camera visually stuck halfway between crouch and standing.
    this.eye = on ? EYE_CROUCH : EYE_STAND;
  }

  toggleFlash() {
    this.flashOn = !this.flashOn;
    this.audio.ui(this.flashOn ? 'ok' : 'no');
    return this.flashOn;
  }

  onMouse(dx, dy) {
    const sens = 0.0021 * this.settings.sens;
    this.yaw -= dx * sens;
    this.pitch -= dy * sens * (this.settings.invertY ? -1 : 1);
    const lim = Math.PI / 2 - 0.06;
    this.pitch = Math.max(-lim, Math.min(lim, this.pitch));
    if (this.hidden) {
      const d = Math.atan2(Math.sin(this.yaw - this.hideYaw), Math.cos(this.yaw - this.hideYaw));
      const c = Math.max(-0.7, Math.min(0.7, d));
      this.yaw = this.hideYaw + c;
      this.pitch = Math.max(-0.45, Math.min(0.45, this.pitch));
    }
  }

  hide(spot, yaw) {
    this.hidden = true;
    this.hideSpot.copy(spot);
    this.hideYaw = yaw;
    this.yaw = yaw;
    this.pitch = 0;
    this.crouching = false;
    this.crouchHeld = false;
    this.toggleCrouch = false;
    this.vel.set(0, 0, 0);
  }

  unhide() {
    this.hidden = false;
    this.pos.copy(this.hideSpot);
    this.pos.z += Math.cos(this.hideYaw) * 0.1;
    this.pos.x += Math.sin(this.hideYaw) * 0.1;
  }

  look(targetV3) {
    const dx = targetV3.x - this.camera.position.x;
    const dz = targetV3.z - this.camera.position.z;
    this.yaw = Math.atan2(-dx, -dz);
  }

  update(dt) {
    if (this.hidden) {
      this.vel.set(0, 0, 0);
      this.camera.position.set(this.hideSpot.x, this.hideSpot.y + 1.52, this.hideSpot.z);
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
      this.handRig.visible=false;
      this.flash.intensity += (0 - this.flash.intensity) * Math.min(1, dt * 12);
      return;
    }
    const k = this.keys;
    const tf = this.touchMove ? this.touchMove.y : 0;
    const ts = this.touchMove ? this.touchMove.x : 0;
    const fwd = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0) + tf;
    const side = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + ts;
    this.moving = Math.hypot(fwd, side) > 0.12;

    // Separate the held keyboard input from the touch toggle. Do not use
    // the derived crouching state as an input, or it remains stuck true.
    const wantCrouch = this.crouchHeld || this.toggleCrouch;
    this.crouching = wantCrouch;

    const wantSprint = (k.ShiftLeft || k.ShiftRight || this.touchSprint) && !wantCrouch && fwd > 0.1;
    this.sprinting = wantSprint && this.stamina > 6;
    if (this.sprinting) {
      this.stamina = Math.max(0, this.stamina - 17 * dt);
    } else {
      this.stamina = Math.min(100, this.stamina + (this.moving ? 9 : 14) * dt);
    }

    const speed = wantCrouch ? 1.55 : this.sprinting ? 5.15 : 2.95;

    let vx = 0, vz = 0;
    if (this.moving) {
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      vx = -sy * fwd + cy * side;
      vz = -cy * fwd - sy * side;
      const len = Math.hypot(vx, vz) || 1;
      vx /= len;
      vz /= len;
    }

    const accel = this.moving ? 12 : 9;
    this.vel.x += (vx * speed - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (vz * speed - this.vel.z) * Math.min(1, accel * dt);

    // Resolve X and Z separately so the player can slide along obstacles.
    this._move(this.vel.x * dt, 0);
    this._move(0, this.vel.z * dt);

    const targetEye = wantCrouch ? EYE_CROUCH : EYE_STAND;
    this.eye += (targetEye - this.eye) * Math.min(1, dt * 18);

    const spd = Math.hypot(this.vel.x, this.vel.z);
    if (spd > 0.2) {
      this.distance += spd * dt;
      this.bob += dt * (this.sprinting ? 13 : wantCrouch ? 5 : 8.5);
      const stepLen = this.sprinting ? 1.35 : wantCrouch ? 1.0 : 0.95;
      if (this.distance > stepLen) {
        this.distance = 0;
        this.audio.step(this.sprinting, wantCrouch);
      }
    }
    const bobAmt = spd > 0.2 ? (this.sprinting ? 0.045 : 0.026) : 0;
    const bobY = Math.sin(this.bob) * bobAmt;
    const bobX = Math.cos(this.bob * 0.5) * bobAmt * 0.5;

    this.handRig.visible=true;
        this.camera.position.set(this.pos.x + bobX * Math.cos(this.yaw), this.pos.y + this.eye + bobY, this.pos.z - bobX * Math.sin(this.yaw));
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    this.leftHand.group.visible=!this.flashOn;
    this.rightHand.group.visible=true;
    this.rightHand.flashlight.visible=this.flashOn;

    this.flash.intensity += ((this.flashOn ? 13 : 0) - this.flash.intensity) * Math.min(1, dt * 12);
    const cp = this.camera.position;
    this.flash.position.set(cp.x, cp.y - 0.08, cp.z);
    const dir = new THREE.Vector3(0, 0, -1).applyEuler(this.camera.rotation);
    this.flashTarget.position.copy(cp).addScaledVector(dir, 8);
    this.flash.target = this.flashTarget;
  }

  _move(dx, dz) {
    if (!dx && !dz) return;

    const nx = this.pos.x + dx;
    const nz = this.pos.z + dz;

    for (const c of this.world.colliders) {
      if (c.active === false) continue;

      // AABB com o raio do jogador: testa a posição futura em X e Z.
      // O teste anterior usava sempre this.pos.z e não verificava nz,
      // deixando passar colisões ao caminhar no eixo Z.
      const overlapsX = nx + RADIUS > c.x0 && nx - RADIUS < c.x1;
      const overlapsZ = nz + RADIUS > c.z0 && nz - RADIUS < c.z1;
      if (overlapsX && overlapsZ) return;
    }

    this.pos.x = nx;
    this.pos.z = nz;
  }

  reset() {
    this.hidden = false;
    this.pos.copy(this.world.spawn);
    this.vel.set(0, 0, 0);
    this.yaw = 0;
    this.pitch = -0.04;
    this.stamina = 100;
    this.crouching = false;
    this.crouchHeld = false;
    this.toggleCrouch = false;
    this.eye = EYE_STAND;
    this.camera.position.set(this.pos.x, this.pos.y + this.eye, this.pos.z);
    this.handRig.visible=true;
    this.leftHand.group.visible=!this.flashOn;
    this.rightHand.flashlight.visible=this.flashOn;
  }
}

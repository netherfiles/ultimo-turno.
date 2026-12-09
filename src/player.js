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
    this.gamepadMove = {x:0,y:0};
    this.gamepadSprint = false;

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
    // Braço direito em pose fechada, segurando a lanterna. Evita mãos duplicadas e dedos soltos.
    this.handRig = new THREE.Group();
    this.camera.add(this.handRig);
    const skin = new THREE.MeshStandardMaterial({color:0x9b684f, roughness:0.78});
    const nail = new THREE.MeshStandardMaterial({color:0x805747, roughness:0.72});
    const hand = new THREE.Group();
    hand.position.set(.34,-.34,-.62);
    hand.rotation.set(-.12,.04,-.12);
    this.handRig.add(hand);
    const capsuleBetween=(parent,a,b,r1,r2,mat)=>{
      const av=new THREE.Vector3(...a), bv=new THREE.Vector3(...b), d=bv.clone().sub(av);
      const m=new THREE.Mesh(new THREE.CapsuleGeometry((r1+r2)*.5,Math.max(.001,d.length()-r1-r2),4,10),mat);
      m.position.copy(av).add(bv).multiplyScalar(.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
      parent.add(m); return m;
    };
    const ellipsoid=(parent,pos,scale,mat)=>{
      const m=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),mat);
      m.position.set(...pos);m.scale.set(...scale);parent.add(m);return m;
    };
    // Antebraço entrando pela borda inferior da tela.
    capsuleBetween(hand,[0,-.23,.30],[0,-.09,.02],.075,.078,skin);
    // Palma orientada para dentro, com polegar envolvendo o corpo da lanterna.
    ellipsoid(hand,[0,-.015,-.015],[.105,.105,.055],skin);
    for(let i=0;i<4;i++){
      const x=-.066+i*.044;
      capsuleBetween(hand,[x,.005,-.035],[x*.88,-.075,-.095],.021,.018,skin);
      ellipsoid(hand,[x*.88,-.076,-.096],[.018,.021,.018],nail);
    }
    capsuleBetween(hand,[.085,-.005,-.005],[.125,-.065,-.075],.027,.022,skin);
    capsuleBetween(hand,[.125,-.065,-.075],[.075,-.09,-.12],.022,.018,skin);
    const flashlight=new THREE.Group();
    const torchMat=new THREE.MeshStandardMaterial({color:0x20282d,roughness:.32,metalness:.72});
    const body=new THREE.Mesh(new THREE.CylinderGeometry(.027,.034,.24,20),torchMat);
    body.rotation.x=Math.PI/2;flashlight.add(body);
    const bezel=new THREE.Mesh(new THREE.CylinderGeometry(.047,.04,.045,24),new THREE.MeshStandardMaterial({color:0x8e999d,roughness:.24,metalness:.85}));
    bezel.rotation.x=Math.PI/2;bezel.position.z=-.13;flashlight.add(bezel);
    const lens=new THREE.Mesh(new THREE.CircleGeometry(.033,24),new THREE.MeshBasicMaterial({color:0xd9f0ff}));
    lens.position.z=-.155;flashlight.add(lens);
    flashlight.position.set(-.005,-.015,-.105);
    flashlight.rotation.set(.08,0,.04);
    hand.add(flashlight);
    this.leftHand={group:new THREE.Group()};
    this.rightHand={group:hand,flashlight};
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
    const tf = (this.touchMove ? this.touchMove.y : 0) + (this.gamepadMove ? this.gamepadMove.y : 0);
    const ts = (this.touchMove ? this.touchMove.x : 0) + (this.gamepadMove ? this.gamepadMove.x : 0);
    const fwd = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0) + tf;
    const side = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + ts;
    this.moving = Math.hypot(fwd, side) > 0.12;

    // Separate the held keyboard input from the touch toggle. Do not use
    // the derived crouching state as an input, or it remains stuck true.
    const wantCrouch = this.crouchHeld || this.toggleCrouch;
    this.crouching = wantCrouch;

    const wantSprint = (k.ShiftLeft || k.ShiftRight || this.touchSprint || this.gamepadSprint) && !wantCrouch && fwd > 0.1;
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
    this.leftHand.group.visible=false;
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
    this.leftHand.group.visible=false;
    this.rightHand.group.visible=true;
    this.rightHand.flashlight.visible=this.flashOn;
  }
}

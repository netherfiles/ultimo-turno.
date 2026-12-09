// O Funcionário — criatura da Fase 3.
// Estados: parado (patrulha) -> investigando (ouviu) -> perseguindo (viu).
import * as THREE from 'three';

const RADIUS = 0.44;
const SPEED = { patrol: 0.95, hunt: 1.65, chase: 3.15 };
const SIGHT = 17;

export class Funcionario {
  constructor(scene, world, audio) {
    this.world = world;
    this.audio = audio;
    this.scene = scene;
    this.pos = new THREE.Vector3(-1.5, 0, -6.4);
    this.home = this.pos.clone();
    this.state = 'patrol';
    this.active = false;
    this.target = this.pos.clone();
    this.lastSeen = this.pos.clone();
    this.lostTimer = 0;
    this.stuckTimer = 0;
    this.searchTimer = 0;
    this.hideTimer = 0;
    this.growlTimer = 4;
    this.stepTimer = 0;
    this.onCatch = null;
    this.tension = 0;
    this.caught = false;
    this._t = 0;
    this.waypoints = [
      [-1.5, 6.2], [3.4, 2.0], [-1.5, -5.0], [-6.5, 0.0],
      [-11.5, 3.0], [-17.0, 6.5], [8.5, -4.0], [14.0, 6.0],
      [17.5, 1.0], [-1.5, 8.4], [-20.0, 0.0], [20.0, -4.0]
    ];
    this._build();
  }

  _build() {
    const g = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: 0x0b0d0f, roughness: 0.85, metalness: 0.05 });
    const pale = new THREE.MeshStandardMaterial({
      color: 0xd8d2c2, roughness: 0.6, emissive: 0x1a1a16, emissiveIntensity: 0.5
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xfff4d8, emissive: 0xffe9b0, emissiveIntensity: 3.2
    });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 1.05, 4, 8), skin);
    torso.position.y = 1.42; torso.castShadow = true; g.add(torso);

    const hips = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.3), skin);
    hips.position.y = 0.82; g.add(hips);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), pale);
    head.scale.set(0.92, 1.18, 0.92);
    head.position.y = 2.16; head.castShadow = true; g.add(head);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), eyeMat);
      eye.position.set(s * 0.062, 2.19, -0.16);
      g.add(eye);
    }

    const armGeo = new THREE.CylinderGeometry(0.06, 0.045, 1.15, 7);
    this.arms = [-1, 1].map(s => {
      const arm = new THREE.Mesh(armGeo, skin);
      arm.position.set(s * 0.31, 1.42, 0);
      arm.castShadow = true;
      g.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), skin);
      hand.position.set(0, -0.6, 0);
      arm.add(hand);
      return arm;
    });

    const legGeo = new THREE.CylinderGeometry(0.075, 0.06, 0.82, 7);
    this.legs = [-1, 1].map(s => {
      const leg = new THREE.Mesh(legGeo, skin);
      leg.position.set(s * 0.12, 0.42, 0);
      g.add(leg);
      return leg;
    });

    this.group = g;
    g.visible = false;
    this.scene.add(g);
  }

  activate() {
    if (this.active) return;
    this.active = true;
    this.caught = false;
    this.group.visible = true;
    this.pos.copy(this.home);
    this.target.copy(this.home);
    this.state = 'patrol';
    this._pickWaypoint();
  }

  deactivate() {
    this.active = false;
    this.group.visible = false;
  }

  reset() {
    this.caught = false;
    this.state = 'patrol';
    this.pos.copy(this.home);
    this.target.copy(this.home);
    this.lostTimer = 0; this.stuckTimer = 0; this.searchTimer = 0; this.hideTimer = 0;
    this.tension = 0;
    this.group.visible = this.active;
  }

  _pickWaypoint() {
    const w = this.waypoints[(Math.random() * this.waypoints.length) | 0];
    this.target.set(w[0], 0, w[1]);
  }

  _blocked(x, z, minHeight) {
    const c = this.world.colliders;
    const pad = minHeight ? 0.15 : RADIUS;
    for (let i = 0; i < c.length; i++) {
      const b = c[i];
      if (b.active === false) continue;
      // para a visão, móveis baixos não escondem o jogador
      if (minHeight && (b.h || 2.5) < minHeight) continue;
      if (x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad) return true;
    }
    return false;
  }

  // linha de visão em 2D: um colisor no caminho bloqueia a visão
  _sees(target) {
    const x1 = this.pos.x, z1 = this.pos.z;
    const x2 = target.x, z2 = target.z;
    const dx = x2 - x1, dz = z2 - z1;
    const dist = Math.hypot(dx, dz);
    if (dist > SIGHT) return false;
    const steps = Math.ceil(dist / 0.5);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this._blocked(x1 + dx * t, z1 + dz * t, 1.7)) return false;
    }
    return true;
  }

  _moveTo(dt, speed) {
    const dx = this.target.x - this.pos.x;
    const dz = this.target.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.05) return 0;
    const step = Math.min(speed * dt, dist);
    const ux = dx / dist, uz = dz / dist;
    let moved = 0;
    if (!this._blocked(this.pos.x + ux * step, this.pos.z + uz * step)) {
      this.pos.x += ux * step; this.pos.z += uz * step; moved = step;
    } else if (!this._blocked(this.pos.x + ux * step, this.pos.z)) {
      this.pos.x += ux * step; moved = step * 0.7;
    } else if (!this._blocked(this.pos.x, this.pos.z + uz * step)) {
      this.pos.z += uz * step; moved = step * 0.7;
    }
    return moved;
  }

  update(dt, player) {
    this._t += dt;
    if (!this.active) return;

    const p = player.pos;
    const d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z);
    const seesPlayer = !player.hidden && d < SIGHT && this._sees(p);
    const heard = !player.hidden && player.sprinting && d < 13;

    if (this.caught) return;

    // transições
    if (seesPlayer) {
      this.state = 'chase';
      this.lastSeen.copy(p);
      this.lostTimer = 3.0;
    } else if (heard && this.state !== 'chase') {
      this.state = 'hunt';
      this.target.copy(p);
      this.searchTimer = 0;
    } else if (this.state === 'chase') {
      this.lostTimer -= dt;
      if (this.lostTimer <= 0) { this.state = 'hunt'; this.target.copy(this.lastSeen); this.searchTimer = 0; }
    }

    // movimento
    let speed = SPEED.patrol;
    if (this.state === 'chase') {
      speed = SPEED.chase;
      if (seesPlayer) this.target.copy(p);
    } else if (this.state === 'hunt') {
      speed = SPEED.hunt;
      if (Math.hypot(this.target.x - this.pos.x, this.target.z - this.pos.z) < 0.9) {
        this.searchTimer += dt;
        if (this.searchTimer > 4) {
          this.state = 'patrol';
          this._pickWaypoint();
          this.searchTimer = 0;
        }
      }
    } else {
      if (Math.hypot(this.target.x - this.pos.x, this.target.z - this.pos.z) < 0.9) this._pickWaypoint();
    }

    const moved = this._moveTo(dt, speed);
    if (moved < 0.001 && speed > 0) {
      this.stuckTimer += dt;
      if (this.stuckTimer > 1.1) {
        this.stuckTimer = 0;
        this._pickWaypoint();
        if (this.state === 'hunt') this.state = 'patrol';
      }
    } else {
      this.stuckTimer = 0;
    }

    // vício de posição/rotação
    this.group.position.set(this.pos.x, 0, this.pos.z);
    const lookAt = this.state === 'chase' ? p : this.target;
    const ang = Math.atan2(lookAt.x - this.pos.x, lookAt.z - this.pos.z);
    this.group.rotation.y += (ang - this.group.rotation.y) * Math.min(1, dt * 6);

    // animação: passada e balanço dos braços
    const walk = this.state === 'chase' ? 9 : 4.2;
    const swing = Math.sin(this._t * walk) * (this.state === 'parado' ? 0 : 0.42);
    this.legs[0].rotation.x = swing;
    this.legs[1].rotation.x = -swing;
    this.arms[0].rotation.x = -swing * 0.8;
    this.arms[1].rotation.x = swing * 0.8;
    this.group.position.y = Math.abs(Math.sin(this._t * walk)) * 0.035

    // passos pesados perto do jogador
    this.stepTimer -= dt;
    if (this.stepTimer <= 0 && d < 14) {
      this.stepTimer = this.state === 'chase' ? 0.42 : 0.8;
      if (this.audio && this.audio.monsterStep) this.audio.monsterStep(1 - d / 14);
    }

    // som ambiente da criatura
    this.growlTimer -= dt;
    if (this.growlTimer <= 0) {
      this.growlTimer = 7 + Math.random() * 9;
      if (this.audio && this.audio.growl) this.audio.growl(1 - Math.min(1, d / 22));
    }

    // pega o jogador
    if (!player.hidden && d < 1.15) return this._catch();
    if (player.hidden && this.state === 'chase' && d < 3.0) {
      this.hideTimer += dt;
      if (this.hideTimer > 3.2) return this._catch();
    } else if (this.hideTimer > 0) {
      this.hideTimer = Math.max(0, this.hideTimer - dt * 0.5);
    }

    this.tension = Math.max(0, Math.min(1, 1 - d / 16));
  }

  _catch() {
    if (this.caught) return;
    this.caught = true;
    this.state = 'chase';
    if (this.onCatch) this.onCatch();
  }
}
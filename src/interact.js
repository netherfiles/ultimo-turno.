// Interação: mira um objeto, mostra o aviso e dispara a ação.
import * as THREE from 'three';

export class Interaction {
  constructor(camera, world) {
    this.camera = camera;
    this.world = world;
    this.ray = new THREE.Raycaster();
    this.ray.far = 2.9;
    this.center = new THREE.Vector2(0, 0);
    this.hovered = null;
    this.hoveredInstanceId = null;
    this.hoveredProduct = null;
    this.enabled = false;
    this.onAction = null; // (id) => void
    this.onHover = null;  // (label|null) => void
  }

  update() {
    if (!this.enabled) { this._setHover(null); return; }
    this.camera.updateMatrixWorld();
    this.ray.setFromCamera(this.center, this.camera);
    const hits = this.ray.intersectObjects(this.world.interactables, false);
    const hit = hits.find(h => h.distance < this.ray.far);
    this._setHover(hit ? hit.object : null, hit ? hit.instanceId : null);
  }

  _setHover(obj, instanceId=null) {
    if (obj === this.hovered && instanceId === this.hoveredInstanceId) return;
    this.hovered = obj;
    this.hoveredInstanceId = instanceId;
    this.hoveredProduct = obj && obj.userData.productItems && instanceId != null ? obj.userData.productItems[instanceId] : null;
    if (this.onHover) {
      let label = null;
      if (obj && obj.userData.interact) {
        const l = this.hoveredProduct ? ('Pegar '+this.hoveredProduct.brand+' · '+this.hoveredProduct.productName) : obj.userData.interact.label;
        label = typeof l === 'function' ? l(!!obj.userData.doorOpen) : l;
      }
      this.onHover(label);
    }
  }

  act() {
    if (!this.hovered || !this.hovered.userData.interact) return null;
    const id = this.hovered.userData.interact.id;
    if (this.onAction) this.onAction(id, this.hoveredProduct);
    return id;
  }
}
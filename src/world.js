// Construção do Mercado Central — Fase 1: entrada, estacionamento,
// corredores, caixas, hortifruti, padaria e salas dos fundos.
import * as THREE from 'three';

// ---------------------------------------------------------------- texturas
function cvs(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function tex(c, rx, ry, aniso) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx || 1, ry || 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso || 4;
  return t;
}

function floorTexture() {
  const c = cvs(256, 256), g = c.getContext('2d');
  g.fillStyle = '#b9b9b2'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) {
    g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  g.strokeStyle = 'rgba(70,72,70,.55)'; g.lineWidth = 2;
  for (let i = 0; i <= 2; i++) {
    g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 256); g.stroke();
    g.beginPath(); g.moveTo(0, i * 128); g.lineTo(256, i * 128); g.stroke();
  }
  g.fillStyle = 'rgba(40,45,40,.07)';
  g.beginPath(); g.arc(180, 90, 40, 0, 7); g.fill();
  return c;
}

function wallTexture() {
  const c = cvs(128, 128), g = c.getContext('2d');
  g.fillStyle = '#cfcbc0'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#2f6a63'; g.fillRect(0, 86, 128, 14);
  g.fillStyle = '#b6b2a7'; g.fillRect(0, 100, 128, 28);
  for (let i = 0; i < 120; i++) {
    g.fillStyle = `rgba(0,0,0,${Math.random() * 0.04})`;
    g.fillRect(Math.random() * 128, Math.random() * 128, 3, 3);
  }
  return c;
}

function signTexture(text, bg, fg) {
  const c = cvs(1024, 256), g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = fg;
  g.font = 'bold 118px Segoe UI, Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 512, 138);
  return c;
}

function clockTexture() {
  const c = cvs(256, 256), g = c.getContext('2d');
  g.fillStyle = '#f1ede2'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
  g.strokeStyle = '#20262a'; g.lineWidth = 8; g.stroke();
  g.fillStyle = '#20262a';
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    g.fillRect(128 + Math.sin(a) * 104 - 3, 128 - Math.cos(a) * 104 - 3, 6, 12);
  }
  g.strokeStyle = '#b3372f'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(128, 128);
  g.lineTo(128 + Math.sin(-1.9) * 62, 128 - Math.cos(-1.9) * 62); g.stroke();
  g.strokeStyle = '#20262a'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(128, 128);
  g.lineTo(128 + Math.sin(1.2) * 88, 128 - Math.cos(1.2) * 88); g.stroke();
  g.fillStyle = '#20262a'; g.beginPath(); g.arc(128, 128, 7, 0, 7); g.fill();
  return c;
}

function labelTexture(text) {
  const c = cvs(256, 128), g = c.getContext('2d');
  g.fillStyle = '#f0ece0'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#1c2b33';
  g.font = 'bold 34px Arial'; g.textAlign = 'center';
  g.fillText(text, 128, 58);
  g.fillStyle = '#b3372f'; g.fillRect(30, 78, 196, 12);
  return c;
}

// ---------------------------------------------------------------- produtos
class Products {
  constructor() { this.items = []; this.nextId = 1; }
  add(x, y, z, w, h, d, color, rotY, type = 'carton', brand = 'Nestlé', productName = 'Produto', faceSide = 1) {
    this.items.push({ id:this.nextId++, x, y, z, w, h, d, color, rotY: rotY || 0, type, brand, productName, faceSide, price:(3.49 + (this.nextId % 17) * 1.37).toFixed(2) });
  }
  build(scene, interactables) {
    // One instanced batch per package silhouette keeps the richer shelves cheap on mobile.
    const packageShape=(pts,depth=.72,bevel=.035)=>{const sh=new THREE.Shape();sh.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)sh.lineTo(pts[i][0],pts[i][1]);sh.closePath();const g=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:6});g.translate(0,0,-depth/2);return g;};
    const box = packageShape([[-.46,-.5],[.46,-.5],[.46,.5],[-.46,.5]],.72,.045);
    const pouch = packageShape([[-.42,-.5],[.42,-.5],[.46,.28],[.32,.5],[-.32,.5],[-.46,.28]],.36,.055);
    const soap = packageShape([[-.42,-.34],[-.32,-.48],[.32,-.48],[.42,-.34],[.42,.34],[.32,.48],[-.32,.48],[-.42,.34]],.55,.075);
    const can = new THREE.CylinderGeometry(0.5, 0.5, 1, 24);
    const jar = new THREE.CylinderGeometry(0.46, 0.5, 1, 24);
    const bottle = new THREE.LatheGeometry([
      new THREE.Vector2(0, -0.5), new THREE.Vector2(0.28, -0.5),
      new THREE.Vector2(0.34, -0.38), new THREE.Vector2(0.34, 0.12),
      new THREE.Vector2(0.24, 0.27), new THREE.Vector2(0.13, 0.34),
      new THREE.Vector2(0.12, 0.48), new THREE.Vector2(0.1, 0.5),
      new THREE.Vector2(0, 0.5)
    ], 24);
    const detergent = new THREE.LatheGeometry([
      new THREE.Vector2(0, -0.5), new THREE.Vector2(0.38, -0.5),
      new THREE.Vector2(0.42, -0.32), new THREE.Vector2(0.4, 0.22),
      new THREE.Vector2(0.28, 0.38), new THREE.Vector2(0.18, 0.4),
      new THREE.Vector2(0.17, 0.5), new THREE.Vector2(0, 0.5)
    ], 24);
    const bread = new THREE.CapsuleGeometry(0.28, 0.42, 3, 8);
    const tube = new THREE.CapsuleGeometry(0.22, 0.46, 3, 8);
    const roll = new THREE.CylinderGeometry(0.42, 0.42, 1, 20);
    // Silhuetas próprias: garrafa de leite, cunha de queijo, tablete,
    // pacote flexível de massa e pote de iogurte.
    const milk = new THREE.LatheGeometry([
      new THREE.Vector2(0,-0.5), new THREE.Vector2(0.25,-0.5),
      new THREE.Vector2(0.29,-0.40), new THREE.Vector2(0.29,0.18),
      new THREE.Vector2(0.23,0.28), new THREE.Vector2(0.13,0.34),
      new THREE.Vector2(0.13,0.46), new THREE.Vector2(0.09,0.5),
      new THREE.Vector2(0,0.5)
    ], 24);
    const cheeseShape = new THREE.Shape();
    cheeseShape.moveTo(-0.5,-0.5); cheeseShape.lineTo(0.5,-0.5);
    cheeseShape.lineTo(0.5,0.18); cheeseShape.lineTo(-0.5,0.5);
    cheeseShape.closePath();
    const cheese = new THREE.ExtrudeGeometry(cheeseShape, {
      depth:0.72, bevelEnabled:true, bevelSegments:2, steps:1,
      bevelSize:0.035, bevelThickness:0.035, curveSegments:3
    });
    cheese.translate(0,0,-0.36);
    const butterShape = new THREE.Shape();
    butterShape.moveTo(-0.5,-0.38); butterShape.lineTo(0.5,-0.38);
    butterShape.lineTo(0.5,0.38); butterShape.lineTo(-0.5,0.38);
    butterShape.closePath();
    const butter = new THREE.ExtrudeGeometry(butterShape, {
      depth:0.72, bevelEnabled:true, bevelSegments:3, steps:1,
      bevelSize:0.07, bevelThickness:0.07, curveSegments:4
    });
    butter.translate(0,0,-0.36);
    const pasta = packageShape([[-.42,-.5],[.42,-.5],[.48,.24],[.32,.5],[-.32,.5],[-.48,.24]],.24,.035);
    const yogurt = new THREE.CylinderGeometry(0.42,0.32,0.72,24);
    const geometries = { carton: box, pouch, soap, can, jar, bottle, detergent, spray: bottle, bread, tube, roll, milk, cheese, butter, pasta, yogurt, box };
    const groups = new Map();
    for (const item of this.items) {
      const type = geometries[item.type] ? item.type : 'carton';
      const key = [type,item.brand,item.productName].join('|');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
    const matrix = new THREE.Matrix4(), quat = new THREE.Quaternion();
    const pos = new THREE.Vector3(), scale = new THREE.Vector3(), color = new THREE.Color();
    // Cores principais e secundárias inspiradas nas embalagens comerciais de cada marca.
    // A cor principal ocupa a maior área; a secundária aparece em faixas e selos,
    // evitando que todas as embalagens pareçam o mesmo modelo com outra etiqueta.
    const brandStyles = {
      'Nestlé':['#00529b','#ffffff','#e31b23'],
      'Yoki':['#f5c400','#17365d','#e33b2f'],
      'Heinz':['#d71920','#ffffff','#f4eee3'],
      'Knorr':['#006b3c','#ffffff','#f4d35e'],
      '3 Corações':['#6b2b23','#f7ead7','#d9a441'],
      'Coca-Cola':['#e41d2b','#ffffff','#f7f2e8'],
      'Fanta':['#f36f21','#ffffff','#f9c80e'],
      'Sprite':['#008b47','#ffffff','#f5d90a'],
      'Guaraná Antarctica':['#006b3f','#ffffff','#d9e9c5'],
      'Del Valle':['#e7a52b','#ffffff','#c83332'],
      'OMO':['#00529b','#ffffff','#e92735'],
      'Ypê':['#f6d51f','#164a52','#e52d27'],
      'Veja':['#f5f2e8','#d71920','#f4c21b'],
      'Ariel':['#0068a8','#ffffff','#f2d22e'],
      'Downy':['#63358c','#ffffff','#d9c5ea'],
      'Danone':['#0066a4','#ffffff','#e8f3fa'],
      'Itambé':['#154c91','#ffffff','#dcebfa'],
      'Président':['#d6b56d','#272727','#fff2d2'],
      'Qualy':['#f0b8c8','#782b50','#f6e4ea'],
      'Barilla':['#e52329','#ffffff','#f7d8d8'],
      'Renata':['#f4c62f','#164a83','#e23b32'],
      'Adria':['#e9f0f4','#174b79','#d72c39'],
      'Vitarella':['#f5d33b','#173f70','#e23b32'],
      'Sadia':['#d7193f','#ffffff','#f6dce2'],
      'Seara':['#c92336','#ffffff','#f4e8e8'],
      'Perdigão':['#c9243b','#ffffff','#f4d9df'],
      'McCain':['#e8b72b','#1c355e','#d52b2b'],
      'Nivea':['#003b7a','#ffffff','#dce8f5'],
      'Dove':['#f2eee4','#8b744b','#c9b58a'],
      'Rexona':['#007fa8','#ffffff','#d4f2f8'],
      'Colgate':['#e32935','#ffffff','#f5f5f5'],
      'Oral-B':['#00529b','#ffffff','#e9f4ff']
    };
    function packageArtwork(item) {
      const c = cvs(512, 512), g = c.getContext('2d');
      const roundedRect = (x,y,w,h,r) => {
        g.beginPath(); g.moveTo(x+r,y); g.lineTo(x+w-r,y);
        g.quadraticCurveTo(x+w,y,x+w,y+r); g.lineTo(x+w,y+h-r);
        g.quadraticCurveTo(x+w,y+h,x+w-r,y+h); g.lineTo(x+r,y+h);
        g.quadraticCurveTo(x,y+h,x,y+h-r); g.lineTo(x,y+r);
        g.quadraticCurveTo(x,y,x+r,y); g.closePath();
      };
      const style = brandStyles[item.brand] || ['#344b60','#ffffff'];
      const base = style[0], ink = style[1], accent = style[2] || '#ffffff';
      const type = item.type;
      // Paleta limpa: preserva a cor real da marca, sem escurecer tudo em azul.
      const rgb = [1,3,5].map(i => parseInt(base.slice(i,i+2),16));
      const tint = rgb.map(v => Math.round(v + (255-v)*0.08));
      const shade = rgb.map(v => Math.round(v*0.90));
      const hex = a => '#'+a.map(v=>v.toString(16).padStart(2,'0')).join('');
      const gradient = g.createLinearGradient(0,0,512,512);
      gradient.addColorStop(0,hex(tint)); gradient.addColorStop(.52,base); gradient.addColorStop(1,hex(shade));
      g.fillStyle=gradient; g.fillRect(0,0,512,512);
      // Acabamento discreto, com a identidade cromática da marca em destaque.
      g.fillStyle=accent; g.fillRect(0,0,512,18);
      g.fillStyle='rgba(0,0,0,.07)'; g.fillRect(0,446,512,66);
      g.fillStyle=accent; g.fillRect(0,132,512,9);
      g.fillStyle='rgba(255,255,255,.16)'; g.fillRect(0,141,512,4);
      g.fillStyle=ink; g.textAlign='center'; g.textBaseline='middle';
      g.font=item.brand.length>12?'bold 43px Arial':'bold 54px Arial';
      g.fillText(String(item.brand).toUpperCase(),256,82,470);
      g.fillStyle='#fffdf6';
      roundedRect(32,158,448,206,22); g.fill();
      g.strokeStyle='rgba(25,35,40,.12)'; g.lineWidth=3; g.stroke();
      g.fillStyle=base; g.textAlign='center'; g.font='bold 37px Arial';
      const words=String(item.productName||'PRODUTO').toUpperCase().split(' ');
      let lines=[], line='';
      for(const word of words){const test=line?line+' '+word:word;if(test.length>22&&line){lines.push(line);line=word;}else line=test;}
      if(line)lines.push(line);
      lines.slice(0,2).forEach((v,i)=>g.fillText(v,256,207+i*45,410));
      // Ilustração vetorial simples específica da família, impressa no próprio pacote.
      const cx=256, cy=306;
      g.save(); g.translate(cx,cy);
      const artColor = type==='cleaning'||type==='detergent'||type==='spray' ? '#4fc3d2' :
        type==='dairy'||type==='milk'||type==='yogurt'||type==='cheese' ? '#f0c96a' :
        type==='can'||type==='bottle' ? '#f3d65c' : '#d96b43';
      g.fillStyle=artColor; g.strokeStyle='rgba(20,30,40,.24)'; g.lineWidth=5;
      if(['can','jar','yogurt'].includes(type)){g.beginPath();g.ellipse(0,0,54,28,0,0,Math.PI*2);g.fill();g.stroke();}
      else if(['bottle','milk','detergent','spray'].includes(type)){g.beginPath();g.moveTo(-34,35);g.lineTo(-38,-12);g.quadraticCurveTo(-38,-32,-18,-34);g.lineTo(-12,-58);g.lineTo(12,-58);g.lineTo(18,-34);g.quadraticCurveTo(38,-32,38,-12);g.lineTo(34,35);g.closePath();g.fill();g.stroke();}
      else {roundedRect(-58,-34,116,68,12);g.fill();g.stroke();}
      g.restore();
      g.fillStyle='#fff'; g.font='bold 19px Arial'; g.textAlign='center';
      g.fillText(type==='cleaning'||type==='detergent'?'LIMPEZA PROFUNDA':
        type==='dairy'||type==='milk'||type==='yogurt'?'FRESCO E CREMOSO':
        type==='can'||type==='bottle'?'SABOR ORIGINAL':'QUALIDADE SELECIONADA',256,391);
      g.fillStyle=accent; g.fillRect(28,454,456,5);
      g.fillStyle='#fff'; g.font='15px Arial'; g.textAlign='left';
      g.fillText('INFORMAÇÃO NUTRICIONAL  •  CONTEÚDO',34,482);
      g.textAlign='right'; g.fillText('789'+String(item.id).padStart(9,'0'),478,482);
      const map=tex(c,1,1,4); map.colorSpace=THREE.SRGBColorSpace;
      return map;
    }
    for (const [key, items] of groups) {
      const type=items[0].type;
      const item=items[0];
      const map=packageArtwork(item);
      const isMetal=['can'].includes(type);
      const isPlastic=['bottle','detergent','spray','jar','yogurt','tube'].includes(type);
      const mat=new THREE.MeshStandardMaterial({
        map, color:0xffffff,
        roughness:isMetal?0.28:(isPlastic?0.34:0.72),
        metalness:isMetal?0.62:0.0
      });
      const mesh = new THREE.InstancedMesh(geometries[type], mat, items.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      items.forEach((it, i) => {
        pos.set(it.x, it.y, it.z);
        quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), it.rotY);
        scale.set(it.w, it.h, it.d);
        matrix.compose(pos, quat, scale);
        mesh.setMatrixAt(i, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.frustumCulled = false;
      mesh.userData.interact={id:'productBatch:'+items[0].id,label:'Pegar '+items[0].brand+' · '+items[0].productName};
      mesh.userData.productItems=items;
      items.forEach((it,i)=>{it.mesh=mesh;it.instanceId=i;});
      scene.add(mesh);
      if(interactables)interactables.push(mesh);
      if (typeof this.onBatch==='function') this.onBatch(mesh,items);
    }
    // Detalhes físicos em lotes: tampas, lacres e bordas metálicas.
    const capGeo = new THREE.CylinderGeometry(0.16, 0.19, 0.12, 16);
    const lidGeo = new THREE.CylinderGeometry(0.49, 0.49, 0.035, 24);
    const capItems = this.items.filter(it => ['bottle','milk','detergent','spray','jar'].includes(it.type));
    const lidItems = this.items.filter(it => ['can','yogurt'].includes(it.type));
    const capMat = new THREE.MeshStandardMaterial({ color: 0xd7d9d5, roughness: 0.42, metalness: 0.12 });
    const lidMat = new THREE.MeshStandardMaterial({ color: 0xc7cbd0, roughness: 0.32, metalness: 0.68 });
    if (capItems.length) {
      const caps = new THREE.InstancedMesh(capGeo, capMat, capItems.length);
      capItems.forEach((it,i) => {
        pos.set(it.x, it.y + it.h * 0.49, it.z);
        quat.setFromAxisAngle(new THREE.Vector3(0,1,0), it.rotY);
        scale.set(it.w * (it.type === 'detergent' ? 0.23 : 0.15), it.h * 0.07, it.d * (it.type === 'detergent' ? 0.23 : 0.15));
        matrix.compose(pos,quat,scale); caps.setMatrixAt(i,matrix);
      });
      caps.instanceMatrix.needsUpdate = true; caps.frustumCulled = false; scene.add(caps);
    }
    if (lidItems.length) {
      const lids = new THREE.InstancedMesh(lidGeo, lidMat, lidItems.length);
      lidItems.forEach((it,i) => {
        pos.set(it.x, it.y + it.h * 0.49, it.z);
        quat.setFromAxisAngle(new THREE.Vector3(0,1,0), it.rotY);
        scale.set(it.w * 0.94, it.h * 0.035, it.d * 0.94);
        matrix.compose(pos,quat,scale); lids.setMatrixAt(i,matrix);
      });
      lids.instanceMatrix.needsUpdate = true; lids.frustumCulled = false; scene.add(lids);
    }
  }
}
const PRODUCT_COLORS = [
  0xd8443a, 0xe4b23c, 0x3f7d46, 0x2f5f9e, 0xe0ded4, 0x8d4a2e,
  0xc9772c, 0x6a3d8f, 0x2c8a8a, 0xd6d0bd, 0xa62f45, 0x4d6b2f
];

export function buildWorld(scene, o) {
  const quality = o.quality;
  const touch = !!o.touch;
  const shadowsOn = !!quality.shadows && (!touch || !!quality.shadowTouch);
  const colliders = [];
  const interactables = [];
  const doors = [];
  const autoDoors = [];
  const lamps = [];
  const lights = [];
  const roomDoors = [];
  const carts = [];

  const aniso = quality.aniso;

  // ------------------------------------------------- materiais
  const floorMat = new THREE.MeshStandardMaterial({
    map: tex(floorTexture(), 16, 12, aniso), roughness: 0.28, metalness: 0.06
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: tex(wallTexture(), 4, 1.2, aniso), roughness: 0.82, metalness: 0.02
  });
  const wallMatPlain = new THREE.MeshStandardMaterial({ color: 0xc4c0b5, roughness: 0.85 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0x9a9c98, roughness: 0.95 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a3, roughness: 0.45, metalness: 0.55 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x50565a, roughness: 0.5, metalness: 0.6 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbfd6dc, roughness: 0.06, metalness: 0, transparent: true,
    opacity: 0.18, transmission: 0, side: THREE.DoubleSide
  });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x8f7c62, roughness: 0.7 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, emissive: 0xf4f7ff, emissiveIntensity: 1.6, roughness: 0.4
  });
  const coldMat = new THREE.MeshStandardMaterial({
    color: 0x8fc4d8, emissive: 0x4c7f9c, emissiveIntensity: 0.55, roughness: 0.2
  });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x14171a, roughness: 0.94 });

  // ------------------------------------------------- helpers
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  function solid(w, h, d, mat, x, y, z, collide, rotY) {
    const m = new THREE.Mesh(boxGeo, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    if (rotY) m.rotation.y = rotY;
    m.castShadow = true; m.receiveShadow = true;
    scene.add(m);
    if (collide) colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h, active: true });
    return m;
  }
  function light(x, y, z, color, intensity, distance) {
    const l = new THREE.PointLight(color, intensity, distance, 2);
    l.position.set(x, y, z);
    scene.add(l);
    lights.push(l);
    return l;
  }

  // ------------------------------------------------- piso / teto
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 30), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(44, 30), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 4.8;
  scene.add(ceiling);

  // ------------------------------------------------- paredes externas
  solid(0.3, 4.8, 30, wallMat, -22.15, 2.4, 0, true);
  solid(0.3, 4.8, 30, wallMat, 22.15, 2.4, 0, true);
  solid(44.6, 4.8, 0.3, wallMat, 0, 2.4, -15.15, true);

  // fachada frontal (z = 15) com vão de entrada em x = -2..2
  solid(20, 4.8, 0.3, wallMat, -12, 2.4, 15.15, true);
  solid(20, 4.8, 0.3, wallMat, 12, 2.4, 15.15, true);
  // verga acima da porta: sem colisão, porque os colisores não têm altura e
  // ela fecharia a entrada inteira.
  solid(4, 0.9, 0.3, wallMat, 0, 4.35, 15.15, false);
  // vitrines
  for (const x of [-16, -11, -6, 6, 11, 16]) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.1), glassMat);
    g.position.set(x, 2.4, 15.13);
    scene.add(g);
    const frame = solid(4.4, 0.12, 0.16, darkMetal, x, 0.85, 15.12, false);
    frame.castShadow = false;
  }
  // placa da fachada
  const signTex = tex(signTexture('MERCADO CENTRAL', '#0b1416', '#e8e2d2'), 1, 1, aniso);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25),
    new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false }));
  sign.position.set(0, 3.55, 15.32);
  scene.add(sign); // face externa: visível de quem chega pelo estacionamento

  // ------------------------------------------------- portas automáticas
  const auto = new THREE.Group();
  auto.position.set(0, 0, 15.0);
  scene.add(auto);
  const panelGeo = new THREE.BoxGeometry(1.9, 2.5, 0.08);
  const autoPanels = [];
  for (let i = 0; i < 2; i++) {
    const p = new THREE.Mesh(panelGeo, glassMat);
    p.position.set(i === 0 ? -0.95 : 0.95, 1.35, 0);
    p.castShadow = false;
    auto.add(p);
    // O colisor acompanha o painel: a abertura central fica realmente livre
    // quando as duas folhas deslizam para os lados.
    const col = { x0: p.position.x - 0.95, x1: p.position.x + 0.95, z0: 14.96, z1: 15.04, h: 2.5, active: true, auto: true };
    colliders.push(col);
    autoPanels.push({ mesh: p, col, closed: p.position.x, open: i === 0 ? -1.9 : 1.9 });
  }
  for (const x of [-2.1, 2.1]) solid(0.22, 2.6, 0.2, darkMetal, x, 1.3, 15.05, true);
  autoDoors.push({ group: auto, panels: autoPanels, center: new THREE.Vector3(0, 0, 15), open: false });

  // moldura superior da entrada
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, 0.22), darkMetal);
  lintel.position.set(0, 2.75, 15.05); scene.add(lintel);

  // ------------------------------------------------- estacionamento
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(70, 22), asphaltMat);
  lot.rotation.x = -Math.PI / 2;
  lot.position.set(0, -0.02, 26.2);
  lot.receiveShadow = true;
  scene.add(lot);

  const lineMat = new THREE.MeshStandardMaterial({ color: 0xb9b6a8, roughness: 0.9 });
  for (let i = -3; i <= 3; i++) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 4.6), lineMat);
    l.rotation.x = -Math.PI / 2;
    l.position.set(i * 3.2 - 8, 0.005, 24.5);
    scene.add(l);
  }

  function car(x, z, color, rot) {
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = rot || 0;
    const body = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.55 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.75, 1.85), body);
    b1.position.y = 0.62; b1.castShadow = true; g.add(b1);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.66, 1.7), body);
    b2.position.set(-0.15, 1.24, 0); b2.castShadow = true; g.add(b2);
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.5, 1.74),
      new THREE.MeshStandardMaterial({ color: 0x0c1216, roughness: 0.15, metalness: 0.4 }));
    win.position.set(-0.15, 1.3, 0); g.add(win);
    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14);
    for (const [wx, wz] of [[1.35, 0.92], [1.35, -0.92], [-1.3, 0.92], [-1.3, -0.92]]) {
      const wh = new THREE.Mesh(wheelGeo, new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.9 }));
      wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.34, wz); g.add(wh);
    }
    scene.add(g);
    colliders.push({ x0: x - 2.1, x1: x + 2.1, z0: z - 1.0, z1: z + 1.0, h: 1.5, active: true });
    return g;
  }
  car(-11, 24.5, 0x2a2f36, 0.02);
  car(-7.8, 24.5, 0x6b1f1f, -0.01);
  car(6.5, 24.5, 0x20303f, 0.03);

  // poste do estacionamento
  solid(0.16, 6.5, 0.16, darkMetal, 13, 3.25, 23, false);
  const lotLamp = light(13, 6.2, 23, 0xffd9a0, 22, 26);
  lotLamp.castShadow = false;
  lotLamp.userData.priority = 1;

  // ------------------------------------------------- luminárias
  const lampGeo = new THREE.BoxGeometry(3.4, 0.1, 0.6);
  const lampPositions = [];
  for (let xi = -3; xi <= 3; xi++) {
    for (let zi = -2; zi <= 2; zi++) {
      lampPositions.push([xi * 6, -0.5 + zi * 5.2]);
    }
  }
  const lampMeshes = lampPositions.map(([x, z]) => {
    const m = new THREE.Mesh(lampGeo, lampMat.clone());
    m.position.set(x, 4.72, z);
    scene.add(m);
    return m;
  });
  // luzes reais apenas em parte das luminárias (custo)
  const lightSpots = [[-12, 2.3], [0, 2.3], [12, 2.3], [-6, -3.5], [6, -3.5], [0, 7.5]];
  const roomLights = [];
  lightSpots.forEach(([x, z]) => {
    const l = light(x, 4.1, z, 0xeaf2ff, 26, 15);
    l.userData.priority = 3;
    // Sombra de luz pontual renderiza o cenário seis vezes por quadro.
    // Só o perfil alto paga esse custo.
    l.castShadow = shadowsOn && !!quality.pointShadow && x === 0;
    if (l.castShadow) {
      l.shadow.mapSize.set(touch ? 512 : 1024, touch ? 512 : 1024);
      l.shadow.bias = -0.002;
    }
    lamps.push({ mesh: null, light: l, base: 26, z });
  });

  // corredores: uma luminária piscando
  const flickerLamp = lampMeshes[Math.floor(lampMeshes.length / 2)];
  flickerLamp.userData.flicker = true;
  lamps.push({ mesh: flickerLamp, light: null, base: 1.6, flicker: true });

  // ------------------------------------------------- gôndolas
  const products = new Products();
  const stripMat = new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.5 });
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0xb3b7b8, roughness: 0.42, metalness: 0.5 });
  const priceTagPositions=[];

  function gondola(x, z0, z1, category) {
    const len = z1 - z0, cz = (z0 + z1) / 2;
    // base
    solid(1.15, 0.22, len, darkMetal, x, 0.11, cz, true);
    // prumadas
    for (let z = z0; z <= z1 + 0.01; z += 2.0) {
      solid(0.1, 2.0, 0.1, metalMat, x, 1.0, z, false);
    }
    // prateleiras
    const levels = [0.4, 0.86, 1.32, 1.78];
    for (const y of levels) {
      solid(1.1, 0.05, len, shelfMat, x, y, cz, false);
      // etiquetas de preço na frente
      for (const side of [-1, 1]) {
        for(let pz=z0+.55;pz<z1-.25;pz+=1.15)priceTagPositions.push({x:x+side*.585,y:y-.045,z:pz,side});
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, len), stripMat);
        strip.position.set(x + side * 0.56, y - 0.05, cz);
        scene.add(strip);
      }
      // Produtos organizados por setor: cada corredor tem embalagens com silhuetas próprias.
      const assortments = {
        MERCEARIA: [['carton','can','jar','pouch'], ['can','carton','pouch'], ['carton','jar','can'], ['pouch','carton','can']],
        BEBIDAS: [['bottle','can','bottle'], ['can','bottle','carton'], ['bottle','bottle','can'], ['carton','bottle','can']],
        LIMPEZA: [['detergent','spray','detergent'], ['bottle','detergent','spray'], ['detergent','box','spray'], ['spray','detergent','bottle']],
        LATICÍNIOS: [['milk','cheese','butter','yogurt'], ['milk','butter','cheese','yogurt'], ['cheese','milk','butter'], ['butter','yogurt','milk','cheese']],
        CONGELADOS: [['pouch','carton','box'], ['box','pouch','carton'], ['carton','box','pouch'], ['pouch','carton','box']],
        HIGIENE: [['bottle','tube','soap'], ['roll','soap','tube'], ['bottle','soap','tube'], ['tube','bottle','roll']],
        MASSAS: [['pasta','pasta','carton'], ['pasta','pouch','pasta'], ['pasta','pasta','pasta'], ['pasta','carton','pasta']]
      };
      const palette = {
        MERCEARIA: [0xd9a441,0xc84c36,0x477b4b,0x315e91,0xe8dfc9],
        BEBIDAS: [0x2875a8,0x9b2934,0x4a8b55,0xb6a04a,0x252d35],
        LIMPEZA: [0x3d9cba,0x4a9b65,0xe4d34e,0x315d9a,0xf0eee5],
        LATICÍNIOS: [0xf4eee0,0xf0c84b,0xe8d8a8,0x8bb6c6,0xd9b9a0],
        MASSAS: [0xe8c66a,0xd9a441,0xf2e6c8,0x4c8b54,0xc84c36],
        CONGELADOS: [0x8bbbd1,0xe7edf0,0x4d779a,0x6d9c83,0xe4b85d],
        HIGIENE: [0x69a9bd,0x8b6aa6,0xe8d9c2,0x5c9a83,0xd76e83]
      };
      const assortment = assortments[category] || assortments.MERCEARIA;
      const colors = palette[category] || palette.MERCEARIA;
      for (const side of [-1, 1]) {
        let z = z0 + 0.34;
        let index = 0;
        while (z < z1 - 0.22) {
          const type = assortment[Math.min(3, Math.floor((y - 0.4) / 0.46))][index % assortment[Math.min(3, Math.floor((y - 0.4) / 0.46))].length];
          const dimensions = {
            carton:[0.25,0.34,0.25], pouch:[0.27,0.32,0.18], soap:[0.22,0.14,0.16],
            can:[0.19,0.28,0.19], jar:[0.22,0.25,0.22], bottle:[0.19,0.38,0.19],
            detergent:[0.28,0.38,0.22], spray:[0.18,0.39,0.18], bread:[0.28,0.2,0.22],
            tube:[0.15,0.34,0.15], roll:[0.24,0.28,0.24], box:[0.28,0.26,0.24],
            milk:[0.24,0.38,0.24], cheese:[0.30,0.24,0.25], butter:[0.30,0.17,0.23],
            pasta:[0.24,0.38,0.13], yogurt:[0.20,0.22,0.20]
          };
          const [w,h,d] = dimensions[type] || dimensions.carton;
          const color = colors[(index + Math.floor(y * 5) + (side === 1 ? 2 : 0)) % colors.length];
          const brandSets = {
            MERCEARIA: ['Nestlé','Yoki','Heinz','Knorr','3 Corações'],
            BEBIDAS: ['Coca-Cola','Fanta','Sprite','Guaraná Antarctica','Del Valle'],
            LIMPEZA: ['OMO','Ypê','Veja','Ariel','Downy'],
            LATICÍNIOS: ['Danone','Itambé','Président','Qualy','Nestlé'],
            MASSAS: ['Barilla','Renata','Adria','Vitarella','Yoki'],
            CONGELADOS: ['Sadia','Seara','Perdigão','McCain','Sadia'],
            HIGIENE: ['Nivea','Dove','Rexona','Colgate','Oral-B']
          };
          const productNames = {
            MERCEARIA:{carton:'BISCOITO RECHEADO',pouch:'FEIJÃO PRONTO',can:'MILHO VERDE',jar:'MOLHO DE TOMATE'},
            BEBIDAS:{bottle:'REFRIGERANTE',can:'REFRIGERANTE LATA',carton:'SUCO NÉCTAR'},
            LIMPEZA:{detergent:'DETERGENTE LÍQUIDO',spray:'LIMPADOR MULTIUSO',bottle:'AMACIANTE'},
            LATICÍNIOS:{milk:'LEITE INTEGRAL',cheese:'QUEIJO',butter:'MANTEIGA',yogurt:'IOGURTE NATURAL'},
            MASSAS:{pasta:'ESPAGUETE',pouch:'MACARRÃO PARAFUSO',carton:'LASANHA'},
            CONGELADOS:{pouch:'BATATA CONGELADA',box:'PIZZA CONGELADA',carton:'HAMBÚRGUER'},
            HIGIENE:{bottle:'SHAMPOO',tube:'CREME DENTAL',soap:'SABONETE',roll:'PAPEL HIGIÊNICO'}
          };
          const deptNames=productNames[category]||productNames.MERCEARIA;
          const brand = (brandSets[category] || brandSets.MERCEARIA)[(index + Math.floor(y * 3) + (side === 1 ? 1 : 0)) % (brandSets[category] || brandSets.MERCEARIA).length];
          products.add(
            x + side * 0.34,
            y + 0.025 + h / 2,
            z + d / 2,
            w, h, d, color,
            side * (Math.random() - 0.5) * 0.08,
            type, brand, deptNames[type] || 'PRODUTO', side
          );
          z += Math.max(0.42, d + 0.16);
          index++;
        }
      }
    }
    // topo com caixas
    for (let z = z0 + 0.6; z < z1; z += 1.4) {
      solid(0.9, 0.3, 1.1, new THREE.MeshStandardMaterial({ color: 0xa8845c, roughness: 0.9 }),
        x, 2.09, z, false);
    }
    // placa de categoria
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.42),
      new THREE.MeshBasicMaterial({ map: tex(labelTexture(category), 1, 1, aniso), toneMapped: false }));
    pl.position.set(x - 0.6, 2.55, cz);
    pl.rotation.y = -Math.PI / 2;
    scene.add(pl);
    const pl2 = pl.clone();
    pl2.position.x = x + 0.6; pl2.rotation.y = Math.PI / 2;
    scene.add(pl2);
  }

  // Etiquetas de preço impressas, agrupadas em um único lote para preservar FPS.
  const priceCanvas=cvs(256,128),pg=priceCanvas.getContext('2d');
  pg.fillStyle='#f5f1e7';pg.fillRect(0,0,256,128);pg.fillStyle='#c92e2e';pg.fillRect(0,0,256,25);
  pg.fillStyle='#fff';pg.font='bold 18px Arial';pg.textAlign='center';pg.fillText('OFERTA',128,19);
  pg.fillStyle='#202326';pg.font='bold 48px Arial';pg.fillText('R$ 9,99',128,83);
  pg.fillStyle='#555';pg.font='12px Arial';pg.fillText('PREÇO POR UNIDADE',128,111);
  const priceGeo=new THREE.PlaneGeometry(.42,.19);
  const priceMat=new THREE.MeshBasicMaterial({map:tex(priceCanvas,1,1,2),side:THREE.DoubleSide,toneMapped:false});
  const priceMesh=new THREE.InstancedMesh(priceGeo,priceMat,priceTagPositions.length);
  const priceMatrix=new THREE.Matrix4(),pricePos=new THREE.Vector3(),priceScale=new THREE.Vector3(1,1,1),priceQuat=new THREE.Quaternion();
  priceTagPositions.forEach((p,i)=>{pricePos.set(p.x,p.y,p.z);priceQuat.setFromAxisAngle(new THREE.Vector3(0,1,0),p.side*Math.PI/2);priceMatrix.compose(pricePos,priceQuat,priceScale);priceMesh.setMatrixAt(i,priceMatrix);});
  priceMesh.instanceMatrix.needsUpdate=true;priceMesh.frustumCulled=false;scene.add(priceMesh);

  const categories = ['MERCEARIA', 'BEBIDAS', 'LIMPEZA', 'LATICÍNIOS', 'MASSAS', 'CONGELADOS', 'HIGIENE'];
  [-15, -10, -5, 0, 5, 10, 15].forEach((x, i) => gondola(x, -7.5, 4.5, categories[i]));

  // ------------------------------------------------- área de caixas
  const checkoutZ = 10.6;
  for (let i = 0; i < 4; i++) {
    const x = -9 + i * 5;
    solid(3.2, 0.95, 1.0, new THREE.MeshStandardMaterial({ color: 0xd8d4c6, roughness: 0.6 }),
      x, 0.475, checkoutZ, true);
    solid(3.2, 0.06, 1.0, darkMetal, x, 0.98, checkoutZ, false);
    // esteira
    solid(1.3, 0.06, 0.7, new THREE.MeshStandardMaterial({ color: 0x1b1d1f, roughness: 0.55 }),
      x - 0.8, 1.02, checkoutZ, false);
    // registradora
    const reg = solid(0.55, 0.32, 0.45, new THREE.MeshStandardMaterial({ color: 0x2b2f32, roughness: 0.6 }),
      x + 0.85, 1.17, checkoutZ, false);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x0d1a1f, emissive: 0x2f6f7a, emissiveIntensity: 0.5, roughness: 0.2 }));
    screen.position.set(x + 0.85, 1.42, checkoutZ - 0.2);
    screen.rotation.x = -0.35;
    scene.add(screen);
    // divisor de fila
    solid(0.08, 2.1, 0.08, metalMat, x - 1.9, 1.05, checkoutZ - 1.4, false);
    const num = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34),
      new THREE.MeshBasicMaterial({ map: tex(labelTexture('0' + (i + 1)), 1, 1, 1), toneMapped: false }));
    num.position.set(x - 1.9, 2.15, checkoutZ - 1.4);
    scene.add(num);
  }
  // caixa 3 (índice 2, x = 1) é interativo
  const caixa3 = solid(0.6, 0.4, 0.5, new THREE.MeshStandardMaterial({ color: 0x3a3f42, roughness: 0.5 }),
    1.9, 1.22, checkoutZ, false);
  caixa3.userData.interact = { id: 'caixa3', label: 'Abrir o caixa 3' };
  interactables.push(caixa3);

  // ------------------------------------------------- hortifruti
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x3f5d3e, roughness: 0.85 });
  const fruitMats = [0x8f2f2a, 0xd8a62c, 0x4b7a2b, 0xc46a1e, 0x6a8f2f].map(
    c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }));
  for (let i = 0; i < 8; i++) {
    const x = 12 + (i % 4) * 2.1, z = 9 + Math.floor(i / 4) * 2.0;
    solid(1.9, 0.42, 1.7, crateMat, x, 0.21, z, true);
    for (let f = 0; f < 12; f++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.1 + Math.random() * 0.05, 7, 6),
        fruitMats[(Math.random() * fruitMats.length) | 0]);
      s.position.set(x - 0.75 + Math.random() * 1.5, 0.48, z - 0.65 + Math.random() * 1.3);
      s.castShadow = true;
      scene.add(s);
    }
  }

  // ------------------------------------------------- padaria
  solid(5.4, 1.0, 1.8, new THREE.MeshStandardMaterial({ color: 0x7d5a3c, roughness: 0.8 }),
    18.6, 0.5, -4.5, true);
  const glassCase = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.9, 1.6), glassMat);
  glassCase.position.set(18.6, 1.6, -4.5);
  scene.add(glassCase);
  for (let i = 0; i < 16; i++) {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.16, 3, 6),
      new THREE.MeshStandardMaterial({ color: 0xb98347, roughness: 0.85 }));
    b.rotation.z = Math.PI / 2; b.rotation.y = Math.random() * 3;
    b.position.set(16.2 + Math.random() * 4.8, 1.2, -5.1 + Math.random() * 1.2);
    scene.add(b);
  }
  // prateleira de pães atrás
  solid(0.5, 2.2, 4.6, metalMat, 21.5, 1.1, -4.5, true);
  for (let y = 0.7; y < 2.2; y += 0.55) {
    solid(0.45, 0.05, 4.4, shelfMat, 21.3, y, -4.5, false);
  }

  // ------------------------------------------------- congelados
  for (let i = 0; i < 4; i++) {
    const z = -5 + i * 3.2;
    solid(1.5, 2.4, 3.0, new THREE.MeshStandardMaterial({ color: 0x8d9497, roughness: 0.4, metalness: 0.45 }),
      -21.1, 1.2, z, true);
    const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.0), coldMat);
    doorGlass.position.set(-20.32, 1.25, z);
    doorGlass.rotation.y = Math.PI / 2;
    scene.add(doorGlass);
    // gradil interno com caixas
    for (let y = 0.5; y < 2.0; y += 0.5) {
      products.add(-21.0, y, z - 1.1 + Math.random() * 2.2, 0.5, 0.12, 0.4, 0xdfe7ee, 0);
    }
  }

  // ------------------------------------------------- salas dos fundos
  const rooms = [
    { name: 'Administração', x0: -22, x1: -14.5, door: -18.2 },
    { name: 'Monitoramento', x0: -14, x1: -4.5, door: -9.2 },
    { name: 'Depósito', x0: -4, x1: 4.5, door: 0.2 },
    { name: 'Vestiário', x0: 5, x1: 13.5, door: 9.2 },
    { name: 'Sala Elétrica', x0: 14, x1: 22, door: 18 }
  ];
  const wallZ = -10;
  // paredes divisórias
  for (const r of rooms) {
    solid(0.22, 4.8, 5, wallMatPlain, r.x0 + 0.11, 2.4, -12.5, true);
  }
  solid(0.22, 4.8, 5, wallMatPlain, 22.05, 2.4, -12.5, true);

  // parede frontal dos fundos com vãos para as portas
  let cursor = -22;
  for (const r of rooms) {
    const left = r.door - 0.62, right = r.door + 0.62;
    if (left > cursor) solid(left - cursor, 4.8, 0.22, wallMatPlain, (cursor + left) / 2, 2.4, wallZ, true);
    solid(1.24, 2.6, 0.22, wallMatPlain, r.door, 3.5, wallZ, false); // verga acima da porta
    cursor = right;
  }
  solid(22 - cursor, 4.8, 0.22, wallMatPlain, (cursor + 22) / 2, 2.4, wallZ, true);

  function makeDoor(x, z, label, rot) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot || 0;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.2, 0.07), doorMat);
    panel.position.set(0.58, 1.1, 0);
    panel.castShadow = true;
    g.add(panel);
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), metalMat);
    handle.position.set(1.02, 1.05, 0.07);
    g.add(handle);
    scene.add(g);
    panel.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(panel);
    const col = { x0: bb.min.x, x1: bb.max.x, z0: bb.min.z, z1: bb.max.z, h: 2.2, active: true };
    colliders.push(col);
    panel.userData.interact = { id: 'door:' + label, label: (open) => open ? 'Fechar a porta' : 'Abrir a porta' };
    interactables.push(panel);
    const d = { group: g, panel, col, open: false, angle: 0, target: 0, label, autoclose: 0 };
    doors.push(d);
    roomDoors.push(d);
    // placa da sala
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.3),
      new THREE.MeshBasicMaterial({ map: tex(labelTexture(label.toUpperCase()), 1, 1, 1), toneMapped: false }));
    s.position.set(x, 2.55, z + 0.14);
    scene.add(s);
    return d;
  }
  const doorByRoom = {};
  rooms.forEach(r => { doorByRoom[r.name] = makeDoor(r.door - 0.58, wallZ, r.name, 0); });

  // --- interiores
  const deskMat = new THREE.MeshStandardMaterial({ color: 0x6b5a45, roughness: 0.7 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x22262a, roughness: 0.7 });
  const monMat = new THREE.MeshStandardMaterial({
    color: 0x0b1114, emissive: 0x1f8fa0, emissiveIntensity: 0.6, roughness: 0.25
  });

  function desk(x, z, rot) {
    solid(2.2, 0.08, 1.0, deskMat, x, 0.76, z, false, rot);
    solid(0.08, 0.76, 0.9, deskMat, x - 0.95, 0.38, z, false, rot);
    solid(0.08, 0.76, 0.9, deskMat, x + 0.95, 0.38, z, false, rot);
    colliders.push({ x0: x - 1.1, x1: x + 1.1, z0: z - 0.5, z1: z + 0.5, h: 0.8, active: true });
    // cadeira
    solid(0.5, 0.1, 0.5, chairMat, x, 0.45, z + 0.85, false);
    solid(0.5, 0.5, 0.08, chairMat, x, 0.75, z + 1.05, false);
  }
  const monitorScreens = [];
  function monitor(x, y, z, rot, w) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w || 0.7, (w || 0.7) * 0.62), monMat.clone());
    m.position.set(x, y, z);
    m.rotation.y = rot || 0;
    scene.add(m);
    monitorScreens.push(m);
    solid(0.07, 0.2, 0.07, darkMetal, x, y - 0.22, z + 0.05, false);
    return m;
  }

  // Administração
  desk(-18.4, -12.2);
  monitor(-18.4, 1.25, -12.5, 0, 0.72);
  solid(3.0, 2.1, 0.6, new THREE.MeshStandardMaterial({ color: 0x5a5f5c, roughness: 0.8 }),
    -20.6, 1.05, -14.6, true);
  // relógio de ponto (interativo)
  const ponto = solid(0.24, 0.34, 0.16, new THREE.MeshStandardMaterial({ color: 0xd8d4c6, roughness: 0.5 }),
    -16.2, 1.45, -14.6, false);
  ponto.userData.interact = { id: 'ponto', label: 'Bater o ponto' };
  interactables.push(ponto);

  // Monitoramento
  desk(-9.2, -12.2);
  // Notebook compacto de 14 polegadas: dimensões reais em relação à mesa.
  const laptop = new THREE.Group();
  laptop.position.set(-9.2, 0, -12.22);
  const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.018, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x30383e, roughness: 0.32, metalness: 0.72 }));
  laptopBase.position.set(0, 0.812, 0); laptop.add(laptopBase);
  const keyboard = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.003, 0.145),
    new THREE.MeshStandardMaterial({ color: 0x11171c, roughness: 0.7 }));
  keyboard.position.set(0, 0.823, -0.018); laptop.add(keyboard);
  const trackpad = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.002, 0.052),
    new THREE.MeshStandardMaterial({ color: 0x737d83, roughness: 0.4, metalness: 0.35 }));
  trackpad.position.set(0, 0.825, 0.078); laptop.add(trackpad);
  const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.009, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x77828a, metalness: 0.8, roughness: 0.25 }));
  hinge.position.set(0, 0.827, -0.119); laptop.add(hinge);
  const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.23, 0.018),
    new THREE.MeshStandardMaterial({ color: 0x171d22, roughness: 0.3, metalness: 0.65 }));
  screenFrame.position.set(0, 0.952, -0.123); laptop.add(screenFrame);
  const screenGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.20),
    new THREE.MeshBasicMaterial({ color: 0x102a32, toneMapped: false }));
  screenGlass.position.set(0, 0.952, -0.112); laptop.add(screenGlass);
  const webcam = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x8dd8e8 }));
  webcam.position.set(0, 1.067, -0.112); laptop.add(webcam);
  scene.add(laptop);
  screenGlass.userData.interact = { id: 'cctv:laptop', label: 'Abrir central de monitoramento' };
  interactables.push(screenGlass);
  solid(0.9, 1.6, 0.4, darkMetal, -12.6, 1.2, -14.7, true);

  // Depósito
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2; j++) {
      solid(1.5, 1.0, 1.3, new THREE.MeshStandardMaterial({ color: 0x9c7b53, roughness: 0.9 }),
        -2.6 + i * 1.7, 0.5 + j * 1.02, -13.4, true);
    }
  }
  solid(0.14, 2.2, 2.6, metalMat, 3.4, 1.1, -12.5, true);
  for (let y = 0.6; y < 2.1; y += 0.5) solid(0.6, 0.05, 2.4, shelfMat, 3.3, y, -12.5, false);

  // Vestiário
  for (let i = 0; i < 3; i++) {
    solid(0.6, 2.0, 0.5, new THREE.MeshStandardMaterial({ color: 0x4b5a60, roughness: 0.6, metalness: 0.3 }),
      6.6 + i * 0.65, 1.0, -14.5, false);
  }
  solid(2.2, 0.1, 0.5, deskMat, 8.2, 0.48, -11.6, false);
  // armários onde o jogador pode se esconder (Fase 3)
  for (let i = 0; i < 3; i++) {
    const lx = 6.6 + i * 0.65;
    const doorLocker = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.9, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x556670, roughness: 0.55, metalness: 0.35 }));
    doorLocker.position.set(lx, 1.0, -14.24);
    scene.add(doorLocker);
    doorLocker.userData.interact = {
      id: 'hide',
      label: 'Esconder-se no armário',
      yaw: Math.PI,
      spot: new THREE.Vector3(lx, 0, -14.18)
    };
    interactables.push(doorLocker);
    // fresta de ventilação
    for (let k = 0; k < 3; k++) {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.01),
        new THREE.MeshStandardMaterial({ color: 0x11171a, roughness: 0.9 }));
      slit.position.set(lx, 1.62 + k * 0.07, -14.22);
      scene.add(slit);
    }
  }

  // crachá (interativo)
  const cracha = solid(0.16, 0.22, 0.02, new THREE.MeshStandardMaterial({
    color: 0xe8e4d8, roughness: 0.4, emissive: 0x2a2a22, emissiveIntensity: 0.3
  }), 8.05, 0.56, -11.55, false);
  cracha.rotation.x = -Math.PI / 2;
  cracha.userData.interact = { id: 'cracha', label: 'Pegar o crachá' };
  interactables.push(cracha);

  // Sala Elétrica
  solid(1.8, 2.2, 0.45, new THREE.MeshStandardMaterial({ color: 0x5b6164, roughness: 0.5, metalness: 0.4 }),
    19.2, 1.2, -14.7, true);
  solid(1.4, 0.1, 0.1, metalMat, 19.2, 1.9, -14.4, false);
  solid(1.4, 0.1, 0.1, metalMat, 19.2, 1.4, -14.4, false);
  const switchBox = solid(0.2, 0.3, 0.12, new THREE.MeshStandardMaterial({ color: 0xd8d4c6, roughness: 0.6 }),
    15.6, 1.5, -10.15, false);
  switchBox.userData.interact = { id: 'luz', label: 'Desligar as luzes' };
  interactables.push(switchBox);

  // luz das salas
  rooms.forEach(r => {
    const l = light((r.x0 + r.x1) / 2, 3.4, -12.4, 0xe6edf4, 12, 8);
    l.userData.priority = 2;
    roomLights.push(l);
  });

  // ------------------------------------------------- relatório no corredor
  const report = solid(0.3, 0.22, 0.02, new THREE.MeshStandardMaterial({
    color: 0xf0ece0, roughness: 0.75, emissive: 0x2a2822, emissiveIntensity: 0.25
  }), 1.62, 0.95, 0.4, false);
  report.rotation.x = -0.5;
  report.userData.interact = { id: 'relatorio', label: 'Ler o relatório' };
  interactables.push(report);

  // ------------------------------------------------- placa de saída
  const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.28),
    new THREE.MeshBasicMaterial({ color: 0x1f7a3a, toneMapped: false }));
  exitSign.position.set(0, 3.1, 14.86);
  scene.add(exitSign);

  // ------------------------------------------------- detalhes do mercado (Fase 2)
  const propMat = new THREE.MeshStandardMaterial({ color: 0x8f989d, roughness: 0.42, metalness: 0.7 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x14171a, roughness: 0.9 });
  const cardMat = new THREE.MeshStandardMaterial({ color: 0xa8845c, roughness: 0.92 });

  // Carrinhos de supermercado com cesto vazado, malha metálica e rodas giratórias.
  function cart(x, z, rot, empty, interactable = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot || 0;
    const steel = new THREE.MeshStandardMaterial({ color: 0xaeb8bd, roughness: 0.28, metalness: 0.88 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x59636a, roughness: 0.38, metalness: 0.82 });
    const redGrip = new THREE.MeshStandardMaterial({ color: 0x9f2928, roughness: 0.52, metalness: 0.04 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x111416, roughness: 0.94 });
    const addBar = (parent, a, b, radius, material) => {
      const av = new THREE.Vector3(...a), bv = new THREE.Vector3(...b);
      const delta = new THREE.Vector3().subVectors(bv,av);
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,delta.length(),8),material);
      mesh.position.copy(av).add(bv).multiplyScalar(.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
      mesh.castShadow = true; parent.add(mesh); return mesh;
    };
    // Cesto: quatro bordas superiores, base e barras verticais/horizontais abertas.
    const basket = new THREE.Group(); basket.position.y=.82; g.add(basket);
    const w=.31, front=.48, back=-.48, low=-.23, high=.23;
    const corners=[
      [[-w,low,back],[w,low,back]], [[-w,low,front],[w,low,front]],
      [[-w,low,back],[-w,low,front]], [[w,low,back],[w,low,front]],
      [[-w,high,back],[w,high,back]], [[-w,high,front],[w,high,front]],
      [[-w,high,back],[-w,high,front]], [[w,high,back],[w,high,front]]
    ];
    corners.forEach(([a,b])=>addBar(basket,a,b,.014,steel));
    for(let i=1;i<=5;i++){
      const z=back+(front-back)*i/6;
      addBar(basket,[-w,low,z],[w,low,z],.008,darkSteel);
      addBar(basket,[-w,high,z],[w,high,z],.008,steel);
    }
    for(const sx of [-w,w]){
      for(let i=1;i<=7;i++){
        const z=back+(front-back)*i/8;
        addBar(basket,[sx,low,z],[sx,high,z],.009,steel);
      }
      for(let j=1;j<=3;j++){
        const y=low+(high-low)*j/4;
        addBar(basket,[sx,y,back],[sx,y,front],.009,steel);
      }
    }
    // Fundo gradeado e apoio inferior.
    for(let i=-2;i<=2;i++) addBar(basket,[i*.105,low,back],[i*.105,low,front],.008,darkSteel);
    const tray = new THREE.Mesh(new THREE.BoxGeometry(.48,.035,.76),darkSteel);
    tray.position.set(0,.48,-.02); g.add(tray);
    // Alça tubular e empunhadura vermelha.
    addBar(g,[-.29,1.08,-.57],[.29,1.08,-.57],.025,steel);
    const grip=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.52,16),redGrip);
    grip.rotation.z=Math.PI/2; grip.position.set(0,1.08,-.57); g.add(grip);
    for(const sx of [-.25,.25]){
      addBar(g,[sx,.52,-.52],[sx,.99,-.52],.018,steel);
      addBar(g,[sx,.52,.45],[sx,.23,.52],.018,steel);
    }
    // Quatro rodas de borracha com garfos e eixos metálicos.
    for(const sx of [-.25,.25]) for(const sz of [-.42,.42]){
      const fork=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.13,10),darkSteel);
      fork.position.set(sx,.17,sz); g.add(fork);
      const wheel=new THREE.Mesh(new THREE.TorusGeometry(.064,.018,8,18),rubber);
      wheel.rotation.y=Math.PI/2; wheel.position.set(sx,.09,sz); g.add(wheel);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.045,12),steel);
      hub.rotation.z=Math.PI/2; hub.position.set(sx,.09,sz); g.add(hub);
    }
    if(!empty){
      const bagMat=new THREE.MeshStandardMaterial({color:0xd8d2c0,roughness:.88});
      const bag=new THREE.Mesh(new THREE.BoxGeometry(.26,.27,.25),bagMat);
      bag.position.set(.04,.83,.12); g.add(bag);
    }
    g.rotation.order='YXZ';
    scene.add(g);
    const collider={x0:x-.42,x1:x+.42,z0:z-.62,z1:z+.62,h:1.15,active:true};
    colliders.push(collider);
    const record={group:g,collider,interactable,hit:null};
    carts.push(record);
    if(interactable){
      const hit=new THREE.Mesh(new THREE.BoxGeometry(.86,1.05,1.12),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false,side:THREE.DoubleSide}));
      // A caixa alcança a altura do olhar em primeira pessoa para a mira central detectar o carrinho.
      hit.position.set(0,1.43,0); g.add(hit);
      hit.userData.interact={id:'cart:'+ (carts.length-1),label:'Segurar carrinho'};
      interactables.push(hit);
      record.hit=hit;
    }
  }

  // Mão e antebraço procedurais presos à alça (lado local -Z do carrinho).
  // O glTF em assets/models/hands é estático, sem esqueleto, e soma ~17 MB de
  // texturas: não compensa no celular. Uma luva escura resolve o encaixe.
  const gloveMat=new THREE.MeshStandardMaterial({color:0x6a7370,roughness:.85,metalness:.03});
  const sleeveMat=new THREE.MeshStandardMaterial({color:0x1f2c31,roughness:.92,metalness:.02});
  const carryHand=new THREE.Group();
  carryHand.visible=false;
  {
    const hx=-0.16; // mão direita: no espaço local do carrinho, +X é a esquerda
    const palm=new THREE.Mesh(new THREE.BoxGeometry(.1,.13,.09),gloveMat);
    palm.position.set(hx,1.078,-.617);
    const fingers=new THREE.Mesh(new THREE.BoxGeometry(.09,.07,.075),gloveMat);
    fingers.position.set(hx,1.032,-.566);
    const thumb=new THREE.Mesh(new THREE.BoxGeometry(.034,.058,.055),gloveMat);
    thumb.position.set(hx,1.126,-.596);
    const a=new THREE.Vector3(hx-.01,1.05,-.64), b=new THREE.Vector3(hx-.07,.74,-.9);
    const delta=new THREE.Vector3().subVectors(b,a);
    const arm=new THREE.Mesh(new THREE.CylinderGeometry(.041,.036,delta.length(),8),gloveMat);
    arm.position.copy(a).add(b).multiplyScalar(.5);
    arm.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());
    const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.052,.052,.09,8),sleeveMat);
    cuff.position.copy(b);
    cuff.quaternion.copy(arm.quaternion);
    for(const mesh of [palm,fingers,thumb,arm,cuff]){mesh.castShadow=false;mesh.receiveShadow=false;carryHand.add(mesh);}
  }
  // Os quatro carrinhos da entrada e o carrinho do corredor podem ser pegos.
  cart(-5.4, 12.9, 0.12, true, true);
  cart(-6.2, 13.4, 0.22, true, true);
  cart(-5.9, 11.9, -0.1, false, false);
  cart(6.2, 13.1, -0.18, true, true);
  cart(7.0, 12.6, -0.28, true, true);
  cart(-2.1, -1.6, 1.35, false, true); // carrinho interativo no corredor

  // Oito câmeras de CFTV distribuídas por pontos distintos do mercado.
  const cctvSpecs = [
    { label:'01 · ENTRADA PRINCIPAL', position:[-21.7,3.85,13.2], target:[-8,1,11] },
    { label:'02 · CAIXAS', position:[21.7,3.85,12.6], target:[8,1,10] },
    { label:'03 · CORREDOR ESQUERDO', position:[-21.7,3.85,-8.4], target:[-10,1,-1] },
    { label:'04 · CORREDOR CENTRAL', position:[0,3.9,13.8], target:[0,1,-2] },
    { label:'05 · CORREDOR DIREITO', position:[21.7,3.85,-8.4], target:[10,1,-1] },
    { label:'06 · ESTOQUE', position:[9.4,3.85,-8.6], target:[4,1,-10] },
    { label:'07 · ADMINISTRAÇÃO', position:[-8.4,3.85,-14.2], target:[-16,1,-12] },
    { label:'08 · ACESSO LATERAL', position:[-8.4,3.85,9.6], target:[8,1,7] }
  ];
  const cctvFeeds = cctvSpecs.map((spec, i) => {
    const cam = new THREE.PerspectiveCamera(70, 16 / 9, 0.12, 75);
    cam.position.set(...spec.position);
    cam.lookAt(...spec.target);
    cam.updateProjectionMatrix();
    return { camera:cam, label:spec.label, index:i };
  });

  // câmeras de segurança no teto
  const camMat = new THREE.MeshStandardMaterial({ color: 0x22272b, roughness: 0.55, metalness: 0.25 });
  const ledMat = new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff2222, emissiveIntensity: 2 });
  function secCam(x, y, z, ry) {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = ry || 0;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.34, 6), darkMetal);
    arm.rotation.z = Math.PI / 2; arm.position.x = 0.17; g.add(arm);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), camMat);
    body.rotation.x = Math.PI; g.add(body);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.055, 12),
      new THREE.MeshStandardMaterial({ color: 0x05080a, roughness: 0.12, metalness: 0.5 }));
    lens.position.y = -0.112; lens.rotation.x = -Math.PI / 2; g.add(lens);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), ledMat);
    led.position.set(0.06, -0.07, 0.06); g.add(led);
    scene.add(g);
  }
  secCam(-21.7, 4.1, 13.2, -0.6);
  secCam(21.7, 4.1, 12.6, 3.7);
  secCam(-21.7, 4.1, -8.4, -0.5);
  secCam(0, 4.1, 13.8, Math.PI);
  secCam(21.7, 4.1, -8.4, 3.6);
  secCam(9.4, 4.1, -8.6, 2.3);
  secCam(-8.4, 4.1, -14.2, 0.9);
  secCam(-8.4, 4.1, 9.6, 0.9);

  // placas suspensas sobre os corredores
  const hangMat = new THREE.MeshStandardMaterial({ color: 0xb9b3a4, roughness: 0.7 });
  ['MERCEARIA', 'BEBIDAS', 'LIMPEZA', 'LATICÍNIOS', 'MASSAS', 'CONGELADOS', 'HIGIENE'].forEach((name, i) => {
    const x = -14 + i * 5;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.58),
      new THREE.MeshBasicMaterial({ map: tex(labelTexture(name), 1, 1, aniso), toneMapped: false, side: THREE.DoubleSide }));
    pl.position.set(x, 3.35, 6.2);
    scene.add(pl);
    for (const s of [-1, 1]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.35, 4), darkMetal);
      rod.position.set(x + s * 0.9, 3.95, 6.2);
      scene.add(rod);
    }
  });

  // faixa de oferta na entrada
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.0),
    new THREE.MeshBasicMaterial({ map: tex(signTexture('OFERTA DO DIA · 50% OFF', '#8f2b24', '#f7ecd0'), 1, 1, aniso), toneMapped: false }));
  banner.position.set(-1.5, 3.45, 12.4);
  banner.rotation.y = Math.PI;
  scene.add(banner);
  for (const s of [-1, 1]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.2, 4), darkMetal);
    rod.position.set(-1.5 + s * 2.6, 4.2, 12.4);
    scene.add(rod);
  }

  // relógio de parede
  const wallClock = new THREE.Mesh(new THREE.CircleGeometry(0.48, 24),
    new THREE.MeshBasicMaterial({ map: tex(clockTexture(), 1, 1, aniso), toneMapped: false }));
  wallClock.position.set(-3.1, 3.0, -9.82);
  wallClock.rotation.y = 0;
  scene.add(wallClock);

  // piso molhado: cone e aviso
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xd8b32c, roughness: 0.7 });
  for (const [cx, cz] of [[2.6, -2.4], [-3.4, 6.6]]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.5, 10), coneMat);
    cone.position.set(cx, 0.25, cz); scene.add(cone);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.4), rubberMat);
    base.position.set(cx, 0.02, cz); scene.add(base);
    const signPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.5),
      new THREE.MeshBasicMaterial({ map: tex(labelTexture('PISO MOLHADO'), 1, 1, 1), toneMapped: false, side: THREE.DoubleSide }));
    signPlate.position.set(cx, 0.7, cz);
    signPlate.rotation.y = 0.4;
    scene.add(signPlate);
  }

  // paletes com caixas
  function pallet(x, z, h) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 1.1), cardMat);
    p.position.set(x, 0.07, z); p.receiveShadow = true; scene.add(p);
    for (let i = 0; i < (h || 2); i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.9),
        new THREE.MeshStandardMaterial({ color: 0xb0895e, roughness: 0.95 }));
      b.position.set(x, 0.35 + i * 0.44, z);
      b.castShadow = true; b.receiveShadow = true; scene.add(b);
      const tape = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.424, 0.91),
        new THREE.MeshStandardMaterial({ color: 0xd8bd87, roughness: 0.82 }));
      tape.position.set(x, b.position.y, z);
      scene.add(tape);
      const shippingLabel = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.18, 0.28),
        new THREE.MeshStandardMaterial({ color: 0xe8e2d3, roughness: 0.9 }));
      shippingLabel.position.set(x + 0.556, b.position.y + 0.025, z - 0.12);
      scene.add(shippingLabel);
      for (let line = 0; line < 3; line++) {
        const mark = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, 0.16 - line * 0.025),
          new THREE.MeshStandardMaterial({ color: 0x343434, roughness: 1 }));
        mark.position.set(x + 0.565, b.position.y + 0.065 - line * 0.035, z - 0.12);
        scene.add(mark);
      }
    }
    colliders.push({ x0: x - 0.7, x1: x + 0.7, z0: z - 0.6, z1: z + 0.6, h: 1.5, active: true });
  }
  pallet(17.4, 6.4, 3);
  pallet(14.2, 12.9, 2);
  pallet(-17.6, 7.4, 3);

  // cestinhas empilhadas na entrada
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xd8483a, roughness: 0.6 }));
    b.position.set(-3.9, 0.42 + i * 0.16, 12.6);
    scene.add(b);
  }
  solid(0.7, 1.4, 0.5, darkMetal, -3.9, 0.7, 12.6, true);

  // lixeiras
  for (const [bx, bz] of [[-12, 7.4], [4.2, 7.6], [-20.4, -6.2], [20.6, 3.4]]) {
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.72, 12),
      new THREE.MeshStandardMaterial({ color: 0x3d4548, roughness: 0.7, metalness: 0.3 }));
    bin.position.set(bx, 0.36, bz); bin.castShadow = true; scene.add(bin);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 12), propMat);
    lid.position.set(bx, 0.74, bz); scene.add(lid);
    colliders.push({ x0: bx - 0.3, x1: bx + 0.3, z0: bz - 0.3, z1: bz + 0.3, h: 0.8, active: true });
  }

  // luz de emergência acima das portas dos fundos
  const emergencyMat = new THREE.MeshStandardMaterial({
    color: 0x2a7a44, emissive: 0x27c060, emissiveIntensity: 1.4, roughness: 0.4
  });
  for (const r of rooms) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.1), emergencyMat);
    e.position.set(r.door, 2.86, -9.88);
    scene.add(e);
  }
  const emLight = new THREE.PointLight(0x39e07a, 3.2, 7, 2);
  emLight.position.set(0.2, 2.8, -9.4);
  scene.add(emLight);

  // espelho de segurança no canto
  const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({ color: 0x9fb3bd, roughness: 0.08, metalness: 1 }));
  mirror.position.set(-20.9, 3.4, 13.9);
  mirror.rotation.set(Math.PI * 0.62, 0.8, 0);
  scene.add(mirror);

  // cartazes nas paredes
  const posterData = [
    ['NAO CORRA', 18.9, 2.6, -9.86, 0],
    ['MERCADO CENTRAL', -20.9, 2.6, -2.0, Math.PI / 2],
    ['ABERTO 24 HORAS', 20.9, 2.6, -1.0, -Math.PI / 2]
  ];
  for (const [txt, px, py, pz, ry] of posterData) {
    const po = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55),
      new THREE.MeshBasicMaterial({ map: tex(labelTexture(txt), 1, 1, 1), toneMapped: false }));
    po.position.set(px, py, pz);
    po.rotation.y = ry;
    scene.add(po);
  }

  // itens na esteira dos caixas 1 e 2
  for (const [cx, i] of [[-9, 0], [-4, 1]]) {
    for (let k = 0; k < 3; k++) {
      const it = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.16),
        new THREE.MeshStandardMaterial({ color: PRODUCT_COLORS[(k + i) % PRODUCT_COLORS.length], roughness: 0.6 }));
      it.position.set(cx - 1.1 + k * 0.3, 1.12, 10.6 + (k % 2) * 0.12);
      it.castShadow = true;
      scene.add(it);
    }
  }

  products.build(scene, interactables);

  // ------------------------------------------------- poeira
  let dust = null;
  if (quality.dust > 0) {
    const n = Math.min(quality.dust, 500);
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 42;
      pos[i * 3 + 1] = Math.random() * 4.4;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 26;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({
      color: 0xdfe6ea, size: 0.02, transparent: true, opacity: 0.35, depthWrite: false
    });
    dust = new THREE.Points(g, m);
    scene.add(dust);
  }

  // ------------------------------------------------- carrinho na mão
  let cartPrevYaw = 0, cartRoll = 0, cartYaw = 0, cartHasPrev = false;

  // Testa a área da cesta (três pontos no comprimento) contra paredes e móveis.
  function cartBlocked(x, z, yaw) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    // Do vão atrás da alça (perto do jogador) até a frente da cesta.
    const offs = [-0.85, -0.4, 0.05, 0.5];
    for (let o = 0; o < offs.length; o++) {
      const px = x + fx * offs[o], pz = z + fz * offs[o];
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (c.active === false) continue;
        if (px > c.x0 - 0.3 && px < c.x1 + 0.3 && pz > c.z0 - 0.3 && pz < c.z1 + 0.3) return true;
      }
    }
    return false;
  }

  // ------------------------------------------------- qualidade em tempo real
  // Mostra só as luzes mais importantes do perfil. As lâmpadas emissivas
  // continuam visíveis, então o mercado não fica às escuras.
  function applyQuality(q) {
    const max = Math.max(2, q.lights | 0);
    const ordered = lights.slice().sort((a, b) => (b.userData.priority || 0) - (a.userData.priority || 0));
    ordered.forEach((l, i) => { l.visible = i < max; });
    if (dust) dust.visible = q.dust > 0;
  }
  applyQuality(quality);

  // ------------------------------------------------- atualização
  const tmp = new THREE.Vector3();
  let t = 0;
  let dustTick = 0;

  function update(dt, camPos) {
    t += dt;

    // portas manuais
    for (const d of doors) {
      const want = d.open ? -1.75 : 0;
      d.angle += (want - d.angle) * Math.min(1, dt * 9);
      d.group.rotation.y = d.angle;
      d.col.active = Math.abs(d.angle) < 0.35;
      if (d.open && d.autoclose > 0) {
        d.autoclose -= dt;
        if (d.autoclose <= 0) { d.open = false; }
      }
    }

    // Portas automáticas com histerese: abrem antes da aproximação e
    // só começam a fechar quando o jogador já se afastou bem da entrada.
    for (const a of autoDoors) {
      const dist = camPos.distanceTo(a.center);
      if (!a.open && dist < 4.6) a.open = true;
      else if (a.open && dist > 5.6) a.open = false;

      for (const p of a.panels) {
        const target = a.open ? p.open : p.closed;
        p.mesh.position.x += (target - p.mesh.position.x) * Math.min(1, dt * 7);

        // Colisor sincronizado com a posição real da folha. Não desligamos
        // toda a barreira: apenas liberamos o vão central entre os painéis.
        p.col.x0 = p.mesh.position.x - 0.95;
        p.col.x1 = p.mesh.position.x + 0.95;
        p.col.active = true;
      }
    }

    // lâmpada piscando
    for (const l of lamps) {
      if (!l.flicker) continue;
      const on = Math.sin(t * 11) > -0.75 && (Math.sin(t * 2.3) > 0.2);
      if (l.mesh) l.mesh.material.emissiveIntensity = on ? 1.6 : 0.15;
      if (l.light) l.light.intensity = on ? l.base : 2;
    }

    if (dust && dust.visible) {
      // Poeira é só atmosfera: atualiza em quadro alternado para poupar CPU.
      dustTick = (dustTick + 1) % 2;
      if (dustTick === 0) {
        const p = dust.geometry.attributes.position;
        for (let i = 0; i < p.count; i += 3) {
          p.setY(i, p.getY(i) + Math.sin(t * 0.4 + i) * 0.0006 + 0.0004);
          if (p.getY(i) > 4.6) p.setY(i, 0.1);
        }
        p.needsUpdate = true;
      }
    }

    for (const l of roomLights) {
      if (l.userData && l.userData.off) l.intensity = 0;
    }
  }

  function toggleRoomLights(off) {
    for (const l of roomLights) l.intensity = off ? 0 : 12;
  }

  function setLightsOff(off) {
    // apaga metade das luminárias (evento de energia — usado nas fases 3 e 4)
    for (const l of lamps) {
      if (l.light && !l.flicker) l.light.intensity = off ? 3 : l.base;
    }
    for (const m of lampMeshes) {
      if (!m.userData.flicker) m.material.emissiveIntensity = off ? 0.25 : 1.6;
    }
  }

  return {
    colliders, interactables, doors, autoDoors, lamps, lights, roomLights,
    cctvFeeds, update, setLightsOff, toggleRoomLights, applyQuality, doorByRoom,
    startCarryCart(index) {
      const item=carts[index];
      if(!item || !item.interactable) return false;
      if(item.carried) return true;
      if(carts.some(c=>c.carried)) return false;
      item.carried=true;
      item.collider.active=false;
      if(item.hit) { item.hit.visible=false; item.hit.userData.interact.disabled=true; }
      item.group.add(carryHand);
      carryHand.visible=true;
      cartHasPrev=false;
      return true;
    },
    dropCarriedCart(player) {
      const item=carts.find(c=>c.carried);
      if(!item) return false;
      item.carried=false;
      const baseYaw=player?player.yaw:item.group.rotation.y-Math.PI;
      // Cai à frente dos pés. A distância mínima mantém o colisor fora do
      // jogador (0,62 m + raio 0,34), para ele não ficar preso no carrinho.
      let yaw=baseYaw;
      let px=item.group.position.x, pz=item.group.position.z;
      if(player){
        let found=false;
        // Testa a frente e, se estiver bloqueado, lados a 30°/60°/90°.
        for(const ang of [0,0.52,-0.52,1.05,-1.05,1.57,-1.57]){
          yaw=baseYaw+ang;
          const fx=-Math.sin(yaw), fz=-Math.cos(yaw);
          for(let dist=1.35;dist>=1.0;dist-=0.07){
            const tx=player.pos.x+fx*dist, tz=player.pos.z+fz*dist;
            if(!cartBlocked(tx,tz,yaw)){ px=tx; pz=tz; found=true; break; }
          }
          if(found) break;
        }
        if(!found){
          yaw=baseYaw;
          px=player.pos.x-Math.sin(yaw)*1.0;
          pz=player.pos.z-Math.cos(yaw)*1.0;
        }
      }
      item.group.visible=true;
      item.group.position.set(px,0,pz);
      item.group.rotation.set(0,yaw+Math.PI,0);
      item.group.updateMatrix();
      item.group.updateMatrixWorld(true);
      item.group.remove(carryHand);
      carryHand.visible=false;
      if(item.hit) { item.hit.visible=true; item.hit.userData.interact.disabled=false; }
      item.collider.x0=px-.42;item.collider.x1=px+.42;
      item.collider.z0=pz-.62;item.collider.z1=pz+.62;
      item.collider.active=true;
      return true;
    },
    updateCarriedCart(player, dt) {
      const item=carts.find(c=>c.carried);
      if(!item || !player) return;
      if(player.hidden){ item.group.visible=false; return; }
      item.group.visible=true;
      dt=dt>0?dt:1/60;
      // A direção do carrinho acompanha o giro com um atraso curto, o que
      // dá peso ao objeto em vez de colá-lo na câmera.
      if(!cartHasPrev) cartYaw=player.yaw;
      const turn=Math.atan2(Math.sin(player.yaw-cartYaw),Math.cos(player.yaw-cartYaw));
      cartYaw+=turn*Math.min(1,dt*16);
      const yaw=cartYaw;
      const fx=-Math.sin(yaw), fz=-Math.cos(yaw);
      const rx=-fz, rz=fx;                    // direita do jogador
      // A altura vem da mão (0,30 m abaixo da câmera), não do chão: assim a
      // alça fica na mão e o carrinho aparece na parte de baixo da tela.
      const baseY=player.pos.y+player.eye-1.38;
      const moving=player.moving?1:0;
      const amp=(player.sprinting?.03:player.crouching?.008:.018)*moving;
      const bobY=Math.sin(player.bob)*amp;
      const sway=Math.cos(player.bob*.5)*.01*moving;
      // Em retrato o campo horizontal é estreito: a alça fica quase centrada
      // e a mão (16 cm à direita no modelo) aparece à direita da tela.
      const side=.02+sway;
      let dist=1.47;
      let px=player.pos.x+fx*dist+rx*side;
      let pz=player.pos.z+fz*dist+rz*side;
      // Se a cesta encostar em parede ou móvel, puxa o carrinho para perto.
      // O limite mantém a mão visível: mais perto que isso ela entra na câmera.
      let guard=0;
      while(dist>0.95 && cartBlocked(px,pz,yaw) && guard++<8){
        dist-=.05;
        px=player.pos.x+fx*dist+rx*side;
        pz=player.pos.z+fz*dist+rz*side;
      }
      // Inclinação suave ao virar, com retorno amortecido.
      cartHasPrev=true;
      const targetRoll=Math.max(-.07,Math.min(.07,-turn/dt*.012));
      cartRoll+=(targetRoll-cartRoll)*Math.min(1,dt*9);
      item.group.position.set(px,Math.max(0,baseY+bobY),pz);
      item.group.rotation.set(0,yaw+Math.PI,cartRoll,'YXZ');
      item.group.updateMatrix();
      item.group.updateMatrixWorld(true);
      item.collider.x0=px-.48;item.collider.x1=px+.48;
      item.collider.z0=pz-.66;item.collider.z1=pz+.66;
    },
    hasCarriedCart() { return carts.some(c=>c.carried); },
    setProductVisible(item, visible, position) {
      if(!item||!item.mesh)return;
      const p=position||item;
      const pos=new THREE.Vector3(p.x,p.y,p.z), q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),item.rotY||0);
      const sc=visible?new THREE.Vector3(item.w,item.h,item.d):new THREE.Vector3(0,0,0);
      item.mesh.setMatrixAt(item.instanceId,new THREE.Matrix4().compose(pos,q,sc));item.mesh.instanceMatrix.needsUpdate=true;
      if(item.labelMesh){const side=item.faceSide||1;const lp=new THREE.Vector3(p.x+side*(item.w*.505+.008),p.y,p.z);const lq=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),side*Math.PI/2+(item.rotY||0));item.labelMesh.setMatrixAt(item.instanceId,new THREE.Matrix4().compose(lp,lq,visible?new THREE.Vector3(item.d*.84,item.h*.76,1):new THREE.Vector3(0,0,0)));item.labelMesh.instanceMatrix.needsUpdate=true;}
      item.hidden=!visible;item.x=p.x;item.y=p.y;item.z=p.z;
    },
    spawn: new THREE.Vector3(0, 0, 20.5)
  };
}
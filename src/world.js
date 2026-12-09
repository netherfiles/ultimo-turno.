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
    const box=packageShape([[-.46,-.5],[.46,-.5],[.46,.34],[.28,.5],[-.28,.5],[-.46,.34]],.72,.025);
    const pouchShape=new THREE.Shape();pouchShape.moveTo(-.34,-.5);pouchShape.quadraticCurveTo(-.48,-.42,-.43,-.22);pouchShape.lineTo(-.38,.28);pouchShape.quadraticCurveTo(-.34,.48,-.2,.5);pouchShape.lineTo(.2,.5);pouchShape.quadraticCurveTo(.34,.48,.38,.28);pouchShape.lineTo(.43,-.22);pouchShape.quadraticCurveTo(.48,-.42,.34,-.5);pouchShape.closePath();
    const pouch=new THREE.ExtrudeGeometry(pouchShape,{depth:.34,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:.045,bevelThickness:.035,curveSegments:12});pouch.translate(0,0,-.17);
    const soapShape=new THREE.Shape();soapShape.moveTo(-.38,-.27);soapShape.quadraticCurveTo(-.48,-.5,-.22,-.5);soapShape.lineTo(.22,-.5);soapShape.quadraticCurveTo(.48,-.5,.38,-.27);soapShape.lineTo(.38,.27);soapShape.quadraticCurveTo(.48,.5,.22,.5);soapShape.lineTo(-.22,.5);soapShape.quadraticCurveTo(-.48,.5,-.38,.27);soapShape.closePath();
    const soap=new THREE.ExtrudeGeometry(soapShape,{depth:.5,bevelEnabled:true,bevelSegments:5,steps:1,bevelSize:.06,bevelThickness:.045,curveSegments:12});soap.translate(0,0,-.25);
    const can=new THREE.LatheGeometry([new THREE.Vector2(0,-.5),new THREE.Vector2(.39,-.5),new THREE.Vector2(.44,-.46),new THREE.Vector2(.44,.43),new THREE.Vector2(.4,.49),new THREE.Vector2(.34,.5),new THREE.Vector2(0,.5)],24);
    const jar=new THREE.LatheGeometry([new THREE.Vector2(0,-.5),new THREE.Vector2(.34,-.5),new THREE.Vector2(.43,-.43),new THREE.Vector2(.44,.12),new THREE.Vector2(.39,.28),new THREE.Vector2(.31,.34),new THREE.Vector2(.31,.42),new THREE.Vector2(.35,.44),new THREE.Vector2(.35,.5),new THREE.Vector2(0,.5)],24);
    const bottle=new THREE.LatheGeometry([new THREE.Vector2(0,-.5),new THREE.Vector2(.31,-.5),new THREE.Vector2(.36,-.44),new THREE.Vector2(.36,.17),new THREE.Vector2(.33,.25),new THREE.Vector2(.22,.34),new THREE.Vector2(.14,.39),new THREE.Vector2(.14,.48),new THREE.Vector2(.12,.5),new THREE.Vector2(0,.5)],24);
    const detergent=new THREE.LatheGeometry([new THREE.Vector2(0,-.5),new THREE.Vector2(.39,-.5),new THREE.Vector2(.44,-.43),new THREE.Vector2(.44,.18),new THREE.Vector2(.39,.31),new THREE.Vector2(.29,.38),new THREE.Vector2(.2,.39),new THREE.Vector2(.2,.49),new THREE.Vector2(.17,.5),new THREE.Vector2(0,.5)],24);
    const bread=new THREE.CapsuleGeometry(.34,.34,6,16);
    const tube=new THREE.LatheGeometry([new THREE.Vector2(0,-.5),new THREE.Vector2(.13,-.5),new THREE.Vector2(.17,-.44),new THREE.Vector2(.23,.28),new THREE.Vector2(.22,.4),new THREE.Vector2(.18,.46),new THREE.Vector2(.1,.48),new THREE.Vector2(0,.48)],20);
    const roll=new THREE.LatheGeometry([new THREE.Vector2(0,-.5),new THREE.Vector2(.36,-.5),new THREE.Vector2(.42,-.46),new THREE.Vector2(.42,.46),new THREE.Vector2(.36,.5),new THREE.Vector2(0,.5)],24);
    const milkShape=new THREE.Shape();milkShape.moveTo(-.42,-.5);milkShape.lineTo(.42,-.5);milkShape.lineTo(.42,.28);milkShape.lineTo(.12,.43);milkShape.lineTo(.12,.5);milkShape.lineTo(-.12,.5);milkShape.lineTo(-.12,.43);milkShape.lineTo(-.42,.28);milkShape.closePath();
    const milk=new THREE.ExtrudeGeometry(milkShape,{depth:.58,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.025,bevelThickness:.025});milk.translate(0,0,-.29);
    const cheeseShape=new THREE.Shape();cheeseShape.moveTo(-.5,-.5);cheeseShape.lineTo(.5,-.5);cheeseShape.lineTo(.5,.12);cheeseShape.quadraticCurveTo(.05,.27,-.5,.5);cheeseShape.closePath();
    const cheese=new THREE.ExtrudeGeometry(cheeseShape,{depth:.66,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.035,bevelThickness:.03,curveSegments:8});cheese.translate(0,0,-.33);
    const butterShape=new THREE.Shape();butterShape.moveTo(-.5,-.32);butterShape.quadraticCurveTo(-.5,-.42,-.38,-.42);butterShape.lineTo(.38,-.42);butterShape.quadraticCurveTo(.5,-.42,.5,-.3);butterShape.lineTo(.5,.3);butterShape.quadraticCurveTo(.5,.42,.38,.42);butterShape.lineTo(-.38,.42);butterShape.quadraticCurveTo(-.5,.42,-.5,.3);butterShape.closePath();
    const butter=new THREE.ExtrudeGeometry(butterShape,{depth:.62,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:.045,bevelThickness:.035,curveSegments:8});butter.translate(0,0,-.31);
    const pasta=packageShape([[-.34,-.5],[.34,-.5],[.4,-.3],[.36,.34],[.24,.5],[-.24,.5],[-.36,.34],[-.4,-.3]],.22,.025);
    const yogurt=new THREE.LatheGeometry([new THREE.Vector2(0,-.5),new THREE.Vector2(.27,-.5),new THREE.Vector2(.32,-.42),new THREE.Vector2(.42,.35),new THREE.Vector2(.44,.45),new THREE.Vector2(.4,.5),new THREE.Vector2(0,.5)],24);
    const geometries={carton:box,pouch,soap,can,jar,bottle,detergent,spray:bottle,bread,tube,roll,milk,cheese,butter,pasta,yogurt,box};
    const groups = new Map();
    for (const item of this.items) {
      const type = geometries[item.type] ? item.type : 'carton';
      const key = [type,item.brand,item.productName].join('|');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
    const material = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.02 });
    const matrix = new THREE.Matrix4(), quat = new THREE.Quaternion();
    const pos = new THREE.Vector3(), scale = new THREE.Vector3(), color = new THREE.Color();
    for (const [key, items] of groups) {
      const type=items[0].type;
      const mesh = new THREE.InstancedMesh(geometries[type], material.clone(), items.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      items.forEach((it, i) => {
        pos.set(it.x, it.y, it.z);
        quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), it.rotY);
        // Cylinders, bottles and bread use their native unit-height silhouettes.
        scale.set(it.w, it.h, it.d);
        matrix.compose(pos, quat, scale);
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color.setHex(it.color));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.frustumCulled = false;
      mesh.userData.interact={id:'productBatch:'+items[0].id,label:'Pegar '+items[0].brand+' · '+items[0].productName};
      mesh.userData.productItems=items;
      items.forEach((it,i)=>{it.mesh=mesh;it.instanceId=i;});
      scene.add(mesh);
      if(interactables)interactables.push(mesh);
      if (typeof this.onBatch==='function') this.onBatch(mesh,items);
    }
    // Rótulos de marcas: uma textura por marca e um único lote instanciado por marca.
    // Os painéis ficam voltados para os dois lados da gôndola, sem criar um draw call por produto.
    const brandGroups = new Map();
    for (const item of this.items) {
      const brand = item.brand || 'Nestlé';
      const key=[brand,item.productName,item.type].join('|');
      if (!brandGroups.has(key)) brandGroups.set(key, []);
      brandGroups.get(key).push(item);
    }
    const panelGeo = new THREE.PlaneGeometry(1, 1);
    for (const [brandKey, items] of brandGroups) {
      const brand=items[0].brand;
      const brandCanvas=cvs(512,512),g=brandCanvas.getContext('2d');
      // Path helper: avoids CanvasRenderingContext2D.roundRect, which is absent in some embedded Android browsers.
      const roundedRect=(ctx,x,y,w,h,r)=>{
        const q=Math.min(r,w/2,h/2);
        ctx.beginPath();ctx.moveTo(x+q,y);ctx.lineTo(x+w-q,y);ctx.quadraticCurveTo(x+w,y,x+w,y+q);
        ctx.lineTo(x+w,y+h-q);ctx.quadraticCurveTo(x+w,y+h,x+w-q,y+h);ctx.lineTo(x+q,y+h);
        ctx.quadraticCurveTo(x,y+h,x,y+h-q);ctx.lineTo(x,y+q);ctx.quadraticCurveTo(x,y,x+q,y);ctx.closePath();
      };
      const brandStyles={
        'Nestlé':['#07549a','#ffffff','#e7c64b'],'Yoki':['#f4c52f','#172c4c','#d94332'],'Heinz':['#c82032','#ffffff','#f4d44c'],
        'Knorr':['#176b3a','#ffffff','#e7c84b'],'3 Corações':['#e8ddc8','#663126','#a72d36'],
        'Coca-Cola':['#d71920','#ffffff','#f6e8d5'],'Fanta':['#f07820','#ffffff','#ffda42'],'Sprite':['#168b48','#ffffff','#e5e83e'],
        'Guaraná Antarctica':['#176b43','#ffffff','#e8d24b'],'Del Valle':['#e6a52b','#ffffff','#a83228'],
        'OMO':['#174f9b','#ffffff','#e94b43'],'Ypê':['#f0cf22','#174f55','#ffffff'],'Veja':['#f2f0e8','#d42c2c','#2c76a8'],
        'Ariel':['#075e9b','#ffffff','#e4d84b'],'Downy':['#713d91','#ffffff','#e5b9d1'],
        'Danone':['#1769aa','#ffffff','#e7d9ad'],'Itambé':['#164a91','#ffffff','#e8e3d6'],'Président':['#c6a35a','#292929','#f5eee0'],
        'Qualy':['#e8b9c8','#742c4c','#fff0d8'],'Barilla':['#ed1c24','#ffffff','#f1d36b'],'Renata':['#f2c53d','#174c8c','#ffffff'],
        'Adria':['#d9e8ef','#174b79','#d94b37'],'Vitarella':['#f4c83e','#173f70','#ffffff'],
        'Sadia':['#d71f36','#ffffff','#f2d46a'],'Seara':['#c92732','#ffffff','#f2d46a'],'Perdigão':['#d92c38','#ffffff','#f4d56b'],
        'McCain':['#d7a52b','#1c2e4b','#fff2d0'],'Nivea':['#073b83','#ffffff','#d8e5ef'],'Dove':['#e9e4d8','#8d7549','#ffffff'],
        'Rexona':['#0879a8','#ffffff','#d7e84b'],'Colgate':['#df2534','#ffffff','#1f5c9b'],'Oral-B':['#164c9c','#ffffff','#e5eaf4']
      };
      const style=brandStyles[brand]||['#344b60','#ffffff','#e8c65b'];
      const grad=g.createLinearGradient(0,0,512,512);grad.addColorStop(0,style[0]);grad.addColorStop(.62,style[0]);grad.addColorStop(1,'#17232d');
      g.fillStyle=grad;g.fillRect(0,0,512,512);
      g.fillStyle=style[2];g.beginPath();g.moveTo(0,0);g.lineTo(512,0);g.lineTo(512,82);g.quadraticCurveTo(230,150,0,105);g.closePath();g.fill();
      g.fillStyle='rgba(255,255,255,.13)';g.beginPath();g.ellipse(425,375,145,190,-.35,0,Math.PI*2);g.fill();
      g.fillStyle=style[1];g.textAlign='center';g.textBaseline='middle';g.font=brand.length>12?'900 48px Arial':'900 66px Arial';g.fillText(brand.toUpperCase(),256,112,470);
      g.fillStyle='rgba(255,255,255,.96)';roundedRect(g,24,178,464,224,18);g.fill();
      g.fillStyle=style[0];g.font='900 38px Arial';g.fillText((items[0].productName||'PRODUTO').toUpperCase(),256,230,420);
      const product=(items[0].productName||'').toUpperCase();
      const food=/BISCOITO|FEIJÃO|MILHO|MOLHO|QUEIJO|MANTEIGA|IOGURTE|ESPAGUETE|MACARRÃO|LASANHA|BATATA|PIZZA|HAMBÚRGUER|LEITE/.test(product);
      const beverage=/REFRIGERANTE|SUCO/.test(product),clean=/DETERGENTE|LIMPADOR|AMACIANTE/.test(product),personal=/SHAMPOO|CREME DENTAL|SABONETE|PAPEL/.test(product);
      g.fillStyle=style[2];
      if(beverage){roundedRect(g,220,264,72,112,25);g.fill();g.fillRect(238,246,36,28);g.fillRect(234,235,44,14);}
      else if(clean){roundedRect(g,200,268,112,112,18);g.fill();g.clearRect(258,280,30,42);g.fillRect(244,250,54,18);}
      else if(personal){roundedRect(g,210,260,92,120,26);g.fill();g.fillStyle=style[1];g.fillRect(230,248,52,24);}
      else if(food){g.beginPath();g.ellipse(256,322,110,52,0,0,Math.PI*2);g.fill();g.fillStyle=style[1];g.beginPath();g.ellipse(256,314,82,30,0,0,Math.PI*2);g.fill();}
      else{g.beginPath();g.arc(256,320,70,0,Math.PI*2);g.fill();}
      g.fillStyle='#20252b';g.font='bold 18px Arial';g.fillText('LINHA SELECIONADA',256,426);
      g.fillStyle=style[2];g.fillRect(24,452,464,8);g.fillStyle='rgba(255,255,255,.92)';
      g.font='bold 17px Arial';g.textAlign='left';g.fillText('QUALIDADE • MERCADO CENTRAL',30,484);
      g.textAlign='right';g.fillText('PESO LÍQ. 350 g',482,484);
      const brandMap = tex(brandCanvas, 1, 1, 2);
      const labelMat = new THREE.MeshStandardMaterial({
        map: brandMap, roughness: 0.88, metalness: 0,
        polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide
      });
      const labels = new THREE.InstancedMesh(panelGeo, labelMat, items.length);
      items.forEach((it, i) => {
        const side = it.faceSide || 1;
        const faceRotation = side * Math.PI / 2 + it.rotY;
        pos.set(it.x + side * (it.w * 0.505 + 0.008), it.y, it.z);
        quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), faceRotation);
        scale.set(Math.max(0.12, it.d * 0.84), Math.max(0.10, it.h * 0.76), 1);
        matrix.compose(pos, quat, scale);
        labels.setMatrixAt(i, matrix);
      });
      labels.instanceMatrix.needsUpdate = true;
      labels.frustumCulled = false;
      items.forEach(it=>{it.labelMesh=labels;});
      scene.add(labels);
    }
    // Extra plain label overlays removed: each package now has a complete designed front panel.
    const cartons = [];
    if (cartons.length) {
      const labelGeo = new THREE.BoxGeometry(0.012, 1, 0.72);
      const labelMat = new THREE.MeshStandardMaterial({ color: 0xf4e8c9, roughness: 0.8 });
      const labels = new THREE.InstancedMesh(labelGeo, labelMat, cartons.length);
      cartons.forEach((it, i) => {
        const side = it.x < 0 ? 1 : -1;
        pos.set(it.x + side * (it.w * 0.507), it.y, it.z);
        quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), side * Math.PI / 2);
        scale.set(1, Math.min(0.72, 0.2 / it.h), Math.min(1, 0.18 / it.d));
        matrix.compose(pos, quat, scale);
        labels.setMatrixAt(i, matrix);
      });
      labels.instanceMatrix.needsUpdate = true;
      labels.frustumCulled = false;
      scene.add(labels);
    }
  }
}
const PRODUCT_COLORS = [
  0xd8443a, 0xe4b23c, 0x3f7d46, 0x2f5f9e, 0xe0ded4, 0x8d4a2e,
  0xc9772c, 0x6a3d8f, 0x2c8a8a, 0xd6d0bd, 0xa62f45, 0x4d6b2f
];

export function buildWorld(scene, o) {
  const quality = o.quality;
  const colliders = [];
  const interactables = [];
  const doors = [];
  const autoDoors = [];
  const lamps = [];
  const lights = [];
  const roomDoors = [];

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
    l.castShadow = quality.shadows && x === 0;
    if (l.castShadow) {
      l.shadow.mapSize.set(512, 512);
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
  function monitor(x, y, z, rot, w) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w || 0.7, (w || 0.7) * 0.62), monMat);
    m.position.set(x, y, z);
    m.rotation.y = rot || 0;
    scene.add(m);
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
  for (let i = 0; i < 4; i++) monitor(-10.2 + i * 0.62, 1.28, -12.55, 0, 0.55);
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

  // carrinhos de compra
  function cart(x, z, rot, empty) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot || 0;
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x8f989d, roughness: 0.3, metalness: 0.8, transparent: true, opacity: 0.9 }));
    basket.position.y = 0.84; basket.castShadow = true; g.add(basket);
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.04, 0.96), propMat);
    tray.position.y = 0.52; g.add(tray);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.05, 0.05), propMat);
    bar.position.set(0, 1.14, -0.56); g.add(bar);
    for (const sx of [-0.29, 0.29]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.04), propMat);
      leg.position.set(sx, 1.0, -0.56); g.add(leg);
    }
    for (const sx of [-0.24, 0.24]) {
      for (const sz of [-0.4, 0.4]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 8), rubberMat);
        w.rotation.z = Math.PI / 2; w.position.set(sx, 0.08, sz); g.add(w);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.45, 0.03), propMat);
        post.position.set(sx, 0.3, sz); g.add(post);
      }
    }
    if (!empty) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.3),
        new THREE.MeshStandardMaterial({ color: 0xd8d2c0, roughness: 0.85 }));
      bag.position.set(0.05, 0.82, 0.18); g.add(bag);
    }
    scene.add(g);
    colliders.push({ x0: x - 0.42, x1: x + 0.42, z0: z - 0.6, z1: z + 0.6, h: 1.15, active: true });
  }
  cart(-5.4, 12.9, 0.12, true);
  cart(-6.2, 13.4, 0.22, true);
  cart(-5.9, 11.9, -0.1, false);
  cart(6.2, 13.1, -0.18, true);
  cart(7.0, 12.6, -0.28, true);
  cart(-2.1, -1.6, 1.35, false); // carrinho abandonado no corredor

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
  secCam(-21.7, 4.1, -8.4, -0.5);
  secCam(21.7, 4.1, 12.6, 3.7);
  secCam(21.7, 4.1, -8.4, 3.6);
  secCam(-8.4, 4.1, 9.6, 0.9);
  secCam(9.4, 4.1, -8.6, 2.3);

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

  // ------------------------------------------------- atualização
  const tmp = new THREE.Vector3();
  let t = 0;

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

    if (dust) {
      const p = dust.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 3) {
        p.setY(i, p.getY(i) + Math.sin(t * 0.4 + i) * 0.0006 + 0.0004);
        if (p.getY(i) > 4.6) p.setY(i, 0.1);
      }
      p.needsUpdate = true;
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
    update, setLightsOff, toggleRoomLights, doorByRoom,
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
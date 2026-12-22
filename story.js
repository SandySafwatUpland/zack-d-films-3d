import * as THREE from './node_modules/three/build/three.module.js';
const {
  Engine, Scene: BabylonScene, FreeCamera, Vector3, HemisphericLight,
  MeshBuilder, StandardMaterial, Color3, Color4, TransformNode
} = window.BABYLON;

// Both engines render into private buffers; the public canvas is the deterministic composite.
const canvas = document.querySelector('#story');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height, DURATION = 300;
const renderMode = document.documentElement.classList.contains('render-mode');
const bufferWidth = renderMode ? window.innerWidth : W;
const bufferHeight = renderMode ? window.innerHeight : H;
const threeCanvas = document.createElement('canvas');
threeCanvas.width = bufferWidth; threeCanvas.height = bufferHeight;
const renderer = new THREE.WebGLRenderer({ canvas: threeCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(bufferWidth, bufferHeight, false);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const rand = n => { const x = Math.sin(n * 127.1 + 41.7) * 43758.5453; return x - Math.floor(x); };
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...extra });
const ink = mat(0x202c3b), gold = mat(0xf6be61, { emissive: 0xc36a20, emissiveIntensity: .55 });
const skin = mat(0xe8b995), hair = mat(0x292a32), coat = mat(0xb95e48), scarf = mat(0xe4b55f);
const sphere = (r, material, sx = 1, sy = 1, sz = 1) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), material);
  m.scale.set(sx, sy, sz); return m;
};
const box = (w, h, d, material) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
const cone = (r, h, material, sides = 8) => new THREE.Mesh(new THREE.ConeGeometry(r, h, sides), material);
function put(parent, child, x, y, z) { child.position.set(x, y, z); parent.add(child); return child; }

function lantern() {
  const g = new THREE.Group();
  const frame = mat(0x514035), glass = mat(0xffcd6b, { emissive: 0xff9d31, emissiveIntensity: 1.2 });
  put(g, box(.32, .06, .27, frame), 0, 0, 0);
  put(g, box(.32, .06, .27, frame), 0, .48, 0);
  put(g, box(.22, .39, .17, glass), 0, .24, 0);
  for (const x of [-.14, .14]) for (const z of [-.11, .11]) put(g, box(.035, .46, .035, frame), x, .24, z);
  const starShape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const angle = Math.PI / 2 + i * Math.PI / 4, radius = i % 2 ? .035 : .105;
    if (i === 0) starShape.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    else starShape.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  starShape.closePath();
  const starMaterial = new THREE.MeshBasicMaterial({ color: 0xfff3be });
  put(g, new THREE.Mesh(new THREE.ShapeGeometry(starShape), starMaterial), 0, .24, .142);
  const top = new THREE.Mesh(new THREE.TorusGeometry(.11, .018, 6, 12, Math.PI), frame);
  put(g, top, 0, .51, 0);
  g.userData.glass = glass; g.userData.star = starMaterial;
  return g;
}

function person() {
  const g = new THREE.Group();
  const body = put(g, cone(.42, 1.1, coat), 0, 1.18, 0);
  body.rotation.y = Math.PI / 8;
  put(g, sphere(.31, skin, .92, 1.05, .9), 0, 2.03, 0);
  put(g, sphere(.33, hair, 1, .68, 1), 0, 2.24, -.04);
  put(g, sphere(.15, hair, 1, 1.15, .8), -.25, 2.02, -.03);
  put(g, sphere(.15, hair, 1, 1.15, .8), .25, 2.02, -.03);
  for (const x of [-.105, .105]) put(g, sphere(.025, ink), x, 2.05, .283);
  put(g, new THREE.Mesh(new THREE.TorusGeometry(.29, .085, 8, 16), scarf), 0, 1.77, 0).rotation.x = Math.PI / 2;
  const tail = put(g, box(.16, .55, .07, scarf), -.24, 1.48, -.16); tail.rotation.z = -.3;
  const leftLeg = put(g, box(.15, .63, .18, ink), -.17, .37, 0);
  const rightLeg = put(g, box(.15, .63, .18, ink), .17, .37, 0);
  put(g, sphere(.13, ink, 1, .6, 1.5), -.17, .09, .06);
  put(g, sphere(.13, ink, 1, .6, 1.5), .17, .09, .06);
  const arm = put(g, box(.15, .68, .16, coat), .43, 1.25, 0);
  arm.rotation.z = .35;
  put(g, sphere(.09, skin), .55, .92, 0);
  const light = put(g, lantern(), .58, .38, .08);
  g.userData = { leftLeg, rightLeg, light, tail };
  return g;
}
function animatePerson(p, t, walking, brightness = 1) {
  const step = Math.sin(t * 7) * walking;
  p.userData.leftLeg.rotation.x = step * .45;
  p.userData.rightLeg.rotation.x = -step * .45;
  p.userData.light.rotation.z = Math.sin(t * 4) * .10 * walking;
  p.userData.light.userData.glass.emissiveIntensity = brightness * (1.1 + .15 * Math.sin(t * 4));
  p.userData.light.userData.glass.color.set(brightness < .05 ? 0x344653 : 0xffcd6b);
  p.userData.light.userData.star.color.set(brightness < .05 ? 0x344653 : 0xfff3be);
  p.userData.tail.rotation.z = -.3 + .08 * Math.sin(t * 2);
}
function setupScene(background, fogColor = background) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  scene.fog = new THREE.Fog(fogColor, 14, 45);
  scene.add(new THREE.HemisphereLight(0xb8cfe4, 0x56434a, 2));
  const sun = new THREE.DirectionalLight(0xffd6a0, 2.2); sun.position.set(-5, 10, 8); scene.add(sun);
  const camera = new THREE.PerspectiveCamera(36, W / H, .1, 100);
  return { scene, camera };
}
function ground(scene, color, y = -.16) {
  put(scene, box(90, .3, 70, mat(color)), 0, y, 0);
}
function tree(parent, x, z, scale = 1, shade = 0x263e40) {
  const g = put(parent, new THREE.Group(), x, 0, z); g.scale.setScalar(scale);
  put(g, new THREE.Mesh(new THREE.CylinderGeometry(.13, .22, 2, 7), mat(0x50443e)), 0, 1, 0);
  const foliage = mat(shade);
  put(g, cone(1.05, 2.5, foliage), 0, 2.35, 0);
  put(g, cone(.78, 2, foliage), 0, 3.25, 0);
  return g;
}
function skyWhale() {
  const g = new THREE.Group();
  const blue = mat(0x83aebc, { emissive: 0x377c8d, emissiveIntensity: .35 });
  const pale = mat(0xd0e5db, { emissive: 0x8dcfd2, emissiveIntensity: .6 });
  put(g, sphere(1, blue, 1.9, .7, .7), 0, 0, 0);
  put(g, sphere(.65, pale, 1.7, .24, .8), -.15, -.4, .05);
  for (const z of [-.48, .48]) {
    const fin = put(g, sphere(.5, blue, 1.3, .15, .55), .1, -.28, z * 1.5);
    fin.rotation.y = z > 0 ? -.5 : .5;
  }
  const tail = put(g, sphere(.6, blue, .6, .13, 1.4), -2.05, .02, 0); tail.rotation.z = .2;
  put(g, sphere(.07, ink), 1.2, .14, .58);
  put(g, sphere(.12, gold), 1.15, -.18, .58);
  return g;
}
function house(parent, x, z, scale, lit) {
  const g = put(parent, new THREE.Group(), x, 0, z); g.scale.setScalar(scale);
  const wall = mat(0x7d7770), roof = mat(0x3c4651);
  const windowMaterial = mat(lit ? 0xf6be61 : 0x303f4b, { emissive: 0xc36a20, emissiveIntensity: lit ? .55 : 0 });
  put(g, box(2.2, 1.9, 1.7, wall), 0, .95, 0);
  const r = put(g, cone(1.95, 1.4, roof, 4), 0, 2.6, 0); r.rotation.y = Math.PI / 4;
  put(g, box(.44, .85, .04, mat(0x3b4145)), 0, .43, .87);
  for (const xw of [-.66, .66]) {
    put(g, box(.38, .43, .05, windowMaterial), xw, 1.25, .88);
    put(g, box(.035, .44, .06, roof), xw, 1.25, .91);
  }
  put(g, box(.28, .75, .3, roof), .64, 2.9, -.15);
  g.userData.windowMaterial = windowMaterial;
  return g;
}
function starsThree(scene) {
  const material = new THREE.MeshBasicMaterial({ color: 0xe7dcb8 });
  for (let i = 0; i < 80; i++) {
    const star = sphere(.025 + rand(i + 8) * .035, material);
    put(scene, star, (rand(i + 31) - .5) * 48, 5 + rand(i + 100) * 18, -22 - rand(i + 80) * 10);
  }
}
function makeVillage(lit) {
  const s = setupScene(lit ? 0x526372 : 0x202f49);
  ground(s.scene, lit ? 0x536353 : 0x374b48);
  starsThree(s.scene);
  s.houses = [];
  for (let i = 0; i < 7; i++) s.houses.push(house(s.scene, -12 + i * 4, -5 - (i % 2) * 2, .85 + rand(i) * .35, lit));
  for (let i = 0; i < 9; i++) tree(s.scene, -16 + i * 4, -11 - rand(i + 23) * 5, 1 + rand(i + 4) * .8);
  const path = put(s.scene, new THREE.Mesh(new THREE.CircleGeometry(5.3, 32), mat(0x81796a)), 0, .01, 1);
  path.rotation.x = -Math.PI / 2; path.scale.set(1.25, .48, 1);
  const post = put(s.scene, new THREE.Group(), -3.1, 0, 0);
  put(post, new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, 3.5, 8), ink), 0, 1.75, 0);
  const lamp = put(post, lantern(), 0, 3.45, 0); lamp.scale.setScalar(1.3);
  lamp.userData.glass.emissiveIntensity = lit ? 1.5 : .08;
  const hero = put(s.scene, person(), 1.2, 0, 1.1);
  hero.rotation.y = -.25;
  if (lit) {
    s.pod = new THREE.Group(); s.scene.add(s.pod);
    for (let i = 0; i < 4; i++) {
      const whale = put(s.pod, skyWhale(), -7 + i * 4.1, 5.2 + (i % 2) * .8, -5 - (i % 2) * 2);
      whale.scale.setScalar(i === 0 ? 1 : .7);
    }
  }
  s.hero = hero; s.lamp = lamp; return s;
}
function makeForest() {
  const s = setupScene(0x1d3440); ground(s.scene, 0x334a43);
  const path = put(s.scene, box(40, .025, 2.8, mat(0x777362)), 0, .015, 1);
  path.rotation.y = -.08;
  for (let i = 0; i < 38; i++) {
    const x = -20 + rand(i + 31) * 40, z = i % 2 ? -3 - rand(i + 3) * 12 : 4 + rand(i + 7) * 10;
    tree(s.scene, x, z, .8 + rand(i + 99) * 1.5, i % 3 ? 0x284746 : 0x355450);
  }
  for (let i = 0; i < 24; i++) put(s.scene, sphere(.1 + rand(i) * .18, mat(0x9b9a78), 1.4, .45, 1), -17 + rand(i + 40) * 34, .1, -2 + rand(i + 70) * 6);
  const hero = put(s.scene, person(), 0, 0, 1); hero.rotation.y = Math.PI / 2;
  s.hero = hero; return s;
}
function makeCliff() {
  const s = setupScene(0x364555); starsThree(s.scene);
  const rock = mat(0x555d5b), soil = mat(0x667267);
  put(s.scene, box(16, 5, 20, rock), -9, -2.7, 0);
  put(s.scene, box(13, 5, 20, rock), 9, -2.7, 0);
  put(s.scene, box(16, .12, 20, soil), -9, -.14, 0);
  put(s.scene, box(13, .12, 20, soil), 9, -.14, 0);
  for (let i = 0; i < 9; i++) tree(s.scene, -14 + i * 3, -7, .8 + rand(i) * .5, 0x354c4b);
  const portal = put(s.scene, new THREE.Group(), 5, 1.9, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, .07, 8, 48), mat(0xc5e8e4, { emissive: 0x83cfd5, emissiveIntensity: 1.2 }));
  portal.add(ring);
  const center = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), new THREE.MeshBasicMaterial({ color: 0x8dbfcb, transparent: true, opacity: .33, side: THREE.DoubleSide }));
  portal.add(center);
  const bridge = new THREE.Group(); s.scene.add(bridge);
  for (let i = 0; i < 10; i++) {
    const plank = put(bridge, box(.42, .12, 1, mat(0x9ebfb3, { emissive: 0x438e93, emissiveIntensity: .25 })), -1.15 + i * .42, -.1 + .16 * Math.sin(i / 9 * Math.PI), .3);
    plank.rotation.z = .04 * Math.sin(i);
  }
  const hero = put(s.scene, person(), -4, 0, 1); hero.rotation.y = Math.PI / 2;
  s.hero = hero; s.portal = portal; s.bridge = bridge; return s;
}
const village = makeVillage(false), forest = makeForest(), cliff = makeCliff(), home = makeVillage(true);

// A separate Babylon scene is used for the world beyond the lantern.
const babylonCanvas = document.createElement('canvas');
babylonCanvas.width = bufferWidth; babylonCanvas.height = bufferHeight;
const engine = new Engine(babylonCanvas, true, { preserveDrawingBuffer: true, stencil: true, deterministicLockstep: true });
engine.setSize(bufferWidth, bufferHeight);
const dream = new BabylonScene(engine);
dream.clearColor = new Color4(.035, .055, .15, 1);
const dreamCamera = new FreeCamera('camera', new Vector3(0, 5, 17), dream);
dreamCamera.setTarget(new Vector3(0, 2, 0)); dream.activeCamera = dreamCamera;
new HemisphericLight('sky', new Vector3(0, 1, 0), dream).intensity = 1.1;
function bm(name, color, emissive = 0) {
  const m = new StandardMaterial(name, dream);
  m.diffuseColor = Color3.FromHexString(color);
  m.emissiveColor = Color3.FromHexString(color).scale(emissive);
  m.specularColor = new Color3(0, 0, 0); return m;
}
const dreamRock = bm('rock', '#384e76'), dreamTop = bm('top', '#647f97'), dreamGold = bm('light', '#ffe3a0', .9);
const dreamBlue = bm('blue', '#93d8e6', .6), dreamCoat = bm('coat', '#c56d5c'), dreamSkin = bm('skin', '#e7b997'), dreamHair = bm('hair', '#303348');
function bSphere(name, diameter, material, x, y, z) {
  const m = MeshBuilder.CreateSphere(name, { diameter, segments: 8 }, dream);
  m.material = material; m.position.set(x, y, z); return m;
}
function island(x, y, z, size) {
  const base = MeshBuilder.CreateCylinder('island', { diameterTop: size * 2, diameterBottom: .3, height: size * 1.5, tessellation: 7 }, dream);
  base.material = dreamRock; base.position.set(x, y - size * .7, z);
  const top = MeshBuilder.CreateCylinder('island top', { diameter: size * 2, height: .15, tessellation: 7 }, dream);
  top.material = dreamTop; top.position.set(x, y, z);
}
island(0, 0, 0, 5); island(-9, -1.5, -8, 2.2); island(9, -2, -10, 2.6); island(5, 2, -17, 1.6);
function dreamTree(x, y, z, size) {
  const trunk = MeshBuilder.CreateCylinder('floating tree trunk', { diameter: .18 * size, height: 1.4 * size, tessellation: 6 }, dream);
  trunk.material = dreamRock; trunk.position.set(x, y + .7 * size, z);
  const crown = MeshBuilder.CreateCylinder('floating tree crown', { diameterTop: 0, diameterBottom: 1.4 * size, height: 2 * size, tessellation: 7 }, dream);
  crown.material = dreamTop; crown.position.set(x, y + 2 * size, z);
}
for (const [x, y, z, size] of [[-3.5,0,-2,.8],[-4,0,-4,1], [3.7,0,-3,.9],[-9,-1.5,-8,1.1],[9,-2,-10,1.1],[5,2,-17,.8]]) dreamTree(x,y,z,size);
for (let i = 0; i < 180; i++) bSphere('star', .035 + rand(i + 5) * .1, i % 3 ? dreamGold : dreamBlue, (rand(i + 400) - .5) * 60, rand(i + 800) * 25 - 5, -8 - rand(i + 600) * 30);
for (let i = 0; i < 11; i++) {
  const p = i / 10;
  bSphere('stepping stone', .45 + p * .3, dreamBlue, -7 + p * 13, -.2 + Math.sin(p * Math.PI) * .9, 1 - p * 3);
}
const dreamHero = new TransformNode('traveller', dream);
function heroPart(mesh, x, y, z) { mesh.parent = dreamHero; mesh.position.set(x, y, z); return mesh; }
const dreamBody = MeshBuilder.CreateCylinder('coat', { diameterTop: .38, diameterBottom: .85, height: 1.1, tessellation: 8 }, dream);
dreamBody.material = dreamCoat; heroPart(dreamBody, 0, 1.15, 0);
heroPart(bSphere('face', .58, dreamSkin, 0, 0, 0), 0, 2.03, 0);
const dreamCap = heroPart(bSphere('hair', .61, dreamHair, 0, 0, 0), 0, 2.2, -.06); dreamCap.scaling.y = .65;
for (const x of [-.1, .1]) heroPart(bSphere('eye', .045, dreamHair, 0, 0, 0), x, 2.04, .28);
for (const x of [-.17, .17]) {
  const leg = MeshBuilder.CreateBox('leg', { width: .15, height: .65, depth: .18 }, dream);
  leg.material = dreamHair; heroPart(leg, x, .34, 0);
}
const dreamLantern = heroPart(bSphere('lantern', .28, dreamGold, 0, 0, 0), .52, .9, .1);
const dreamWhale = new TransformNode('lost sky whale', dream);
const whaleBlue = bm('whale blue', '#80b7c8', .2), whalePale = bm('whale belly', '#c4e7e5', .3);
function whalePart(mesh, x, y, z, sx, sy, sz) {
  mesh.parent = dreamWhale; mesh.position.set(x, y, z); mesh.scaling.set(sx, sy, sz); return mesh;
}
whalePart(bSphere('whale body', 2, whaleBlue, 0, 0, 0), 0, 0, 0, 1.8, .65, .7);
whalePart(bSphere('whale belly', 1, whalePale, 0, 0, 0), .1, -.55, .1, 2.7, .23, .95);
whalePart(bSphere('whale tail', 1, whaleBlue, 0, 0, 0), 2, 0, 0, .7, .13, 1.4);
whalePart(bSphere('whale fin', 1, whaleBlue, 0, 0, 0), 0, -.45, .8, 1, .14, .6);
whalePart(bSphere('whale eye', .14, dreamHair, 0, 0, 0), -1.1, .1, .63, 1, 1, 1);
const star = bSphere('the last star', .65, dreamGold, 1.2, 4.4, -1.8);
const starHalo = MeshBuilder.CreateTorus('halo', { diameter: 1.4, thickness: .025, tessellation: 48 }, dream);
starHalo.material = dreamGold; starHalo.position.copyFrom(star.position); starHalo.rotation.x = Math.PI / 2.5;
const starRays = [];
for (let i = 0; i < 8; i++) {
  const ray = MeshBuilder.CreateBox('ray', { width: .045, height: .45, depth: .045 }, dream);
  ray.material = dreamGold; starRays.push(ray);
}
// A delicate constellation tree gives the other world a visible destination.
const branches = [
  [[0, 0, -3], [0, 4.4, -3]], [[0, 1.5, -3], [-2, 3.2, -3]],
  [[0, 2.5, -3], [2, 4, -3]], [[0, 3.3, -3], [-1.4, 4.8, -3]],
  [[-2, 3.2, -3], [-2.7, 4.4, -3]], [[2, 4, -3], [2.8, 4.8, -3]]
];
for (const [a, b] of branches) {
  const line = MeshBuilder.CreateLines('constellation branch', { points: [new Vector3(...a), new Vector3(...b)] }, dream);
  line.color = new Color3(.48, .82, .88);
  bSphere('branch star', .13, dreamBlue, ...b);
}

const captions = [
  [0, 16, 'At the edge of the sea, a village lived by lantern light.'],
  [16, 35, 'But one by one, the lights had gone out.'],
  [35, 51, 'Mira found a fallen star inside the last lantern.'],
  [51, 68, 'It was the only light she had left.'],
  [68, 87, 'She carried the star along the old forest path.'],
  [87, 105, 'The trees leaned close. The little light trembled.'],
  [105, 120, 'Still, Mira walked on.'],
  [120, 137, 'At the end of the path, the world fell away.'],
  [137, 153, 'A shimmering doorway led beyond the dark.'],
  [153, 170, 'Mira crossed a forest floating among the stars.'],
  [170, 187, 'There she found a sky whale, lost and far from home.'],
  [187, 205, 'She gave up her only light to guide the whale home.'],
  [205, 222, 'Her lantern empty, Mira made her way back.'],
  [222, 238, 'In the darkness, she wondered if she had done enough.'],
  [238, 256, 'The village was still waiting for its light.'],
  [256, 279, 'Then the whale returned, bringing its glowing pod.'],
  [279, 300.01, 'Together, they lit the village and brought the light home.']
];
const cuts = [68, 120, 153, 205, 238];
function setCamera(s, position, target) {
  s.camera.position.set(...position); s.camera.lookAt(...target);
}
function drawThree(t) {
  let s;
  if (t < 68) {
    s = village;
    const move = smooth(43, 68, t);
    s.hero.position.x = mix(1.2, 3.8, move);
    s.hero.rotation.y = mix(-.25, 1.35, move);
    animatePerson(s.hero, t, t > 48 ? 1 : .08, .3);
    setCamera(s, [mix(8, 6, t / 68), 5, 13], [0, 1.6, -1]);
  } else if (t < 120) {
    s = forest;
    s.hero.position.x = mix(-6, 6, (t - 68) / 52);
    animatePerson(s.hero, t, 1, .8);
    setCamera(s, [s.hero.position.x + 1, 4.4, 13], [s.hero.position.x + 1, 1.6, -1]);
  } else if (t < 153 || (t >= 205 && t < 238)) {
    s = cliff;
    const returning = t >= 205;
    const p = returning ? smooth(205, 235, t) : smooth(120, 150, t);
    s.hero.position.x = returning ? mix(4.5, -4.5, p) : mix(-5, 4.4, p);
    s.hero.rotation.y = returning ? -Math.PI / 2 : Math.PI / 2;
    s.bridge.visible = t > 136;
    s.portal.scale.setScalar(1 + .03 * Math.sin(t * 2));
    animatePerson(s.hero, t, 1, returning ? .01 : .6);
    setCamera(s, [0, 5.2, 19], [0, 1.1, 0]);
  } else {
    s = home;
    const p = smooth(238, 264, t);
    s.hero.position.x = mix(4.4, -1.7, p);
    s.hero.rotation.y = p < .98 ? -Math.PI / 2 : 0;
    animatePerson(s.hero, t, p < .98 ? 1 : .05, .01);
    s.lamp.userData.glass.emissiveIntensity = mix(.08, 2, smooth(266, 278, t));
    s.pod.visible = t >= 256;
    s.pod.position.x = mix(10, -1, smooth(256, 290, t));
    s.pod.children.forEach((whale, i) => { whale.position.y = 5.2 + (i % 2) * .8 + .25 * Math.sin(t * 1.5 + i); });
    s.houses.forEach((house, i) => {
      const glow = smooth(265 + i * 2.5, 268 + i * 2.5, t);
      house.userData.windowMaterial.color.set(0x303f4b).lerp(new THREE.Color(0xf6be61), glow);
      house.userData.windowMaterial.emissiveIntensity = .55 * glow;
    });
    setCamera(s, [mix(8, 5, smooth(238, 300, t)), 5, mix(13, 16, smooth(238, 300, t))], [0, mix(1.6, 2.4, smooth(255, 275, t)), -1]);
  }
  renderer.render(s.scene, s.camera);
  ctx.drawImage(threeCanvas, 0, 0, W, H);
}
function drawDream(t) {
  const p = smooth(155, 184, t);
  dreamHero.position.set(mix(-3.7, .15, p), 0, 1.8);
  dreamHero.rotation.y = mix(.5, 0, p);
  dreamHero.position.y = Math.sin(t * 7) * .035 * (1 - smooth(181, 185, t));
  const gather = smooth(187, 202, t);
  dreamWhale.position.set(3.2 + 5 * smooth(199, 205, t), 2.6 + .2 * Math.sin(t), -3);
  star.position.set(mix(dreamHero.position.x + .52, dreamWhale.position.x - 1.1, gather), mix(.95, dreamWhale.position.y + .1, gather), mix(1.9, -2.3, gather));
  star.scaling.setAll(.5);
  starHalo.position.copyFrom(star.position); starHalo.scaling.setAll(.5); starHalo.rotation.z = t * .3;
  starRays.forEach((ray, i) => {
    const angle = i * Math.PI / 4 + t * .25;
    ray.position.set(star.position.x + Math.cos(angle) * .65 * (1 - .6 * gather), star.position.y + Math.sin(angle) * .65 * (1 - .6 * gather), star.position.z);
    ray.rotation.z = angle - Math.PI / 2; ray.scaling.setAll(1 - .6 * gather);
  });
  dreamLantern.material = gather > .5 ? dreamRock : dreamGold;
  dreamCamera.position.set(0, 5.2, mix(18, 14, smooth(153, 205, t)));
  dreamCamera.setTarget(new Vector3(0, 2, -1));
  dream.render();
  ctx.drawImage(babylonCanvas, 0, 0, W, H);
}
function drawOverlay(t) {
  const vignette = ctx.createRadialGradient(W / 2, H * .42, H * .2, W / 2, H * .42, H * .88);
  vignette.addColorStop(0, 'rgba(5,11,24,0)'); vignette.addColorStop(1, 'rgba(5,11,24,.6)');
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, W, H);
  let fade = 0;
  for (const cut of cuts) fade = Math.max(fade, 1 - Math.abs(t - cut) / 1.1);
  fade = Math.max(fade, 1 - smooth(0, 2, t));
  if (fade > 0) { ctx.fillStyle = `rgba(9,15,28,${clamp(fade)})`; ctx.fillRect(0, 0, W, H); }
  if (t < 14) {
    const alpha = smooth(1, 3, t) * (1 - smooth(10, 14, t));
    ctx.globalAlpha = alpha; ctx.textAlign = 'center'; ctx.fillStyle = '#f9e5b7';
    ctx.font = '17px Georgia'; ctx.fillText('A STORY OF FINDING YOUR WAY', W / 2, 170);
    ctx.font = '64px Georgia'; ctx.fillText('The Last Lantern', W / 2, 242);
    ctx.globalAlpha = 1;
  }
  const cue = captions.find(([start, end]) => t >= start && t < end);
  if (cue) {
    const alpha = smooth(cue[0], cue[0] + 1, t) * (1 - smooth(cue[1] - 1, cue[1], t));
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center'; ctx.font = '34px Georgia'; ctx.fillStyle = '#fff4d8';
    ctx.shadowColor = '#07101c'; ctx.shadowBlur = 12;
    ctx.fillText(cue[2], W / 2, H - 70);
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
  if (t > 289) {
    ctx.globalAlpha = smooth(289, 296, t); ctx.textAlign = 'center'; ctx.fillStyle = '#ffe8b5';
    ctx.font = 'italic 31px Georgia'; ctx.fillText('The end', W / 2, 170); ctx.globalAlpha = 1;
  }
}
const playButton = document.querySelector('#play');
const seek = document.querySelector('#seek');
const current = document.querySelector('#current');
let playing = !renderMode, time = 0, last = null;
function formatTime(t) { return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; }
function draw(t) {
  time = clamp(Number.isFinite(t) ? t : 0, 0, DURATION);
  if (time >= 153 && time < 205) drawDream(time); else drawThree(time);
  drawOverlay(time);
  seek.value = time; current.textContent = formatTime(time);
}
function updatePlayButton() {
  playButton.textContent = playing ? '❚❚' : '▶';
  playButton.setAttribute('aria-label', playing ? 'Pause' : 'Play');
}
window.renderAt = t => { playing = false; last = null; updatePlayButton(); draw(Number(t)); };
playButton.addEventListener('click', () => {
  if (time >= DURATION) draw(0);
  playing = !playing; last = null; updatePlayButton();
});
seek.addEventListener('input', () => window.renderAt(Number(seek.value)));
function tick(now) {
  if (playing) {
    if (last !== null) draw(Math.min(DURATION, time + (now - last) / 1000));
    last = now;
    if (time >= DURATION) { playing = false; updatePlayButton(); }
  }
  requestAnimationFrame(tick);
}
// Babylon compiles materials asynchronously on its first render.
dream.render();
dream.executeWhenReady(() => {
  draw(0);
  updatePlayButton();
  window.ready = true;
  requestAnimationFrame(tick);
});

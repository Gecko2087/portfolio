import * as THREE from 'three';

// An indexing inspection line. It stops by itself and waits whenever a person has to decide.
const GAP = 3.1, SCAN = 0, PICK = GAP * 2, FIRST = -GAP * 3, LAST = GAP * 4;
const ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
const settleOut = k => 1 - (1 - k) ** 4;

export function createMachine(canvas, { calm, onReady }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera();
  camera.position.set(-9, 11, 16);
  const focus = new THREE.Vector3(1.5, 1.6, 0);
  camera.lookAt(focus);

  scene.add(new THREE.HemisphereLight('#e6f1f2', '#1c3642', 1.9));
  const sun = new THREE.DirectionalLight('#fff6e6', 3.2);
  sun.position.set(-6, 14, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 12, bottom: -12, far: 45 });
  sun.shadow.radius = 5;
  sun.shadow.bias = -.0006;
  scene.add(sun);

  const paint = (color, roughness = .55, extra) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const shell = paint('#456875', .62), bin = paint('#2c4854', .7), cream = paint('#eef3ef', .85), belt = paint('#274350', .7), night = paint('#0b1921', .6), arm = paint('#8fa7ac', .5), glass = paint('#0b1921', .12), steel = paint('#a9bcc0', .35, { metalness: .3 });
  const mesh = (geometry, material, parent, x = 0, y = 0, z = 0) => {
    const item = new THREE.Mesh(geometry, material);
    item.position.set(x, y, z);
    item.castShadow = item.receiveShadow = true;
    parent.add(item);
    return item;
  };
  // Boxes with soft vertical corners, so the whole line looks moulded rather than assembled from cubes.
  const block = (w, h, d, r = .25) => {
    const s = new THREE.Shape(), a = w / 2, b = d / 2;
    s.moveTo(-a + r, -b).lineTo(a - r, -b).quadraticCurveTo(a, -b, a, -b + r).lineTo(a, b - r).quadraticCurveTo(a, b, a - r, b).lineTo(-a + r, b).quadraticCurveTo(-a, b, -a, b - r).lineTo(-a, -b + r).quadraticCurveTo(-a, -b, -a + r, -b);
    const bevel = Math.min(.07, h / 4);
    return new THREE.ExtrudeGeometry(s, { depth: h - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -h / 2 + bevel).rotateX(-Math.PI / 2);
  };

  const floor = mesh(new THREE.PlaneGeometry(90, 60), new THREE.ShadowMaterial({ color: '#050d12', opacity: .42 }), scene, 0, -1.6, 0);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;

  // Belt
  mesh(block(34, .5, 3.2, .2), belt, scene, 1, -.42, 0);
  const cleats = new THREE.Group();
  for (let i = 0; i < 40; i++) mesh(new THREE.BoxGeometry(.14, .06, 2.5), night, cleats, -16 + i * GAP / 4, -.12, 0);
  mesh(new THREE.BoxGeometry(33.6, .08, 2.6), paint('#152a35', .95), scene, 1, -.17, 0);
  scene.add(cleats);
  for (const x of [-11, -5.5, 5.8, 11]) for (const z of [-1.1, 1.1]) mesh(new THREE.CylinderGeometry(.16, .22, 1.1, 14), steel, scene, x, -1.1, z);

  // Inspector: an arch with a face, because it looks at every sheet.
  const inspector = new THREE.Group();
  scene.add(inspector);
  for (const z of [-1.95, 1.95]) mesh(block(1.5, 4.4, .55, .2), shell, inspector, 0, .7, z);
  const head = new THREE.Group();
  head.position.y = 3.75;
  inspector.add(head);
  mesh(block(2.3, 1.9, 4.7, .5), shell, head);
  const brow = mesh(block(.3, .22, 1.7, .1), night, head, -.98, .72, .3);
  brow.rotation.y = 0;
  const socket = mesh(new THREE.CylinderGeometry(.86, .86, .3, 40), night, head, .1, .05, 2.38);
  socket.rotation.x = Math.PI / 2;
  const eye = new THREE.Group();
  eye.position.set(.1, .05, 2.5);
  head.add(eye);
  const white = mesh(new THREE.SphereGeometry(.68, 36, 24), glass, eye);
  white.scale.z = .45;
  const iris = paint('#eef3ef', .4, { emissive: '#a5b9bd', emissiveIntensity: .5 });
  const pupil = mesh(new THREE.SphereGeometry(.24, 28, 18), iris, eye, 0, 0, .27);
  pupil.scale.z = .35;
  const lid = mesh(new THREE.SphereGeometry(.75, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), shell, eye);
  lid.scale.z = .62;
  brow.position.set(.1, 1.02, 2.45);
  brow.rotation.set(0, Math.PI / 2, 0);
  const lampGlow = paint('#a5b9bd', .3, { emissive: '#a5b9bd', emissiveIntensity: .25 });
  mesh(new THREE.CylinderGeometry(.42, .5, .2, 24), night, head, 0, 1.05, -.9);
  const lamp = mesh(new THREE.SphereGeometry(.4, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), lampGlow, head, 0, 1.14, -.9);
  const beamPaint = new THREE.MeshBasicMaterial({ color: '#dfeceb', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const beam = mesh(new THREE.PlaneGeometry(3.2, 2.9), beamPaint, inspector, 0, 1.3, 0);
  beam.rotation.y = Math.PI / 2;
  beam.castShadow = beam.receiveShadow = false;

  // Claw on an overhead rail
  mesh(block(8.4, .34, .5, .12), steel, scene, 7.4, 6.9, -1.6);
  mesh(new THREE.CylinderGeometry(.2, .26, 9, 16), steel, scene, 11, 2.4, -1.6);
  const trolley = new THREE.Group();
  trolley.position.set(PICK, 6.6, 0);
  scene.add(trolley);
  mesh(block(1.3, .8, 2.6, .25), arm, trolley, 0, 0, -.7);
  const cable = mesh(new THREE.CylinderGeometry(.09, .09, 1, 12), night, trolley);
  const claw = new THREE.Group();
  scene.add(claw);
  mesh(new THREE.CylinderGeometry(.5, .62, .42, 28), arm, claw, 0, .5, 0);
  mesh(new THREE.SphereGeometry(.34, 20, 14), night, claw, 0, .78, 0);
  const fingers = [-1, 1].map(side => {
    const finger = new THREE.Group();
    finger.position.set(side * .42, .42, 0);
    claw.add(finger);
    mesh(block(.2, .75, .5, .08), steel, finger, side * .12, -.3, 0).rotation.z = side * .35;
    return finger;
  });
  const grip = new THREE.Group();
  claw.add(grip);

  // Outbox at the far end
  mesh(block(3.4, 1.7, 3.8, .3), bin, scene, LAST + 2.7, -.75, 0);
  mesh(block(2.9, .1, 3.2, .2), night, scene, LAST + 2.6, .12, 0);
  const flag = new THREE.Group();
  flag.position.set(LAST + 1.4, 0, 1.95);
  scene.add(flag);
  mesh(new THREE.CylinderGeometry(.07, .07, 1.9, 10), steel, flag, 0, .9, 0);
  mesh(block(1.05, .62, .1, .05), cream, flag, .52, 1.5, 0);

  // Paper
  const sheetShape = block(2.15, .07, 2.5, .1);
  const face = new THREE.PlaneGeometry(2.02, 2.36).rotateX(-Math.PI / 2);
  const hues = ['#304c58', '#64828c', '#456875', '#8fa7ac'];
  function draw(kind, state, seed) {
    const image = document.createElement('canvas');
    image.width = 344; image.height = 400;
    const c = image.getContext('2d');
    c.fillStyle = '#eef3ef'; c.fillRect(0, 0, 344, 400);
    c.fillStyle = hues[seed % hues.length]; c.fillRect(22, 24, 150, 26);
    c.fillStyle = '#12252f';
    for (let row = 0; row < 7; row++) {
      const y = 82 + row * 38, odd = kind && row === 3;
      if (odd && state !== 'raw') { c.fillStyle = state === 'fixed' ? '#c3d3d3' : '#f0b04a'; c.beginPath(); c.roundRect(12, y - 9, 320, 34, 7); c.fill(); }
      c.fillStyle = '#12252f';
      if (odd && kind === 'missing' && state !== 'fixed') { if (state === 'found') { c.setLineDash([7, 6]); c.lineWidth = 3; c.strokeStyle = '#12252f'; c.strokeRect(24, y - 3, 296, 21); c.setLineDash([]); } continue; }
      c.globalAlpha = odd ? 1 : .72;
      c.fillRect(24, y, 46 + (row * 23 + seed * 17) % 66, 14);
      c.fillRect(158, y, 34 + (row * 31 + seed * 11) % 40, 14);
      c.globalAlpha = 1;
      c.font = '700 26px Archivo, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle';
      const amount = odd && kind === 'swap' ? (state === 'fixed' ? '850' : '580') : String(210 + (row * 137 + seed * 71) % 700);
      c.fillText(amount, 320, y + 8);
    }
    c.fillStyle = '#12252f'; c.fillRect(22, 352, 300, 5); c.fillRect(230, 368, 92, 18);
    const map = new THREE.CanvasTexture(image);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  let made = 0;
  function addSheet(x, kind = '') {
    const sheet = new THREE.Group();
    sheet.userData = { kind, seed: made++ };
    mesh(sheetShape, cream, sheet);
    const skin = new THREE.MeshStandardMaterial({ map: draw(kind, 'raw', sheet.userData.seed), roughness: .9 });
    const top = mesh(face, skin, sheet, 0, .045, 0);
    top.castShadow = false;
    sheet.userData.skin = skin;
    sheet.rotation.y = (sheet.userData.seed % 3 - 1) * .05;
    sheet.position.set(x, 0, 0);
    scene.add(sheet);
    return sheet;
  }
  function reskin(sheet, state) {
    sheet.userData.skin.map.dispose();
    sheet.userData.skin.map = draw(sheet.userData.kind, state, sheet.userData.seed);
  }
  function drop(sheet) {
    sheet.removeFromParent();
    sheet.userData.skin.map.dispose();
    sheet.userData.skin.dispose();
  }

  // Tweens, and drawing only while something moves
  const tweens = new Set();
  let running = false, visible = true;
  function tween(seconds, update, curve = ease) {
    if (calm()) { update(1); render(); return Promise.resolve(); }
    return new Promise(done => { tweens.add({ start: 0, seconds: seconds * 1000, update, curve, done }); wake(); });
  }
  const wait = seconds => tween(seconds, () => {});
  let gaze = [0, 0], gazeNow = [0, 0], shut = 0;
  function pose() {
    pupil.position.set(gazeNow[0] * .27, gazeNow[1] * .2, .27);
    lid.visible = shut > 0;
    lid.rotation.x = -1.25 + shut * 1.25;
    cable.scale.y = Math.max(.1, trolley.position.y - claw.position.y - .8);
    cable.position.y = -cable.scale.y / 2;
  }
  function render() { pose(); renderer.render(scene, camera); }
  function frame(now) {
    if (!visible) { running = false; return; }
    for (const item of [...tweens]) {
      item.start ||= now;
      const k = Math.min(1, (now - item.start) / item.seconds);
      item.update(item.curve(k));
      if (k === 1) { tweens.delete(item); item.done(); }
    }
    const lag = [gaze[0] - gazeNow[0], gaze[1] - gazeNow[1]];
    gazeNow = [gazeNow[0] + lag[0] * .16, gazeNow[1] + lag[1] * .16];
    render();
    if (tweens.size || Math.hypot(...lag) > .01) requestAnimationFrame(frame); else running = false;
  }
  function wake() { if (!running && visible) { running = true; requestAnimationFrame(frame); } }

  // Choreography
  let sheets = [], held;
  const clawHome = 4.6;
  claw.position.set(PICK, clawHome, 0);
  const pinch = amount => fingers.forEach((finger, i) => { finger.rotation.z = (i ? 1 : -1) * amount; });
  pinch(.5);
  const signal = color => { lampGlow.color.set(color); lampGlow.emissive.set(color); iris.color.set(color); iris.emissive.set(color); };

  async function advance(kind) {
    sheets.push(addSheet(FIRST - GAP, kind));
    const from = sheets.map(sheet => sheet.position.x);
    const start = cleats.position.x;
    gaze = [.5, -.8];
    await tween(.62, k => {
      sheets.forEach((sheet, i) => {
        sheet.position.x = from[i] + GAP * k;
        const over = sheet.position.x - LAST;
        if (over > 0) { sheet.position.y = -over * .35; sheet.rotation.z = -over * .28; }
      });
      cleats.position.x = (start + GAP * k) % (GAP / 4);
    });
    sheets = sheets.filter(sheet => sheet.position.x < LAST + GAP * .9 || drop(sheet));
    const seen = sheets.find(sheet => Math.abs(sheet.position.x - SCAN) < .1);
    await tween(.3, k => { beamPaint.opacity = Math.sin(k * Math.PI) * .75; beam.position.x = -1.1 + 2.2 * k; head.scale.y = 1 - Math.sin(k * Math.PI) * .07; });
    return seen?.userData.kind ? seen : undefined;
  }

  // Runs until a sheet with a fault is in the claw, facing the visitor.
  async function run(kind) {
    let found, steps = 0;
    while (!found) found = await advance(steps++ === 0 ? kind : '');
    reskin(found, 'found');
    signal('#f0b04a');
    brow.rotation.x = 0;
    await tween(.5, k => { head.position.y = 3.75 + Math.abs(Math.sin(k * Math.PI * 2)) * .3; head.rotation.x = Math.sin(k * Math.PI * 4) * .05; lamp.scale.setScalar(1 + Math.sin(k * Math.PI) * .4); });
    await advance('');
    await advance('');
    gaze = [1, -.5];
    await tween(.45, k => { claw.position.y = clawHome - (clawHome - .1) * k; });
    await tween(.16, k => pinch(.5 - .62 * k));
    held = found;
    grip.attach(found);
    const upright = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.02, 0, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -.5));
    const rest = found.quaternion.clone(), at = found.position.clone();
    await tween(.75, k => {
      claw.position.y = .1 + 3.15 * k;
      found.quaternion.slerpQuaternions(rest, upright, k);
      found.position.set(at.x, at.y - 1.15 * k, at.z + .35 * k);
      found.scale.setScalar(1 + .28 * k);
    }, settleOut);
    gaze = [0, 0];
    found.userData.rest = rest; found.userData.at = at; found.userData.upright = upright;
  }

  async function settle(decision) {
    const sheet = held;
    const { rest, at, upright } = sheet.userData;
    if (decision === 'held') {
      await tween(.55, k => { sheet.scale.x = 1.28 * Math.abs(Math.cos(k * Math.PI)); if (k > .5 && !sheet.userData.ok) { sheet.userData.ok = true; reskin(sheet, 'fixed'); signal('#a5b9bd'); } });
      await wait(.25);
      await tween(.6, k => { claw.position.y = 3.25 - 3.15 * k; sheet.quaternion.slerpQuaternions(upright, rest, k); sheet.position.set(at.x, at.y - 1.15 * (1 - k), at.z + .35 * (1 - k)); sheet.scale.setScalar(1.28 - .28 * k); });
      scene.attach(sheet);
      await tween(.14, k => pinch(-.12 + .62 * k));
      sheet.userData.kind = '';
    } else {
      // Let go: the sheet falls and lands askew.
      await tween(.12, k => pinch(-.12 + .62 * k));
      scene.attach(sheet);
      const from = sheet.position.clone(), tilt = sheet.quaternion.clone(), flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, .32, 0)), size = sheet.scale.x;
      await tween(.55, k => { sheet.position.lerpVectors(from, new THREE.Vector3(PICK, 0, .1), k); sheet.quaternion.slerpQuaternions(tilt, flat, k); sheet.scale.setScalar(size + (1 - size) * k); }, k => k * k);
      gaze = [1, -.9];
      shut = .45;
      sheet.userData.kind = '';
    }
    sheet.position.y = 0;
    held = undefined;
    const from = claw.position.y;
    await tween(.4, k => { claw.position.y = from + (clawHome - from) * k; });
    signal('#a5b9bd');
  }

  async function go(decision, kind) {
    if (decision) await settle(decision);
    if (decision === 'held') await tween(.36, k => { head.position.y = 3.75 + Math.sin(k * Math.PI) * .45; });
    await run(kind);
    shut = 0;
    wake();
  }
  // Raise the flag when a faulty report leaves.
  const raise = up => tween(.5, k => { flag.rotation.z = up ? -.2 * Math.sin(k * Math.PI * 3) : 0; flag.scale.y = 1 + (up ? .35 : 0) * Math.sin(k * Math.PI); });

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.5 : 1.75));
    renderer.setSize(w, h, false);
    const narrow = w < 760;
    const span = narrow ? 13 : Math.max(23.5, 28 - w / 400);
    const tall = span * h / w;
    const shift = narrow ? 2.6 : -2.6;
    camera.left = -span / 2 + shift; camera.right = span / 2 + shift;
    camera.top = tall / 2 + (narrow ? 0 : tall * .2); camera.bottom = -tall / 2 + (narrow ? 0 : tall * .2);
    camera.near = -10; camera.far = 60;
    camera.updateProjectionMatrix();
    render();
  }
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting && !document.hidden; wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; wake(); });
  addEventListener('pointermove', event => {
    if (calm() || !held || event.pointerType !== 'mouse' || !visible) return;
    const box = canvas.getBoundingClientRect();
    if (box.bottom < 0) return;
    gaze = [Math.max(-1, Math.min(1, (event.clientX / innerWidth - .55) * 2.4)), Math.max(-1, Math.min(1, (.45 - event.clientY / innerHeight) * 2.4))];
    wake();
  }, { passive: true });

  for (let x = FIRST; x <= LAST; x += GAP) sheets.push(addSheet(x));
  resize();
  onReady();
  // The opening film ends close to the machine and pulls back.
  const zoom = value => { camera.zoom = value; camera.updateProjectionMatrix(); render(); };
  const pullBack = () => { const from = camera.zoom; gaze = [-.6, -.7]; return tween(1.5, k => { camera.zoom = from + (1 - from) * k; camera.updateProjectionMatrix(); head.position.y = 3.75 + Math.abs(Math.sin(k * Math.PI * 2)) * .3 * (1 - k); }, settleOut); };
  return { go, raise, zoom, pullBack };
}

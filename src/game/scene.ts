import * as THREE from 'three';

export interface GameScene {
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  renderer: THREE.WebGLRenderer;
  resize: () => void;
  render: () => void;
  worldToScreen: (x: number, y: number) => THREE.Vector2;
  screenToWorld: (clientX: number, clientY: number) => THREE.Vector2;
}

const VIEW_HEIGHT = 10; // world units visible vertically
const VIEW_MIN_WIDTH = 14;

export function createScene(canvas: HTMLCanvasElement): GameScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x9be7ff, 1);

  const scene = new THREE.Scene();

  const camera = new THREE.OrthographicCamera(-7, 7, 5, -5, 0.1, 100);
  camera.position.set(5, 3.5, 20);
  camera.lookAt(5, 3.5, 0);

  const ambient = new THREE.AmbientLight(0xffffff, 0.9);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xfff3c4, 1.1);
  sun.position.set(-5, 10, 12);
  scene.add(sun);

  // Ground (platform with edges so things can fall off)
  const groundGeo = new THREE.BoxGeometry(17, 2, 8);
  const groundMat = new THREE.MeshLambertMaterial({ color: 0x7ed957 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.set(6.5, -1.2, 0);
  scene.add(ground);

  // Dirt strip
  const dirt = new THREE.Mesh(
    new THREE.BoxGeometry(17, 0.6, 8.1),
    new THREE.MeshLambertMaterial({ color: 0xc38e5d }),
  );
  dirt.position.set(6.5, -0.35, 0);
  scene.add(dirt);

  // Small picnic blanket hint
  const blanket = new THREE.Mesh(
    new THREE.BoxGeometry(4, 0.05, 3),
    new THREE.MeshLambertMaterial({ color: 0xff6b6b }),
  );
  blanket.position.set(8.5, 0.03, 1.2);
  scene.add(blanket);

  // Decorative clouds
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  for (const [x, y, s] of [
    [1, 7, 0.9],
    [6, 7.8, 1.2],
    [12, 7.2, 1.0],
  ] as const) {
    const cloud = new THREE.Group();
    cloud.position.set(x, y, -2);
    for (const [ox, oy, r] of [
      [0, 0, 0.5],
      [0.5, 0.1, 0.4],
      [-0.5, 0.05, 0.35],
    ] as const) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r * s, 16, 16), cloudMat);
      puff.position.set(ox * s, oy * s, 0);
      cloud.add(puff);
    }
    scene.add(cloud);
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    const viewH = VIEW_HEIGHT;
    let viewW = viewH * aspect;
    if (viewW < VIEW_MIN_WIDTH) {
      viewW = VIEW_MIN_WIDTH;
    }
    const camH = viewW / aspect;
    camera.left = -viewW / 2 + 5;
    camera.right = viewW / 2 + 5;
    camera.top = camH / 2 + 1;
    camera.bottom = -camH / 2 + 1;
    camera.updateProjectionMatrix();
  }

  function render() {
    renderer.render(scene, camera);
  }

  function worldToScreen(x: number, y: number): THREE.Vector2 {
    const v = new THREE.Vector3(x, y, 0).project(camera);
    const w = renderer.domElement.clientWidth;
    const h = renderer.domElement.clientHeight;
    return new THREE.Vector2(((v.x + 1) / 2) * w, ((-v.y + 1) / 2) * h);
  }

  function screenToWorld(clientX: number, clientY: number): THREE.Vector2 {
    const rect = renderer.domElement.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -(((clientY - rect.top) / rect.height) * 2 - 1);
    const v = new THREE.Vector3(ndcX, ndcY, 0).unproject(camera);
    return new THREE.Vector2(v.x, v.y);
  }

  resize();
  return { scene, camera, renderer, resize, render, worldToScreen, screenToWorld };
}

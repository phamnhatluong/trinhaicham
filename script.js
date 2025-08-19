import * as THREE from "three";

const width = window.innerWidth;
const height = window.innerHeight;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
camera.position.z = 20;
camera.rotation.y = 0.5;

const renderer = new THREE.WebGLRenderer({ alpha: true });
renderer.setSize(width, height);
document.getElementById("threejs-canvas").appendChild(renderer.domElement);

// ===== Helpers =====
function loadHeartImage(url = "./heart.png") {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function createTextTexture(text) {
  const padding = 100;
  let fontSize = 96;
  const tmpCanvas = document.createElement("canvas");
  const tmpCtx = tmpCanvas.getContext("2d");
  tmpCtx.font = `bold ${fontSize}px Arial`;
  let textWidth = tmpCtx.measureText(text).width;
  if (textWidth + padding * 2 > 1200) {
    const maxWidth = 1200 - padding * 2;
    fontSize = Math.floor((fontSize * maxWidth) / textWidth);
    tmpCtx.font = `bold ${fontSize}px Arial`;
    textWidth = tmpCtx.measureText(text).width;
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(textWidth + padding * 2);
  canvas.height = 384;
  const ctx = canvas.getContext("2d");
  ctx.font = `bold ${fontSize}px Arial`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ff69b4";
  ctx.shadowBlur = 50;
  ctx.shadowColor = "rgba(255,255,255,0.8)";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2;
  ctx.strokeText(text, canvas.width / 2, canvas.height / 2);

  return {
    texture: new THREE.CanvasTexture(canvas),
    aspect: canvas.width / canvas.height,
  };
}

function createHeartTexture(img) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.shadowColor = "rgba(255,255,255,0.8)";
  ctx.shadowBlur = 30;
  const w = canvas.width / 2;
  const h = canvas.height / 2;
  ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  return new THREE.CanvasTexture(canvas);
}

// ===== Stars =====
const starMeshes = [];
function createStars() {
  const geo = new THREE.SphereGeometry(0.07, 6, 6);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i < 800; i++) {
    const star = new THREE.Mesh(geo, mat);
    star.position.x = (Math.random() - 0.5) * 120;
    star.position.y = Math.random() * 80 - 20;
    star.position.z = (Math.random() - 0.5) * 120 - 20;
    scene.add(star);
    starMeshes.push(star);
  }
}

// ===== Text falling =====
let textMeshes = [];
function createFallingTexts() {
  textMeshes.forEach(m => scene.remove(m));
  textMeshes = [];
  for (let i = 0; i < 200; i++) {
    const word = texts[Math.floor(Math.random() * texts.length)];
    const { texture, aspect } = createTextTexture(word);
    texture.needsUpdate = true;
    const h = 3;
    const w = h * aspect;
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      color: 0xffffff,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((Math.random() - 0.5) * 100, Math.random() * 30 - 12, (Math.random() - 0.5) * 40);
    mesh.rotation.z = Math.random() * Math.PI * 2;
    scene.add(mesh);
    textMeshes.push(mesh);
  }
}

// ===== Hearts =====
let heartMeshes = [];
function createFallingHearts(texture) {
  heartMeshes.forEach(m => scene.remove(m));
  heartMeshes = [];
  for (let i = 0; i < 15; i++) {
    const geo = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, depthTest: true });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((Math.random() - 0.5) * 30, Math.random() * 30 - 12, (Math.random() - 0.5) * 20);
    const s = 1 + Math.random() * 1.5;
    mesh.scale.set(s, s, 1);
    scene.add(mesh);
    heartMeshes.push(mesh);
  }
}

// ===== Shooting stars =====
let shootingStars = [];
function spawnShootingStar() {
  const geo = new THREE.SphereGeometry(0.15, 8, 8);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true });
  const star = new THREE.Mesh(geo, mat);
  star.position.set((Math.random() - 0.5) * 100, Math.random() * 80 - 20, -40 - Math.random() * 40);
  star.userData = {
    vx: 0.4 + Math.random() * 0.3,
    vy: -0.2 - Math.random() * 0.2,
    vz: 0.7 + Math.random() * 0.5,
    tail: [],
  };
  scene.add(star);
  shootingStars.push(star);
}

// ===== Controls =====
let isDragging = false, lastX = 0, targetRotationY = 0.5;
renderer.domElement.addEventListener("mousedown", e => { isDragging = true; lastX = e.clientX; });
window.addEventListener("mouseup", () => { isDragging = false; });
window.addEventListener("mousemove", e => {
  if (isDragging) {
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    targetRotationY += dx * 0.0015;
  }
});

// ===== Animate =====
function animate() {
  requestAnimationFrame(animate);
  camera.rotation.y += (targetRotationY - camera.rotation.y) * 0.08;

  textMeshes.forEach(mesh => {
    mesh.position.y -= 0.025 + Math.random() * 0.005;
    if (mesh.position.y < -12) {
      mesh.position.y = Math.random() * 20 + 10;
      mesh.position.x = (Math.random() - 0.5) * 30;
      mesh.position.z = (Math.random() - 0.5) * 40;
    }
  });

  heartMeshes.forEach(mesh => {
    mesh.position.y -= 0.04 + Math.random() * 0.02;
    mesh.position.x += (Math.random() - 0.5) * 0.05;
    if (mesh.position.y < -12) {
      mesh.position.y = Math.random() * 20 + 10;
      mesh.position.x = (Math.random() - 0.5) * 30;
      mesh.position.z = (Math.random() - 0.5) * 20;
    }
  });

  shootingStars.forEach((star, i) => {
    if (star.userData.tail.length > 20) star.userData.tail.shift();
    star.userData.tail.push({ x: star.position.x, y: star.position.y, z: star.position.z });
    star.position.x += star.userData.vx;
    star.position.y += star.userData.vy;
    star.position.z += star.userData.vz;
    if (star.position.z > 0 || star.position.y < -40) {
      scene.remove(star);
      shootingStars.splice(i, 1);
    }
  });

  if (Math.random() < 0.012) spawnShootingStar();

  renderer.render(scene, camera);
}

// ===== Start =====
createStars();
createFallingTexts();
loadHeartImage("./heart.png").then(img => {
  const tex = createHeartTexture(img);
  createFallingHearts(tex);
  animate();
});
window.addEventListener("resize", () => {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});

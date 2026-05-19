import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export function createSceneRuntime(viewerEl) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf4f7f6);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  viewerEl.appendChild(renderer.domElement);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 250000);
  camera.position.set(1400, 1000, 1400);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.screenSpacePanning = true;
  controls.minZoom = 0.08;
  controls.maxZoom = 6;

  const ambient = new THREE.HemisphereLight(0xffffff, 0xb9c1bd, 2.2);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
  keyLight.position.set(1600, 2600, 2100);
  keyLight.castShadow = true;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xf4efe5, 1.2);
  fillLight.position.set(-1800, 900, -900);
  scene.add(fillLight);

  const grid = new THREE.GridHelper(1800, 18, 0xaab5b0, 0xd7ddda);
  grid.position.y = -2;
  scene.add(grid);

  let currentModel = null;
  let activeView = "iso";

  function setView(view) {
    activeView = view;
    fitCameraToModel();
  }

  function getCurrentModel() {
    return currentModel;
  }

  function setModel(group) {
    clearModel();
    currentModel = group;
    scene.add(currentModel);
    fitCameraToModel();
  }

  function clearModel() {
    if (!currentModel) return;
    scene.remove(currentModel);
    disposeObject(currentModel);
    currentModel = null;
  }

  function disposeObject(object) {
    object.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
    });
  }

  function fitCameraToModel() {
    if (!currentModel) return;

    const box = new THREE.Box3().setFromObject(currentModel);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 100);
    const distance = maxDim * 2.2;

    if (activeView === "front") {
      camera.position.set(center.x + distance, center.y, center.z);
    } else if (activeView === "side") {
      camera.position.set(center.x, center.y, center.z + distance);
    } else if (activeView === "top") {
      camera.position.set(center.x, center.y + distance, center.z);
    } else {
      camera.position.set(center.x + distance, center.y + distance * 0.72, center.z + distance);
    }

    camera.up.set(0, 1, 0);
    camera.lookAt(center);
    controls.target.copy(center);
    controls.update();

    const aspect = viewerEl.clientWidth / Math.max(viewerEl.clientHeight, 1);
    let viewWidth = maxDim;
    let viewHeight = maxDim;
    let verticalShift = 0;
    if (activeView === "front") {
      viewWidth = Math.max(size.z, 100);
      viewHeight = Math.max(size.y, 100);
    } else if (activeView === "side") {
      viewWidth = Math.max(size.x, 100);
      viewHeight = Math.max(size.y, 100);
    } else if (activeView === "top") {
      viewWidth = Math.max(size.x, 100);
      viewHeight = Math.max(size.z, 100);
    } else {
      verticalShift = maxDim * 0.18;
    }
    const span = Math.max(viewHeight, viewWidth / aspect) * 1.5;
    camera.left = -span * aspect / 2;
    camera.right = span * aspect / 2;
    camera.top = span / 2 - verticalShift;
    camera.bottom = -span / 2 - verticalShift;
    camera.near = 0.1;
    camera.far = distance * 8;
    camera.zoom = 1;
    camera.updateProjectionMatrix();

    updateGrid(maxDim);
  }

  function updateGrid(maxDim) {
    const size = Math.ceil(maxDim * 1.8 / 100) * 100;
    const divisions = Math.max(8, Math.min(36, Math.round(size / 100)));
    grid.geometry.dispose();
    const replacement = new THREE.GridHelper(size, divisions, 0xaab5b0, 0xd7ddda);
    grid.geometry = replacement.geometry;
    replacement.material.dispose();
  }

  function resize() {
    const rect = viewerEl.getBoundingClientRect();
    const width = Math.max(320, Math.floor(rect.width));
    const height = Math.max(320, Math.floor(rect.height));
    renderer.setSize(width, height, false);
    fitCameraToModel();
  }

  function renderFrame() {
    controls.update();
    renderer.render(scene, camera);
  }

  function startAnimation() {
    function tick() {
      requestAnimationFrame(tick);
      renderFrame();
    }
    tick();
  }

  return {
    setView,
    getCurrentModel,
    setModel,
    clearModel,
    fitCameraToModel,
    resize,
    renderFrame,
    startAnimation
  };
}

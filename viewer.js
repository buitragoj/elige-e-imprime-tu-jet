// Visor 3D embebido (Fase 2) — three.js vendorizado localmente, sin CDN.
import * as THREE from "three";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

function hayWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch (e) {
    return false;
  }
}

// Pinta el fuselaje con un acabado mate + franja de acento,
// usando color por vértice (el STL no trae color, esto es solo para el visor).
// fuseR debe calcularse con la MISMA fórmula que generar_stl_catalogo.js (0.22 * altura).
function pintarFuselaje(geometry, fuseR) {
  const pos = geometry.getAttribute("position");
  const count = pos.count;
  const colors = new Float32Array(count * 3);

  const blanco = [0.90, 0.91, 0.93];
  const franja = [0.09, 0.35, 0.72];
  const franjaZ = -0.05 * fuseR, franjaMedioAncho = 0.20 * fuseR;

  for (let i = 0; i < count; i++) {
    const y = pos.getY(i), z = pos.getZ(i);
    const r = Math.sqrt(y * y + z * z);
    const esFranja = r > fuseR * 0.85 && r < fuseR * 1.15 && Math.abs(z - franjaZ) < franjaMedioAncho;
    const color = esFranja ? franja : blanco;
    colors[i * 3] = color[0];
    colors[i * 3 + 1] = color[1];
    colors[i * 3 + 2] = color[2];
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

let escenaActual = null; // { renderer, controls, frameId }

function limpiarVisor() {
  if (escenaActual) {
    cancelAnimationFrame(escenaActual.frameId);
    escenaActual.controls.dispose();
    escenaActual.renderer.dispose();
    escenaActual = null;
  }
}

export function mostrarVisor(rutaStl, contenedor, alturaM) {
  limpiarVisor();
  contenedor.innerHTML = "";

  if (!hayWebGL()) {
    contenedor.innerHTML = '<p class="visor-msg visor-error">Tu navegador no soporta vista previa 3D. Igual podés descargar el archivo STL abajo.</p>';
    return;
  }

  const cargando = document.createElement("p");
  cargando.className = "visor-msg visor-cargando";
  cargando.textContent = "Cargando modelo 3D…";
  contenedor.appendChild(cargando);

  const width = contenedor.clientWidth || 400;
  const height = 320;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);

  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100000);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const luz1 = new THREE.DirectionalLight(0xffffff, 0.9);
  luz1.position.set(1, 1, 1);
  scene.add(luz1);
  const luz2 = new THREE.DirectionalLight(0xffffff, 0.4);
  luz2.position.set(-1, -0.5, -1);
  scene.add(luz2);

  const loader = new STLLoader();
  loader.load(
    rutaStl,
    (geometry) => {
      contenedor.innerHTML = "";
      contenedor.appendChild(renderer.domElement);

      geometry.computeBoundingBox();
      const size = new THREE.Vector3();
      geometry.boundingBox.getSize(size);

      // Pintar ANTES de centrar: acá x todavía va de 0 a "largo" y el fuselaje
      // está centrado en y=0,z=0, igual que lo construye generar_stl_catalogo.js.
      const fuseR = 0.22 * alturaM;
      pintarFuselaje(geometry, fuseR);

      const center = new THREE.Vector3();
      geometry.boundingBox.getCenter(center);
      geometry.translate(-center.x, -center.y, -center.z);
      geometry.computeVertexNormals();

      const maxDim = Math.max(size.x, size.y, size.z);

      const material = new THREE.MeshStandardMaterial({
        vertexColors: true,
        metalness: 0.05,
        roughness: 0.75,
      });
      scene.add(new THREE.Mesh(geometry, material));

      // Encuadre automático: los 12 jets van de ~13m a ~41m de largo real.
      const distancia = maxDim * 1.7;
      camera.position.set(distancia, distancia * 0.55, distancia);
      camera.near = maxDim / 100;
      camera.far = maxDim * 100;
      camera.updateProjectionMatrix();
      controls.target.set(0, 0, 0);
      controls.update();

      function animate() {
        escenaActual.frameId = requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
      }
      escenaActual = { renderer, controls, frameId: null };
      animate();
    },
    undefined,
    () => {
      contenedor.innerHTML = '<p class="visor-msg visor-error">No se pudo cargar el modelo 3D.</p>';
    }
  );
}

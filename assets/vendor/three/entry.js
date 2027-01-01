// Point d'entrée du bundle three.js du site : seules les classes utilisées par assets/js/scenes.js.
// Régénérer three.custom.min.js (voir README.md de ce dossier) après tout ajout ici.
export {
  WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, Group, Mesh, Vector2, Vector3, Raycaster, MathUtils,
  DirectionalLight, Fog, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture,
  PlaneGeometry, SphereGeometry, TorusGeometry, TorusKnotGeometry, IcosahedronGeometry, CapsuleGeometry,
  ACESFilmicToneMapping, SRGBColorSpace,
} from 'three';
export { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

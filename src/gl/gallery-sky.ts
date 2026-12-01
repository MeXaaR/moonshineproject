import { Camera, Mesh, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer } from 'three';
import { fullscreenVert, smokeFrag } from './shaders';
import { themeUniforms } from './theme-uniforms';

export function startGallerySky(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, powerPreference: 'low-power' });
  const uniforms = {
    ...themeUniforms(),
    uRes: { value: new Vector2() }, uTime: { value: 0 }, uShift: { value: 0 }, uAurora: { value: 0.75 },
  };
  const scene = new Scene();
  const camera = new Camera();
  const mesh = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms, vertexShader: fullscreenVert, fragmentShader: smokeFrag,
    depthTest: false, depthWrite: false,
  }));
  mesh.frustumCulled = false;
  scene.add(mesh);
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    uniforms.uRes.value.set(innerWidth, innerHeight);
  };
  resize();
  window.addEventListener('resize', resize);
  function draw(time: number) {
    uniforms.uTime.value = time / 1000;
    uniforms.uShift.value = time * .00012;
    renderer.render(scene, camera);
  }
  const update = () => {
    const visible = !document.hidden && document.body.classList.contains('album-page');
    renderer.setAnimationLoop(visible ? draw : null);
  };
  document.addEventListener('sitepagechange', update);
  document.addEventListener('visibilitychange', update);
  update();
}

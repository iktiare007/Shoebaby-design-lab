import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { build, loadMaps } from "./model";
export const views = {
  Perspective: [-0.75, 0.59],
  Side: [0, 0.06],
  Top: [0, Math.PI / 2 - 0.001],
  Front: [-Math.PI / 2, 0.14],
  Bottom: [0, -Math.PI / 2 + 0.001],
};
export function stage(canvas, ready, failed) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 1800);
  const pm = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  scene.environment = pm.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.48;
  room.dispose();
  pm.dispose();
  const sun = new T.DirectionalLight(0xfff8f0, 1.15);
  sun.position.set(-230, 390, 180);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -185,
    right: 185,
    top: 170,
    bottom: -170,
    near: 220,
    far: 750,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.5;
  sun.shadow.bias = -0.0004;
  sun.shadow.intensity = 0.54;
  sun.shadow.radius = 3;
  renderer.shadowMap.type = T.PCFShadowMap;
  const rim = new T.DirectionalLight(0xfffaff, 0.94);
  rim.position.set(220, 200, -320);
  scene.add(sun, rim, new T.HemisphereLight(0xffffff, 0xffdbcd, 0.21));
  const shadow = document.createElement("canvas");
  shadow.width = 1024;
  shadow.height = 512;
  const ctx = shadow.getContext("2d");
  for (const [blur, a, dx, dy] of [
    [52, 0.24, 22, 36],
    [24, 0.33, 4, 14],
    [10, 0.29, 0, 4],
  ]) {
    ctx.filter = "blur(" + blur + "px)";
    ctx.fillStyle = "rgba(42,27,16," + a + ")";
    ctx.beginPath();
    ctx.moveTo(147 + dx, 252 + dy);
    ctx.bezierCurveTo(
      159 + dx,
      60 + dy,
      360 + dx,
      116 + dy,
      580 + dx,
      177 + dy,
    );
    ctx.bezierCurveTo(
      690 + dx,
      190 + dy,
      844 + dx,
      110 + dy,
      868 + dx,
      260 + dy,
    );
    ctx.bezierCurveTo(
      860 + dx,
      390 + dy,
      687 + dx,
      359 + dy,
      567 + dx,
      361 + dy,
    );
    ctx.bezierCurveTo(
      385 + dx,
      356 + dy,
      145 + dx,
      443 + dy,
      147 + dx,
      252 + dy,
    );
    ctx.fill();
  }
  const plane = new T.Mesh(
    new T.PlaneGeometry(384, 192),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shadow),
      transparent: true,
      depthWrite: false,
    }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = -0.3;
  scene.add(plane);
  let model,
    design,
    last,
    maps,
    az,
    el,
    zoom = 1,
    x = 0,
    y = 0;
  let frame,
    isolated = false;
  let focus;
  function isolate() {
    focus = null;
    if (!model) return;
    const part =
      typeof isolated === "string" &&
      model.children.find((m) => m.userData.component === isolated);
    for (const m of model.children)
      m.visible = part
        ? m === part
        : !isolated || /^pu[0-9]+$/.test(m.userData.component);
    if (part) {
      model.updateMatrixWorld(true);
      const bounds = new T.Box3().setFromObject(part, true);
      focus = bounds.getBoundingSphere(new T.Sphere());
    }
  }
  const draw = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(paint);
  };
  function paint() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h || !model) return;
    const unit = focus
      ? (focus.radius * 2.4) / Math.min(w, h) / zoom
      : ((Math.max(299 / w, 227 / h) / zoom) * design.length) / 270;
    camera.left = (-w / 2 - x) * unit;
    camera.right = (w / 2 - x) * unit;
    camera.top = (h / 2 + y) * unit;
    camera.bottom = (-h / 2 + y) * unit;
    camera.updateProjectionMatrix();
    const cy =
      design.mid * 0.6 +
      design.heel * 0.5 +
      design.sole +
      (11 * design.length) / 270 +
      design.heel * 0.17;
    camera.position.set(
      Math.sin(az) * Math.cos(el) * 600,
      cy + Math.sin(el) * 600,
      Math.cos(az) * Math.cos(el) * 600,
    );
    if (focus) {
      camera.position.y -= cy;
      camera.position.add(focus.center);
      camera.lookAt(focus.center);
    } else camera.lookAt(0, cy, 0);
    plane.visible = el > 0 && !isolated;
    plane.material.opacity = Math.min(1, el * 6);
    renderer.render(scene, camera);
    if (ready) {
      ready();
      ready = null;
    }
    const labels = canvas.parentNode.querySelectorAll(".axes g");
    const axes = [
      new T.Vector3(0, 1, 0),
      new T.Vector3(1, 0, 0),
      new T.Vector3(0, 0, 1),
    ];
    labels.forEach((g, i) => {
      const axis = axes[i].transformDirection(camera.matrixWorldInverse);
      const x = axis.x * 32,
        y = -axis.y * 32;
      g.style.opacity = Math.hypot(x, y) < 8 ? 0 : 1;
      g.children[0].setAttribute("d", "M40 40l" + x + " " + y);
      g.children[1].setAttribute("cx", 40 + x);
      g.children[1].setAttribute("cy", 40 + y);
      g.children[2].setAttribute("x", 40 + x * 1.35);
      g.children[2].setAttribute("y", 43 + y * 1.35);
    });
  }
  function rebuild() {
    if (!maps || !design) return;
    if (model) {
      scene.remove(model);
      model.children.forEach((m) => {
        m.geometry.dispose();
        if (m.material.transparent || m.userData.photo)
          m.material.map?.dispose();
        m.material.dispose();
      });
    }
    model = build(design, maps, last);
    plane.scale.set(design.length / 270, design.width / 104, 1);
    renderer.shadowMap.enabled = !!design.pu;
    for (const m of model.children) {
      m.castShadow = !!design.pu && !m.material.transparent;
      m.receiveShadow = !!design.pu;
      if (m.artReady) m.artReady.then(draw, failed);
    }
    isolate();
    scene.add(model);
    draw();
  }
  loadMaps()
    .then((result) => {
      maps = result;
      rebuild();
    })
    .catch(failed);
  const observer = new ResizeObserver(() => {
    renderer.setPixelRatio(Math.min(2, Math.max(1.12, devicePixelRatio)));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    draw();
  });
  observer.observe(canvas);
  [az, el] = views.Perspective;
  return {
    update(d, l) {
      design = d;
      last = l;
      rebuild();
    },
    isolate(value) {
      isolated = value;
      isolate();
      draw();
    },
    view(v) {
      [az, el] = views[v];
      x = y = 0;
      draw();
    },
    scale(z) {
      zoom = z / 100;
      draw();
    },
    move(dx, dy, pan) {
      if (pan) {
        x += dx;
        y += dy;
      } else {
        az -= dx * 0.009;
        el = T.MathUtils.clamp(el + dy * 0.009, -1.569, 1.569);
      }
      draw();
    },
    hit(px, py, component = false, skip) {
      const ray = new T.Raycaster(),
        b = canvas.getBoundingClientRect();
      ray.setFromCamera(
        {
          x: ((px - b.left) * 2) / b.width - 1,
          y: 1 - (2 * (py - b.top)) / b.height,
        },
        camera,
      );
      if (component === "surface" && model) {
        const hit = ray
          .intersectObject(model)
          .find(
            (h) =>
              h.object.visible &&
              h.object.userData.component !== skip &&
              !h.object.material.transparent,
          );
        if (!hit) return null;
        const normal = hit.face.normal
          .clone()
          .transformDirection(hit.object.matrixWorld);
        if (normal.dot(ray.ray.direction) > 0) normal.negate();
        return {
          point: model.worldToLocal(hit.point).toArray(),
          normal: normal
            .transformDirection(model.matrixWorld.clone().invert())
            .toArray(),
        };
      }
      return (
        model &&
        ray.intersectObject(model).find((hit) => hit.object.visible)?.object
          .userData[component ? "component" : "part"]
      );
    },
    async waitForArt() {
      if (model) {
        await Promise.all(model.children.map((m) => m.artReady));
        paint();
      }
    },
    async file() {
      const { GLTFExporter } =
        await import("three/addons/exporters/GLTFExporter.js");
      await Promise.all(model.children.map((m) => m.artReady));
      const copy = model.clone();
      if (focus) {
        for (const child of [...copy.children])
          if (!child.visible) copy.remove(child);
        copy.position.copy(focus.center).multiplyScalar(-0.001);
      }
      // Convert linear texture samples to sRGB for glTF base color textures.
      const exported = new Map();
      function asSRGB(map) {
        if (!map || map.colorSpace === T.SRGBColorSpace) return map;
        if (exported.has(map)) return exported.get(map);
        const c = map.image.cloneNode(),
          ctx = c.getContext("2d");
        ctx.drawImage(map.image, 0, 0);
        const im = ctx.getImageData(0, 0, c.width, c.height);
        for (let i = 0; i < im.data.length; i += 4) {
          const value = im.data[i] / 255;
          const encoded =
            value < 0.0031308
              ? 12.92 * value
              : 1.055 * value ** (1 / 2.4) - 0.055;
          im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * encoded;
        }
        ctx.putImageData(im, 0, 0);
        const t = new T.CanvasTexture(c);
        t.colorSpace = T.SRGBColorSpace;
        t.wrapS = t.wrapT = T.MirroredRepeatWrapping;
        exported.set(map, t);
        return t;
      }
      copy.scale.multiplyScalar(0.001);
      copy.children.forEach((m) => {
        m.material = m.material.clone();
        m.material.bumpMap = null;
        m.material.map = asSRGB(m.material.map);
      });
      return new Blob(
        [await new GLTFExporter().parseAsync(copy, { binary: true })],
        { type: "model/gltf-binary" },
      );
    },
  };
}

// src/components/avatar3d/ModelAvatar.jsx — hiển thị MODEL 3D THẬT (.glb hoặc .vrm) đứng trên ảnh bìa hồ sơ.
// Model làm ở ngoài (VRoid Studio → .vrm, Meshy/Tripo/Blender → .glb), đặt ở public/models/ (link "/models/ten.glb") hoặc link https.
// Tự canh: model được thu về cao ~1.8, chân chạm sàn, đứng giữa, nhìn thẳng. Đứng yên, không xoay. Không chặn cuộn trang.
// Nền trong suốt → đặt được lên ảnh bìa. Nếu tải model lỗi thì không hiện gì (không làm hỏng trang).
// KIỂU TOON (giống nhân vật game Messenger): đổi mọi vật liệu sang MeshToonMaterial (màu chia 3 bậc, giữ nguyên texture)
//   + viền đen mảnh quanh nhân vật (kỹ thuật "inverted hull": vẽ lại mesh phình ra theo pháp tuyến, chỉ hiện mặt sau).
// NHẸ: chỉ 1 canvas, frameloop="demand" (nhân vật đứng yên nên chỉ vẽ lại khi cần, không ngốn pin), dpr tối đa 1.5.
import React, { Suspense, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";

// chỉ cho phép file cùng site (/models/...) hoặc https
export function safeModelUrl(u) {
  if (typeof u !== "string") return null;
  const s = u.trim();
  if (s.startsWith("/models/") && !s.includes("..")) return s;
  if (/^https:\/\/[^\s]+$/i.test(s)) return s;
  return null;
}

const TARGET_H = 1.8;
const OUTLINE_WORLD = 0.014; // độ dày viền (đơn vị thế giới, nhân vật cao 1.8)
const OUTLINE_COLOR = "#1c1f24";

function makeGradient() {
  // 3 bậc sáng: tối / vừa / sáng → ra khối màu phẳng như tranh vẽ
  const data = new Uint8Array([105, 180, 255]);
  const t = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

function makeOutlineMaterial(localThickness) {
  const m = new THREE.MeshBasicMaterial({ color: OUTLINE_COLOR, side: THREE.BackSide });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       transformed += normalize(objectNormal) * ${localThickness.toFixed(6)};`
    );
  };
  return m;
}

function toToon(root, scale) {
  const gradient = makeGradient();
  const outlineMat = makeOutlineMaterial(OUTLINE_WORLD / (scale || 1));
  const meshes = [];
  root.traverse((o) => {
    if (o.isMesh && o.material) meshes.push(o);
  });

  meshes.forEach((mesh) => {
    const olds = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    let hasAlpha = false;
    const toons = olds.map((m) => {
      if (m.transparent || m.alphaTest > 0) hasAlpha = true;
      return new THREE.MeshToonMaterial({
        color: m.color ? m.color.clone() : new THREE.Color(0xffffff),
        map: m.map || null,
        gradientMap: gradient,
        transparent: !!m.transparent,
        opacity: m.opacity ?? 1,
        alphaTest: m.alphaTest || 0,
        side: m.side,
      });
    });
    mesh.material = Array.isArray(mesh.material) ? toons : toons[0];

    // mesh trong suốt (mi mắt, tóc dạng tấm...) không vẽ viền để khỏi bị đen cả mảng
    if (hasAlpha) return;
    const outline = mesh.isSkinnedMesh
      ? new THREE.SkinnedMesh(mesh.geometry, outlineMat)
      : new THREE.Mesh(mesh.geometry, outlineMat);
    if (mesh.isSkinnedMesh) outline.bind(mesh.skeleton, mesh.bindMatrix);
    outline.frustumCulled = mesh.frustumCulled;
    mesh.add(outline);
  });
}

function Model({ url }) {
  const gltf = useGLTF(url);

  const { obj, flip } = useMemo(() => {
    const root = cloneSkinned(gltf.scene);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const s = size.y > 0 ? TARGET_H / size.y : 1;
    root.scale.setScalar(s);
    root.position.set(-center.x * s, -box.min.y * s, -center.z * s);
    toToon(root, s);
    // VRM 0.x quay mặt về -Z → xoay 180° để nhìn thẳng ra màn hình; VRM 1.0 / glb thường đã nhìn +Z
    const json = gltf.parser?.json || {};
    const isVrm0 = !!(json.extensions && json.extensions.VRM);
    return { obj: root, flip: isVrm0 };
  }, [gltf]);

  return (
    <group rotation={[0, flip ? Math.PI : 0, 0]}>
      <primitive object={obj} />
    </group>
  );
}

class Guard extends React.Component {
  state = { bad: false };
  static getDerivedStateFromError() {
    return { bad: true };
  }
  componentDidCatch() {}
  render() {
    return this.state.bad ? null : this.props.children;
  }
}

export default function ModelAvatar({ url, height = 256 }) {
  const safe = safeModelUrl(url);
  if (!safe) return null;
  return (
    <div style={{ height, width: "100%", touchAction: "pan-y" }}>
      <Guard>
        <Canvas
          frameloop="demand"
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 4.6], fov: 28 }}
          style={{ touchAction: "pan-y" }}
        >
          <ambientLight intensity={0.8} />
          <directionalLight position={[2, 4, 5]} intensity={1.6} />
          <directionalLight position={[-3, 2, -3]} intensity={0.4} color="#b9d4ff" />
          <group position={[0, -0.95, 0]}>
            <Suspense fallback={null}>
              <Model url={safe} />
            </Suspense>
          </group>
        </Canvas>
      </Guard>
    </div>
  );
}

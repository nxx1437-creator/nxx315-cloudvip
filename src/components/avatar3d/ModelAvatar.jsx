// src/components/avatar3d/ModelAvatar.jsx — hiển thị MODEL 3D THẬT (.glb hoặc .vrm) đứng trên ảnh bìa hồ sơ.
// Không vẽ nhân vật bằng code nữa: model làm ở ngoài (VRoid Studio → .vrm cho anime, Blender / app tạo người 3D → .glb cho người thật / chibi),
// file đặt ở public/models/ (link dạng "/models/ten.vrm") hoặc link https.
// Tự canh: model được thu về cao ~1.8, chân chạm sàn, đứng giữa, nhìn thẳng. Đứng yên, không xoay, không nhún. Không chặn cuộn trang.
// Nền trong suốt → đặt được lên ảnh bìa. Nếu tải model lỗi thì không hiện gì (không làm hỏng trang).
import React, { Suspense, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

// chỉ cho phép file cùng site (/models/...) hoặc https
export function safeModelUrl(u) {
  if (typeof u !== "string") return null;
  const s = u.trim();
  if (s.startsWith("/models/") && !s.includes("..")) return s;
  if (/^https:\/\/[^\s]+$/i.test(s)) return s;
  return null;
}

const TARGET_H = 1.8;

function Model({ url }) {
  const gltf = useGLTF(url);

  const { obj, flip } = useMemo(() => {
    const root = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const s = size.y > 0 ? TARGET_H / size.y : 1;
    root.scale.setScalar(s);
    root.position.set(-center.x * s, -box.min.y * s, -center.z * s);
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
        <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 4.6], fov: 28 }} style={{ touchAction: "pan-y" }}>
          <ambientLight intensity={1.0} />
          <hemisphereLight args={["#ffffff", "#b8c4d6", 0.7]} />
          <directionalLight position={[2, 4, 5]} intensity={1.3} />
          <directionalLight position={[-3, 2, -3]} intensity={0.5} color="#b9d4ff" />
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

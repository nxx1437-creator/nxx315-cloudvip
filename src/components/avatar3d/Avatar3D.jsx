// src/components/avatar3d/Avatar3D.jsx — nhân vật 3D khối hộp kiểu Roblox, dựng bằng code (không cần file model)
// interactive=true: kéo để xoay (trang chỉnh nhân vật). interactive=false: tự đầu nhẹ qua lại, KHÔNG chặn cuộn trang (dùng ở thẻ hồ sơ).
// Nền canvas trong suốt → đặt được lên ảnh bìa.
import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox, OrbitControls } from "@react-three/drei";

export const DEFAULT_AVATAR = {
  skin: "#ffd7b5",
  hair: "#4a3020",
  shirt: "#6c5ce7",
  pants: "#2d3436",
  face: "smile",
  hat: "none",
};

const Box = ({ pos, size, color, r = 0.08 }) => (
  <RoundedBox args={size} radius={r} smoothness={3} position={pos}>
    <meshStandardMaterial color={color} />
  </RoundedBox>
);

function Face({ type }) {
  const dark = "#1b1b1b";
  return (
    <group position={[0, 2.5, 0.49]}>
      {type !== "cool" && (
        <>
          <Box pos={[-0.2, 0.08, 0]} size={[0.12, 0.16, 0.03]} color={dark} r={0.03} />
          <Box pos={[0.2, 0.08, 0]} size={[0.12, 0.16, 0.03]} color={dark} r={0.03} />
        </>
      )}
      {type === "cool" && <Box pos={[0, 0.08, 0]} size={[0.75, 0.18, 0.03]} color={dark} r={0.04} />}
      {type === "smile" && <Box pos={[0, -0.2, 0]} size={[0.3, 0.05, 0.03]} color={dark} r={0.02} />}
      {type === "happy" && <Box pos={[0, -0.2, 0]} size={[0.28, 0.14, 0.03]} color="#d63031" r={0.05} />}
      {type === "cool" && <Box pos={[0, -0.2, 0]} size={[0.22, 0.05, 0.03]} color={dark} r={0.02} />}
    </group>
  );
}

function Hat({ type }) {
  if (type === "cap") return <Box pos={[0, 3.05, 0.05]} size={[1.05, 0.25, 1.15]} color="#e17055" />;
  if (type === "crown") return <Box pos={[0, 3.1, 0]} size={[0.8, 0.3, 0.8]} color="#fdcb6e" />;
  return null;
}

function Character({ cfg, sway }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.position.y = Math.sin(t * 2) * 0.04;
    if (sway) ref.current.rotation.y = Math.sin(t * 0.8) * 0.35;
  });
  return (
    <group ref={ref}>
      <Box pos={[-0.27, 0.5, 0]} size={[0.5, 1, 0.5]} color={cfg.pants} />
      <Box pos={[0.27, 0.5, 0]} size={[0.5, 1, 0.5]} color={cfg.pants} />
      <Box pos={[0, 1.55, 0]} size={[1.1, 1.1, 0.55]} color={cfg.shirt} />
      <Box pos={[-0.8, 1.55, 0]} size={[0.45, 1.1, 0.45]} color={cfg.skin} />
      <Box pos={[0.8, 1.55, 0]} size={[0.45, 1.1, 0.45]} color={cfg.skin} />
      <Box pos={[0, 2.5, 0]} size={[0.95, 0.95, 0.95]} color={cfg.skin} r={0.2} />
      <Box pos={[0, 2.92, 0]} size={[1, 0.22, 1]} color={cfg.hair} />
      <Box pos={[0, 2.55, -0.42]} size={[1, 0.8, 0.16]} color={cfg.hair} />
      <Face type={cfg.face} />
      <Hat type={cfg.hat} />
    </group>
  );
}

export default function Avatar3D({ cfg, height = 360, interactive = true }) {
  const merged = { ...DEFAULT_AVATAR, ...(cfg || {}) };
  return (
    <div style={{ height, width: "100%", touchAction: "pan-y" }}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, interactive ? 2 : 0.3, interactive ? 6 : 7.2], fov: 35 }}
        style={{ touchAction: interactive ? "none" : "pan-y" }}
      >
        <ambientLight intensity={0.9} />
        <directionalLight position={[3, 5, 4]} intensity={1.2} />
        {interactive ? (
          <>
            <Character cfg={merged} />
            <OrbitControls
              enablePan={false}
              enableZoom={false}
              target={[0, 1.6, 0]}
              minPolarAngle={1.2}
              maxPolarAngle={1.8}
            />
          </>
        ) : (
          <group position={[0, -1.6, 0]}>
            <Character cfg={merged} sway />
          </group>
        )}
      </Canvas>
    </div>
  );
}

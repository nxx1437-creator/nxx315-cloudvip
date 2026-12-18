// src/components/avatar3d/Avatar3D.jsx — nhân vật 3D chibi kiểu Roblox, dựng hoàn toàn bằng code (không cần file model)
// Đầu to, thân gọn, tay vẫy, giày, má hồng, mắt có điểm sáng, chớp mắt, bóng dưới chân, ánh sáng mềm (flat = giữ đúng màu người dùng chọn).
// interactive=true: kéo để xoay (trang chỉnh nhân vật). interactive=false: đứng yên nghiêng 3/4 (KHÔNG xoay, KHÔNG nhún), chỉ vẫy tay + chớp mắt; KHÔNG chặn cuộn trang (thẻ hồ sơ).
// Nền canvas trong suốt → đặt được lên ảnh bìa.
import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox, OrbitControls } from "@react-three/drei";

export const DEFAULT_AVATAR = {
  skin: "#ffd7b5",
  hair: "#4a3020",
  shirt: "#6c5ce7",
  pants: "#2d3436",
  shoes: "#f5f5f5",
  face: "smile",
  hairStyle: "short",
  hat: "none",
};

const DARK = "#1d1d24";

// góc đứng nghiêng 3/4 của thẻ hồ sơ (rad). Muốn nhìn thẳng thì đặt 0.
const CARD_ANGLE = -0.35;

const Mat = ({ color }) => <meshStandardMaterial color={color} roughness={0.55} metalness={0.05} />;

function Box({ pos = [0, 0, 0], size, color, r = 0.12, rot }) {
  const radius = Math.max(0.01, Math.min(r, Math.min(...size) / 2 - 0.005));
  return (
    <RoundedBox args={size} radius={radius} smoothness={5} position={pos} rotation={rot}>
      <Mat color={color} />
    </RoundedBox>
  );
}

function Ball({ pos, r, color, scale = [1, 1, 1] }) {
  return (
    <mesh position={pos} scale={scale}>
      <sphereGeometry args={[r, 24, 24]} />
      <Mat color={color} />
    </mesh>
  );
}

function Cone({ pos, args, color, rot }) {
  return (
    <mesh position={pos} rotation={rot}>
      <coneGeometry args={args} />
      <Mat color={color} />
    </mesh>
  );
}

function Eye({ x }) {
  return (
    <group position={[x, 0, 0]}>
      <mesh scale={[1, 1.4, 0.35]}>
        <sphereGeometry args={[0.12, 20, 20]} />
        <meshStandardMaterial color={DARK} roughness={0.3} />
      </mesh>
      <mesh position={[0.04, 0.08, 0.05]}>
        <sphereGeometry args={[0.04, 12, 12]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.035, -0.06, 0.05]}>
        <sphereGeometry args={[0.018, 10, 10]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

function Arc({ pos, r = 0.1, tube = 0.026, flip = false }) {
  return (
    <mesh position={pos} rotation={[0, 0, flip ? Math.PI : 0]}>
      <torusGeometry args={[r, tube, 8, 20, Math.PI]} />
      <meshStandardMaterial color={DARK} roughness={0.4} />
    </mesh>
  );
}

// khuôn mặt nằm trên mặt trước của đầu (z = 0.6)
function Face({ type, eyesRef }) {
  return (
    <group position={[0, 2.5, 0.6]}>
      {type === "cool" ? (
        <group position={[0, 0.08, 0.02]}>
          <Box pos={[-0.3, 0, 0]} size={[0.4, 0.26, 0.08]} color={DARK} r={0.08} />
          <Box pos={[0.3, 0, 0]} size={[0.4, 0.26, 0.08]} color={DARK} r={0.08} />
          <Box pos={[0, 0.04, 0]} size={[0.3, 0.05, 0.06]} color={DARK} r={0.02} />
        </group>
      ) : (
        <group ref={eyesRef} position={[0, 0.08, 0]}>
          <Eye x={-0.3} />
          {type === "wink" ? <Arc pos={[0.3, -0.02, 0.01]} r={0.09} /> : <Eye x={0.3} />}
        </group>
      )}

      {/* má hồng */}
      <mesh position={[-0.46, -0.1, -0.02]} scale={[1.2, 0.7, 0.25]}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshBasicMaterial color="#ff8fa3" transparent opacity={0.65} />
      </mesh>
      <mesh position={[0.46, -0.1, -0.02]} scale={[1.2, 0.7, 0.25]}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshBasicMaterial color="#ff8fa3" transparent opacity={0.65} />
      </mesh>

      {/* miệng */}
      {type === "happy" ? (
        <group position={[0, -0.22, 0.0]}>
          <mesh scale={[1, 0.85, 0.3]}>
            <sphereGeometry args={[0.14, 20, 20]} />
            <meshStandardMaterial color="#b8322a" roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.05, 0.03]} scale={[1, 0.6, 0.3]}>
            <sphereGeometry args={[0.08, 16, 16]} />
            <meshStandardMaterial color="#ff8fa3" roughness={0.4} />
          </mesh>
        </group>
      ) : (
        <Arc pos={[0, -0.14, 0.0]} r={type === "cool" ? 0.09 : 0.12} flip />
      )}
    </group>
  );
}

function Hair({ style, color }) {
  return (
    <group>
      {/* chung: mũ tóc trên đầu + tóc sau + mái */}
      <Box pos={[0, 3.0, 0]} size={[1.42, 0.5, 1.34]} color={color} r={0.22} />
      <Box pos={[0, 2.65, -0.56]} size={[1.4, 1.1, 0.3]} color={color} r={0.15} />
      <Box pos={[0, 2.84, 0.63]} size={[1.3, 0.2, 0.14]} color={color} r={0.07} />
      {/* tóc mai hai bên */}
      <Box pos={[-0.69, 2.72, 0.02]} size={[0.14, 0.5, 0.95]} color={color} r={0.06} />
      <Box pos={[0.69, 2.72, 0.02]} size={[0.14, 0.5, 0.95]} color={color} r={0.06} />

      {style === "long" && (
        <>
          <Box pos={[0, 2.1, -0.54]} size={[1.44, 1.7, 0.34]} color={color} r={0.15} />
          <Box pos={[-0.7, 2.35, 0.05]} size={[0.16, 0.95, 0.55]} color={color} r={0.07} />
          <Box pos={[0.7, 2.35, 0.05]} size={[0.16, 0.95, 0.55]} color={color} r={0.07} />
        </>
      )}

      {style === "twin" && (
        <>
          <Ball pos={[-0.82, 2.95, -0.12]} r={0.34} color={color} />
          <Ball pos={[0.82, 2.95, -0.12]} r={0.34} color={color} />
          <Ball pos={[-0.7, 2.82, -0.1]} r={0.1} color="#ff8fa3" />
          <Ball pos={[0.7, 2.82, -0.1]} r={0.1} color="#ff8fa3" />
        </>
      )}

      {style === "spiky" && (
        <>
          {[-0.5, -0.25, 0, 0.25, 0.5].map((x, i) => (
            <Cone
              key={x}
              pos={[x, 3.4 - Math.abs(x) * 0.3, 0.05 - (i % 2) * 0.1]}
              args={[0.2, 0.55, 8]}
              color={color}
              rot={[0, 0, -x * 0.6]}
            />
          ))}
        </>
      )}
    </group>
  );
}

function Hat({ type }) {
  if (type === "cap")
    return (
      <group>
        <Box pos={[0, 3.2, 0]} size={[1.48, 0.36, 1.4]} color="#e17055" r={0.18} />
        <Box pos={[0, 3.06, 0.86]} size={[1.0, 0.07, 0.55]} color="#d35a3d" r={0.03} />
      </group>
    );
  if (type === "crown")
    return (
      <group>
        <Box pos={[0, 3.32, 0]} size={[1.0, 0.25, 1.0]} color="#fdcb6e" r={0.06} />
        {[-0.35, 0, 0.35].map((x) => (
          <Cone key={x} pos={[x, 3.62, 0]} args={[0.15, 0.36, 4]} color="#fdcb6e" />
        ))}
        <Ball pos={[0, 3.34, 0.52]} r={0.07} color="#e84393" />
      </group>
    );
  if (type === "cat")
    return (
      <group>
        <Cone pos={[-0.45, 3.52, 0]} args={[0.28, 0.5, 4]} color="#2d3436" rot={[0, 0.78, 0.25]} />
        <Cone pos={[0.45, 3.52, 0]} args={[0.28, 0.5, 4]} color="#2d3436" rot={[0, 0.78, -0.25]} />
        <Cone pos={[-0.45, 3.5, 0.06]} args={[0.15, 0.3, 4]} color="#ff8fa3" rot={[0, 0.78, 0.25]} />
        <Cone pos={[0.45, 3.5, 0.06]} args={[0.15, 0.3, 4]} color="#ff8fa3" rot={[0, 0.78, -0.25]} />
      </group>
    );
  if (type === "headphones")
    return (
      <group>
        <mesh position={[0, 2.65, 0]}>
          <torusGeometry args={[0.74, 0.07, 10, 32, Math.PI]} />
          <Mat color="#2d3436" />
        </mesh>
        <mesh position={[-0.74, 2.65, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.24, 0.24, 0.2, 24]} />
          <Mat color="#6c5ce7" />
        </mesh>
        <mesh position={[0.74, 2.65, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.24, 0.24, 0.2, 24]} />
          <Mat color="#6c5ce7" />
        </mesh>
      </group>
    );
  return null;
}

// angled=true: đứng yên nghiêng 3/4 (thẻ hồ sơ). Không xoay, không nhún — chỉ vẫy tay và chớp mắt.
function Character({ cfg, angled }) {
  const eyes = useRef();
  const armR = useRef();
  const armL = useRef();

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (eyes.current) eyes.current.scale.y = t % 4 > 3.85 ? 0.12 : 1; // chớp mắt
    if (armR.current) armR.current.rotation.z = 2.55 + Math.sin(t * 6) * 0.22; // vẫy tay
    if (armL.current) armL.current.rotation.z = -0.12;
  });

  const arm = (side, ref) => (
    <group ref={ref} position={[side * 0.72, 1.88, 0]}>
      <Box pos={[0, -0.18, 0]} size={[0.36, 0.42, 0.4]} color={cfg.shirt} r={0.14} />
      <Box pos={[0, -0.56, 0]} size={[0.3, 0.52, 0.34]} color={cfg.skin} r={0.14} />
    </group>
  );

  return (
    <group rotation={[0, angled ? CARD_ANGLE : 0, 0]}>
      {/* bóng dưới chân */}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.3, 0.8, 1]}>
        <circleGeometry args={[1.0, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.9, 1.2, 1]}>
        <circleGeometry args={[1.0, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.1} depthWrite={false} />
      </mesh>

      {/* chân + giày */}
      <Box pos={[-0.25, 0.62, 0]} size={[0.42, 0.8, 0.46]} color={cfg.pants} r={0.14} />
      <Box pos={[0.25, 0.62, 0]} size={[0.42, 0.8, 0.46]} color={cfg.pants} r={0.14} />
      <Box pos={[-0.25, 0.14, 0.08]} size={[0.46, 0.26, 0.64]} color={cfg.shoes} r={0.12} />
      <Box pos={[0.25, 0.14, 0.08]} size={[0.46, 0.26, 0.64]} color={cfg.shoes} r={0.12} />

      {/* thân */}
      <Box pos={[0, 1.5, 0]} size={[1.0, 0.95, 0.62]} color={cfg.shirt} r={0.22} />

      {/* tay */}
      {arm(-1, armL)}
      {arm(1, armR)}

      {/* đầu (đứng yên, không lắc) */}
      <group>
        <Box pos={[0, 2.55, 0]} size={[1.3, 1.2, 1.2]} color={cfg.skin} r={0.32} />
        {/* tai */}
        <Ball pos={[-0.66, 2.4, 0]} r={0.13} color={cfg.skin} scale={[0.6, 1, 0.8]} />
        <Ball pos={[0.66, 2.4, 0]} r={0.13} color={cfg.skin} scale={[0.6, 1, 0.8]} />
        <Face type={cfg.face} eyesRef={eyes} />
        <Hair style={cfg.hairStyle} color={cfg.hair} />
        <Hat type={cfg.hat} />
      </group>
    </group>
  );
}

export default function Avatar3D({ cfg, height = 360, interactive = true }) {
  const merged = { ...DEFAULT_AVATAR, ...(cfg || {}) };
  return (
    <div style={{ height, width: "100%", touchAction: "pan-y" }}>
      <Canvas
        flat
        dpr={[1, 1.5]}
        camera={{ position: [0, interactive ? 2.3 : 0.4, 9], fov: 30 }}
        style={{ touchAction: interactive ? "none" : "pan-y" }}
      >
        <ambientLight intensity={0.75} />
        <hemisphereLight args={["#ffffff", "#8fa3b8", 0.55]} />
        <directionalLight position={[3, 6, 6]} intensity={1.4} />
        <directionalLight position={[-4, 3, -4]} intensity={0.7} color="#9ec5ff" />
        {/* đèn viền ấm phía sau-phải cho nhân vật nổi khỏi ảnh bìa */}
        <directionalLight position={[4, 3, -3]} intensity={0.5} color="#ffd9a8" />
        {interactive ? (
          <>
            <Character cfg={merged} />
            <OrbitControls
              enablePan={false}
              enableZoom={false}
              target={[0, 1.8, 0]}
              minPolarAngle={1.2}
              maxPolarAngle={1.8}
            />
          </>
        ) : (
          <group position={[0, -1.75, 0]}>
            <Character cfg={merged} angled />
          </group>
        )}
      </Canvas>
    </div>
  );
}

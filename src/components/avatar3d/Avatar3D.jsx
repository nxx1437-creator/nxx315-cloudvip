// src/components/avatar3d/Avatar3D.jsx — nhân vật 3D chibi "mochi" mềm mại, dựng hoàn toàn bằng code (không cần file model)
// Đầu tròn bồng bềnh, thân/tay/chân dạng viên thuốc bo tròn, mắt to long lanh, má hồng, miệng nhỏ xíu, tóc dạng khối mềm.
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

const DARK = "#2a2230";
const BLUSH = "#ff8fa3";

// góc đứng nghiêng 3/4 của thẻ hồ sơ (rad). Muốn nhìn thẳng thì đặt 0.
const CARD_ANGLE = -0.35;

// Đầu là một khối elip: tâm (0, HEAD_Y, 0), bán kính x/y/z
const HEAD_Y = 2.55;
const HR = [0.72, 0.64, 0.66];

const Mat = ({ color }) => <meshStandardMaterial color={color} roughness={0.75} metalness={0} />;

// Khối bo tròn tối đa (r lớn → thành viên thuốc / mochi)
function Box({ pos = [0, 0, 0], size, color, r = 1, rot }) {
  const radius = Math.max(0.01, Math.min(r, Math.min(...size) / 2 - 0.005));
  return (
    <RoundedBox args={size} radius={radius} smoothness={8} position={pos} rotation={rot}>
      <Mat color={color} />
    </RoundedBox>
  );
}

function Ball({ pos, r, color, scale = [1, 1, 1] }) {
  return (
    <mesh position={pos} scale={scale}>
      <sphereGeometry args={[r, 32, 24]} />
      <Mat color={color} />
    </mesh>
  );
}

// nửa trên của hình cầu (mũ tóc / mũ lưỡi trai)
function Dome({ pos, scale, color, theta = 1.4 }) {
  return (
    <mesh position={pos} scale={scale}>
      <sphereGeometry args={[1, 36, 24, 0, Math.PI * 2, 0, theta]} />
      <meshStandardMaterial color={color} roughness={0.75} side={2} />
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

// mắt to long lanh: tròng tối + 2 điểm sáng
function Eye({ x }) {
  return (
    <group position={[x, 0, 0]}>
      <mesh scale={[1, 1.3, 0.35]}>
        <sphereGeometry args={[0.135, 24, 24]} />
        <meshStandardMaterial color={DARK} roughness={0.25} />
      </mesh>
      <mesh position={[0.045, 0.085, 0.05]}>
        <sphereGeometry args={[0.048, 14, 14]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.04, -0.07, 0.05]}>
        <sphereGeometry args={[0.022, 10, 10]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

function Arc({ pos, r = 0.1, tube = 0.024, flip = false }) {
  return (
    <mesh position={pos} rotation={[0, 0, flip ? Math.PI : 0]}>
      <torusGeometry args={[r, tube, 10, 24, Math.PI]} />
      <meshStandardMaterial color={DARK} roughness={0.4} />
    </mesh>
  );
}

function Blush({ side }) {
  return (
    <mesh position={[side * 0.47, -0.14, -0.11]} rotation={[0, side * 0.6, 0]} scale={[1.3, 0.75, 0.25]}>
      <sphereGeometry args={[0.1, 18, 18]} />
      <meshBasicMaterial color={BLUSH} transparent opacity={0.7} />
    </mesh>
  );
}

// khuôn mặt nằm trên mặt trước của đầu
function Face({ type, eyesRef }) {
  return (
    <group position={[0, HEAD_Y - 0.06, 0.6]}>
      {type === "cool" ? (
        <group position={[0, 0.06, 0.02]}>
          <Box pos={[-0.3, 0, 0]} size={[0.4, 0.26, 0.08]} color={DARK} r={0.12} />
          <Box pos={[0.3, 0, 0]} size={[0.4, 0.26, 0.08]} color={DARK} r={0.12} />
          <Box pos={[0, 0.04, 0]} size={[0.3, 0.05, 0.06]} color={DARK} r={0.02} />
        </group>
      ) : (
        <group ref={eyesRef} position={[0, 0.04, 0]}>
          <Eye x={-0.27} />
          {type === "wink" ? <Arc pos={[0.27, -0.02, 0.01]} r={0.1} /> : <Eye x={0.27} />}
        </group>
      )}

      {/* má hồng */}
      <Blush side={-1} />
      <Blush side={1} />

      {/* miệng nhỏ xíu */}
      {type === "happy" ? (
        <group position={[0, -0.24, 0.0]}>
          <mesh scale={[1, 0.85, 0.3]}>
            <sphereGeometry args={[0.12, 24, 24]} />
            <meshStandardMaterial color="#b8322a" roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.04, 0.03]} scale={[1, 0.6, 0.3]}>
            <sphereGeometry args={[0.07, 16, 16]} />
            <meshStandardMaterial color="#ff8fa3" roughness={0.4} />
          </mesh>
        </group>
      ) : (
        <Arc pos={[0, -0.17, 0.0]} r={type === "cool" ? 0.08 : 0.075} flip />
      )}
    </group>
  );
}

function Hair({ style, color }) {
  const bangs = [-0.46, -0.23, 0, 0.23, 0.46];
  const bangZ = [0.47, 0.58, 0.63, 0.58, 0.47];
  return (
    <group>
      {/* mũ tóc tròn ôm đầu */}
      <Dome pos={[0, HEAD_Y, 0]} scale={[0.76, 0.69, 0.7]} color={color} theta={1.35} />
      {/* tóc sau + hai bên */}
      <Ball pos={[0, HEAD_Y - 0.05, -0.14]} r={1} color={color} scale={[0.76, 0.66, 0.7]} />
      {/* mái bồng */}
      {bangs.map((x, i) => (
        <mesh
          key={x}
          position={[x, HEAD_Y + 0.29 - Math.abs(x) * 0.12, bangZ[i]]}
          rotation={[0, 0, -x * 0.5]}
          scale={[1.2, 0.8, 0.8]}
        >
          <sphereGeometry args={[0.2, 20, 20]} />
          <Mat color={color} />
        </mesh>
      ))}

      {style === "long" && (
        <Ball pos={[0, 1.95, -0.4]} r={1} color={color} scale={[0.7, 0.95, 0.38]} />
      )}

      {style === "twin" && (
        <>
          <Ball pos={[-0.86, 2.7, -0.1]} r={0.3} color={color} scale={[1, 1.4, 1]} />
          <Ball pos={[0.86, 2.7, -0.1]} r={0.3} color={color} scale={[1, 1.4, 1]} />
          <Ball pos={[-0.76, 2.95, -0.06]} r={0.09} color={BLUSH} />
          <Ball pos={[0.76, 2.95, -0.06]} r={0.09} color={BLUSH} />
        </>
      )}

      {style === "spiky" && (
        <>
          {[-0.5, -0.25, 0, 0.25, 0.5].map((x, i) => (
            <Cone
              key={x}
              pos={[x, 3.3 - Math.abs(x) * 0.3, 0.05 - (i % 2) * 0.1]}
              args={[0.2, 0.55, 12]}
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
        <Dome pos={[0, HEAD_Y, 0]} scale={[0.8, 0.73, 0.74]} color="#e17055" theta={1.45} />
        <Box pos={[0, 2.94, 0.7]} size={[0.9, 0.07, 0.5]} color="#d35a3d" r={0.03} rot={[0.15, 0, 0]} />
      </group>
    );
  if (type === "crown")
    return (
      <group>
        <Box pos={[0, 3.26, 0]} size={[0.9, 0.22, 0.9]} color="#fdcb6e" r={0.08} />
        {[-0.3, 0, 0.3].map((x) => (
          <Cone key={x} pos={[x, 3.5, 0]} args={[0.14, 0.32, 8]} color="#fdcb6e" />
        ))}
        <Ball pos={[0, 3.28, 0.46]} r={0.07} color="#e84393" />
      </group>
    );
  if (type === "cat")
    return (
      <group>
        <Cone pos={[-0.45, 3.32, 0]} args={[0.28, 0.5, 12]} color="#2d3436" rot={[0, 0.78, 0.25]} />
        <Cone pos={[0.45, 3.32, 0]} args={[0.28, 0.5, 12]} color="#2d3436" rot={[0, 0.78, -0.25]} />
        <Cone pos={[-0.45, 3.3, 0.06]} args={[0.15, 0.3, 12]} color={BLUSH} rot={[0, 0.78, 0.25]} />
        <Cone pos={[0.45, 3.3, 0.06]} args={[0.15, 0.3, 12]} color={BLUSH} rot={[0, 0.78, -0.25]} />
      </group>
    );
  if (type === "headphones")
    return (
      <group>
        <mesh position={[0, 2.5, 0]}>
          <torusGeometry args={[0.78, 0.07, 12, 40, Math.PI]} />
          <Mat color="#2d3436" />
        </mesh>
        <mesh position={[-0.76, 2.5, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.24, 0.24, 0.2, 28]} />
          <Mat color="#6c5ce7" />
        </mesh>
        <mesh position={[0.76, 2.5, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.24, 0.24, 0.2, 28]} />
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
    <group ref={ref} position={[side * 0.66, 1.84, 0]}>
      <Box pos={[0, -0.2, 0]} size={[0.34, 0.5, 0.34]} color={cfg.shirt} />
      <Box pos={[0, -0.52, 0]} size={[0.27, 0.42, 0.27]} color={cfg.skin} />
    </group>
  );

  return (
    <group rotation={[0, angled ? CARD_ANGLE : 0, 0]}>
      {/* bóng dưới chân */}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.3, 0.8, 1]}>
        <circleGeometry args={[1.0, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.25} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.9, 1.2, 1]}>
        <circleGeometry args={[1.0, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.09} depthWrite={false} />
      </mesh>

      {/* chân + giày (giày tròn như cục bông) */}
      <Box pos={[-0.24, 0.66, 0]} size={[0.4, 0.78, 0.42]} color={cfg.pants} />
      <Box pos={[0.24, 0.66, 0]} size={[0.4, 0.78, 0.42]} color={cfg.pants} />
      <Ball pos={[-0.24, 0.2, 0.1]} r={0.27} color={cfg.shoes} scale={[1, 0.72, 1.45]} />
      <Ball pos={[0.24, 0.2, 0.1]} r={0.27} color={cfg.shoes} scale={[1, 0.72, 1.45]} />

      {/* thân mềm */}
      <Box pos={[0, 1.47, 0]} size={[1.0, 0.92, 0.72]} color={cfg.shirt} />

      {/* tay */}
      {arm(-1, armL)}
      {arm(1, armR)}

      {/* đầu: nghiêng nhẹ 1 bên cho dễ thương (đứng yên, không lắc) */}
      <group position={[0, 1.95, 0]} rotation={[0, 0, 0.05]}>
        <group position={[0, -1.95, 0]}>
          <Ball pos={[0, HEAD_Y, 0]} r={1} color={cfg.skin} scale={HR} />
          <Face type={cfg.face} eyesRef={eyes} />
          <Hair style={cfg.hairStyle} color={cfg.hair} />
          <Hat type={cfg.hat} />
        </group>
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
        {/* ánh sáng mềm, ít tương phản → nhìn như đồ chơi bông */}
        <ambientLight intensity={0.95} />
        <hemisphereLight args={["#ffffff", "#c9b8d8", 0.6]} />
        <directionalLight position={[3, 6, 6]} intensity={1.0} />
        <directionalLight position={[-4, 3, -4]} intensity={0.5} color="#b9d4ff" />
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

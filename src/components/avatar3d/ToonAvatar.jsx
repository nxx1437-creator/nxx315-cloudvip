// src/components/avatar3d/ToonAvatar.jsx — NHÂN VẬT CHIBI TOON tự dựng bằng code (three + @react-three/fiber), không cần file model.
// Kiểu: đầu to, mắt to, màu phẳng chia 3 bậc sáng + viền đen mảnh (inverted hull) cho ra nét vẽ tay.
// Cấu hình (lưu ở profiles.avatar_config): skin/hair/shirt/pants/shoes (màu #rrggbb), face, hairStyle, hat, outfit, bottom.
// Nhẹ: hình học dùng chung (cache), 1 canvas, frameloop="demand" khi chỉ để xem (không xoay).
import React, { useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

export const HAIR_STYLES = ["short", "long", "twin", "spiky"];
export const HATS = ["none", "neckphones", "headphones", "bow", "cat", "cap", "crown"];
export const FACES = ["smile", "happy", "cool", "wink"];
export const OUTFITS = ["tee", "blouse"];
export const BOTTOMS = ["shorts", "skirt"];

// Hai mẫu có sẵn, theo 2 ảnh nhân vật
export const BOY = {
  skin: "#ffe3d3", hair: "#2b2227", shirt: "#ffffff", pants: "#3a3236", shoes: "#ffffff",
  face: "happy", hairStyle: "short", hat: "neckphones", outfit: "tee", bottom: "shorts",
};
export const GIRL = {
  skin: "#ffe3d3", hair: "#2b2227", shirt: "#ffffff", pants: "#3a3236", shoes: "#ffffff",
  face: "happy", hairStyle: "long", hat: "bow", outfit: "blouse", bottom: "skirt",
};

const HEX = /^#[0-9a-f]{6}$/i;
const pick = (v, list, d) => (list.includes(v) ? v : d);

// làm sạch cấu hình (thiếu / sai thì dùng mặc định bạn nam)
export function normalizeConfig(c) {
  const src = c && typeof c === "object" ? c : {};
  const col = (k) => (typeof src[k] === "string" && HEX.test(src[k]) ? src[k].toLowerCase() : BOY[k]);
  return {
    skin: col("skin"),
    hair: col("hair"),
    shirt: col("shirt"),
    pants: col("pants"),
    shoes: col("shoes"),
    face: pick(src.face, FACES, BOY.face),
    hairStyle: pick(src.hairStyle, HAIR_STYLES, BOY.hairStyle),
    hat: pick(src.hat, HATS, BOY.hat),
    outfit: pick(src.outfit, OUTFITS, BOY.outfit),
    bottom: pick(src.bottom, BOTTOMS, BOY.bottom),
  };
}

/* ---------- tài nguyên dùng chung ---------- */
let _grad = null;
function grad() {
  if (!_grad) {
    // 3 bậc sáng: tối / vừa / sáng
    const t = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat);
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    _grad = t;
  }
  return _grad;
}

let _outline = null;
function outlineMat() {
  if (!_outline) {
    const m = new THREE.MeshBasicMaterial({ color: "#1c1f24", side: THREE.BackSide });
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         transformed += normalize(normal) * 0.016;`
      );
    };
    m.customProgramCacheKey = () => "toon-outline-v1";
    _outline = m;
  }
  return _outline;
}

const GEO = new Map();
function geo(kind, ...a) {
  const k = kind + ":" + a.join(",");
  let g = GEO.get(k);
  if (!g) {
    g = new THREE[kind](...a);
    GEO.set(k, g);
  }
  return g;
}

let _star = null;
function starGeo() {
  if (!_star) {
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.05 : 0.022;
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) sh.moveTo(x, y);
      else sh.lineTo(x, y);
    }
    sh.closePath();
    _star = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false });
  }
  return _star;
}

/* ---------- 1 bộ phận: toon + viền ---------- */
function P({ g, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], ol = true, flat = false, op = 1 }) {
  return (
    <group position={p} rotation={r} scale={s}>
      <mesh geometry={g}>
        {flat ? (
          <meshBasicMaterial color={c} transparent={op < 1} opacity={op} />
        ) : (
          <meshToonMaterial color={c} gradientMap={grad()} />
        )}
      </mesh>
      {ol && !flat && <mesh geometry={g} material={outlineMat()} />}
    </group>
  );
}

const SIDES = [-1, 1];
const HY = 1.2; // tâm đầu
// độ nhô ra phía trước của mặt đầu tại (x, y)
const surf = (x, y) => {
  const t = 1 - (x / 0.5) ** 2 - ((y - HY) / 0.46) ** 2;
  return t > 0 ? 0.475 * Math.sqrt(t) : 0;
};

function Character({ cfg }) {
  const { skin, hair, shirt, pants, shoes, face, hairStyle, hat, outfit, bottom } = cfg;
  const U = geo("SphereGeometry", 1, 20, 14); // cầu đơn vị, co giãn thành ellipsoid
  const tee = outfit === "tee";
  const skirt = bottom === "skirt";

  // tóc mái (hàng ellipsoid dọc trán)
  const bangs = [];
  const bx = hairStyle === "short" ? [-0.34, -0.21, -0.08, 0.06, 0.19, 0.32] : [-0.32, -0.16, 0, 0.16, 0.32];
  bx.forEach((x, i) => {
    const y = 1.335 - Math.abs(x) * 0.12 - (hairStyle === "short" ? (i % 2) * 0.025 : 0);
    bangs.push(
      <P
        key={"b" + i}
        g={U}
        c={hair}
        p={[x, y, surf(x, y) + 0.01]}
        r={[0.35, 0, -x * 1.1]}
        s={[0.115, 0.085, 0.055]}
      />
    );
  });

  return (
    <group>
      {/* ===== giày + tất + chân ===== */}
      {SIDES.map((sx) => (
        <group key={"leg" + sx}>
          <P g={geo("CapsuleGeometry", 0.075, 0.1, 6, 12)} c={shoes} p={[sx * 0.11, 0.075, 0.05]} r={[Math.PI / 2, 0, 0]} s={[1.15, 1, 1]} />
          <P g={geo("CylinderGeometry", 0.062, 0.062, 0.14, 14)} c="#ffffff" p={[sx * 0.11, 0.2, 0]} />
          <P g={geo("CylinderGeometry", 0.055, 0.055, 0.18, 14)} c={skin} p={[sx * 0.11, 0.33, 0]} />
        </group>
      ))}

      {/* ===== quần short / váy ===== */}
      {skirt ? (
        <P g={geo("CylinderGeometry", 0.2, 0.31, 0.24, 28)} c={pants} p={[0, 0.38, 0]} />
      ) : (
        SIDES.map((sx) => (
          <P key={"sh" + sx} g={geo("CylinderGeometry", 0.098, 0.105, 0.2, 16)} c={pants} p={[sx * 0.115, 0.34, 0]} />
        ))
      )}

      {/* ===== thân + áo ===== */}
      <P g={geo("CapsuleGeometry", 0.2, 0.18, 6, 18)} c={shirt} p={[0, 0.58, 0]} s={tee ? [1.18, 1, 1.05] : [1, 1, 1]} />
      {tee && <P g={geo("CylinderGeometry", 0.23, 0.26, 0.12, 26)} c={shirt} p={[0, 0.4, 0]} s={[1.12, 1, 1.02]} />}
      {tee && <P g={starGeo()} c="#a5b4fc" p={[0.11, 0.58, 0.2]} r={[0, 0.25, 0]} ol={false} />}
      {!tee && (
        <group>
          {SIDES.map((sx) => (
            <P key={"col" + sx} g={U} c={shirt} p={[sx * 0.075, 0.745, 0.17]} r={[0, 0, sx * 0.5]} s={[0.1, 0.045, 0.07]} />
          ))}
          {[0.66, 0.58, 0.5].map((y) => (
            <P key={"bt" + y} g={geo("SphereGeometry", 0.016, 8, 6)} c="#cbd5e1" p={[0, y, 0.213]} ol={false} />
          ))}
        </group>
      )}

      {/* ===== tay ===== */}
      {SIDES.map((sx) => (
        <group key={"arm" + sx} position={[sx * 0.245, 0.78, 0]} rotation={[0, 0, sx * 0.55]}>
          <P g={geo("CapsuleGeometry", 0.058, 0.2, 6, 12)} c={skin} p={[0, -0.16, 0]} />
          <P g={geo("SphereGeometry", 0.072, 14, 10)} c={skin} p={[0, -0.34, 0]} />
          {tee ? (
            <P g={geo("CylinderGeometry", 0.088, 0.105, 0.17, 16)} c={shirt} p={[0, -0.07, 0]} />
          ) : (
            <P g={U} c={shirt} p={[0, -0.04, 0]} s={[0.11, 0.1, 0.11]} />
          )}
        </group>
      ))}

      {/* ===== đầu + tai ===== */}
      <P g={geo("SphereGeometry", 0.5, 32, 22)} c={skin} p={[0, HY, 0]} s={[1, 0.92, 0.95]} />
      {SIDES.map((sx) => (
        <P key={"ear" + sx} g={geo("SphereGeometry", 0.07, 12, 8)} c={skin} p={[sx * 0.49, 1.15, 0]} />
      ))}

      {/* ===== khuôn mặt ===== */}
      {SIDES.map((sx) => {
        if (face === "wink" && sx === -1) {
          return <P key={"e" + sx} g={geo("TorusGeometry", 0.055, 0.014, 8, 16, Math.PI)} c="#1d1618" p={[sx * 0.18, 1.105, 0.44]} flat />;
        }
        const cool = face === "cool";
        const ey = cool ? 1.115 : 1.12;
        return (
          <group key={"e" + sx}>
            <P g={U} c="#1d1618" p={[sx * 0.18, ey, 0.425]} s={[0.085, cool ? 0.05 : 0.11, 0.035]} flat />
            <P g={U} c="#ffffff" p={[sx * 0.18 + 0.03, ey + (cool ? 0.012 : 0.042), 0.455]} s={[0.03, cool ? 0.018 : 0.03, 0.015]} flat />
            {!cool && <P g={U} c="#ffffff" p={[sx * 0.18 - 0.03, ey - 0.04, 0.455]} s={[0.014, 0.014, 0.01]} flat />}
          </group>
        );
      })}
      {SIDES.map((sx) => (
        <P key={"bl" + sx} g={U} c="#ff8fa0" p={[sx * 0.3, 1.03, 0.335]} r={[0, sx * 0.9, 0]} s={[0.07, 0.045, 0.02]} flat op={0.55} />
      ))}
      {(face === "smile" || face === "wink") && (
        <P g={geo("TorusGeometry", 0.045, 0.011, 8, 16, Math.PI)} c="#7a3b3b" p={[0, 1.0, 0.425]} r={[0, 0, Math.PI]} flat />
      )}
      {face === "happy" && (
        <group>
          <P g={U} c="#c9424f" p={[0, 0.985, 0.425]} s={[0.055, 0.05, 0.02]} flat />
          <P g={U} c="#ff8fa0" p={[0, 0.965, 0.436]} s={[0.032, 0.02, 0.01]} flat />
        </group>
      )}
      {face === "cool" && <P g={geo("BoxGeometry", 1, 1, 1)} c="#7a3b3b" p={[0, 0.99, 0.425]} s={[0.08, 0.014, 0.01]} flat />}

      {/* ===== tóc ===== */}
      <P
        g={geo("SphereGeometry", 0.515, 34, 24, 0, Math.PI * 2, 0, 1.7)}
        c={hair}
        p={[0, 1.21, -0.01]}
        r={[-0.3, 0, 0]}
        s={[1, 0.93, 0.97]}
      />
      {bangs}
      {hairStyle === "short" && (
        <group>
          {[[-0.38, 1.46, -0.05], [0.38, 1.46, -0.05], [0, 1.6, -0.12], [-0.2, 1.62, 0.05], [0.2, 1.62, 0.05]].map((q, i) => (
            <P key={"tf" + i} g={U} c={hair} p={q} s={[0.13, 0.12, 0.12]} />
          ))}
          <P g={geo("ConeGeometry", 0.028, 0.18, 8)} c={hair} p={[0.03, 1.76, 0.06]} r={[0, 0, -0.45]} />
        </group>
      )}
      {hairStyle === "long" && (
        <group>
          <P g={U} c={hair} p={[0, 1.0, -0.2]} s={[0.53, 0.64, 0.36]} />
          {SIDES.map((sx) => (
            <P key={"lk" + sx} g={geo("CapsuleGeometry", 0.075, 0.4, 6, 12)} c={hair} p={[sx * 0.46, 0.95, 0.04]} r={[0, 0, -sx * 0.06]} />
          ))}
        </group>
      )}
      {hairStyle === "twin" && (
        <group>
          {SIDES.map((sx) => (
            <group key={"tw" + sx}>
              <P g={U} c={hair} p={[sx * 0.56, 0.98, -0.05]} s={[0.15, 0.27, 0.15]} />
              <P g={geo("SphereGeometry", 0.06, 10, 8)} c="#ef4444" p={[sx * 0.52, 1.22, -0.03]} ol={false} />
            </group>
          ))}
        </group>
      )}
      {hairStyle === "spiky" && (
        <group>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <P
                key={"sp" + i}
                g={geo("ConeGeometry", 0.09, 0.24, 8)}
                c={hair}
                p={[Math.sin(a) * 0.34, 1.66, Math.cos(a) * 0.3 - 0.05]}
                r={[Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5]}
              />
            );
          })}
        </group>
      )}

      {/* ===== phụ kiện ===== */}
      {hat === "neckphones" && (
        <group>
          <P g={geo("TorusGeometry", 0.25, 0.05, 10, 28)} c="#ffffff" p={[0, 0.7, 0]} r={[Math.PI / 2, 0, 0]} />
          {SIDES.map((sx) => (
            <P key={"nc" + sx} g={geo("CylinderGeometry", 0.12, 0.12, 0.08, 20)} c="#ffffff" p={[sx * 0.25, 0.66, 0.14]} r={[0, 0, Math.PI / 2]} />
          ))}
        </group>
      )}
      {hat === "headphones" && (
        <group>
          <P g={geo("TorusGeometry", 0.545, 0.035, 8, 36, Math.PI)} c="#ffffff" p={[0, HY, 0]} />
          {SIDES.map((sx) => (
            <P key={"hp" + sx} g={geo("CylinderGeometry", 0.13, 0.13, 0.1, 20)} c="#ffffff" p={[sx * 0.54, 1.17, 0]} r={[0, 0, Math.PI / 2]} />
          ))}
        </group>
      )}
      {hat === "bow" && (
        <group position={[0.16, 1.68, 0.12]} rotation={[0, 0, -0.25]}>
          {SIDES.map((sx) => (
            <P key={"bw" + sx} g={U} c="#e23d4b" p={[sx * 0.12, 0, 0]} r={[0, 0, -sx * 0.35]} s={[0.14, 0.09, 0.05]} />
          ))}
          <P g={geo("SphereGeometry", 0.05, 10, 8)} c="#c42f3d" />
        </group>
      )}
      {hat === "cat" && (
        <group>
          {SIDES.map((sx) => (
            <group key={"ct" + sx}>
              <P g={geo("ConeGeometry", 0.12, 0.26, 4)} c={hair} p={[sx * 0.3, 1.68, -0.02]} r={[0, Math.PI / 4, -sx * 0.35]} />
              <P g={geo("ConeGeometry", 0.07, 0.17, 4)} c="#ffb3c1" p={[sx * 0.3, 1.66, 0.03]} r={[0, Math.PI / 4, -sx * 0.35]} ol={false} />
            </group>
          ))}
        </group>
      )}
      {hat === "cap" && (
        <group>
          <P g={geo("SphereGeometry", 0.54, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2)} c="#ef4444" p={[0, 1.25, 0]} r={[-0.2, 0, 0]} />
          <P g={geo("CylinderGeometry", 0.42, 0.42, 0.03, 28, 1, false, -Math.PI / 2, Math.PI)} c="#dc2f3f" p={[0, 1.4, 0.2]} r={[0.12, 0, 0]} />
        </group>
      )}
      {hat === "crown" && (
        <group position={[0, 1.7, 0]} rotation={[-0.1, 0, 0]}>
          <P g={geo("CylinderGeometry", 0.27, 0.3, 0.1, 24)} c="#fbbf24" />
          {[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2;
            return <P key={"cr" + i} g={geo("ConeGeometry", 0.07, 0.17, 4)} c="#fbbf24" p={[Math.sin(a) * 0.25, 0.13, Math.cos(a) * 0.25]} />;
          })}
        </group>
      )}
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

// interactive = true: cho vuốt để xoay (dùng trong màn tạo nhân vật); mặc định đứng yên, không chặn cuộn trang
export default function ToonAvatar({ config, height = 256, interactive = false }) {
  const cfg = useMemo(() => normalizeConfig(config), [config]);
  const touch = interactive ? "none" : "pan-y";
  return (
    <div style={{ height, width: "100%", touchAction: touch }}>
      <Guard>
        <Canvas
          frameloop={interactive ? "always" : "demand"}
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 4.6], fov: 28 }}
          style={{ touchAction: touch }}
        >
          <ambientLight intensity={0.85} />
          <directionalLight position={[2, 4, 5]} intensity={1.5} />
          <directionalLight position={[-3, 2, -3]} intensity={0.4} color="#b9d4ff" />
          <group position={[0, -0.95, 0]} rotation={[0, interactive ? 0 : 0.25, 0]}>
            <Character cfg={cfg} />
          </group>
          {interactive && (
            <OrbitControls
              enablePan={false}
              enableZoom={false}
              minPolarAngle={Math.PI / 2}
              maxPolarAngle={Math.PI / 2}
              rotateSpeed={0.9}
            />
          )}
        </Canvas>
      </Guard>
    </div>
  );
}

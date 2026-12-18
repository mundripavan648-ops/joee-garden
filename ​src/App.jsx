import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const DURATION = 20;

const POV_QUOTE = {
  eyebrow: "A LITTLE GARDEN MADE WITH LOVE",
  heading: "For the girl who makes my world bloom...",
  body: "“If I could turn every little thought of you into a flower, I'd give you a garden that would never end. Because you deserve a thousand beautiful reasons to smile, every single day.”",
  signoff: "— Always, for Joshna ♡   My lil Tenshii ♡",
  footer: "You are my favourite reason to smile 🌷",
};

const CODE_STEPS = [
  { at: 0.0, code: "// spiral down from the sky into her garden\nconst k = 1 + ease(t / 4.6);\nconst angle = 1.35 * k + k;\ncamera.lookAt(0, 19 * k, 0);" },
  { at: 0.16, code: "// 200,000 blades of grass, grown in tufts\nfor (const tuft of tufts(200000)) {\n  blade.height = tuft.h * rand(0.55, 1.15);\n}" },
  { at: 0.32, code: "// 950 real flowers, each with a glowing night twin\nvec4 day = texture2D(atlas, uvDay);\nvec4 night = texture2D(atlas, uvNight);" },
  { at: 0.52, code: "// sunset -> night: stars and a rising moon\nvec3 sky = mix(goldenSky, sunsetSky, uDusk);\nfloat star = step(0.9952, hash(floor(dir * 320.0)));" },
  { at: 0.72, code: "// fireflies fly in and write it in the air\nconst pts = sampleText('for you', '220px Great Vibes');" },
  { at: 0.9, code: "garden.neverWilts = true;\n// for Joshna ♡" },
];

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeTextTexture(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = "italic bold 124px 'Georgia', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(255, 240, 200, 0.95)";
  ctx.shadowBlur = 32;
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function GardenScene({ playing, elapsedRef, onProgress }) {
  const { camera, scene } = useThree();
  const flowerMeshRef = useRef();
  const stemMeshRef = useRef();
  const grassMeshRef = useRef();
  const firefliesRef = useRef();
  const moonRef = useRef();
  const starsRef = useRef();
  const dirLightRef = useRef();
  const ambientRef = useRef();
  const textMeshRef = useRef();

  const FLOWER_COUNT = 950;
  const GRASS_COUNT = 22000;
  const FIREFLY_COUNT = 460;

  const palette = useMemo(
    () => [
      new THREE.Color("#ff4d79"),
      new THREE.Color("#ff9ebb"),
      new THREE.Color("#ff6b4a"),
      new THREE.Color("#ffd166"),
      new THREE.Color("#ff9f1c"),
      new THREE.Color("#f7aef8"),
      new THREE.Color("#b388eb"),
      new THREE.Color("#fff8e7"),
    ],
    []
  );

  const nightPalette = useMemo(
    () => [
      new THREE.Color("#ff75a0"),
      new THREE.Color("#72efdd"),
      new THREE.Color("#ffd166"),
      new THREE.Color("#c77dff"),
      new THREE.Color("#4ea8de"),
      new THREE.Color("#ff9ebb"),
      new THREE.Color("#90f1ef"),
      new THREE.Color("#fff3b0"),
    ],
    []
  );

  const flowerData = useMemo(() => {
    const rand = seededRandom(42);
    return Array.from({ length: FLOWER_COUNT }, (_, i) => {
      const r = Math.sqrt(rand()) * 24;
      const theta = rand() * Math.PI * 2;
      return {
        x: Math.cos(theta) * r,
        z: Math.sin(theta) * r,
        scale: 0.65 + rand() * 0.85,
        typeIdx: i % palette.length,
        phase: rand() * Math.PI * 2,
      };
    });
  }, [palette.length]);

  const grassData = useMemo(() => {
    const rand = seededRandom(99);
    return Array.from({ length: GRASS_COUNT }, () => {
      const r = Math.sqrt(rand()) * 28;
      const theta = rand() * Math.PI * 2;
      return {
        x: Math.cos(theta) * r,
        z: Math.sin(theta) * r,
        h: 0.45 + rand() * 0.75,
        rotY: rand() * Math.PI * 2,
        phase: rand() * Math.PI * 2,
      };
    });
  }, []);

  const fireflyData = useMemo(() => {
    const rand = seededRandom(777);
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff";
    ctx.font = "italic bold 36px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("for you", 128, 34);

    const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const pts = [];
    for (let y = 0; y < canvas.height; y += 2) {
      for (let x = 0; x < canvas.width; x += 2) {
        if (img[(y * canvas.width + x) * 4] > 128) {
          pts.push({
            x: (x / canvas.width - 0.5) * 14,
            y: (0.5 - y / canvas.height) * 3.5 + 5.2,
          });
        }
      }
    }

    return Array.from({ length: FIREFLY_COUNT }, (_, i) => {
      const p = pts.length ? pts[i % pts.length] : { x: 0, y: 5 };
      const isHeart = i > FIREFLY_COUNT - 80;
      let tx = p.x + (rand() - 0.5) * 0.25;
      let ty = p.y + (rand() - 0.5) * 0.25;
      let tz = (rand() - 0.5) * 0.6;

      if (isHeart) {
        const side = i % 2 === 0 ? -6.8 : 6.8;
        const t = (i / 80) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy =
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t);
        tx = side + hx * 0.055;
        ty = 5.3 + hy * 0.055;
        tz = (rand() - 0.5) * 0.3;
      }

      return {
        start: new THREE.Vector3(
          (rand() - 0.5) * 36,
          1 + rand() * 9,
          (rand() - 0.5) * 36
        ),
        target: new THREE.Vector3(tx, ty, tz),
        phase: rand() * Math.PI * 2,
      };
    });
  }, []);

  const textTexture = useMemo(() => makeTextTexture("for you"), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const goldenColor = useMemo(() => new THREE.Color("#e8a87c"), []);
  const sunsetColor = useMemo(() => new THREE.Color("#c36a7a"), []);
  const nightColor = useMemo(() => new THREE.Color("#0b132b"), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    if (flowerMeshRef.current) {
      flowerData.forEach((f, i) => flowerMeshRef.current.setColorAt(i, palette[f.typeIdx]));
      if (flowerMeshRef.current.instanceColor) {
        flowerMeshRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, [flowerData, palette]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (playing) {
      elapsedRef.current = (elapsedRef.current + delta) % DURATION;
    }
    const t = elapsedRef.current;
    const p = t / DURATION;
    onProgress(p);

    const angle = p * Math.PI * 3.0;
    const radius = THREE.MathUtils.lerp(24, 7.8, Math.min(1, p * 1.2));
    const camY = THREE.MathUtils.lerp(16, 3.0, Math.min(1, p * 1.2));
    camera.position.set(Math.cos(angle) * radius, camY, Math.sin(angle) * radius);
    camera.lookAt(0, 2.2, 0);

    if (p < 0.45) {
      tempColor.lerpColors(goldenColor, sunsetColor, p / 0.45);
    } else {
      tempColor.lerpColors(sunsetColor, nightColor, (p - 0.45) / 0.55);
    }
    scene.background = tempColor;
    scene.fog = new THREE.FogExp2(tempColor.getHex(), 0.022);

    const nightFactor = THREE.MathUtils.smoothstep(p, 0.45, 0.85);
    if (ambientRef.current) ambientRef.current.intensity = THREE.MathUtils.lerp(1.15, 0.3, nightFactor);
    if (dirLightRef.current) {
      dirLightRef.current.intensity = THREE.MathUtils.lerp(2.2, 0.4, nightFactor);
      dirLightRef.current.color.set(nightFactor > 0.5 ? "#90b4ff" : "#ffd6a5");
    }
    if (moonRef.current) {
      moonRef.current.position.set(-16, THREE.MathUtils.lerp(-4, 15, nightFactor), -26);
    }
    if (starsRef.current) {
      starsRef.current.material.opacity = nightFactor;
    }

    if (flowerMeshRef.current && stemMeshRef.current) {
      flowerData.forEach((f, i) => {
        const sway = Math.sin(t * 1.6 + f.phase) * 0.08;
        dummy.position.set(f.x + sway, 0.65 * f.scale, f.z);
        dummy.rotation.set(sway, f.phase, 0);
        dummy.scale.setScalar(f.scale);
        dummy.updateMatrix();
        flowerMeshRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(f.x, 0.32 * f.scale, f.z);
        dummy.scale.set(f.scale, f.scale, f.scale);
        dummy.updateMatrix();
        stemMeshRef.current.setMatrixAt(i, dummy.matrix);

        tempColor.lerpColors(palette[f.typeIdx], nightPalette[f.typeIdx], nightFactor);
        flowerMeshRef.current.setColorAt(i, tempColor);
      });
      flowerMeshRef.current.instanceMatrix.needsUpdate = true;
      stemMeshRef.current.instanceMatrix.needsUpdate = true;
      if (flowerMeshRef.current.instanceColor) {
        flowerMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (grassMeshRef.current) {
      const grow = THREE.MathUtils.smoothstep(p, 0.02, 0.25);
      grassData.forEach((g, i) => {
        const wind = Math.sin(t * 2.4 + g.phase) * 0.14;
        dummy.position.set(g.x, (g.h * grow) / 2, g.z);
        dummy.rotation.set(wind, g.rotY, 0);
        dummy.scale.set(1, Math.max(0.001, g.h * grow), 1);
        dummy.updateMatrix();
        grassMeshRef.current.setMatrixAt(i, dummy.matrix);
      });
      grassMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (firefliesRef.current) {
      const posAttr = firefliesRef.current.geometry.attributes.position;
      const formFactor = THREE.MathUtils.smoothstep(p, 0.65, 0.88);
      for (let i = 0; i < FIREFLY_COUNT; i++) {
        const fd = fireflyData[i];
        const floatX = Math.cos(t * 1.4 + fd.phase) * 0.35;
        const floatY = Math.sin(t * 1.9 + fd.phase) * 0.35;
        posAttr.setXYZ(
          i,
          THREE.MathUtils.lerp(fd.start.x + floatX, fd.target.x, formFactor),
          THREE.MathUtils.lerp(fd.start.y + floatY, fd.target.y, formFactor),
          THREE.MathUtils.lerp(fd.start.z, fd.target.z, formFactor)
        );
      }
      posAttr.needsUpdate = true;
    }

    if (textMeshRef.current) {
      textMeshRef.current.material.opacity = THREE.MathUtils.smoothstep(p, 0.72, 0.92) * 0.95;
      textMeshRef.current.lookAt(camera.position);
    }
  });

  const starPositions = useMemo(() => {
    const rand = seededRandom(123);
    const arr = new Float32Array(1200 * 3);
    for (let i = 0; i < arr.length; i += 3) {
      arr[i] = (rand() - 0.5) * 90;
      arr[i + 1] = 8 + rand() * 35;
      arr[i + 2] = (rand() - 0.5) * 90;
    }
    return arr;
  }, []);

  const fireflyPositions = useMemo(() => {
    const arr = new Float32Array(FIREFLY_COUNT * 3);
    fireflyData.forEach((f, i) => {
      arr[i * 3] = f.start.x;
      arr[i * 3 + 1] = f.start.y;
      arr[i * 3 + 2] = f.start.z;
    });
    return arr;
  }, [fireflyData]);

  return (
    <>
      <ambientLight ref={ambientRef} intensity={1.15} />
      <directionalLight ref={dirLightRef} position={[12, 18, 10]} intensity={2.2} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[34, 64]} />
        <meshStandardMaterial color="#234d2c" roughness={0.95} />
      </mesh>

      <mesh ref={moonRef} position={[-16, -4, -26]}>
        <sphereGeometry args={[2.5, 32, 32]} />
        <meshBasicMaterial color="#fff8d6" />
      </mesh>

      <points ref={starsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={starPositions.length / 3}
            array={starPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial color="#ffffff" size={0.28} transparent opacity={0} />
      </points>

      <instancedMesh ref={stemMeshRef} args={[null, null, FLOWER_COUNT]}>
        <cylinderGeometry args={[0.03, 0.04, 0.7, 5]} />
        <meshStandardMaterial color="#2d6a4f" />
      </instancedMesh>

      <instancedMesh ref={flowerMeshRef} args={[null, null, FLOWER_COUNT]}>
        <dodecahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial roughness={0.45} emissive="#ffb3c6" emissiveIntensity={0.25} />
      </instancedMesh>

      <instancedMesh ref={grassMeshRef} args={[null, null, GRASS_COUNT]}>
        <coneGeometry args={[0.045, 1, 3]} />
        <meshStandardMaterial color="#38b000" roughness={0.85} />
      </instancedMesh>

      <points ref={firefliesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={FIREFLY_COUNT}
            array={fireflyPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial color="#fff4b8" size={0.24} transparent opacity={0.95} />
      </points>

      <mesh ref={textMeshRef} position={[0, 5.2, 0]}>
        <planeGeometry args={[12, 3]} />
        <meshBasicMaterial map={textTexture} transparent opacity={0} depthWrite={false} />
      </mesh>
    </>
  );
}

export default function App() {
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const elapsedRef = useRef(0);

  const search = window.location.search.toLowerCase();
  const isReelOnly = search.includes("reel") && !search.includes("code");
  const showCode = !isReelOnly;

  const activeStep = useMemo(() => {
    let current = CODE_STEPS[0];
    for (const s of CODE_STEPS) {
      if (progress >= s.at) current = s;
    }
    return current.code;
  }, [progress]);

  const quoteOpacity = progress < 0.42 ? 1 - Math.max(0, (progress - 0.3) / 0.12) : 0;

  return (
    <div style={{ width: "100vw", height: "100vh", background: "#070b1f", color: "#fff", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{ flex: showCode ? "0 0 64%" : "1 1 100%", position: "relative" }}>
        <Canvas camera={{ fov: 50, near: 0.1, far: 200 }} dpr={[1, 2]}>
          <GardenScene playing={playing} elapsedRef={elapsedRef} onProgress={setProgress} />
        </Canvas>

        {quoteOpacity > 0.01 && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              opacity: quoteOpacity,
              pointerEvents: "none",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              padding: "22px 24px",
              background: "linear-gradient(180deg, rgba(16,42,34,0.45) 0%, rgba(16,42,34,0.22) 60%, rgba(16,42,34,0.55) 100%)",
              textShadow: "0 2px 14px rgba(0,0,0,0.65)",
            }}
          >
            <div style={{ fontSize: 10, letterSpacing: 2.5, opacity: 0.9, marginBottom: 8 }}>
              {POV_QUOTE.eyebrow}
            </div>
            <div style={{ fontSize: 22, fontFamily: "Georgia, serif", fontWeight: 600, maxWidth: 340, lineHeight: 1.25 }}>
              {POV_QUOTE.heading}
            </div>
            <p style={{ fontSize: 13, fontStyle: "italic", maxWidth: 330, lineHeight: 1.45, margin: "10px 0 8px", opacity: 0.95 }}>
              {POV_QUOTE.body}
            </p>
            <div style={{ fontSize: 12, fontFamily: "Georgia, serif", opacity: 0.92 }}>
              {POV_QUOTE.signoff}
            </div>
            <div style={{ fontSize: 12, marginTop: 6, opacity: 0.95 }}>
              {POV_QUOTE.footer}
            </div>
          </div>
        )}

        <button
          onClick={() => setPlaying((v) => !v)}
          style={{
            position: "absolute",
            bottom: 12,
            right: 12,
            padding: "6px 12px",
            borderRadius: 999,
            border: "1px solid rgba(255,255,255,0.25)",
            background: "rgba(10,14,30,0.7)",
            color: "#fff",
            fontSize: 12,
            cursor: "pointer",
          }}
        >
          {playing ? "Pause" : "Play"}
        </button>
      </div>

      {showCode && (
        <div
          style={{
            flex: "1 1 36%",
            background: "#0d1117",
            borderTop: "1px solid #22272e",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "6px 12px",
              fontSize: 11,
              color: "#8b949e",
              background: "#161b22",
            }}
          >
            <span>her-garden — Three.js</span>
            <span>Live · JavaScript</span>
          </div>
          <pre
            style={{
              margin: 0,
              padding: "12px 14px",
              color: "#e6edf3",
              fontSize: 12,
              lineHeight: 1.5,
              overflow: "auto",
              flex: 1,
            }}
          >
            {activeStep}
          </pre>
        </div>
      )}
    </div>
  );
}


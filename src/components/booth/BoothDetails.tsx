"use client";

import { useEffect, useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { BoothDef } from "@/lib/strip";
import { Glow, Mat } from "../three/look";

type Point = [number, number, number];
const sides = [-1, 1];
const ink = "#403354";
const cream = "#FFF6DE";

function Bead({ at, size, color }: { at: Point; size: Point; color: string }) {
  return (
    <mesh position={at} scale={size}>
      <sphereGeometry args={[1, 24, 16]} />
      <Mat color={color} finish="glaze" />
    </mesh>
  );
}

function Disc({ at, radius, depth, color }: { at: Point; radius: number; depth: number; color: string }) {
  return (
    <mesh position={at} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[radius, radius, depth, 48]} />
      <Mat color={color} finish="gloss" />
    </mesh>
  );
}

function Lens({ x, y, z, scale = 1 }: { x: number; y: number; z: number; scale?: number }) {
  return (
    <group position={[x, y, z]} scale={scale}>
      <Disc at={[0, 0, 0]} radius={0.57} depth={0.14} color={cream} />
      <Disc at={[0, 0, 0.09]} radius={0.5} depth={0.15} color={ink} />
      <Disc at={[0, 0, 0.165]} radius={0.395} depth={0.035} color="#84DFD6" />
      <Bead at={[0, 0, 0.18]} size={[0.34, 0.34, 0.1]} color="#303560" />
      <Bead at={[-0.12, 0.13, 0.27]} size={[0.065, 0.065, 0.02]} color="#FAFFFF" />
    </group>
  );
}

export function InstantCamera({ b }: { b: BoothDef }) {
  return (
    <>
      <RoundedBox args={[2.18, 2.2, 1.2]} radius={0.19} position={[-0.12, -0.15, 0]}>
        <Mat color={b.body} finish="gloss" />
      </RoundedBox>
      <RoundedBox args={[2.2, 0.76, 1.22]} radius={0.12} position={[-0.12, -0.04, 0]}>
        <Mat color={b.trim} />
      </RoundedBox>
      <Lens x={-0.44} y={-0.04} z={0.65} scale={1.12} />
      <mesh position={[-0.74, 0.99, 0.04]}>
        <cylinderGeometry args={[0.19, 0.21, 0.13, 32]} />
        <Mat color={b.sign} finish="gloss" />
      </mesh>
      <RoundedBox position={[-0.86, 0.7, 0.6]} args={[0.46, 0.17, 0.08]} radius={0.035}>
        <Mat color={cream} finish="glaze" />
      </RoundedBox>
      {[-0.86, -0.76, -0.66].map(x => (
        <RoundedBox key={x} args={[0.04, 0.17, 0.04]} radius={0.015} position={[x, -0.91, 0.6]}>
          <Mat color={b.accent} />
        </RoundedBox>
      ))}
      {["#FF686C", "#FFCD65", "#7FD6C2"].map((color, i) => (
        <RoundedBox key={color} args={[0.11, 0.47, 0.035]} radius={0.012} position={[-0.13 + i * 0.11, -1, 0.59]}>
          <Mat color={color} />
        </RoundedBox>
      ))}
    </>
  );
}

// A single petal outline per blossom keeps the arch light on small screens.
const flower = new THREE.Shape();
flower.moveTo(0.48, 0);
for (let i = 0; i < 6; i++) {
  const a = i * Math.PI / 3, end = a + Math.PI / 3;
  flower.bezierCurveTo(Math.cos(a), Math.sin(a), Math.cos(end), Math.sin(end), 0.48 * Math.cos(end), 0.48 * Math.sin(end));
}
const petals = { depth: 0.17, curveSegments: 5, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 };

function GardenArch({ b }: { b: BoothDef }) {
  return (
    <>
      <Disc at={[0, 1.1, -0.01]} radius={0.85} depth={1.1} color={b.body} />
      <Disc at={[0, 1.1, 0.54]} radius={0.76} depth={0.1} color={b.trim} />
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i + 0.5) * Math.PI / 9;
        return (
          <group key={i} position={[0.78 * Math.cos(a), 1.1 + 0.78 * Math.sin(a), 0.625]} rotation-z={a} scale={i % 2 ? 0.14 : 0.18}>
            <mesh>
              <extrudeGeometry args={[flower, petals]} />
              <Mat color={i % 2 ? cream : b.curtain} />
            </mesh>
            <Bead at={[0, 0, 0.3]} size={[0.32, 0.32, 0.25]} color="#FFC043" />
          </group>
        );
      })}
      <Lens x={0} y={1.37} z={0.62} scale={0.38} />
    </>
  );
}

function Cat({ b }: { b: BoothDef }) {
  return (
    <>
      <RoundedBox args={[1.76, 0.63, 1.22]} position={[0, 1.32, 0]} radius={0.26}>
        <Mat color={b.body} finish="gloss" />
      </RoundedBox>
      {sides.map(side => (
        <group key={side}>
          <group position={[side * 0.56, 1.69, 0.12]} rotation-z={-side * 0.23}>
            <mesh>
              <cylinderGeometry args={[0.045, 0.32, 0.54, 4]} />
              <Mat color={b.body} />
            </mesh>
            <mesh position={[0, 0.01, 0.14]}>
              <cylinderGeometry args={[0.012, 0.17, 0.31, 4]} />
              <Mat color={b.curtain} />
            </mesh>
          </group>
          <Bead at={[side * 0.29, 1.35, 0.612]} size={[0.049, 0.067, 0.028]} color={ink} />
          <Bead at={[side * 0.44, 1.24, 0.61]} size={[0.092, 0.048, 0.018]} color="#FF8FAD" />
          <Bead at={[side * 0.079, 1.23, 0.616]} size={[0.11, 0.078, 0.04]} color={b.trim} />
          <Bead at={[side * 0.51, -1.22, 0.53]} size={[0.245, 0.15, 0.21]} color={b.trim} />
        </group>
      ))}
      <Bead at={[0, 1.28, 0.66]} size={[0.054, 0.032, 0.028]} color={b.accent} />
    </>
  );
}

function Rocket({ b }: { b: BoothDef }) {
  return (
    <>
      <mesh position={[0, 1.59, 0]} scale-z={0.76}>
        <cylinderGeometry args={[0.055, 0.91, 0.78, 40]} />
        <Mat color={b.accent} finish="gloss" />
      </mesh>
      <RoundedBox args={[1.78, 0.15, 1.4]} radius={0.069} position={[0, 1.2, 0]}>
        <Mat color={b.trim} finish="gloss" />
      </RoundedBox>
      <Bead at={[0, 1.97, 0]} size={[0.1, 0.1, 0.1]} color="#FFD557" />
      <group position={[0, 1.49, 0.46]} rotation-x={-0.69}>
        <Lens x={0} y={0} z={0} scale={0.37} />
      </group>
      {sides.map(side => (
        <group key={side} position={[side * 0.89, -0.75, 0]} rotation-z={side * 0.35}>
          <RoundedBox args={[0.34, 1.06, 0.58]} radius={0.155}>
            <Mat color={b.accent} finish="gloss" />
          </RoundedBox>
          <mesh position={[0, -0.53, 0]}>
            <cylinderGeometry args={[0.14, 0.2, 0.16, 24]} />
            <Mat color={b.sign} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function Towers({ b }: { b: BoothDef }) {
  return sides.map(side => (
    <group key={side} position={[side * 0.78, 1.25, -0.05]}>
      <mesh position-y={-1}>
        <cylinderGeometry args={[0.23, 0.23, 2.85, 24]} />
        <Mat color={b.trim} />
      </mesh>
      <mesh position-y={-2.42}>
        <cylinderGeometry args={[0.24, 0.28, 0.15, 24]} />
        <Mat color={b.curtain} />
      </mesh>
      <mesh position={[0, 0.6, 0]}>
        <coneGeometry args={[0.32, 0.59, 12]} />
        <Mat color={b.curtain} finish="gloss" />
      </mesh>
      <Bead at={[0, 0.89, 0]} size={[0.068, 0.068, 0.068]} color="#FFBB3E" />
    </group>
  ));
}

function Awning({ b }: { b: BoothDef }) {
  return Array.from({ length: 9 }, (_, i) => {
    const color = i % 2 ? b.trim : b.accent;
    return (
      <group key={i} position={[(i - 4) * 0.208, 1.29, 0.48]}>
        <mesh rotation-x={0.38}>
          <boxGeometry args={[0.208, 0.07, 0.87]} />
          <Mat color={color} />
        </mesh>
        <Disc at={[0, -0.16, 0.4]} radius={0.105} depth={0.075} color={color} />
      </group>
    );
  });
}

function Bunny({ b }: { b: BoothDef }) {
  return (
    <>
      {sides.map(side => (
        <group key={side} position={[side * 0.39, 1.77, 0.01]} rotation-z={-side * 0.32}>
          <RoundedBox args={[0.29, 0.82, 0.24]} radius={0.115}>
            <Mat color={b.curtain} finish="gloss" />
          </RoundedBox>
          <RoundedBox args={[0.14, 0.59, 0.05]} position={[0, 0.02, 0.11]} radius={0.024}>
            <Mat color={b.trim} />
          </RoundedBox>
        </group>
      ))}
      <RoundedBox args={[0.49, 0.075, 0.24]} radius={0.03} position={[0.52, 0.11, 0.73]}>
        <Mat color={b.body} />
      </RoundedBox>
      <mesh position={[0.35, 0.21, 0.8]}>
        <cylinderGeometry args={[0.02, 0.025, 0.13, 12]} />
        <Mat color={ink} />
      </mesh>
      <Bead at={[0.35, 0.3, 0.8]} size={[0.061, 0.061, 0.061]} color={b.accent} />
    </>
  );
}

function signTexture(b: BoothDef) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const x = c.getContext("2d")!;
  x.scale(2, 2);
  x.fillStyle = b.sign;
  x.fillRect(0, 0, 512, 128);
  const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() || "sans-serif";
  x.font = `700 64px ${fam}`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.lineJoin = "round";
  // sticker look: soft drop shadow + white rim instead of a dark outline
  x.shadowColor = "rgba(59,47,74,0.25)";
  x.shadowBlur = 8;
  x.shadowOffsetY = 4;
  x.strokeStyle = "#FFFFFF";
  x.lineWidth = 10;
  x.strokeText("photo ♥ booth", 256, 68);
  x.shadowColor = "transparent";
  x.fillStyle = b.accent;
  x.fillText("photo ♥ booth", 256, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function Sign({ b }: { b: BoothDef }) {
  const sign = useMemo(() => signTexture(b), [b]);
  useEffect(() => () => sign.dispose(), [sign]);
  const cafe = b.id === "cafe";
  const width = b.id === "castle" ? 1.23 : 1.57;
  return (
    <group position={[0, cafe ? 1.61 : 1.51, cafe ? 0.13 : 0.4]}>
      <RoundedBox args={[width, 0.42, 0.2]} radius={0.06} smoothness={4}>
        <Mat color={b.sign} finish="gloss" />
      </RoundedBox>
      <mesh position-z={0.101}>
        <planeGeometry args={[width * 0.92, 0.34]} />
        <Mat map={sign} finish="gloss" />
      </mesh>
    </group>
  );
}

export function BoothRoof({ b }: { b: BoothDef }) {
  if (b.id === "garden") return <GardenArch b={b} />;
  if (b.id === "cat") return <Cat b={b} />;
  if (b.id === "rocket") return <Rocket b={b} />;
  const cafe = b.id === "cafe";
  return (
    <>
      {b.id === "castle" && <Towers b={b} />}
      {b.id === "arcade" && <Bunny b={b} />}
      {b.id === "cloud" && [-2, -1, 0, 1, 2].map(i => (
        <Bead key={i} at={[i * 0.34, 1.5 - 0.06 * Math.abs(i), 0.03]} size={[0.35, 0.52 - 0.08 * Math.abs(i), 0.35]} color={b.trim} />
      ))}
      {cafe ? <Awning b={b} /> : (
        <>
          <RoundedBox args={[1.7, 0.13, 0.54]} radius={0.045} smoothness={2} position={[0, 1.25, 0.33]}>
            <Mat color={b.trim} finish="gloss" />
          </RoundedBox>
          {Array.from({ length: 9 }, (_, i) => (
            <mesh key={i} position={[(i - 4) * 0.185, 1.26, 0.62]}>
              <sphereGeometry args={[0.035, 16, 12]} />
              <Glow color="#FFE9A8" />
            </mesh>
          ))}
        </>
      )}
      <Sign b={b} />
    </>
  );
}

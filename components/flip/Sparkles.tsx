"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";

const COLORS = ["#ffb3cf", "#ffd6a5", "#fdffb6", "#caffbf", "#a0e7ff", "#c8b6ff", "#ffc6ff", "#ffffff"];

function drawShape(kind: number, color: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.translate(64, 64);
  g.shadowColor = color;
  g.shadowBlur = 18;
  g.fillStyle = color;
  g.beginPath();
  if (kind === 0) {
    // heart
    g.moveTo(0, 30);
    g.bezierCurveTo(-46, 0, -34, -40, 0, -18);
    g.bezierCurveTo(34, -40, 46, 0, 0, 30);
  } else if (kind === 1) {
    // 4-point sparkle
    g.moveTo(0, -44);
    g.quadraticCurveTo(6, -6, 44, 0);
    g.quadraticCurveTo(6, 6, 0, 44);
    g.quadraticCurveTo(-6, 6, -44, 0);
    g.quadraticCurveTo(-6, -6, 0, -44);
  } else if (kind === 2) {
    // star
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 16 : 36;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
  } else {
    g.arc(0, 0, 16, 0, Math.PI * 2);
  }
  g.closePath();
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface P {
  s: THREE.Sprite;
  v: THREE.Vector3;
  spin: number;
  base: number;
  life?: number; // burst particles die
  phase: number;
}

export default function Sparkles() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
    camera.position.z = 30;

    const textures: THREE.Texture[] = [];
    const mats: THREE.SpriteMaterial[][] = [];
    for (let k = 0; k < 4; k++) {
      mats[k] = COLORS.map((col) => {
        const t = drawShape(k, col);
        textures.push(t);
        return new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.8 });
      });
    }
    const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

    const parts: P[] = [];
    const spawn = (x?: number, y?: number, burst = false) => {
      const kind = burst ? (Math.random() < 0.6 ? 0 : 1) : Math.random() < 0.45 ? 3 : Math.floor(Math.random() * 3);
      const mat = pick(mats[kind]).clone();
      const s = new THREE.Sprite(mat);
      const size = burst ? 0.9 + Math.random() * 0.9 : kind === 3 ? 0.25 + Math.random() * 0.35 : 0.5 + Math.random() * 0.9;
      s.scale.set(size, size, 1);
      s.position.set(x ?? (Math.random() - 0.5) * 70, y ?? (Math.random() - 0.5) * 44, burst ? 4 : -25 + Math.random() * 40);
      scene.add(s);
      const a = Math.random() * Math.PI * 2;
      const sp = 6 + Math.random() * 8;
      const p: P = {
        s,
        v: burst ? new THREE.Vector3(Math.cos(a) * sp, Math.sin(a) * sp + 4, 0) : new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.35 + Math.random() * 0.6, 0),
        spin: (Math.random() - 0.5) * 1.2,
        base: mat.opacity,
        life: burst ? 1.4 : undefined,
        phase: Math.random() * 10,
      };
      parts.push(p);
    };
    for (let i = 0; i < 90; i++) spawn();

    const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX / window.innerWidth - 0.5;
      mouse.y = e.clientY / window.innerHeight - 0.5;
    };
    const onDown = (e: PointerEvent) => {
      // only on empty background (not the book, toolbar, dialogs)
      const el = e.target as HTMLElement;
      if (!el.closest("[data-bg]") || el.closest(".stage,.toolbar,.search-pop,.lightbox")) return;
      const v = new THREE.Vector3((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1, 0.5).unproject(camera);
      const dir = v.sub(camera.position).normalize();
      const dist = (4 - camera.position.z) / dir.z;
      const p = camera.position.clone().add(dir.multiplyScalar(dist));
      for (let i = 0; i < 12; i++) spawn(p.x, p.y, true);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerdown", onDown);

    const resize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      mouse.sx += (mouse.x - mouse.sx) * 0.04;
      mouse.sy += (mouse.y - mouse.sy) * 0.04;
      camera.position.x = mouse.sx * 6;
      camera.position.y = -mouse.sy * 4;
      camera.lookAt(0, 0, 0);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.phase += dt;
        if (p.life !== undefined) {
          p.life -= dt;
          p.v.multiplyScalar(1 - dt * 2.5);
          p.v.y -= dt * 3;
          p.s.material.opacity = Math.max(0, p.life / 1.4);
          if (p.life <= 0) {
            scene.remove(p.s);
            p.s.material.dispose();
            parts.splice(i, 1);
            continue;
          }
        } else {
          p.s.material.opacity = p.base * (0.55 + 0.45 * Math.sin(p.phase * 1.7));
          p.s.position.x += Math.sin(p.phase * 0.6) * dt * 0.3;
          if (p.s.position.y > 26) p.s.position.y = -26;
        }
        if (!reduce) p.s.position.addScaledVector(p.v, dt);
        p.s.material.rotation += p.spin * dt;
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", resize);
      parts.forEach((p) => p.s.material.dispose());
      mats.flat().forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, []);

  return <canvas ref={ref} className="sparkles" aria-hidden />;
}

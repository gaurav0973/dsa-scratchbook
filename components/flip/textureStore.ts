import * as THREE from "three";

/**
 * Keeps WebGL textures of book pages (snapshots of the real HTML pages).
 * React's <CaptureHost> renders queued pages off-screen and hands the canvases back.
 */
export class TextureStore {
  private tex = new Map<number, THREE.Texture>();
  private waiters = new Map<number, ((t: THREE.Texture | null) => void)[]>();
  private lru: number[] = [];
  private listeners = new Set<() => void>();
  private pinned = new Set<number>();
  queue: number[] = [];
  /** bumps on clear(), so snapshots started before a clear are thrown away */
  gen = 0;
  private anisotropy = 4;

  setAnisotropy(n: number) {
    this.anisotropy = n;
  }

  constructor(private limit = 18) {}

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  private emit() {
    this.listeners.forEach((f) => f());
  }

  get(i: number) {
    const t = this.tex.get(i);
    if (t) this.touch(i);
    return t ?? null;
  }

  /** resolves when the page's texture exists (null if the store got cleared meanwhile) */
  ensure(i: number, urgent = false): Promise<THREE.Texture | null> {
    const t = this.get(i);
    if (t) return Promise.resolve(t);
    return new Promise((res) => {
      const list = this.waiters.get(i) ?? [];
      list.push(res);
      this.waiters.set(i, list);
      const at = this.queue.indexOf(i);
      if (at === -1) {
        if (urgent) this.queue.unshift(i);
        else this.queue.push(i);
        this.emit();
      } else if (urgent && at > 0) {
        this.queue.splice(at, 1);
        this.queue.unshift(i);
        this.emit();
      }
    });
  }

  prefetch(list: number[]) {
    list.forEach((i) => {
      if (!this.tex.has(i) && !this.queue.includes(i)) this.queue.push(i);
    });
    this.emit();
  }

  resolve(i: number, canvas: HTMLCanvasElement | null, gen = this.gen) {
    if (gen !== this.gen) return;
    this.queue = this.queue.filter((x) => x !== i);
    let t: THREE.Texture | null = null;
    if (canvas) {
      t = new THREE.CanvasTexture(canvas);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = this.anisotropy;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.needsUpdate = true;
      this.tex.get(i)?.dispose();
      this.tex.set(i, t);
      this.touch(i);
      this.evict();
    }
    this.waiters.get(i)?.forEach((r) => r(t));
    this.waiters.delete(i);
    this.emit();
  }

  pin(list: number[]) {
    list.forEach((i) => this.pinned.add(i));
  }
  unpinAll() {
    this.pinned.clear();
    this.evict();
  }

  clear() {
    this.gen++;
    this.tex.forEach((t) => t.dispose());
    this.tex.clear();
    this.lru = [];
    this.queue = [];
    this.waiters.forEach((list) => list.forEach((r) => r(null)));
    this.waiters.clear();
    this.emit();
  }

  private touch(i: number) {
    this.lru = this.lru.filter((x) => x !== i);
    this.lru.push(i);
  }
  private evict() {
    let k = 0;
    while (this.lru.length > this.limit && k < this.lru.length) {
      const i = this.lru[k];
      if (this.pinned.has(i)) {
        k++;
        continue;
      }
      this.lru.splice(k, 1);
      this.tex.get(i)?.dispose();
      this.tex.delete(i);
    }
  }
}

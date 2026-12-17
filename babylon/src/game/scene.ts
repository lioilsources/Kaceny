// The Flame world on Babylon: an orthographic camera in logical pt (x right, y down, so meshes sit
// at y = -pt), the backdrop as a Layer, every duck a plane with its painter frame as texture.
// The vector duck has 3 frames × 4 sizes: 12 textures painted once and shared. Five clouds drift
// behind the ducks (scenery.dart Clouds), one shared texture. A picture skin swaps the backdrop for
// its background (no clouds) and the ducks for its sprites (duck_component.dart _paintSprite).
import { Camera } from '@babylonjs/core/Cameras/camera';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import type { Engine } from '@babylonjs/core/Engines/engine';
import { Layer } from '@babylonjs/core/Layers/layer';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder';
import { Scene } from '@babylonjs/core/scene';

import { DUCK_KINDS, type DuckKind, type GameConfig } from '../rules/game-config';
import { FLAP_FRAMES, type Duck } from '../rules/round';
import { paintBackdrop } from '../ui/backdrop';
import { paintDuck } from '../ui/duck-paint';
import { css } from '../ui/palette';
import { paintCloud } from '../ui/reeds';

/** Further away = hazier and drawn behind (duck_component.dart). */
const HAZE: Record<DuckKind, number> = { tiny: 0.45, small: 0.28, medium: 0.12, big: 0 };
const PRIORITY: Record<DuckKind, number> = { tiny: 10, small: 20, medium: 30, big: 40 };
/** Texture box around the duck centre, × heightPt: wings reach 0.62, beak 0.5. */
const BOX = 1.4;
/** Cloud texture box at scale 1, the cloud centred in it. */
const CLOUD_W = 128;
const CLOUD_H = 92;

interface Cloud {
  mesh: Mesh;
  x: number;
  y: number;
  scale: number;
  speed: number;
}

interface DuckView {
  mesh: Mesh;
  mat: StandardMaterial;
  frame: number;
}

/** A picture skin, loaded: its wing-beat frames (or one picture) and its background. */
export interface SkinImages {
  frames: HTMLImageElement[];
  background: HTMLImageElement;
}

/** A single-picture skin fakes the wing beat by squashing it sideways. */
const SPRITE_FLAP = [0.78, 1.0, 0.9];

export class DuckScene {
  readonly scene: Scene;
  private readonly camera: FreeCamera;
  private readonly frames = new Map<DuckKind, DynamicTexture[]>();
  private readonly sprites = new Map<DuckKind, DynamicTexture[]>();
  private skin: SkinImages | null = null;
  private lastFit: [number, number, number] = [0, 0, 0];
  private readonly views = new Map<number, DuckView>();
  private readonly backdrop: Layer;
  private readonly backdropTex: DynamicTexture;
  private drawnFor = '';
  private readonly clouds: Cloud[] = [];
  private width = 0;

  constructor(engine: Engine, private readonly config: GameConfig) {
    this.scene = new Scene(engine);
    this.scene.clearColor = new Color4(0.494, 0.784, 0.941, 1);
    this.camera = new FreeCamera('cam', new Vector3(0, 0, -100), this.scene);
    this.camera.mode = Camera.ORTHOGRAPHIC_CAMERA;
    this.camera.setTarget(new Vector3(0, 0, 0));
    this.backdropTex = new DynamicTexture('backdrop', { width: 4, height: 4 }, this.scene, false);
    this.backdrop = new Layer('backdrop', null, this.scene, true);
    this.backdrop.texture = this.backdropTex;
    const dpr = Math.min(2, devicePixelRatio);
    for (const kind of DUCK_KINDS) {
      const h = config.ducks[kind].heightPt;
      const px = Math.ceil(h * BOX * dpr);
      this.frames.set(kind, Array.from({ length: FLAP_FRAMES }, (_, f) => {
        const tex = new DynamicTexture(`duck-${kind}-${f}`, { width: px, height: px }, this.scene, true);
        tex.hasAlpha = true;
        const g = tex.getContext() as unknown as CanvasRenderingContext2D;
        g.clearRect(0, 0, px, px);
        g.setTransform(px / (h * BOX), 0, 0, px / (h * BOX), px / 2, px / 2);
        paintDuck(g, h, f, HAZE[kind]);
        tex.update();
        return tex;
      }));
    }
  }

  /** Viewport in pt; the camera shows exactly [0, w] × [0, h]. */
  fit(w: number, h: number, playBottom: number): void {
    this.width = w;
    this.lastFit = [w, h, playBottom];
    if (this.clouds.length === 0 && w > 0) this.makeClouds(w, h);
    for (const c of this.clouds) c.mesh.isVisible = this.skin === null;
    this.camera.orthoLeft = 0;
    this.camera.orthoRight = w;
    this.camera.orthoTop = 0;
    this.camera.orthoBottom = -h;
    const key = `${w}x${h}x${this.skin?.background.src ?? 'vector'}`;
    if (key === this.drawnFor) return;
    this.drawnFor = key;
    const dpr = Math.min(2, devicePixelRatio);
    this.backdropTex.scaleTo(Math.round(w * dpr), Math.round(h * dpr));
    const g = this.backdropTex.getContext() as unknown as CanvasRenderingContext2D;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.skin) paintPicture(g, this.skin.background, w, h);
    else paintBackdrop(g, w, h, playBottom);
    this.backdropTex.update();
  }

  /** Switches between the vector look (null) and a picture skin. Clears the ducks on screen. */
  setSkin(skin: SkinImages | null): void {
    if (skin === this.skin) return;
    this.skin = skin;
    for (const v of this.views.values()) {
      v.mesh.dispose();
      v.mat.dispose();
    }
    this.views.clear();
    for (const list of this.sprites.values()) for (const t of list) t.dispose();
    this.sprites.clear();
    if (skin) {
      const dpr = Math.min(2, devicePixelRatio);
      for (const kind of DUCK_KINDS) {
        const h = this.config.ducks[kind].heightPt;
        const px = Math.ceil(h * dpr);
        // Half the vector haze: a sky-blue veil fights dark or busy skin backgrounds.
        const haze = HAZE[kind] * 0.5;
        this.sprites.set(kind, skin.frames.map((img, f) => {
          const tex = new DynamicTexture(`sprite-${kind}-${f}`, { width: px, height: px }, this.scene, true);
          tex.hasAlpha = true;
          const g = tex.getContext() as unknown as CanvasRenderingContext2D;
          g.clearRect(0, 0, px, px);
          g.imageSmoothingQuality = 'high';
          g.drawImage(img, 0, 0, px, px);
          if (haze > 0) {
            g.globalCompositeOperation = 'source-atop';
            g.fillStyle = css('skyBottom', haze);
            g.fillRect(0, 0, px, px);
            g.globalCompositeOperation = 'source-over';
          }
          tex.update();
          return tex;
        }));
      }
    }
    this.drawnFor = '';
    const [w, h, bottom] = this.lastFit;
    if (w > 0) this.fit(w, h, bottom);
  }

  /** Clouds drift sideways and wrap around; [dt] 0 while paused. */
  drift(dt: number): void {
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x - 90 * c.scale > this.width) c.x = -90 * c.scale;
      c.mesh.position.set(c.x, -c.y, 1);
    }
  }

  private makeClouds(w: number, h: number): void {
    const dpr = Math.min(2, devicePixelRatio);
    const tex = new DynamicTexture('cloud', { width: CLOUD_W * dpr, height: CLOUD_H * dpr }, this.scene, true);
    tex.hasAlpha = true;
    const g = tex.getContext() as unknown as CanvasRenderingContext2D;
    g.setTransform(dpr, 0, 0, dpr, (CLOUD_W / 2) * dpr, (CLOUD_H / 2) * dpr);
    paintCloud(g, 1);
    tex.update();
    const mat = new StandardMaterial('cloud', this.scene);
    mat.disableLighting = true;
    mat.emissiveColor = Color3.White();
    mat.diffuseTexture = tex;
    mat.useAlphaFromDiffuseTexture = true;
    mat.backFaceCulling = false;
    // Random placement is cosmetic: Math.random, so a ?seed round stays the same.
    for (let i = 0; i < 5; i++) {
      const scale = 0.6 + Math.random() * 0.8;
      const mesh = CreatePlane(`cloud-${i}`, { width: CLOUD_W * scale, height: CLOUD_H * scale }, this.scene);
      mesh.material = mat;
      mesh.alphaIndex = 1;
      const c = { mesh, x: Math.random() * w, y: h * (0.05 + Math.random() * 0.5), scale, speed: 6 + Math.random() * 10 };
      this.clouds.push(c);
    }
    this.drift(0);
  }

  sync(ducks: readonly Duck[]): void {
    const alive = new Set<number>();
    for (const d of ducks) {
      alive.add(d.id);
      let v = this.views.get(d.id);
      if (!v) v = this.create(d);
      const sprites = this.sprites.get(d.kind);
      const frame = sprites ? (sprites.length > 1 ? d.beat(sprites.length) : 0) : d.frame;
      if (frame !== v.frame) {
        v.frame = frame;
        v.mat.diffuseTexture = sprites ? sprites[frame] : this.frames.get(d.kind)![frame];
      }
      if (sprites && sprites.length === 1) v.mesh.scaling.x = d.state === 'falling' ? SPRITE_FLAP[1] : SPRITE_FLAP[d.frame];
      v.mesh.position.set(d.position.x, -d.position.y, 0);
      // Flame angle is clockwise with y down; Babylon's z rotation is counter-clockwise with y up.
      v.mesh.rotation.z = -d.angle;
      v.mat.alpha = Math.max(0, Math.min(1, d.opacity));
      v.mesh.alphaIndex = d.state === 'falling' ? 45 : PRIORITY[d.kind];
    }
    for (const [id, v] of this.views) {
      if (alive.has(id)) continue;
      v.mesh.dispose();
      v.mat.dispose();
      this.views.delete(id);
    }
  }

  private create(d: Duck): DuckView {
    const size = d.spec.heightPt * (this.skin ? 1 : BOX);
    const mesh = CreatePlane(`duck-${d.id}`, { size }, this.scene);
    const mat = new StandardMaterial(`duck-${d.id}`, this.scene);
    mat.disableLighting = true;
    mat.emissiveColor = Color3.White();
    mat.diffuseTexture = this.sprites.get(d.kind)?.[0] ?? this.frames.get(d.kind)![0];
    mat.useAlphaFromDiffuseTexture = true;
    mat.backFaceCulling = false;
    mesh.material = mat;
    const v = { mesh, mat, frame: 0 };
    this.views.set(d.id, v);
    return v;
  }
}

/** PictureBackground: the skin's picture scaled to cover, anchored at the bottom (horizon above the reeds). */
function paintPicture(g: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number): void {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, (w - dw) / 2, h - dh, dw, dh);
}

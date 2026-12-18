export interface GlassOptions {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  radius?: number;
  refraction?: number;
  bezel?: number;
  curvature?: number;
  ior?: number;
  invert?: boolean;
  chroma?: number;
  blur?: number;
  specular?: number;
  specularWidth?: number;
  lightAngle?: number;
  mapScale?: number;
  fit?: boolean;
  clip?: boolean;
  sync?: boolean;
  hidden?: boolean;
  mode?: 'content' | 'backdrop';
  fallback?: string;
}

export interface GlassController {
  update(next?: Partial<GlassOptions> & { hidden?: boolean }): void;
  flush(): void;
  readonly params: Readonly<Required<GlassOptions>>;
  readonly filterId: string;
  destroy(): void;
}

export declare function createGlass(target: Element, options?: GlassOptions): GlassController;
export declare function createSpring(
  initial: number,
  onUpdate: (value: number, velocity: number) => void,
  options?: { stiffness?: number; damping?: number; mass?: number },
): { set(next: number, options?: { immediate?: boolean }): void; readonly value: number; readonly target: number; stop(): void };
export declare const engine: string;
export declare const reducedMotion: { matches: boolean };
export declare function renderLensMap(options?: GlassOptions, scale?: number): { canvas: HTMLCanvasElement; width: number; height: number; scale: number };

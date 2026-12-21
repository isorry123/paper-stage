type Bus = AudioNode;
/** Built-in music and effects, synthesized live. Refs: "tune:sunny", "fx:pop", "file:<asset id>". */
export const Sound: {
  fx: Record<string, [string, (bus: Bus, time: number) => void]>;
  tunes: Record<string, [string, object]>;
  /** [kind, display name] for the per-letter talking sound */
  BLIPS: [string, string][];
  /** Call inside a tap: iPads only start audio from a touch. */
  on(): boolean;
  /** Loops one track, replacing the last. null stops. `asset` maps an asset id to a data: URL. */
  music(ref: string | null, asset: (id: string) => string | undefined): Promise<void>;
  play(ref: string, asset: (id: string) => string | undefined): Promise<void>;
  /** voice 0 (low) to 100 (high) */
  blip(kind: string, voice?: number): void;
  volumes(v: { music?: number; fx?: number }): void;
  muted: boolean;
  readonly current: string | null | false;
};

/** Built-in SVG pictures. Refs: "place:forest", "cast:mochi:happy", "color:#aabbcc". */
export const Art: {
  /** id -> [display name, draw, gradient defs] */
  places: Record<string, [string, () => string, string]>;
  /** id -> [display name, name-tag color, draw(mood)] */
  cast: Record<string, [string, string, (mood: string) => string]>;
  /** [id, display name] */
  MOODS: [string, string][];
  /** data: URL for a ref, or '' if the ref is unknown. */
  src(ref: string): string;
};

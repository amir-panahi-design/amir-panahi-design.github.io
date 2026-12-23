/** Place d'un élément dans la maquette, en variables CSS : --x --y --w --h (PC), suffixe m = mobile. */
export const geo = (o: Record<string, unknown>) =>
  ["x", "y", "w", "h", "xm", "ym", "wm", "hm"].filter((k) => o[k] !== undefined).map((k) => `--${k}:${o[k]}`).join(";");

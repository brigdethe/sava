// Mutate existing colors only: no geometry, shader or WebGL context replacement.
export function createGarmentColorUpdater(parts) {
  const fabric = parts.filter(part => part.name !== "buttons");
  return color => {
    for (const { material, defaultColor } of fabric) material.color.set(color ?? defaultColor);
  };
}

import type { Punto3D } from './camara3d';

export const capas = [4,6,6,3].map((count, layer) =>
  Array.from({ length: count }, (_, i): Punto3D => [
    (layer - 1.5) * 158, (i - (count - 1) / 2) * 67, Math.sin(i * 2.4 + layer) * 28,
  ]),
);

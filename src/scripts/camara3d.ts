export type Punto3D = readonly [x: number, y: number, z: number];

export function camara3D(yaw: number, pitch: number, distance: number, focal: number, cx: number, cy: number) {
  const sinYaw = Math.sin(yaw);
  const cosYaw = Math.cos(yaw);
  const sinPitch = Math.sin(pitch);
  const cosPitch = Math.cos(pitch);
  return (x: number, y: number, z: number) => {
    const across = x * cosYaw - y * sinYaw;
    const forward = x * sinYaw + y * cosYaw;
    const up = z * cosPitch - forward * sinPitch;
    const depth = forward * cosPitch + z * sinPitch;
    const scale = focal / (distance - depth);
    return { x: cx + across * scale, y: cy - up * scale, scale, depth };
  };
}

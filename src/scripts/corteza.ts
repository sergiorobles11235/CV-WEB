// The silhouette and fissures determine the thickness and density of the cortex.
export function cortex(model: SVGElement) {
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = 600;
  maskCanvas.height = 480;
  const ctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('No se pudo cargar la silueta del cerebro');

  const paths = [...model.querySelectorAll('path')].map((p) => new Path2D(p.getAttribute('d')!));
  ctx.fillStyle = 'white';
  paths.slice(0, -1).forEach((path) => ctx.fill(path));
  const mask = ctx.getImageData(0, 0, 600, 480).data;
  ctx.lineJoin = ctx.lineCap = 'round';
  for (let r = 22; r > 0; r--) {
    ctx.lineWidth = r * 2;
    ctx.strokeStyle = 'rgb(' + [r * 11, r * 11, r * 11].join(',') + ')';
    paths.forEach((path) => ctx.stroke(path));
  }
  const relief = ctx.getImageData(0, 0, 600, 480).data;
  return (x: number, y: number) => {
    const i = (Math.floor(x) + Math.floor(y) * 600) * 4;
    return mask[i + 3] ? relief[i] / 255 : -1;
  };
}

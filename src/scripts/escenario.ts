import {
  BufferAttribute, BufferGeometry, PerspectiveCamera, Points, Scene, ShaderMaterial,
  Vector2, Vector3, Vector4, WebGLRenderer,
} from 'three';
import { cortex } from './corteza';
import { tramo } from './recorrido';
import { modelos } from './modelos';
import type { Punto3D } from './camara3d';

function tiltZ([x, y, z]: Punto3D, rad: number): Punto3D {
  const c = Math.cos(rad), s = Math.sin(rad);
  return [x * c - y * s, x * s + y * c, z];
}

function pitchX([x, y, z]: Punto3D, rad: number): Punto3D {
  const c = Math.cos(rad), s = Math.sin(rad);
  return [x, y * c - z * s, y * s + z * c];
}

const ROCKET_TILT = 0.36;
const DRONE_PITCH = 0.40;
const TERRAIN_PITCH = 0.56;

// Cada pieza conserva su forma al separarse. El shader y los conectores usan
// el mismo desplazamiento en coordenadas de la figura.
const brainParts: Punto3D[] = [
  [-94, 40, 44], [6, 93, -62], [100, 24, 68],
  [-38, -69, 96], [88, -66, -47], [-14, -99, -36],
];
function region(x: number, y: number) {
  const fold = 9 * Math.sin(x * .067) + 5 * Math.sin(x * .126);
  if (y < -88 + fold * .45 && x > 52) return 4;
  if (y < -92 + fold * .35 && x > -35) return 5;
  if (x > 95 + y * .22 + 8 * Math.sin(y * .07)) return 2;
  if (y < 4 + x * .19 + fold) return 3;
  return x < -58 + y * .23 + 8 * Math.sin(y * .08) ? 0 : 1;
}
const rocketStart = brainParts.length;
const rocketParts: Punto3D[] = [
  [0, 152, 0], [0, 58, 0], [0, 0, 0], [0, -49, 0],
  ...Array.from({length: 4}, (_, i): Punto3D => {
    const a = i * Math.PI / 2 + Math.PI / 4;
    return [130 * Math.cos(a), -49, 130 * Math.sin(a)];
  }),
  [0, -168, 0],
];
const droneStart = rocketStart + rocketParts.length;
const rotorCenters: [number, number][] = [
  [-148, 118],
  [148, 118],
  [-148, -118],
  [148, -118],
];

const droneParts: Punto3D[] = [
  [0, 24, 0], [0, -94, 0],
  ...rotorCenters.map(([x,z]): Punto3D => [x * .31, 0, z * .31]),
  ...rotorCenters.map(([x,z]): Punto3D => [x * .32, 92, z * .32]),
];
const offsets = [
  ...brainParts,
  ...rocketParts.map(p => tiltZ(p, ROCKET_TILT)),
  ...droneParts.map(p => pitchX(p, DRONE_PITCH)),
];
// Intervalo de encaje por pieza, expresado en progreso de lectura.
const timing = [
  [.12,.40], [.23,.54], [.33,.62], [.39,.68], [.50,.77], [.62,.87],
  [.38,.71], [.09,.38], [0,0], [.19,.49],
  [.39,.72], [.45,.76], [.51,.8], [.56,.83], [.61,.88],
  [.11,.36], [.54,.84],
  [.12,.38], [.17,.43], [.21,.47], [.26,.52],
  [.34,.59], [.39,.64], [.44,.69], [.49,.74],
];
function terrainHeight(u: number, v: number): { h: number; tag: number } {
  const padDist = Math.hypot(u + 12, v - 6);
  // Zona plana segura de aterrizaje en el claro central.
  if (padDist < 72) {
    const blend = Math.max(0, (padDist - 54) / 18);
    return { h: blend * blend * 6, tag: 0.72 };
  }
  // Bloque de obstáculos / edificaciones a la derecha.
  const b1 = u > 92 && u < 168 && v > -68 && v < 18;
  const b2 = u > 138 && u < 216 && v > 12 && v < 88;
  if (b1 || b2) {
    const roof = b1 ? 74 : 58;
    return { h: roof, tag: 0.48 };
  }
  // Relieve y vegetación elevada a la izquierda y fondo.
  const ridge =
    Math.exp(-((u + 168) ** 2 / 9500 + (v - 18) ** 2 / 8200)) * 84 +
    Math.exp(-((u + 125) ** 2 / 6200 + (v + 95) ** 2 / 5400)) * 66 +
    Math.exp(-((u - 12) ** 2 / 14000 + (v + 132) ** 2 / 4600)) * 54 +
    Math.exp(-((u + 55) ** 2 / 9000 + (v - 128) ** 2 / 4800)) * 48;
  const ripple = 9 * Math.sin(u * 0.028) * Math.cos(v * 0.032) + 5 * Math.sin((u + v) * 0.045);
  const smoothPad = Math.min(1, Math.max(0, (padDist - 72) / 34));
  return { h: Math.max(0, (ridge + Math.max(0, ripple)) * smoothPad), tag: 0.2 };
}

function particleGeometry(count: number) {
  const positions = new BufferAttribute(new Float32Array(count * 3), 3);
  return new BufferGeometry().setAttribute('position', positions);
}

function fillParticles(model: SVGElement, geometry: BufferGeometry) {
  const field = cortex(model);
  const { array: brain, count } = geometry.attributes.position;
  const rocket = new Float32Array(count * 4);
  const drone = new Float32Array(count * 4);
  const terrain = new Float32Array(count * 4);
  const stream = new Float32Array(count * 4);
  const seeds = new Float32Array(count * 4);
  const parts = new Float32Array(count * 3);

  let value = 7928;
  const random = () => ((value = (Math.imul(value, 16807) + 71) >>> 0) / 4294967296);

  for (let i = 0; i < count; i++) {
    // 0) Cerebro 3D (corteza)
    let x, y, d, attempts = 0;
    do {
      x = 44 + random() * 524;
      y = 34 + random() * 420;
      d = field(x, y);
      if (++attempts > 100) throw new Error('Silueta de la corteza no disponible');
    } while (d < 0);
    const u = x - 305, v = y - 206;
    const depth = Math.sqrt(Math.max(0, 1 - (u / 265) ** 2 - (v / 190) ** 2));
    const slope = field(x + 3, y + 4) - field(x - 3, y - 4);
    const relief = 0.12 + 0.88 * Math.exp(-d * 8) + 0.49 * Math.exp(-(((d - 0.36) * 4) ** 2));
    const rear = random() < 0.13;
    const halo = random() < 0.085;
    const haze = halo ? random() ** 2 * 140 : 0;
    const tone = halo ? 0.24 : Math.min(1, Math.max(0.055, relief + slope * 1.04)) * (rear ? 0.38 : 1);
    const bx = u + 4 * Math.sin(y * 0.086 + x * 0.044) + 1.4 * Math.sin(y * 0.25) + haze * (random() - 0.5);
    const by = 242 - y + 5 * Math.sin(x * 0.066 - y * 0.056) + 2 * Math.sin(x * 0.17 + y * 0.067) + haze * (random() - 0.5);
    const bz = (rear ? -1 : 1) * (depth * 100 + Math.sqrt(d) * 39 + random() * 8);
    brain[i * 3] = bx;
    brain[i * 3 + 1] = by;
    brain[i * 3 + 2] = bz;
    parts[i * 3] = region(u, 242 - y);

    // 1) Cohete Experimental 3D (CAD + análisis + cohetería)
    const rPick = random();
    let rPt: Punto3D;
    let rTag = 0.15;
    let piece = 0;
    if (rPick < 0.21) {
      // Ojiva aerodinámica
      const t = random();
      const ry = 112 + t * 111;
      const rad = 24 * (1 - .91 * t * t);
      const ang = random() * Math.PI * 2;
      const shell = random() < 0.85 ? 1 : Math.sqrt(random());
      rPt = [rad * shell * Math.cos(ang), ry, rad * shell * Math.sin(ang)];
      rTag = 0.35;
    } else if (rPick < 0.53) {
      // Fuselaje cilíndrico + anillos estructurales CAD
      const ring = random() < 0.26;
      const rings = [-165, -68, 5, 35, 103];
      const ry = ring ? rings[Math.floor(random() * rings.length)] + (random() - 0.5) * 3 : -168 + random() * 280;
      const ang = random() * Math.PI * 2;
      const rad = ring ? 25 : 24 + (random() - 0.5) * 1.5;
      rPt = [rad * Math.cos(ang), ry, rad * Math.sin(ang)];
      rTag = ring ? 0.22 : 0.12;
      piece = ry > 35 ? 1 : ry > -68 ? 2 : 3;
    } else if (rPick < 0.59) {
      // Anillo / retícula de medición CAD alrededor del fuselaje
      const ang = random() * Math.PI * 2;
      const orbitR = 46 + (random() - 0.5) * 2;
      const ry = random() < 0.5 ? 24 : -46;
      rPt = [orbitR * Math.cos(ang), ry, orbitR * Math.sin(ang)];
      rTag = 0.26;
      piece = 2;
    } else if (rPick < 0.82) {
      // 4 aletas aerodinámicas en barrido
      const fin = Math.floor(random() * 4);
      const baseAng = (fin * Math.PI) / 2 + Math.PI / 4;
      const s = random(); // 0 raíz -> 1 punta
      const h = random();
      const span = 24 + s * 57;
      const topY = -93 - s * 65;
      const botY = -162 - s * 20;
      const ry = botY + h * (topY - botY);
      const thick = (random() - 0.5) * 4.5;
      rPt = [
        span * Math.cos(baseAng) - thick * Math.sin(baseAng),
        ry,
        span * Math.sin(baseAng) + thick * Math.cos(baseAng),
      ];
      rTag = 0.58;
      piece = 4 + fin;
    } else {
      // Tobera y estela de propulsión (animada en shader)
      piece = 8;
      const nozzle = random() < 0.28;
      if (nozzle) {
        const t = random();
        const ry = -168 - t * 46;
        const rad = 13 + t * 5;
        const ang = random() * Math.PI * 2;
        rPt = [rad * Math.cos(ang), ry, rad * Math.sin(ang)];
        rTag = 0.52;
      } else {
        const ang = random() * Math.PI * 2;
        const spread = Math.sqrt(random()) * 14;
        rPt = [spread * Math.cos(ang), -216 - random() * 9, spread * Math.sin(ang)];
        rTag = 0.88;
      }
    }
    parts[i * 3 + 1] = rocketStart + piece;
    const rt = tiltZ(rPt, ROCKET_TILT);
    rocket[i * 4] = rt[0];
    rocket[i * 4 + 1] = rt[1];
    rocket[i * 4 + 2] = rt[2];
    rocket[i * 4 + 3] = rTag;

    // 2) Dron Cuadricóptero 3D (CAD + 4 rotores giratorios + cono de cámara)
    const dPick = random();
    let dPt: Punto3D;
    let dTag = 0.12;
    let dronePart = 0;
    if (dPick < 0.20) {
      // Carcasa central CAD
      const ang = random() * Math.PI * 2;
      const elev = (random() - 0.5) * Math.PI;
      const rad = 0.72 + 0.28 * random();
      dPt = [
        62 * rad * Math.cos(elev) * Math.cos(ang),
        22 * rad * Math.sin(elev) + 12,
        78 * rad * Math.cos(elev) * Math.sin(ang),
      ];
      dTag = 0.12;
    } else if (dPick < 0.37) {
      // 4 brazos diagonales + bases de motor
      const arm = Math.floor(random() * 4);
      const [hx, hz] = rotorCenters[arm];
      dronePart = 2 + arm;
      const t = 0.22 + random() * 0.78;
      const ang = random() * Math.PI * 2;
      const tube = t > 0.9 ? 14 : 7.5;
      dPt = [
        hx * t + tube * Math.cos(ang),
        14 + t * 14 + (t > 0.9 ? (random() - 0.5) * 18 : tube * Math.sin(ang)),
        hz * t + tube * Math.sin(ang),
      ];
      dTag = 0.20;
    } else if (dPick < 0.76) {
      // 4 rotores (aro protector + aspas animadas en shader)
      const arm = Math.floor(random() * 4);
      const [hx, hz] = rotorCenters[arm];
      dronePart = 6 + arm;
      const ring = random() < 0.48;
      if (ring) {
        const ang = random() * Math.PI * 2;
        const rad = 89 + (random() - 0.5) * 4;
        dPt = [hx + rad * Math.cos(ang), 49 + (random() - 0.5) * 3, hz + rad * Math.sin(ang)];
        dTag = 0.34;
      } else {
        // Dos aspas cruzadas que giran alrededor de (hx, hz) en el vertex shader
        const blade = random() < 0.5 ? 0 : Math.PI;
        const r = random() * 91;
        const w = (random() - 0.5) * 10 * (1 - r / 95);
        const ang = blade + (arm % 2 === 0 ? 0.4 : -0.4);
        dPt = [
          hx + r * Math.cos(ang) - w * Math.sin(ang),
          49 + (random() - 0.5) * 2,
          hz + r * Math.sin(ang) + w * Math.cos(ang),
        ];
        dTag = 0.48;
      }
    } else {
      // Cámara monocular inferior + cono de escaneo de visión
      dronePart = 1;
      const lens = random() < 0.16;
      if (lens) {
        const ang = random() * Math.PI * 2;
        const r = Math.sqrt(random()) * 15;
        dPt = [r * Math.cos(ang), -43 + (random() - 0.5) * 8, 83 + r * Math.sin(ang)];
        dTag = 0.92;
      } else {
        const t = random();
        const ang = random() * Math.PI * 2;
        const edge = random() < 0.35 ? 1 : Math.sqrt(random());
        const rad = (12 + t * 145) * edge;
        dPt = [rad * Math.cos(ang), -49 - t * 136, 76 + rad * Math.sin(ang)];
        dTag = 0.78;
      }
    }
    parts[i * 3 + 2] = droneStart + dronePart;
    const dp = pitchX(dPt, DRONE_PITCH);
    drone[i * 4] = dp[0];
    drone[i * 4 + 1] = dp[1];
    drone[i * 4 + 2] = dp[2];
    drone[i * 4 + 3] = dTag;

    // 3) Nube de Puntos 3D del Terreno (LiDAR + zona segura de aterrizaje)
    const tPick = random();
    let tPt: Punto3D;
    let tTag = 0.2;
    if (tPick < 0.13) {
      // Retícula circular luminosa de zona segura sobre el claro plano
      const ang = random() * Math.PI * 2;
      const isOuter = random() < 0.62;
      const rad = isOuter ? 64 + (random() - 0.5) * 3.5 : 38 + (random() - 0.5) * 2.5;
      tPt = [-12 + rad * Math.cos(ang), 10 + (random() - 0.5) * 2, 6 + rad * Math.sin(ang)];
      tTag = 0.94;
    } else {
      // Muestreo en retícula ligeramente perturbada para efecto nube LiDAR
      const tu = (random() - 0.5) * 510;
      const tv = (random() - 0.5) * 340;
      const { h, tag } = terrainHeight(tu, tv);
      let ty = h - 38;
      // Paredes verticales en obstáculos para volumen 3D claro
      if (tag === 0.48 && random() < 0.32) {
        ty = random() * h - 38;
      }
      tPt = [tu, ty, tv];
      tTag = tag;
    }
    const tp = pitchX(tPt, TERRAIN_PITCH);
    terrain[i * 4] = tp[0];
    terrain[i * 4 + 1] = tp[1];
    terrain[i * 4 + 2] = tp[2];
    terrain[i * 4 + 3] = tTag;

    // 5) Gran Convergencia: 6 corrientes de conocimiento entrando al Cerebro 3D
    const branch = i % 6;
    const bAng = (branch / 6) * Math.PI * 2 + (random() - 0.5) * 0.42;
    const bDist = 410 + random() * 380;
    const bY = (branch % 2 === 0 ? 1 : -1) * (70 + random() * 170) + Math.sin(bAng * 2) * 65;
    const ox = Math.cos(bAng) * bDist;
    const oz = Math.sin(bAng) * bDist * 0.85;
    const delay = (branch / 6) * 0.58 + random() * 0.18;
    stream[i * 4] = ox;
    stream[i * 4 + 1] = bY;
    stream[i * 4 + 2] = oz;
    stream[i * 4 + 3] = delay;

    seeds[i * 4] = random();
    seeds[i * 4 + 1] = random();
    seeds[i * 4 + 2] = random();
    seeds[i * 4 + 3] = tone;
  }

  geometry.setAttribute('rocket', new BufferAttribute(rocket, 4));
  geometry.setAttribute('drone', new BufferAttribute(drone, 4));
  geometry.setAttribute('terrain', new BufferAttribute(terrain, 4));
  geometry.setAttribute('stream', new BufferAttribute(stream, 4));
  geometry.setAttribute('parts', new BufferAttribute(parts, 3));
  geometry.setAttribute('seed', new BufferAttribute(seeds, 4));
}

const vertexShader = `
attribute vec4 rocket, drone, terrain, stream, seed;
attribute vec3 parts;
uniform vec4 shifts[PART_COUNT];
uniform vec2 wake;
uniform float clockTime, progress, dotSize, trail, converge, solidity, dark;
uniform vec2 screen;
uniform vec3 cursor;
varying vec4 colorDot;

vec4 brainState(out float accent) {
  float wave = sin(clockTime * 1.3 + position.x * .014 - position.y * .022);
  vec4 piece = shifts[int(parts.x)];
  accent = piece.w * .24;
  return vec4(position * (1. + wave * .008) + piece.xyz, seed.w * (.92 + .08 * wave));
}

#ifndef INTRO
// Las guías del despiece se convierten en aros al terminar el montaje.
vec4 rocketState(out float accent) {
  vec4 piece = shifts[int(parts.y)];
  vec3 p = rocket.xyz + piece.xyz;
  float tag = rocket.w;
  float shine = .78 + .22 * sin(clockTime * 1.8 + p.y * .03);
  float alpha = (.58 + .38 * seed.w) * shine * (1. - solidity);
  accent = piece.w * .14;
  vec3 axis = vec3(-sin(ROCKET_TILT), cos(ROCKET_TILT), 0.);
  if (tag > .8) {
    float flow = fract(seed.x + clockTime * .75);
    // Variar la longitud y el radio del chorro a lo largo del flujo.
    float noise = sin(13. * flow + 9. * clockTime + seed.z * 5.);
    float radius = 1. + flow * (.8 + .34 * noise);
    vec3 radial = rocket.xyz - axis * dot(rocket.xyz, axis);
    p = piece.xyz + radial * radius - axis * (216. + flow * (66. + seed.z * 62.));
    float fade = pow(1. - flow, 2.) * (1. - smoothstep(.0, .12, piece.w));
    alpha = fade * (.14 + .37 * seed.y) * exp(-.008 * dot(radial,radial));
  } else if (tag > .2 && tag < .3) {
    float scan = .55 + .45 * sin(clockTime * 2.6 + p.y * .05);
    accent = .45 * scan;
    alpha = .55 * scan * (1. - solidity);
    if (tag > .24 && seed.x < .65) {
      float h = (seed.y - .5) * 560.;
      vec3 guide = axis * h;
      float gap = max(shifts[ROCKET_START].w, shifts[ROCKET_START + 8].w);
      if (seed.x > .24) {
        vec4 fin = shifts[ROCKET_START + 4 + min(3, int(seed.z * 4.))];
        gap = fin.w;
        h = seed.y * 130.;
        guide = axis * (-138. - 49. * gap) + normalize(fin.xyz + axis * (49. * gap) + .001) * (24. + h * gap);
      }
      float visible = smoothstep(.02, .34, gap);
      p = mix(p, guide, visible);
      accent = mix(accent, 1., visible);
      alpha = mix(alpha, .62 * step(.48, fract(h / 14.)), visible);
    }
  }
  return vec4(p, alpha);
}

vec4 droneState(out float accent) {
  vec4 piece = shifts[int(parts.z)];
  vec3 p = drone.xyz;
  accent = piece.w * .32;
  float tag = drone.w;
  float alpha = .68 + .25 * seed.w;
  float hover = sin(clockTime * 2.1) * 7.;
  // Desrotar pitch X (+0.40) para girar aspas en su plano local y re-aplicar
  if (tag > .4 && tag < .6) {
    float cp = cos(.40), sp = sin(.40);
    vec3 loc = vec3(p.x, p.y * cp + p.z * sp, -p.y * sp + p.z * cp);
    vec2 hub = vec2(sign(loc.x) * 148., sign(loc.z) * 118.);
    vec2 d = loc.xz - hub;
    float dir = sign(loc.x * loc.z);
    float a = clockTime * 9.5 * dir;
    float ca = cos(a), sa = sin(a);
    loc.xz = hub + vec2(d.x * ca - d.y * sa, d.x * sa + d.y * ca);
    p = vec3(loc.x, loc.y * cp - loc.z * sp, loc.y * sp + loc.z * cp);
    alpha = .88;
  } else if (tag > .88) {
    // Lente de cámara monocular
    accent = .95;
    alpha = .92;
  } else if (tag > .7) {
    // Cono de escaneo descendente con ondas
    float scan = pow(.5 + .5 * sin(p.y * .09 + clockTime * 4.2), 4.);
    accent = .55 * scan;
    alpha = (.18 + .58 * scan) * (1. - .93 * piece.w);
  }
  alpha *= (tag > .7 && tag < .88) ? 1. - .55 * solidity : 1. - solidity;
  return vec4(p + piece.xyz + vec3(0., hover, 0.), alpha);
}

vec4 state(float k, out float accent) {
  vec4 result = vec4(position, seed.w);
  accent = 0.;
  // 0: Cerebro 3D inicial
  if (k < .5) {
    result = brainState(accent);
  } else if (k < 1.5) {
    result = rocketState(accent);
  } else if (k < 2.5) {
    result = droneState(accent);
  } else if (k < 3.5) {
    // Nube de puntos del terreno
    vec3 p = terrain.xyz;
    float scanLine = sin(p.x * .009 - clockTime * 1.15);
    float sweep = exp(-scanLine * scanLine * 28.);
    float alpha = .44 + .45 * sweep + .16 * seed.w;
    if (terrain.w > .88) {
      accent = 1.;
      alpha = .95 * (.75 + .25 * sin(clockTime * 3.8));
      p.y += sin(clockTime * 2.4) * 2.5;
    } else if (terrain.w > .65) {
      accent = .28 * sweep;
      alpha = .62 + .35 * sweep;
    } else if (terrain.w > .42) {
      alpha = .78 + .22 * sweep;
    }
    result = vec4(p, alpha);
  } else if (k < 4.5) {
    // Capas en perspectiva enmarcando Grupo TensorIA
    float side = floor(seed.x * 4.);
    float edge = 2. * fract(seed.x * 4. + clockTime * .05) - 1.;
    float s = side < 2. ? -1. : 1.;
    vec2 xy = mod(side, 2.) < 1. ? vec2(s, edge) : vec2(edge, s);
    if (seed.z < .18) xy = vec2(edge, .78);
    float layer = floor(seed.y * 5.);
    vec3 p = vec3(xy * vec2(292., 196.), -layer * 34. + 25.);
    p.xy += (seed.yz - .5) * (seed.z > .84 ? 88. : 4.);
    accent = layer < .5 && seed.z < .22 ? .7 : 0.;
    result = vec4(p, seed.z > .84 ? .14 : .46);
  } else if (k < 5.5) {
    // Convergencia hacia el cerebro
    float u = smoothstep(stream.w, stream.w + .34, converge);
    float inv = 1. - u;
    float spin = inv * inv * 2.4 + clockTime * .28 * inv;
    float cs = cos(spin), sn = sin(spin);
    vec3 src = vec3(stream.x * cs - stream.z * sn, stream.y + sin(clockTime * 1.4 + seed.x * 6.28) * 18. * inv, stream.x * sn + stream.z * cs);
    vec3 p = mix(src, position, u * u * (3. - 2. * u));
    float spark = sin(u * 3.14159265);
    accent = .88 * spark + .18 * inv;
    float alpha = mix(.42, seed.w, u) + .45 * spark;
    result = vec4(p, min(1., alpha));
  } else {
    // 6: Contacto — Cerebro iluminado y completo
    float wave = sin(clockTime * 1.6 + position.x * .016 - position.y * .02);
    float ripple = pow(.5 + .5 * sin(length(position.xy) * .03 - clockTime * 2.2), 6.);
    accent = .38 * ripple;
    result = vec4(position * (1. + wave * .01), min(1., seed.w * (.95 + .15 * wave) + .22 * ripple));
  }
  return result;
}
#endif

void main() {
  float chapter = floor(progress);
  float t = fract(progress);
  float warp = sin(t * 3.14159265);
  float f = smoothstep(seed.z * .14, .86 + seed.z * .14, t - trail * warp);
  #ifdef INTRO
  float accent;
  vec4 point = brainState(accent);
  #else
  float accA = 0., accB = 0.;
  vec4 point = state(chapter, accA);
  float accent = accA;
  if (f > 0.) {
    vec4 nextPt = state(chapter + 1., accB);
    point = mix(point, nextPt, f);
    accent = mix(accA, accB, f);
  }
  float burstScale = chapter > 4.5 ? .06 : (chapter > 1.5 && chapter < 2.5 ? .34 : 1.);
  float burst = 4. * f * (1. - f) * burstScale;
  vec2 outwards = point.xy + (seed.xy - .5) * 340.;
  point.xy += burst * outwards * (1.1 + 1.35 * seed.z);
  point.z += burst * (seed.z - .34) * 760.;
  #endif
  vec4 eye = modelViewMatrix * vec4(point.xyz, 1.);
  vec4 clip = projectionMatrix * eye;
  vec2 pixel = (.5 + .5 * clip.xy / clip.w) * screen;
  vec2 offset = pixel - cursor.xy;
  float dist = length(offset);
  // Vórtice sin hueco central. La onda y la estela se apagan fuera del puntero.
  float light = 0.;
  if (cursor.z > .5) {
    float r = dist / cursor.z;
    float falloff = 1. - smoothstep(.0, 1., r);
    vec2 tail = wake - cursor.xy;
    float along = clamp(dot(offset, tail) / max(1., dot(tail, tail)), 0., 1.);
    float streak = (1. - smoothstep(0., .52, length(offset - along * tail) / cursor.z)) * (1. - along);
    float ripple = .5 + .5 * cos(18. * r - clockTime * 6.);
    float twist = falloff * (1.38 + .38 * sin(clockTime * 3.));
    float c = cos(twist), s = sin(twist);
    vec2 swirl = mat2(c,s,-s,c) * offset;
    swirl *= 1. + (.24 * ripple - .19) * falloff;
    vec2 spark = (seed.xy - .5) * cursor.z * .28 * falloff;
    clip.xy += (swirl - offset + spark * step(.87,seed.y)) * 2. / screen * clip.w;
    float crest = pow(ripple, 3.);
    light = min(1., .48 * streak + (.23 + crest) * falloff);
    accent = mix(accent, 1., light * (.33 + .67 * seed.x));
    point.w = mix(point.w, 1., light * mix(.7, .22, solidity));
    // Dos espirales de chispas hacen visible el gesto incluso entre piezas.
    if (gl_VertexID % 83 == 0 && trail == 0.) {
      float age = fract(seed.x + clockTime * .44);
      float angle = age * 4.8 - clockTime * 3.5 + step(.5,seed.y) * 3.14159;
      float radius = .14 + age * .68 + seed.z * .09;
      vec2 orbit = vec2(cos(angle), sin(angle)) * radius * cursor.z;
      vec2 sparkPos = cursor.xy + orbit + tail * age;
      clip.xy = (2. * sparkPos / screen - 1.) * clip.w;
      accent = step(.5, seed.y);
      point.w = sin(age * 3.14159) * .8 * smoothstep(2.,24.,cursor.z);
      light = .5;
    }
  }
  // Evitar rasterizar los puntos invisibles bajo las piezas sólidas.
  if (point.w <= 0.) {
    gl_Position = vec4(2., 2., 2., 1.);
    gl_PointSize = 1.;
    return;
  }
  gl_Position = clip;
  float depth = clamp(1150. / max(-eye.z, 1.), .6, 3.);
  float highlight = smoothstep(.968, 1., seed.y);
  gl_PointSize = dotSize * (1.12 + dark * .18 + seed.y * 1.6 + highlight * 1.85 + accent * .65 + light * (.75 + 2.1 * highlight)) * depth;
  vec3 inkLight = vec3(6., 32., 31.) / 255.;
  vec3 turqLight = vec3(0., 143., 137.) / 255.;
  vec3 magLight = vec3(214., 21., 108.) / 255.;
  vec3 inkDark = vec3(226., 251., 249.) / 255.;
  vec3 turqDark = vec3(40., 242., 232.) / 255.;
  vec3 magDark = vec3(255., 51., 146.) / 255.;
  vec3 ink = mix(inkLight, inkDark, dark);
  vec3 turquoise = mix(turqLight, turqDark, dark);
  vec3 magenta = mix(magLight, magDark, dark);
  vec3 baseCol = mix(turquoise, ink, step(.76, seed.z));
  vec3 finalCol = mix(baseCol, magenta, clamp(accent, 0., 1.));
  #ifndef INTRO
  if (rocket.w > .8 && solidity > 0. && progress < 1.5) {
    float heat = 1. - smoothstep(1., 14., length(cross(rocket.xyz, vec3(-sin(ROCKET_TILT),cos(ROCKET_TILT),0.))));
    vec3 flame = mix(vec3(1.,.37,.095), vec3(1.,.94,.68), heat);
    finalCol = mix(finalCol, flame, solidity * (1. - light));
  }
  #endif
  float alpha = point.w * (trail > 0. ? .38 * warp : 1.);
  colorDot = vec4(finalCol, alpha);
}`;

const fragmentShader = `
varying vec4 colorDot;
void main() {
  float r = length(gl_PointCoord - .5);
  if (r > .5) discard;
  gl_FragColor = vec4(colorDot.rgb, colorDot.a * (1. - smoothstep(.26, .5, r)));
}`;

export async function montar(canvas: HTMLCanvasElement, model: SVGElement, onModelReady: () => void) {
  const pixelRatio = (w: number, h: number) =>
    Math.min(devicePixelRatio, 1.5, Math.sqrt(3_000_000 / Math.max(1, w * h)));
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const ratio = pixelRatio(width, height);
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!context) throw new Error('WebGL 2 no disponible');
  const renderer = new WebGLRenderer({ canvas, context, alpha: true });
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    throw new Error([gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)].join(' '));
  };
  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 5, 4000);
  const cursor = new Vector3();
  const screen = new Vector2(width, height);
  const wake = new Vector2();
  const shifts = offsets.map(() => new Vector4(0, 0, 0, 0));
  const uniforms = {
    clockTime: { value: 0 },
    progress: { value: 0 },
    shifts: { value: shifts },
    wake: { value: wake },
    cursor: { value: cursor },
    screen: { value: screen },
    dotSize: { value: 1 },
    trail: { value: 0 },
    converge: { value: 0 },
    solidity: { value: 0 },
    dark: { value: 0 },
  };
  const shader = {
    uniforms,
    defines: { PART_COUNT: offsets.length, ROCKET_START: rocketStart, ROCKET_TILT },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader,
    fragmentShader,
  };
  const material = new ShaderMaterial(shader);
  const intro = new ShaderMaterial({ ...shader, defines: { ...shader.defines, INTRO: 1 } });
  const small = () => innerWidth < 760 || matchMedia('(pointer: coarse)').matches;
  let compact = small();
  let count = compact ? 18500 : 65000;
  const cloud = new Points(particleGeometry(count), scrollY === 0 ? intro : material);
  let prepared = cloud.material === material;
  cloud.frustumCulled = false;
  scene.add(cloud);
  resize(canvas.clientWidth, canvas.clientHeight);

  // Three.js incluye la presencia de position en la clave del programa.
  // Con el atributo ya reservado, la GPU puede compilar mientras la CPU genera la nube.
  renderer.compile(scene, camera);
  context.flush();
  await new Promise<void>(resolve => setTimeout(resolve, 0));
  fillParticles(model, cloud.geometry);
  const models = modelos(rotorCenters, ROCKET_TILT, DRONE_PITCH);
  scene.add(models.root);

  // Coordenadas 3D reales de cada pieza para anclar los conectores en codo.
  const markers: Punto3D[][] = [
    // 0: Cerebro 3D
    [[-157, 83, 106], [156, 45, 103], [-89, -56, 114]],
    // 1: Cohete 3D (ojiva, fuselaje CAD, aleta/propulsión)
    [
      tiltZ([-10, 152, 18], ROCKET_TILT),
      tiltZ([19, 18, 14], ROCKET_TILT),
      tiltZ([-42, -148, 42], ROCKET_TILT),
    ],
    // 2: Dron 3D (rotor/brazo izq, carcasa CAD der, cámara/cono inferior)
    [
      pitchX([-148, 49, 118], DRONE_PITCH),
      pitchX([96, 22, 77], DRONE_PITCH),
      pitchX([-23, -43, 47], DRONE_PITCH),
    ],
    // 3: Nube de Puntos 3D (relieve izq, obstáculos der, anillo zona segura)
    [
      pitchX([-168, 42, 18], TERRAIN_PITCH),
      pitchX([152, 34, -12], TERRAIN_PITCH),
      pitchX([-52, 10, 44], TERRAIN_PITCH),
    ],
    // 4: Web 3D (marco TensorIA)
    [[-292, 131, 25], [292, 15, 25], [-292, -122, 25]],
    // 5: Gran Convergencia (5 regiones del Cerebro que se encienden progresivamente)
    [[-155, 88, 95], [132, 74, 90], [-145, -18, 105], [142, -32, 92], [-42, 112, 95]],
    // 6: Contacto
    [[-157, 83, 106]],
  ];

  const anchors = [
    markers[0].map(([x,y]) => region(x,y)),
    [rocketStart, rocketStart + 2, rocketStart + 5],
    [droneStart + 6, droneStart + 3, droneStart + 1],
  ];
  const pin = new Vector3();
  function project(chapter: number, index: number) {
    const group = markers[chapter] ?? markers[0];
    const target = group[Math.min(index, group.length - 1)];
    pin.set(...target);
    const shift = shifts[anchors[chapter]?.[index]];
    if (shift) {
      pin.x += shift.x;
      pin.y += shift.y;
      pin.z += shift.z;
      if (chapter === 2) pin.y += Math.sin(uniforms.clockTime.value * 2.1) * 7;
    }
    pin.applyMatrix4(cloud.matrixWorld).project(camera);
    const x = (0.5 + 0.5 * pin.x) * screen.x;
    const y = (0.5 + 0.5 * pin.y) * screen.y;
    const dx = x - cursor.x, dy = y - cursor.y;
    if (chapter === 1 || chapter === 2 || cursor.z <= .5) return [x, screen.y - y];
    const time = uniforms.clockTime.value;
    const r = Math.hypot(dx, dy) / cursor.z;
    const falloff = 1 - tramo(0, 1, r);
    const twist = falloff * (1.38 + .38 * Math.sin(time * 3));
    const scale = 1 + (.12 * Math.cos(18 * r - time * 6) - .07) * falloff;
    const c = scale * Math.cos(twist), s = scale * Math.sin(twist);
    return [cursor.x + c * dx - s * dy, screen.y - cursor.y - s * dx - c * dy];
  }

  function resize(w: number, h: number) {
    compact = small();
    count = compact ? 18500 : 65000;
    if (cloud.geometry.getAttribute('position').count < count) {
      cloud.geometry.dispose();
      cloud.geometry = particleGeometry(count);
      fillParticles(model, cloud.geometry);
    }
    cloud.geometry.setDrawRange(0, count);
    const ratio = pixelRatio(w, h);
    if (screen.x === w && screen.y === h && renderer.getPixelRatio() === ratio) return;
    screen.set(w, h);
    renderer.setDrawingBufferSize(w, h, ratio);
  }

  let warming = false;
  function paint(time: number, journey: number, tilt: number, span: number, center: number, convergeVal: number, phase: number, impulse: number, darkMix: number, paused: boolean) {
    const { x: w, y: h } = screen;
    cloud.material = journey === 0 ? intro : material;
    uniforms.progress.value = journey;
    uniforms.clockTime.value = time;
    uniforms.converge.value = convergeVal;
    uniforms.dark.value = darkMix;
    uniforms.dotSize.value = renderer.getPixelRatio() * (compact ? 0.96 : Math.max(0.8, Math.min(1.55, span / 585)));

    // Preparar la siguiente figura ya separada, sin saltos al cruzar de sección.
    const chapter = Math.round(journey);
    const spread = tramo(0, .16, phase);
    for (let i = 0; i < shifts.length; i++) {
      const section = i < rocketStart ? 0 : i < droneStart ? 1 : 2;
      const [start, end] = timing[i];
      const progress = section === chapter ? phase : section < chapter ? 1 : 0;
      const gap = end ? 1 - tramo(start, end, progress) : 0;
      const amount = section === 0 ? gap * spread : gap;
      const [x, y, z] = offsets[i];
      shifts[i].set(x * amount, y * amount, z * amount, amount);
    }
    // En Web (k=4) reducimos rotación para enmarcar la captura de Grupo TensorIA.
    const webFocus = Math.max(0, 1 - Math.abs(journey - 4) * 2.2);
    const rotation = 1 - webFocus * .52;
    const zoom = Math.sin(Math.PI * (journey % 1));
    const rocket = Math.max(0, 1 - Math.abs(journey - 1));
    const opening = chapter < 3 ? 1 - tramo(.13, .91, phase) : 0;
    const distance = chapter === 0 ? .29 * spread : chapter === 1 ? .76 : .37;
    const swing = Math.sin(tilt * 3.2);
    const drone = Math.max(0, 1 - Math.abs(journey - 2));
    const reveal = chapter === 0 ? .22 + .78 * spread : 1;
    cloud.rotation.set(
      (Math.sin(time * .45) * .10 + swing * .16 + rocket * .34 * opening * (1 - zoom) + impulse * .12 + drone * (.10 - .32 * swing)) * rotation,
      (Math.sin(time * .52) * .31 + swing * (.79 - .20 * rocket - .15 * drone) * reveal + impulse * .44) * rotation,
      (Math.sin(time * .38) * .06 + impulse * .19 - swing * .13
        + rocket * .33 * Math.cos(tilt * 6.4 + 2.2)) * rotation,
    );
    const fit = 1 + (distance * opening + .11 * rocket * (1 - opening)) * (1 - zoom);
    camera.position.set(0, 0, (1190 - 120 * tilt - 300 * zoom - 95 * Math.abs(impulse)) * fit);

    const solidity = chapter === 1 || chapter === 2
      ? models.blend(chapter, paused) * (1 - tramo(.01, .23, Math.abs(chapter - journey))) : 0;
    uniforms.solidity.value = solidity;
    models.root.quaternion.copy(cloud.quaternion);
    models.show(chapter, chapter === 1 ? rocketStart : droneStart, shifts, time, solidity);
    if (chapter === 2 && solidity > 0) {
      span += solidity * (models.rotorSpan(camera.position.z, span, w) - span);
    }
    camera.fov = (360 / Math.PI) * Math.atan((h * 270) / (span * 1190));
    camera.setViewOffset(w, h, 0, h * 0.5 - center, w, h);
    renderer.autoClear = true;
    if (zoom > 0.03) {
      // La distribución es aleatoria. Cada estela usa una muestra distinta del 20 %.
      const sample = Math.floor(count / 5);
      let start = 0;
      for (const tail of [0.062, 0.03]) {
        cloud.geometry.setDrawRange(start, sample);
        start += sample;
        uniforms.trail.value = tail;
        renderer.render(scene, camera);
        models.root.visible = false;
        renderer.autoClear = false;
      }
      cloud.geometry.setDrawRange(0, count);
    }
    uniforms.trail.value = 0;
    renderer.render(scene, camera);

    // Enviar el programa de las transiciones después del primer dibujo del cerebro.
    if (!prepared) {
      prepared = true;
      cloud.material = material;
      renderer.compile(cloud, camera, scene);
    }
    if (!warming) {
      warming = true;
      models.warmup(mesh => renderer.compile(mesh, camera, scene), onModelReady);
    }
  }

  function dispose() {
    cloud.geometry.dispose();
    models.dispose();
    intro.dispose();
    material.dispose();
    renderer.dispose();
  }

  return { resize, paint, project, cursor, wake, dispose };
}

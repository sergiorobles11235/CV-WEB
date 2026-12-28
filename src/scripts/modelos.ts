import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide,
  ExtrudeGeometry, Group, LatheGeometry, Mesh, ShaderMaterial, Shape,
  SphereGeometry, Vector2, Vector3, type Vector4,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Punto3D } from './camara3d';

// Color de la superficie y respuesta al reflejo de las luces de estudio.
type Finish = readonly [number, number];
const ceramic: Finish = [0xe7eceb, .16];
const enamel: Finish = [0xc5cecf, .23];
const alloy: Finish = [0x96a2a6, .89];
const machined: Finish = [0x667679, .97];
const graphite: Finish = [0x30393e, .26];
const rubber: Finish = [0x10171b, .05];
const carbon: Finish = [0x232c30, .38];
const copper: Finish = [0xc17b47, .76];
const teal: Finish = [0x007e7e, .26];
const amber: Finish = [0xf29729, .14];
const glass: Finish = [0x0b2838, .64];
const led: Finish = [0x47ffe1, -1];

// Una geometría por pieza móvil. Pernos, juntas y paneles comparten su dibujo.
class Part {
  private elements: BufferGeometry[] = [];

  add(raw: BufferGeometry, [hex, specular]: Finish, center: Punto3D = [0,0,0]) {
    const g = raw.index ? raw.toNonIndexed() : raw;
    g.translate(...center);
    g.deleteAttribute('uv');
    const color = new Color(hex);
    const count = g.getAttribute('position').count;
    const coating = new BufferAttribute(new Float32Array(count * 4), 4);
    for (let i = 0; i < count; i++) coating.setXYZW(i, color.r, color.g, color.b, specular);
    g.setAttribute('coating', coating);
    this.elements.push(g);
  }

  box(center: Punto3D, size: Punto3D, finish: Finish, bevel = 0, yaw = 0) {
    const g = bevel ? new RoundedBoxGeometry(...size, 2, bevel) : new BoxGeometry(...size);
    this.add(g.rotateY(yaw), finish, center);
  }

  drum(y: number, height: number, r: number, finish: Finish, top = r, x = 0, z = 0) {
    this.add(new CylinderGeometry(top, r, height, r > 18 ? 64 : 28), finish, [x,y,z]);
  }

  rod(from: Punto3D, to: Punto3D, radius: number, finish: Finish, top = radius) {
    const a = new Vector3(...from);
    const dir = new Vector3(...to).sub(a);
    const mid = a.addScaledVector(dir, .5);
    // Alinear el eje Y del cilindro con el segmento.
    const shape = new CylinderGeometry(top, radius, dir.length(), radius > 6 ? 32 : 12);
    shape.rotateX(Math.PI / 2).lookAt(dir);
    this.add(shape, finish, [mid.x,mid.y,mid.z]);
  }

  turn(profile: [number, number][], finish: Finish) {
    this.add(new LatheGeometry(profile.map(([r,y]) => new Vector2(r,y)), 64), finish);
  }

  plate(points: [number,number][], thickness: number, finish: Finish, angle: number, z = 0) {
    const polygon = new Shape(points.map(([x,y]) => new Vector2(x,y)));
    const g = new ExtrudeGeometry(polygon, {
      depth: thickness, bevelSegments: 1, bevelThickness: .28, bevelSize: .28,
    });
    this.add(g.translate(0,0,z - thickness / 2).rotateY(-angle), finish);
  }

  geometry() {
    const result = mergeGeometries(this.elements);
    this.elements.length = 0;
    return result;
  }
}

const studio = () => new ShaderMaterial({
  uniforms: { solidity: { value: 1 } },
  side: DoubleSide,
  vertexShader: `
    attribute vec4 coating;
    varying vec4 surface;
    varying vec3 normalEye, viewEye, local;
    void main() {
      vec4 eye = modelViewMatrix * vec4(position, 1.);
      normalEye = normalMatrix * normal;
      local = position;
      viewEye = -eye.xyz;
      surface = coating;
      gl_Position = projectionMatrix * eye;
    }`,
  fragmentShader: `
    uniform float solidity;
    varying vec4 surface;
    varying vec3 normalEye, viewEye, local;
    float grain(vec2 uv) {
      return fract(52.982 * fract(dot(uv, vec2(.06711056, .00583715))));
    }
    void main() {
      // Disolución al entrar en la nube, sin mostrar las caras interiores.
      if (solidity < 1. && grain(gl_FragCoord.xy) > solidity) discard;
      vec3 N = normalize(normalEye) * (gl_FrontFacing ? 1. : -1.);
      vec3 V = normalize(viewEye);
      vec3 R = reflect(-V,N);
      float metal = max(surface.w,0.);
      float fresnel = pow(1. - clamp(dot(N,V),0.,1.), 4.);
      vec3 key = normalize(vec3(-.58,.74,.52));
      vec3 rim = normalize(vec3(.82,.32,-.43));
      float diffuse = max(0.,dot(N,key));
      float back = max(0.,dot(N,rim));
      float sky = smoothstep(-.9,.82,N.y);
      vec3 c = surface.rgb * (mix(vec3(.13,.155,.18),vec3(.55,.62,.67),sky)
        + vec3(.82,.8,.76)*diffuse + vec3(.53,.69,.78)*back);
      float soft = smoothstep(.72,1.,dot(R,key));
      float strip = smoothstep(.90,.99,abs(dot(R,normalize(vec3(.93,.12,.29)))));
      float window = smoothstep(.24,.35,R.y) - smoothstep(.59,.85,R.y);
      float hot = pow(max(0.,dot(R,key)), 85.);
      vec3 spec = vec3(.98,.99,1.) * (soft * .35 + strip * .38 + hot * .8)
        + vec3(.57,.8,.92) * (.34 * window + .57 * fresnel);
      c += spec * (metal * metal + .045);
      // Comprimir altas luces para conservar el borde sobre el fondo claro.
      c = (c / (1. + .32 * c)) * (1. - .3 * fresnel);
      c *= 1. + .042 * (grain(floor(local.xy * 3.) + local.z) - .5);
      if (surface.w < 0.) c = surface.rgb;
      gl_FragColor = vec4(c,1.);
      #include <colorspace_fragment>
    }`,
});

function* rocketParts() {
  const parts = Array.from({length: 9}, () => new Part());
  const [nose, payload, middle, aft] = parts;
  const motor = parts[8];
  const r = 24;
  function joint(part: Part, y: number) {
    part.drum(y, 2.5, r + .2, rubber);
    part.drum(y + 1.7, 1.6, r + .45, alloy);
    part.drum(y - 1.6, 1.1, r + .25, machined);
    for (let j = 0; j < 16; j++) {
      const a = j * Math.PI / 8;
      part.box([r*Math.sin(a), y + 3.8, r*Math.cos(a)], [1.05,1.05,.6], graphite, 0, a);
    }
  }
  // Ojiva de perfil curvo, punta metálica y junta de separación.
  const shell: [number, number][] = [[0,112],[r,112]];
  for (let j = 1; j <= 32; j++) {
    const t = j / 32;
    shell.push([r * (1 - .91 * t * t), 112 + 111*t]);
  }
  nose.turn(shell, ceramic);
  nose.turn([[2.23,222.8],[1,226],[.35,230],[0,230]], machined);
  nose.drum(116, 4, r+.1, graphite);
  nose.drum(120, 2.8, r+.05, teal);
  nose.drum(109, 6, 20, machined);
  nose.drum(106, 1.2, 18, rubber);
  yield;

  // Módulos con encastres concéntricos, bandas de orientación y registro lateral.
  for (const [part,lo,hi] of [[payload,35,112],[middle,-68,35],[aft,-168,-68]] as const) {
    part.drum((lo+hi)/2, hi-lo-1, r, ceramic);
    part.drum(hi-.6, 1.4, r, machined);
    part.drum(hi+.2, .6, 19, rubber);
    part.drum(hi+.6, .6, 14, alloy);
    part.drum(hi+1, .45, 10, graphite);
    part.drum(lo-3, 6, 20.4, graphite);
    part.drum(lo-5, 2, 20.7, machined);
    joint(part, lo + 1);
    for (const angle of [0,Math.PI]) {
      part.box([0,(lo+hi)/2,Math.cos(angle)*r],[3.2,hi-lo-6,1.7],enamel,.65);
    }
    yield;
  }
  payload.drum(103, 13, r+.25, graphite);
  yield;
  payload.drum(95, 2, r+.25, teal);
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * i / 4;
    payload.add(new CylinderGeometry(r+.45,r+.45,13,8,1,true,a,Math.PI/8), ceramic,[0,103,0]);
    payload.box([24*Math.sin(a),77,24*Math.cos(a)], [2,9,.6], rubber,0,a);
  }
  for (const angle of [.7, 2.8, 4.9]) {
    const s = Math.sin(angle), c = Math.cos(angle);
    payload.box([23.8*s,58,23.8*c],[14,23,1.2],machined,.6,angle);
    payload.box([24.4*s,58,24.4*c],[12,21,1.2],enamel,.5,angle);
    for (let j = 0; j < 4; j++)
      payload.box([25*s,54 + 2.6*j,25*c],[7,1,.5],graphite,0,angle);
  }
  middle.drum(18, 18, r+.16, teal);
  yield;
  middle.drum(5, 2.8, r+.18, graphite);
  middle.drum(-51, 1, r+.15, machined);
  for (const a of [0,Math.PI/2,Math.PI,3*Math.PI/2]) {
    const s = Math.sin(a), c = Math.cos(a);
    middle.box([r*s,-20,r*c],[4,31,2.2],graphite,.7,a);
    middle.box([25*s,-5,25*c],[4,4,.9],amber,0,a);
  }
  aft.drum(-79,12,r+.1,graphite);
  yield;
  aft.drum(-88,2,r+.1,teal);
  aft.drum(-158,12,r+.1,machined);
  // Cuatro superficies barridas con refuerzo de raíz y bandas en las puntas.
  for (let i = 0; i < 4; i++) {
    const fin = parts[4+i];
    const a = Math.PI/4 + i*Math.PI/2;
    fin.plate([[23,-93],[28,-95],[81,-158],[81,-182],[23,-162]],2.5,graphite,a);
    fin.plate([[23,-95],[30,-104],[30,-163],[23,-162]],5.4,machined,a);
    fin.plate([[69,-145],[76,-153],[76,-179],[69,-177]],2.7,teal,a);
    fin.plate([[77,-155],[81,-159],[81,-182],[77,-180]],2.8,enamel,a);
    for (const y of [-110,-124,-138,-152])
      fin.plate([[25,y],[27,y],[27,y+2],[25,y+2]],5.8,alloy,a);
  }
  motor.drum(-176,16,19,machined,21);
  yield;
  motor.drum(-181,9,17,graphite);
  motor.turn([[18,-214],[18,-212],[14,-204],[10,-194],[9,-189],[13,-184]],machined);
  motor.drum(-213,2.4,18.5,alloy);
  motor.drum(-214.4,1,16.6,rubber);
  for (let i=0;i<4;i++) motor.drum(-174-i*3,1.3,20.6-i*.4,copper);
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    motor.rod([19*Math.cos(a),-171,19*Math.sin(a)], [11*Math.cos(a),-191,11*Math.sin(a)],1.25,alloy);
  }
  return parts;
}

function* droneParts(centers: [number,number][]) {
  const parts = Array.from({length: 10}, () => new Part());
  const [body, gimbal] = parts;
  // Bastidor, carenado de magnesio, tapas de batería y placa de sensores.
  body.box([0,10,0],[94,31,134],graphite,9);
  body.box([0,4,0],[92,7,138],carbon,3);
  body.box([0,23,3],[95,16,132],enamel,7);
  body.box([0,24,44],[89,19,59],ceramic,8);
  body.box([0,13,66],[83,19,18],rubber,6);
  body.box([0,3,68],[54,5,11],machined,2);
  body.box([0,14,75],[18,2,1],led);
  for (const side of [-1,1]) {
    const x = side * 19;
    body.box([x,34,-28],[36,17,79],rubber,4);
    body.box([x,37,-27],[34,14,75],graphite,3);
    body.box([x,44,-43],[27,2,31],carbon,1);
    body.box([x,44,2],[19,2,6],machined,1);
    for (let i=0;i<6;i++) body.box([x,44.5,-53+i*4],[23,1,1.6],rubber);
    for (let i=0;i<4;i++) body.box([x-6+i*4,45,-13],[2.5,.6,2.5],led);
    body.box([side*47,15,0],[3,19,58],carbon,1);
    for (let i=0;i<9;i++)
      body.box([side*48.6,14,-22+i*5.5],[1,12,2.5],machined);
    // Par de cámaras frontales y luces de estado.
    for (const [z,r,coat] of [[75,7,machined],[76,6,rubber],[77,4,glass],[78,1.8,teal]] as const) {
      body.rod([x,14,z-1],[x,14,z+1],r,coat);
    }
    for (const z of [-43,40]) {
      body.box([side*40,-3,z],[15,12,19],rubber,3);
      body.rod([side*39,0,z],[side*72,-88,z*1.22],3.8,carbon);
      body.rod([side*39,0,z],[side*48,-23,z*1.055],5.3,machined);
      body.rod([side*68,-78,z*1.197],[side*72,-89,z*1.22],5,rubber);
      body.drum(-88,9,5,graphite,5,side*72,z*1.22);
    }
    body.rod([side*72,-89,-79],[side*72,-89,79],3.6,carbon);
    for (const z of [-72,72]) body.rod([side*72,-89,z-8],[side*72,-89,z+8],4.4,rubber);
    body.drum(37,16,2,machined,2,side*31,46);
    body.drum(45,6,9,ceramic,8,side*31,46);
    body.drum(42,1.2,9,rubber,9,side*31,46);
    yield;
  }
  // Suspensión de tres ejes y objetivo con montura, aros y reflejos ópticos.
  gimbal.box([0,-7,43],[48,6,37],carbon,2);
  gimbal.drum(-14,11,15,graphite,16,0,43);
  gimbal.drum(-19,3,14,machined,14,0,43);
  gimbal.box([0,-23,43],[53,7,14],rubber,3);
  gimbal.box([0,-43,48],[39,34,35],graphite,8);
  for (const side of [-1,1]) {
    gimbal.box([side*24,-33,43],[5,25,12],machined,2);
    gimbal.rod([side*17,-43,43],[side*28,-43,43],10,carbon);
    gimbal.rod([side*28,-43,43],[side*29,-43,43],6,alloy);
  }
  for (const [z,l,r,coat] of [
    [60,9,17,rubber],[69,2,16,alloy],[71,8,16,graphite],[79,1,16,teal],
    [80,3,16,rubber],[83,1,13,machined],[84,1,12,rubber],[85,1,10,glass],
  ] as const) gimbal.rod([0,-43,z],[0,-43,z+l],r,coat);
  gimbal.add(new SphereGeometry(9,24,14).scale(1,1,.42),glass,[0,-43,85]);
  gimbal.add(new SphereGeometry(1.7,10,8),led,[-3,-40,88]);
  yield;

  for (const [i,[x,z]] of centers.entries()) {
    const arm = parts[i+2], rotor = parts[i+6];
    const at = (t:number):Punto3D => [x*t, 13 + t*14, z*t];
    arm.rod(at(.22),at(1),6.6,carbon);
    arm.rod(at(.22),at(.41),10,graphite,9);
    arm.rod(at(.34),at(.37),10.2,alloy);
    arm.rod(at(.44),at(.49),7.1,z>0 ? teal : enamel);
    arm.rod(at(.86),at(1),8.6,graphite,11);
    arm.rod(at(.87),at(.89),9,alloy);
    // Carcasa del motor, bobinado expuesto, tornillos y baliza.
    arm.drum(22,12,13,graphite,17,x,z);
    arm.drum(15,4,10,rubber,13,x,z);
    arm.drum(12,2,9,z>0 ? led : amber,9,x,z);
    arm.drum(31,7,14,machined,14,x,z);
    arm.drum(36,5,12,copper,12,x,z);
    arm.drum(41,6,14,carbon,12,x,z);
    arm.drum(45,3,8,alloy,7,x,z);
    for(let j=0;j<10;j++) {
      const a=j*Math.PI/5;
      arm.box([x+12.7*Math.sin(a),36,z+12.7*Math.cos(a)],[3,7,2],graphite,0,a);
    }
    // Dos palas de cuerda variable con torsión y puntas de alta visibilidad.
    rotor.drum(0,6,9,graphite);
    rotor.drum(4,3,5,machined,3.5);
    for (const sign of [-1,1]) {
      const section = (u:number,v:number,coat:Finish) => {
        const blade = new BufferGeometry();
        const positions: number[] = [], indices: number[] = [];
        for (let j=0; j<=12; j++) {
          const t = u + (v-u)*j/12;
          const half = 2.7 + 6.6 * Math.sin(Math.PI * Math.pow(t,.69));
          for (const edge of [-1,1]) positions.push(
            sign*(5+86*t), edge*half*(.48-.4*t),
            sign*(edge*half + 9*t*t - 3*t),
          );
          const k=j*2;
          if(j) indices.push(k-2,k-1,k,k,k-1,k+1);
        }
        blade.setAttribute('position',new BufferAttribute(new Float32Array(positions),3));
        blade.setIndex(indices);
        blade.computeVertexNormals();
        rotor.add(blade,coat);
      };
      section(0,.9,carbon);
      section(.9,.95,enamel);
      section(.95,1,graphite);
    }
    yield;
  }
  return parts;
}

// Cada conjunto se prepara al aproximarse a su parada.
export function modelos(centers: [number,number][], tilt: number, pitch: number) {
  const root = new Group();
  const material = studio();
  const assemblies = new Map<number, Mesh[]>();
  const readyAt = new Map<number, number>();
  let disposed = false;

  function* prepare(compile: (mesh: Mesh) => void, onReady: () => void) {
    for (const section of [1, 2]) {
      const parts = section === 1 ? yield* rocketParts() : yield* droneParts(centers);
      const meshes: Mesh[] = [];
      for (const part of parts) {
        const geometry = part.geometry();
        geometry.computeBoundingSphere();
        const mesh = new Mesh(geometry, material);
        mesh.visible = false;
        root.add(mesh);
        meshes.push(mesh);
        if (section === 1 && meshes.length === 1) compile(mesh);
        yield;
      }
      assemblies.set(section, meshes);
      readyAt.set(section, performance.now());
      onReady();
    }
  }

  function warmup(compile: (mesh: Mesh) => void, onReady: () => void) {
    const work = prepare(compile, onReady);
    const queue = () => {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(run, { timeout: 120 });
      } else {
        window.setTimeout(run, 16);
      }
    };
    function run(deadline?: IdleDeadline) {
      if (disposed) return;
      const end = performance.now() + 5;
      try {
        do {
          if (work.next().done) return;
        } while (performance.now() < end && (deadline?.timeRemaining() ?? 0) > 2);
        queue();
      } catch (error) {
        console.warn('Se conserva la figura de partículas.', error);
      }
    }
    queue();
  }

  function blend(section: number, paused: boolean) {
    const start = readyAt.get(section);
    if (start === undefined) return 0;
    return paused ? 1 : Math.min(1, (performance.now() - start) / 120);
  }

  function show(section: number, start: number, shifts: Vector4[], time: number, solidity: number) {
    root.visible = solidity > 0;
    if (!root.visible) return;
    material.uniforms.solidity.value = solidity;
    const rocket = section === 1;
    for (const [id,meshes] of assemblies) {
      meshes.forEach((mesh,i) => {
        mesh.visible = id === section;
        if (!mesh.visible) return;
        const delta = shifts[start+i];
        mesh.position.set(delta.x,delta.y,delta.z);
        if (rocket) mesh.rotation.z = tilt;
        else {
          mesh.position.y += 7*Math.sin(time*2.1);
          mesh.rotation.x = pitch;
          if (i >= 6) {
            const [x,z] = centers[i-6];
            mesh.position.x += x;
            mesh.position.y += 49*Math.cos(pitch) - z*Math.sin(pitch);
            mesh.position.z += 49*Math.sin(pitch) + z*Math.cos(pitch);
            mesh.rotation.y = -time*9.5*Math.sign(x*z) + i*1.2;
          }
        }
      });
    }
  }
  // Envolvente de los discos de las hélices. Usar el disco completo evita
  // que el encuadre respire a cada vuelta de las palas.
  const edge = new Vector3();
  const rim = Array.from({ length: 16 }, (_, i) =>
    new Vector3(92*Math.cos(i*Math.PI/8), 0, 92*Math.sin(i*Math.PI/8)));
  function rotorSpan(distance: number, span: number, width: number) {
    const parts = assemblies.get(2);
    if (!parts) return span;
    let maxX = 0;
    for (const rotor of parts.slice(6)) {
      for (const point of rim) {
        edge.copy(point);
        edge.z *= Math.cos(pitch);
        edge.y = -point.z*Math.sin(pitch);
        edge.add(rotor.position).applyQuaternion(root.quaternion);
        maxX = Math.max(maxX, Math.abs(edge.x) * 1190 / (distance - edge.z));
      }
    }
    return Math.min(span, 270 * Math.min(width * .95, span * .93) / Math.max(1,maxX));
  }
  function dispose() {
    disposed = true;
    for (const mesh of root.children as Mesh[]) mesh.geometry.dispose();
    material.dispose();
  }
  return { root, warmup, blend, show, rotorSpan, dispose };
}

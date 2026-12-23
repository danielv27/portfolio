import * as THREE from 'three'

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/** An old-school racing game: a winding road towards a low sun. */
const fragmentShader = /* glsl */ `
  uniform float uDistance;
  uniform float uCurve;
  uniform float uTurned;
  varying vec2 vUv;

  const float ASPECT = 1.7647;
  const float HORIZON = 0.5;

  float box(vec2 p, vec2 centre, vec2 size) {
    vec2 q = step(abs(p - centre), size);
    return q.x * q.y;
  }

  /** Where the road's middle is at t: 0 at the bottom of the screen, 1 at the horizon. */
  float middle(float t) {
    return ASPECT * 0.5 + uCurve * 0.42 * t * t * t;
  }

  float depth(float t) {
    return 1.0 / (1.03 - t);
  }

  float hills(float x, float seed) {
    return sin(x * 3.1 + seed) * 0.4 + sin(x * 7.3 + seed * 2.0) * 0.25 + sin(x * 13.7 + seed) * 0.12;
  }

  vec3 car(vec3 color, vec2 p, vec2 at, float size, vec3 paint) {
    vec2 q = (p - at) / size;
    color = mix(color, vec3(0.004, 0.008, 0.02), box(q, vec2(0.0, 0.05), vec2(0.56, 0.06)) * 0.75);
    color = mix(color, vec3(0.006, 0.008, 0.015), box(vec2(abs(q.x), q.y), vec2(0.38, 0.12), vec2(0.11, 0.12)));
    float cabin = step(0.42, q.y) * step(q.y, 0.68) * step(abs(q.x), 0.4 - (q.y - 0.42) * 0.55);
    color = mix(color, paint * 0.7, cabin);
    float glass = step(0.45, q.y) * step(q.y, 0.63) * step(abs(q.x), 0.33 - (q.y - 0.42) * 0.55);
    color = mix(color, vec3(0.03, 0.14, 0.3), glass);
    color = mix(color, paint, box(q, vec2(0.0, 0.3), vec2(0.5, 0.14)));
    color = mix(color, paint * 0.45, box(q, vec2(0.0, 0.2), vec2(0.5, 0.045)));
    color = mix(color, vec3(0.42, 0.0, 0.012), box(vec2(abs(q.x), q.y), vec2(0.38, 0.33), vec2(0.085, 0.045)));
    return color;
  }

  vec3 tree(vec3 color, vec2 p, vec2 at, float size, float haze) {
    vec2 q = (p - at) / size;
    vec3 leaf = mix(vec3(0.005, 0.12, 0.1), vec3(0.45, 0.24, 0.12), haze);
    color = mix(color, leaf * 0.4, box(q, vec2(0.0, 0.12), vec2(0.06, 0.14)));
    float low = step(0.22, q.y) * step(abs(q.x), (0.95 - q.y) * 0.52);
    float high = step(0.62, q.y) * step(abs(q.x), (1.3 - q.y) * 0.42);
    float lit = step(q.x, 0.03);
    return mix(color, leaf * (0.7 + lit * 0.7), max(low, high));
  }

  void main() {
    // Coarse pixels, like the games it borrows from.
    vec2 pixels = vec2(320.0, 181.0);
    vec2 uv = (floor(vUv * pixels) + 0.5) / pixels;
    vec2 p = vec2(uv.x * ASPECT, uv.y);
    vec3 color;

    if (p.y > HORIZON) {
      float up = (p.y - HORIZON) / (1.0 - HORIZON);
      color = mix(vec3(1.0, 0.4, 0.1), vec3(0.1, 0.33, 0.62), smoothstep(0.0, 0.5, up));
      color = mix(color, vec3(0.008, 0.045, 0.2), smoothstep(0.4, 1.0, up));
      vec2 sun = p - vec2(ASPECT * 0.5 - uTurned * 0.25, HORIZON + 0.17);
      float gap = step(0.02 + max(0.0, -sun.y) * 0.12, mod(sun.y + 1.0, 0.045)) + step(0.02, sun.y);
      color = mix(color, mix(vec3(1.0, 0.3, 0.06), vec3(1.0, 0.8, 0.35), smoothstep(-0.15, 0.17, sun.y)), step(length(sun), 0.19) * min(1.0, gap));
      float far = 0.09 + hills(p.x + uTurned * 0.5, 1.0) * 0.07;
      color = mix(color, vec3(0.03, 0.12, 0.26), step(p.y - HORIZON, far));
      float near = 0.035 + hills(p.x * 1.4 + uTurned, 4.0) * 0.035;
      color = mix(color, vec3(0.008, 0.045, 0.11), step(p.y - HORIZON, near));
    } else {
      float t = p.y / HORIZON;
      float z = depth(t);
      float band = step(0.5, fract(z * 0.9 + uDistance));
      float haze = smoothstep(0.75, 1.0, t);
      float width = mix(0.62, 0.012, t);
      float x = (p.x - middle(t)) / width;
      vec3 grass = mix(vec3(0.008, 0.16, 0.13), vec3(0.012, 0.21, 0.16), band);
      vec3 road = mix(vec3(0.035, 0.05, 0.085), vec3(0.045, 0.062, 0.1), band);
      color = grass;
      color = mix(color, mix(vec3(0.9, 0.16, 0.08), vec3(0.85), band), step(abs(x), 1.12));
      color = mix(color, road, step(abs(x), 1.0));
      color = mix(color, vec3(0.8), step(abs(abs(x) - 0.33), 0.022) * band);
      color = mix(color, vec3(1.0, 0.42, 0.12), haze * 0.4);
    }

    // The far trees first. Every one belongs to a fixed spot along the road.
    for (int i = 9; i >= 0; i--) {
      float z = 0.64 + (float(i) + 1.0 - fract(uDistance * 0.5)) * 1.1;
      float t = 1.03 - 1.0 / z;
      float size = 0.62 / z;
      float haze = smoothstep(0.7, 1.0, t) * 0.8;
      float width = mix(0.62, 0.012, t);
      float id = floor(uDistance * 0.5) + float(i);
      float off = 1.55 + fract(sin(id * 12.9) * 43.7) * 0.9;
      color = tree(color, p, vec2(middle(t) - width * off, t * HORIZON), size, haze);
      color = tree(color, p, vec2(middle(t) + width * (off + 0.2), t * HORIZON), size * 0.9, haze);
    }

    // Cars to overtake, in alternating lanes.
    float lap = uDistance * 0.11;
    float z = 0.44 + (1.0 - fract(lap)) * 9.5;
    float t = 1.03 - 1.0 / z;
    float lane = mod(floor(lap), 2.0) * 2.0 - 1.0;
    float width = mix(0.62, 0.012, t);
    vec3 paint = lane > 0.0 ? vec3(0.02, 0.2, 0.85) : vec3(0.85);
    color = car(color, p, vec2(middle(t) + width * lane * 0.66, t * HORIZON), 0.4 / z, paint);

    float bump = step(0.5, fract(uDistance * 3.0)) * 0.004;
    color = car(color, p, vec2(ASPECT * 0.5 + uCurve * 0.09 - lane * 0.1 * smoothstep(0.45, 0.85, fract(lap)), 0.05 + bump), 0.36, vec3(0.9, 0.1, 0.05));

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`

export function createDrive() {
  const uniforms = { uDistance: { value: 3.3 }, uCurve: { value: 0.35 }, uTurned: { value: 0 } }
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms })
  return {
    material,
    /** `boost` from 0 to 1 is how far the console has come forward. */
    update(dt: number, boost: number) {
      uniforms.uDistance.value += dt * (1.6 + boost * 1.6)
      const d = uniforms.uDistance.value
      uniforms.uCurve.value = Math.sin(d * 0.16) * 0.7 + Math.sin(d * 0.37) * 0.3
      uniforms.uTurned.value = -Math.cos(d * 0.16) * 0.45
    },
  }
}

export type Drive = ReturnType<typeof createDrive>

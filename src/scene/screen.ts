import * as THREE from 'three'
import { createFight } from './fight'
import { createGame } from './game'

const vertexShader = /* glsl */ `
  #include <clipping_planes_pars_vertex>
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }
`

/** What the screen and the figure that comes out of it share. */
const PORTRAIT = /* glsl */ `
  uniform sampler2D uPortrait;
  uniform float uTime;
  uniform float uLoaded;
  uniform vec2 uSway;

  const float ASPECT = 1.7647;
  const float SCALE = 1.0;

  float ribbon(vec2 p, float offset, float speed, float width) {
    p.x -= uSway.x * 0.35;
    float y = 0.5 + offset * (1.0 + uSway.y * 0.5) + uSway.y * 0.12
      + sin(p.x * 2.1 + uTime * speed + offset * 9.0) * 0.17
      + sin(p.x * 4.7 - uTime * speed * 0.7 + offset * 5.0) * 0.06;
    float d = p.y - y;
    // Sharp on the upper edge, a long fade below it.
    return d > 0.0 ? exp(-d * 130.0) : exp(d / width);
  }

  float cutout(vec2 at) {
    // The jacket runs on past the right and bottom of the photo.
    float inside = step(0.0, at.x) * step(at.y, 1.0);
    // Drops the outermost pixels, which still hold some of the old background.
    return smoothstep(0.45, 1.0, texture2D(uPortrait, clamp(at, 0.0, 1.0)).a) * inside;
  }

  vec3 portrait(vec2 at) {
    vec3 person = texture2D(uPortrait, clamp(at, 0.0, 1.0)).rgb;
    float grey = dot(person, vec3(0.3, 0.6, 0.1));
    person = person * vec3(1.0, 0.98, 1.05) + vec3(0.01, 0.035, 0.1) * (1.0 - smoothstep(0.0, 0.3, grey));
    // Light from behind wraps around the edges and fades inwards: blue left, amber right.
    float left = 0.0;
    float right = 0.0;
    for (int i = 1; i <= 6; i++) {
      float reach = float(i) * 0.011;
      left += 1.0 - cutout(at - vec2(reach, -reach * 0.4));
      right += 1.0 - cutout(at + vec2(reach, reach * 0.4));
    }
    left = pow(left / 6.0, 1.6);
    right = pow(right / 6.0, 1.6);
    float catches = 0.12 + grey * 1.3;
    person += (vec3(0.15, 0.4, 1.0) * left + vec3(1.0, 0.48, 0.18) * right * 0.8) * catches;
    return person;
  }
`

/** Daniel on his own, for when he comes out of the screen. */
const figureShader = /* glsl */ `
  uniform float uOut;
  uniform float uSink;
  varying vec2 vUv;
${PORTRAIT}
  void main() {
    // Going down, he disappears behind the lower edge of the screen.
    vec2 at = vec2(vUv.x, vUv.y + uSink);
    vec3 color = portrait(at);
    vec2 p = vec2(vUv.x * SCALE + ASPECT - SCALE, vUv.y * SCALE);
    color += vec3(1.0, 0.42, 0.08) * ribbon(p, -0.36, 0.36, 0.1) * 0.3 * (1.0 - uOut);
    gl_FragColor = vec4(color, cutout(at) * uLoaded);
    #include <colorspace_fragment>
  }
`

/** Ribbons of light behind the logo and portrait, the brick game, or the stickmen. */
const fragmentShader = /* glsl */ `
  uniform sampler2D uOverlay;
  uniform float uOpacity;
  uniform float uPlay;
  uniform float uOn;
  uniform float uOut;
  uniform vec3 uPulse;
  uniform float uPulseAge;
  uniform float uFight;
  uniform sampler2D uFightImage;
  uniform sampler2D uBricks;
  uniform vec3 uGrid;
  uniform vec2 uSize;
  uniform vec2 uBall;
  uniform vec3 uPaddle;
  uniform vec2 uTrail[8];
  varying vec2 vUv;

  #include <clipping_planes_pars_fragment>

${PORTRAIT}
  float box(vec2 p, vec2 size, float radius) {
    vec2 q = abs(p) - size + radius;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  }

  float fill(float d) {
    return 1.0 - smoothstep(-0.5, 0.5, d / max(fwidth(d), 0.00001));
  }

  vec3 game(vec3 color, vec2 p) {
    vec2 at = vec2(p.x - uGrid.x, uGrid.y - p.y) / uGrid.z;
    vec2 cell = floor(at);
    vec2 inside = abs(fract(at) - 0.5);
    float live = 0.0;
    if (cell.x >= 0.0 && cell.y >= 0.0 && cell.x < uSize.x && cell.y < uSize.y) live = texelFetch(uBricks, ivec2(cell), 0).r;
    float q = max(inside.x, inside.y) - 0.45 * live;
    float edge = 0.0016 / uGrid.z;
    float across = (cell.x + 0.5) / uSize.x;
    vec3 tint = across < 0.5
      ? mix(vec3(0.16, 0.55, 1.0), vec3(0.2, 0.85, 0.7), across * 2.0)
      : mix(vec3(0.2, 0.85, 0.7), vec3(1.0, 0.52, 0.32), across * 2.0 - 1.0);
    tint *= 1.12 - cell.y * 0.07;
    if (live > 0.0 && live < 0.99) tint = mix(tint, vec3(1.0), 0.7);
    color = mix(color, tint, (1.0 - smoothstep(-edge, edge, q)) * step(0.01, live));

    for (int i = 7; i > 0; i--) {
      float f = 1.0 - float(i) / 8.0;
      color += vec3(0.35, 0.6, 1.0) * f * 0.22 * (1.0 - smoothstep(0.0, 0.013 * f + 0.002, length(p - uTrail[i])));
    }
    float d = length(p - uBall);
    color += vec3(0.3, 0.55, 1.0) * exp(-d * 45.0) * 0.6;
    color = mix(color, vec3(1.0), fill(d - 0.013));
    return mix(color, vec3(1.0), fill(box(p - uPaddle.xy, vec2(uPaddle.z, 0.011), 0.011)));
  }

  void main() {
    #include <clipping_planes_fragment>
    if (uFight > 0.5) {
      gl_FragColor = vec4(texture2D(uFightImage, vUv).rgb, uOpacity);
      #include <colorspace_fragment>
      return;
    }
    vec2 p = vec2(vUv.x * ASPECT, vUv.y);
    // The start screen leaves before the game comes in.
    float start = 1.0 - smoothstep(0.0, 0.5, uPlay);
    float playing = smoothstep(0.5, 1.0, uPlay);
    vec3 color = mix(vec3(0.008, 0.03, 0.1), vec3(0.015, 0.1, 0.3), vUv.y + sin(uTime * 0.2) * 0.1);
    color += vec3(0.04, 0.3, 0.95) * ribbon(p, 0.16, 0.42, 0.2) * 0.8;
    color += vec3(0.0, 0.55, 0.6) * ribbon(p, -0.06, 0.55, 0.15) * 0.65;
    color += vec3(1.0, 0.42, 0.08) * ribbon(p, -0.27, 0.36, 0.12) * 0.7;

    // A press sends a ring of the button's colour across the screen.
    float ring = length(p - vec2(ASPECT * 0.5, 0.5)) - uPulseAge * 1.7;
    color += uPulse * exp(-abs(ring) * 14.0) * max(0.0, 1.0 - uPulseAge) * 0.9 * start;

    // Daniel stands in front of the ribbons and catches their light.
    vec2 at = vec2(p.x - (ASPECT - SCALE), p.y) / SCALE;
    float body = cutout(at) * uLoaded * start * step(uOut, 0.0);
    vec3 person = portrait(at);
    vec3 behind = color + vec3(0.04, 0.26, 0.85) * exp(-length((at - vec2(0.48, 0.55)) * vec2(1.0, 0.8)) * 4.0) * 0.45 * start;
    color = mix(behind, person, body);
    // One ribbon passes in front, low over the jacket.
    color += vec3(1.0, 0.42, 0.08) * ribbon(p, -0.36, 0.36, 0.1) * 0.3 * body;

    vec4 overlay = texture2D(uOverlay, vUv);
    color = mix(color, overlay.rgb, overlay.a * start);
    if (playing > 0.0) color = mix(color, game(color * 0.2, p), playing);
    if (uOn < 1.0) {
      // Switching on: a bright line opens up into the picture.
      float open = smoothstep(0.25, 1.0, uOn);
      float edge = abs(vUv.y - 0.5) - open * 0.52;
      float line = exp(-abs(edge) * 60.0) * step(abs(vUv.x - 0.5), smoothstep(0.0, 0.3, uOn) * 0.5) * (1.0 - open);
      color = mix(vec3(0.004, 0.006, 0.012), color, step(edge, 0.0) * step(0.001, open)) + vec3(0.6, 0.8, 1.0) * line * step(0.001, uOn);
    }
    gl_FragColor = vec4(color, uOpacity);
    #include <colorspace_fragment>
  }
`

function overlayTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1920
  canvas.height = 1088
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  texture.premultiplyAlpha = false
  const draw = (logo?: HTMLImageElement) => {
    const g = canvas.getContext('2d')!
    g.clearRect(0, 0, 1920, 1088)
    g.fillStyle = 'rgb(8 8 11 / 0.55)'
    g.fillRect(0, 0, 1920, 62)
    g.fillStyle = '#ffffff'
    g.strokeStyle = '#ffffff'
    g.font = '600 34px "Onest Variable", sans-serif'
    g.textBaseline = 'middle'
    g.fillText('Daniel Verner', 34, 33)
    g.textAlign = 'right'
    g.fillText(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), 1790, 33)
    g.textAlign = 'left'
    g.lineWidth = 3
    g.strokeRect(1818, 19, 56, 27)
    g.fillRect(1824, 25, 38, 15)
    g.fillRect(1876, 26, 5, 13)
    if (logo) g.drawImage(logo, 150, 440, 560, (560 * logo.height) / logo.width)
    texture.needsUpdate = true
  }
  return { texture, draw }
}

/** Height of the screen in the console's own units. */
const HEIGHT = 2.267

export function createScreen(portraitSrc: string, logoSrc: string, still: boolean) {
  const game = createGame()
  const fight = createFight(still)
  const overlay = overlayTexture()
  const portrait = new THREE.Texture()
  portrait.colorSpace = THREE.SRGBColorSpace
  portrait.premultiplyAlpha = false
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    clipping: true,
    uniforms: {
      uOn: { value: 1 },
      uOut: { value: 0 },
      uPortrait: { value: portrait },
      uOverlay: { value: overlay.texture },
      uTime: { value: 0 },
      uLoaded: { value: 0 },
      uOpacity: { value: 1 },
      uPlay: { value: 0 },
      uSway: { value: new THREE.Vector2() },
      uPulse: { value: new THREE.Color() },
      uPulseAge: { value: 1 },
      uFight: { value: 0 },
      uFightImage: { value: fight.texture },
      ...game.uniforms,
    },
  })
  overlay.draw()

  // Turns and grows from the lower right corner of the screen, where the photo is cut off.
  const { uPortrait, uTime, uLoaded, uSway, uOut } = material.uniforms
  const figure = new THREE.Mesh(
    new THREE.PlaneGeometry(HEIGHT, HEIGHT).translate(-HEIGHT / 2, HEIGHT / 2, 0),
    new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: figureShader,
      transparent: true,
      depthWrite: false,
      uniforms: { uPortrait, uTime, uLoaded, uSway, uOut, uSink: { value: 0 } },
    }),
  )
  figure.renderOrder = 1
  figure.visible = false

  const load = (src: string) => new THREE.ImageLoader().loadAsync(src)
  Promise.all([load(portraitSrc), load(logoSrc), document.fonts.ready]).then(([image, logo]) => {
    portrait.image = image
    portrait.anisotropy = 8
    portrait.needsUpdate = true
    material.uniforms.uLoaded.value = 1
    overlay.draw(logo)
  }).catch(() => { /* The ribbons play without the portrait. */ })

  return {
    material,
    figure,
    game,
    fight,
    /** `play` fades from the start screen to the game, `fighting` shows the stickmen. */
    show(play: number, fighting: boolean) {
      material.uniforms.uPlay.value = play
      material.uniforms.uFight.value = fighting ? 1 : 0
    },
    /** Brings Daniel out of the screen: 0 is inside, 1 is all the way out. `sink` takes him down again. */
    emerge(out: number, sink: number, growth: number) {
      uOut.value = out
      figure.visible = out > 0 && sink < 1
      figure.material.uniforms.uSink.value = sink
      figure.scale.setScalar(1 + out * growth)
      figure.rotation.x = out * 0.38
    },
    /** The sticks and the cross bend the ribbons. */
    steer(x: number, y: number, dt: number) {
      material.uniforms.uSway.value.set(x, y)
      material.uniforms.uPulseAge.value = Math.min(1, material.uniforms.uPulseAge.value + dt * 1.1)
    },
    pulse(color: string) {
      material.uniforms.uPulse.value.set(color)
      material.uniforms.uPulseAge.value = 0
    },
    /** 0 is off, 1 is on. */
    power(value: number) {
      material.uniforms.uOn.value = value
    },
    update(time: number, opacity: number) {
      material.uniforms.uTime.value = time
      material.uniforms.uOpacity.value = opacity
    },
    dispose() {
      portrait.dispose()
      figure.geometry.dispose()
      figure.material.dispose()
      fight.dispose()
      game.dispose()
      overlay.texture.dispose()
    },
  }
}

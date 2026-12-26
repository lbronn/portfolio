import { required } from './dom.js';

const VERTEX = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAGMENT = `
precision highp float; // mediump breaks the sin-hash on many mobile GPUs
uniform sampler2D uPhoto;
uniform sampler2D uAlt;
uniform sampler2D uTrail;
uniform float uProgress;   // 0 = 3D model fully shown, 1 = photo fully shown
uniform vec3 uGlow;
uniform vec2 uPhotoOffset; // calibration knob so the photo's head sits on the 3D model's head
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) { v += amp * noise(p); p *= 2.0; amp *= 0.5; }
  return v;
}

void main() {
  vec4 photo = texture2D(uPhoto, vUv + uPhotoOffset);
  vec4 alt = texture2D(uAlt, vUv);

  // burn front sweeping through the noise field
  float n = fbm(vUv * vec2(4.2, 4.0) + 1.7);
  const float EDGE = 0.07;
  float front = uProgress * (1.0 + EDGE * 2.0) - EDGE;
  float revealed = 1.0 - smoothstep(front - EDGE * 0.35, front + EDGE * 0.35, n);
  float burnGlow = 1.0 - smoothstep(0.0, EDGE, abs(n - front));

  // cursor trail flips to the other layer with a ragged edge (alpha channel: 2D canvas uploads un-premultiplied)
  float trail = texture2D(uTrail, vUv).a + (n - 0.5) * 0.35;
  float trailMask = smoothstep(0.28, 0.55, trail);
  float trailGlow = pow(4.0 * trailMask * (1.0 - trailMask), 4.0) * 0.8; // thin rim only

  // only flip where the other layer has pixels, so the trail never punches holes
  float coverage = mix(photo.a, alt.a, revealed);
  float showPhoto = mix(revealed, 1.0 - revealed, trailMask * coverage);
  vec4 color = mix(vec4(alt.rgb * alt.a, alt.a), vec4(photo.rgb * photo.a, photo.a), showPhoto);
  float glow = clamp(burnGlow + trailGlow, 0.0, 1.0) * max(photo.a, alt.a);
  color.rgb += uGlow * glow;
  color.a = max(color.a, glow);
  gl_FragColor = color; // premultiplied, matches the context's premultipliedAlpha
}`;

/** @param {string} hex */
const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/**
 * @param {WebGLRenderingContext} gl
 * @param {GLenum} type
 * @param {string} source
 */
function compile(gl, type, source) {
  const shader = required(gl.createShader(type), 'a WebGL shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'shader compile failed');
  return shader;
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {number} unit
 * @param {TexImageSource} source
 */
function createTexture(gl, unit, source) {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  // NPOT-safe in WebGL1: clamp + linear, no mipmaps
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  return texture;
}

/**
 * The burn shaders, in use and fed with one quad that fills the canvas.
 * @param {WebGLRenderingContext} gl
 */
export function createBurnProgram(gl) {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'program link failed');
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  return program;
}

/**
 * The two pictures and the trail mask, ready to be drawn by the burn program.
 * @param {WebGLRenderingContext} gl
 * @param {WebGLProgram} program
 * @param {{ photo: HTMLImageElement, alt: HTMLImageElement, trail: HTMLCanvasElement, glow: string, photoOffset: number[] }} look
 */
export function createScene(gl, program, { photo, alt, trail, glow, photoOffset }) {
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); // image row 0 = top, GL v=0 = bottom
  createTexture(gl, 0, photo);
  createTexture(gl, 1, alt);
  const trailTexture = createTexture(gl, 2, trail);

  /** @param {string} name */
  const uniform = (name) => gl.getUniformLocation(program, name);
  gl.uniform1i(uniform('uPhoto'), 0);
  gl.uniform1i(uniform('uAlt'), 1);
  gl.uniform1i(uniform('uTrail'), 2);
  gl.uniform3fv(uniform('uGlow'), hexToRgb(glow));
  gl.uniform2fv(uniform('uPhotoOffset'), photoOffset);
  const uProgress = uniform('uProgress');

  return {
    uploadTrail() {
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, trailTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, trail);
    },
    /** @param {number} progress */
    draw(progress) {
      gl.uniform1f(uProgress, progress);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}

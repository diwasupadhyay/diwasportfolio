/* Draws a chart as stockinette. One instanced quad per stitch, all movement happens in the vertex shader. */
const VERT = `#version 300 es
precision highp float;
precision highp int;
uniform highp usampler2D uChart;
uniform ivec2 uGrid;
uniform vec2 uCell, uSize;
uniform float uLeft, uCalm;
uniform bool uLoops;
uniform vec4 uPointer;   // x, y, pull x, pull y in px
uniform vec3 uPoke;      // x, y, age in seconds
flat out uint vColour;
flat out float vLoose, vPull;
out vec2 vUv;
const vec2 Q[6] = vec2[6](vec2(0,0), vec2(1,0), vec2(0,1), vec2(0,1), vec2(1,0), vec2(1,1));
void main() {
  int col = gl_InstanceID % uGrid.x, row = gl_InstanceID / uGrid.x;
  int along = row % 2 == 0 ? col : uGrid.x - 1 - col;
  float order = float(row * uGrid.x + along);
  if (order >= uLeft) { gl_Position = vec4(2.0); return; }
  uint cell = texelFetch(uChart, ivec2(col, row), 0).r;
  vColour = cell & 7u;
  vPull = float(cell >> 3) / 31.0;
  if (uLoops && vPull == 0.0) { gl_Position = vec4(2.0); return; }
  vec2 q = Q[gl_VertexID % 6];
  vec2 home = (vec2(float(col), float(row)) + 0.5) * uCell;
  vec2 p = home;

  // the last rows before the loose edge sag and open up
  float edge = (uLeft - order) / float(uGrid.x);
  bool whole = uLeft >= float(uGrid.x * uGrid.y);
  vLoose = whole ? 0.0 : 1.0 - smoothstep(0.0, 3.0, edge);
  p.y += vLoose * uCell.y * (0.7 + 0.5 * sin(float(col) * 1.7));
  p.x += vLoose * uCell.x * 0.25 * sin(float(col) * 2.3 + float(row));

  // the push of a finger, and the ring a poke leaves behind
  vec2 d = home - uPointer.xy;
  float near = exp(-dot(d, d) / 11000.0);
  p += near * (uPointer.zw + d * 0.3 * uCalm);
  float reach = length(home - uPoke.xy);
  float ring = reach - uPoke.z * 620.0;
  p += normalize(home - uPoke.xy + 0.01) * smoothstep(0.0, 60.0, reach) * exp(-ring * ring / 2600.0) * 16.0 * exp(-uPoke.z * 2.4) * uCalm;

  vec2 size = uCell * vec2(1.06, 2.05);
  if (uLoops) { // a claw has dragged this one out into a loop
    size *= vec2(1.0 + 0.5 * vPull, 1.0 + 1.5 * vPull);
    p.x += sin(float(col * 7 + row * 3)) * uCell.x * 0.7 * vPull;
    p.y += uCell.y * 1.1 * vPull;
  }
  vUv = q;
  p += (q - vec2(0.5, 0.42)) * size;
  vec2 clip = p / uSize * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
flat in uint vColour;
flat in float vLoose, vPull;
uniform bool uLoops;
in vec2 vUv;
uniform vec3 uInk[6];
uniform vec3 uShade[6];
out vec4 colour;
// one leg of the V: a fat leaning drop
float leg(vec2 p, float side) {
  p.x = (p.x - 0.5) * side;
  vec2 c = p - vec2(0.245, 0.45);
  c.x -= (0.5 - p.y) * 0.42;
  return length(c * vec2(4.35, 2.15)) - 1.0;
}
void main() {
  float d = min(leg(vUv, 1.0), leg(vUv, -1.0));
  float aa = fwidth(d);
  int k = int(vColour);
  float body = 1.0 - smoothstep(-aa, aa, d);
  // gaps between stitches show the back of the fabric, unless the row has come loose
  float back = vUv.y > 0.12 && vUv.y < 0.75 && !uLoops ? 1.0 - step(0.15, vLoose) : 0.0;
  float a = max(body, back);
  if (a < 0.02) discard;
  float x = abs(vUv.x - 0.5);
  float ply = step(0.72, fract(vUv.y * 3.0 + x * 5.2));
  float rim = smoothstep(-0.42 - aa, -0.42, d);
  vec3 c = mix(uInk[k], uShade[k], max(rim * 0.55, ply * 0.32));
  c = mix(uShade[k] * 0.86, c, body);
  if (!uLoops) c = mix(c, uShade[k] * 0.72, step(0.02, vPull) * min(1.0, vPull * 2.0));
  colour = vec4(c * a, a);
}`;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const INK = ['#f0405e', '#f8f7f2', '#0b3b30', '#ffc83d', '#cfe2f4', '#b81f41'].flatMap(hex);
const SHADE = ['#c9284a', '#dad8ce', '#062620', '#d99c14', '#9dbdd9', '#97142f'].flatMap(hex);

export function createFabric(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Knit shader failed', gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  const at = (name) => gl.getUniformLocation(program, name);
  const u = Object.fromEntries(['uGrid', 'uCell', 'uSize', 'uLeft', 'uCalm', 'uLoops', 'uPointer', 'uPoke'].map((n) => [n, at(n)]));
  gl.uniform3fv(at('uInk'), INK);
  gl.uniform3fv(at('uShade'), SHADE);
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  return {
    resize(width, height, ratio) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.uSize, width, height);
    },
    draw(chart, cell, { left, moving, pointer, poke, fresh, loops }) {
      if (fresh) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, chart.cols, chart.rows, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, chart.cells);
      gl.uniform2i(u.uGrid, chart.cols, chart.rows);
      gl.uniform2f(u.uCell, cell.w, cell.h);
      gl.uniform1f(u.uLeft, left);
      gl.uniform1f(u.uCalm, moving ? 1 : 0);
      gl.uniform4f(u.uPointer, ...pointer);
      gl.uniform3f(u.uPoke, ...poke);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const count = Math.min(Math.ceil(left / chart.cols + 1) * chart.cols, chart.cols * chart.rows);
      for (const pass of loops ? [0, 1] : [0]) {
        gl.uniform1i(u.uLoops, pass);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count);
      }
    },
  };
}

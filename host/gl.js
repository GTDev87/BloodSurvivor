// The picture, drawn by the graphics card (WebGL 2): lights at the low resolution; sprites and the dark around the edges with every low pixel divided into `fine` by `fine` parts; then all is enlarged.
// Each sprite keeps its large pixels, but may stand between those of its neighbours. If everything kept to one grid, whatever moves would jerk: a hunter walks 1.3 low pixels in a sixtieth of a second.
// In the pictures before the last row 0 is the top one, so gl_FragCoord counts from the upper left.

const HEAD = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n';
// The usual 4x4 pattern as thresholds in 0..1. `steps` gives flat bands with a dithered seam between them.
const DITHER = `
float threshold(ivec2 p) { p &= 3; int q = p.x ^ p.y; return (float(((q & 1) << 3) | ((p.y & 1) << 2) | (q & 2) | (p.y >> 1)) + .5) / 16.; }
float steps(float v, float n, float seam, ivec2 p) { return floor(v * n + .5 + (threshold(p) - .5) * seam) / n; }`;
// The four corners of a quad, 0 or 1, in a buffer of their own: without a list at place 0 that counts by vertices Firefox on a Mac falls back to something slow.
const CORNER = 'layout(location = 0) in vec2 corner;\n', SHEET = HEAD + CORNER + 'void main() { gl_Position = vec4(corner * 2. - 1., 0, 1); }';
// Sizes and lights keep to whole low pixels, places of sprites to the parts of one. Halves are not cut exactly at .5: neighbours whose places were reckoned separately would part there.
const WHOLE = 'vec2 whole(vec2 v) { return floor(v + .503); }\n';

const LIGHTS = [HEAD + CORNER + WHOLE + `
layout(location = 1) in vec3 place; layout(location = 2) in vec3 color; uniform vec2 view; flat out vec3 disc, hue;
void main() { disc = vec3(whole(place.xy), place.z); hue = color; gl_Position = vec4((disc.xy + (corner * 2. - 1.) * ceil(place.z)) / view * 2. - 1., 0, 1); }`, HEAD + DITHER + `
flat in vec3 disc, hue; out vec4 o;
void main() {
  vec2 d = gl_FragCoord.xy - disc.xy; float t = 1. - dot(d, d) / (disc.z * disc.z); if (t <= 0.) discard;
  o = vec4(hue * steps(t * t, 6., .55, ivec2(floor(d))) * .5, 0); // the pattern sticks to its light, so nothing flickers when it moves. Half, so that lights add up to 2
}`];
const SPRITES = [HEAD + CORNER + WHOLE + `
layout(location = 1) in vec4 place; layout(location = 2) in vec4 cut; layout(location = 3) in vec4 how; layout(location = 4) in vec2 blink;
uniform vec2 view; uniform int fine; flat out vec4 box; flat out vec2 spin; flat out ivec4 edge; flat out vec4 mode; flat out vec4 flash;
void main() {
  vec2 size = whole(abs(place.zw)), from = whole((place.xy - size * .5) * float(fine)) / float(fine), r = vec2(cos(how.x), sin(how.x));
  vec2 d = (corner - .5) * (how.x == 0. ? size : size + 2.), p = from + size * .5 + vec2(r.x * d.x - r.y * d.y, r.y * d.x + r.x * d.y); // turned, its pixels stand out over its edges
  gl_Position = vec4(p / view * 2. - 1., 0, 1); box = vec4(from, size * (step(0., place.zw) * 2. - 1.)); spin = r; edge = ivec4(cut);
  int t = int(blink.y); mode = how; flash = vec4(vec3(t >> 16, t >> 8 & 255, t & 255) / 255., blink.x);
}`, HEAD + `
flat in vec4 box; flat in vec2 spin; flat in ivec4 edge; flat in vec4 mode; flat in vec4 flash; uniform sampler2D atlas, lights; uniform vec3 night; uniform int fine; out vec4 o;
void main() {
  // The middle of the low pixel, counted from the corner of the sprite, turned back onto its picture.
  vec2 d = floor(gl_FragCoord.xy / float(fine) - box.xy) + .5 - abs(box.zw) * .5, at = vec2(spin.x * d.x + spin.y * d.y, spin.x * d.y - spin.y * d.x) / box.zw + .5;
  if (at.x < 0. || at.y < 0. || at.x >= 1. || at.y >= 1.) discard;
  vec4 t = texelFetch(atlas, edge.xy + min(ivec2(at * vec2(edge.zw)), edge.zw - 1), 0); if (t.a < .5) discard;
  vec3 light = t.a > .9 ? mix(vec3(1), night + texelFetch(lights, ivec2(gl_FragCoord.xy) / fine, 0).rgb * 2., mode.w) : vec3(1);
  o = vec4(mix(min(t.rgb * light, 1.), flash.rgb, flash.a) * mode.y, mode.y * (1. - mode.z));
}`];
const EDGES = [SHEET, HEAD + DITHER + `
uniform vec2 view; uniform vec3 vignette; uniform float hurt, dim; uniform int fine; out vec4 o;
void over(vec3 c, float a) { o = vec4(mix(o.rgb, c, a), 1. - (1. - o.a) * (1. - a)); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) / fine; vec2 c = vec2(p) + .5, q = c / view * 2. - 1.; o = vec4(0);
  over(vignette, steps(smoothstep(.55, 1.9, dot(q, q)), 10., 1., p) * .9);
  vec2 near = min(c, view - c); float e = max(0., 1. - min(near.x, near.y) / (min(view.x, view.y) * .2)) * .8 + .5 * smoothstep(1., 2., dot(q, q));
  over(vec3(.72, .03, .07), steps(min(e * e * hurt, 1.), 8., 1., p) * .7);
  over(vec3(0), dim * .72);
}`];
const LARGE = [SHEET, HEAD + `
uniform sampler2D low; uniform ivec2 size, from; uniform int k, fine, high; out vec4 o;
void main() {
  ivec2 d = ivec2(int(gl_FragCoord.x), high - 1 - int(gl_FragCoord.y)) - from, p = d * fine / k; // where k is no multiple of fine the parts differ in size, but any fine of them in a row are one low pixel
  o = d.x < 0 || d.y < 0 || p.x >= size.x || p.y >= size.y ? vec4(0, 0, 0, 1) : vec4(texelFetch(low, p, 0).rgb, 1);
}`];

/** Null without WebGL 2. */
export function open(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!gl) return null;
  let P = null, atlas = null, page = null, sprites, lights, sheet, lit, low, view = null;

  function program([vertex, fragment]) {
    const p = gl.createProgram(), at = {}; for (const [kind, words] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, words); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (gl.isContextLost()) return { p, at }; throw Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('')); }
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const { name } = gl.getActiveUniform(p, i); at[name] = gl.getUniformLocation(p, name); } return { p, at };
  }
  const corners = () => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return v; };
  /** A list of quads that is written anew for every picture. `sizes`: how many numbers each attribute takes. */
  function quads(sizes) {
    const v = corners(), b = gl.createBuffer(), stride = sizes.reduce((a, n) => a + n); let from = 0; gl.bindBuffer(gl.ARRAY_BUFFER, b);
    sizes.forEach((n, i) => { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, stride * 4, from * 4); gl.vertexAttribDivisor(i + 1, 1); from += n; });
    return (list) => { if (!list.length) return; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, list, gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length / stride); };
  }
  const cover = () => { gl.bindVertexArray(sheet); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  function texture(w, h) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t;
  }
  const target = (w, h) => { const t = texture(w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; };
  const drop = (o) => { if (o) { gl.deleteFramebuffer(o.f); gl.deleteTexture(o.t); } };
  const use = (o, w, h, { p, at }) => { gl.bindFramebuffer(gl.FRAMEBUFFER, o); gl.viewport(0, 0, w, h); gl.useProgram(p); return at; };
  const look = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };

  function begin() {
    P = [LIGHTS, SPRITES, EDGES, LARGE].map(program); sprites = quads([4, 4, 4, 2]); lights = quads([3, 3]); sheet = corners(); gl.enable(gl.BLEND); gl.clearColor(0, 0, 0, 1); lit = low = atlas = null;
    gl.useProgram(P[1].p); gl.uniform1i(P[1].at.lights, 1); if (page) paper(); if (view) size(view);
  }
  function paper() { const { pixels, side } = page; gl.deleteTexture(atlas); gl.activeTexture(gl.TEXTURE0); atlas = texture(side, side); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, side, side, gl.RGBA, gl.UNSIGNED_BYTE, pixels); }
  function size(v) {
    if (canvas.width !== v.W || canvas.height !== v.H) { canvas.width = v.W; canvas.height = v.H; } if (low && view.w === v.w && view.h === v.h && view.fine === v.fine) { view = v; return; }
    view = v; if (!P) return; drop(lit); drop(low); gl.activeTexture(gl.TEXTURE0); lit = target(v.w, v.h); low = target(v.w * v.fine, v.h * v.fine);
  }
  // A phone clears up behind a page that is not looked at, a driver starts anew: then everything is made again.
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); P = null; }); canvas.addEventListener('webglcontextrestored', begin); begin();

  return {
    size,
    /** Copies the pixels: they are needed again when the card was lost. */
    atlas(pixels, side) { page = { pixels: pixels.slice(), side }; if (P) paper(); },
    draw(spriteList, lightList, [w, h, r, g, b, hurt, dim, ...vignette], now) {
      if (!P || !low || !atlas) return; const f = view.fine, wide = view.w * f, high = view.h * f; let at = use(lit.f, view.w, view.h, P[0]); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.blendFunc(gl.ONE, gl.ONE); gl.uniform2f(at.view, w, h); lights(lightList);
      at = use(low.f, wide, high, P[1]); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      look(1, lit.t); look(0, atlas); gl.uniform2f(at.view, w, h); gl.uniform3f(at.night, r, g, b); gl.uniform1i(at.fine, f); sprites(spriteList);
      at = use(low.f, wide, high, P[2]); gl.uniform2f(at.view, w, h); gl.uniform1i(at.fine, f); gl.uniform3fv(at.vignette, vignette); gl.uniform1f(at.hurt, hurt * (0.75 + 0.25 * Math.sin(now / 90))); gl.uniform1f(at.dim, dim); cover();
      at = use(null, view.W, view.H, P[3]); gl.blendFunc(gl.ONE, gl.ZERO); look(0, low.t); gl.uniform2i(at.size, wide, high); gl.uniform1i(at.fine, f); gl.uniform2i(at.from, view.x, view.y); gl.uniform1i(at.k, view.k); gl.uniform1i(at.high, view.H); cover();
    },
  };
}

// Hero light plane: an original WebGL surface written for this site, after the
// "real HTML with WebGL over it" idea in DavidHDev/canvas-ui and the editorial
// shader studies in MengTo/threeui. No code copied from either repo.
const VERT = 'attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
const FRAG = [
  'precision highp float;',
  'uniform sampler2D uTex; uniform vec2 uRes, uImg, uMouse, uFocal; uniform float uTime, uScroll, uHover; uniform vec3 uTint;',
  'varying vec2 vUv;',
  'float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
  'vec2 cover(vec2 uv){ float rs = uRes.x / uRes.y; float ri = uImg.x / uImg.y; vec2 s = rs > ri ? vec2(1.0, ri / rs) : vec2(rs / ri, 1.0); return (uv - 0.5) * s + 0.5 + (uFocal - 0.5) * (1.0 - s); }',
  'void main(){',
  '  vec2 uv = vUv; uv.y = 1.0 - uv.y;',
  '  vec2 c = uv - 0.5; c *= 1.0 - 0.07 * uScroll; uv = c + 0.5 + vec2(0.0, -0.03 * uScroll);',
  '  vec2 m = vec2(uMouse.x, 1.0 - uMouse.y); vec2 d = uv - m; d.x *= uRes.x / uRes.y; float r = length(d);',
  '  float w = exp(-r * r * 16.0) * uHover;',
  '  uv += normalize(d + 1e-5) * w * 0.010 * sin(r * 38.0 - uTime * 1.6);',
  '  uv += vec2(sin(uv.y * 5.0 + uTime * 0.32), cos(uv.x * 4.0 - uTime * 0.27)) * 0.0022;',
  '  vec3 col = texture2D(uTex, cover(uv)).rgb;',
  '  float band = dot(vUv, normalize(vec2(1.0, 0.55)));',
  '  float sweep = fract(uTime * 0.03) * 2.4 - 0.7;',
  '  float sheen = exp(-pow((band - sweep) * 5.0, 2.0));',
  '  col += sheen * 0.06 * vec3(1.0, 0.97, 0.9);',
  '  col += exp(-r * r * 5.0) * 0.07 * uHover * vec3(1.0, 0.96, 0.88);',
  '  float l = dot(col, vec3(0.299, 0.587, 0.114));',
  '  col = mix(col, col * mix(vec3(1.0), uTint * 1.7, 0.4), (1.0 - l) * 0.2);',
  '  col *= 1.0 - 0.38 * pow(length(vUv - 0.5) * 1.3, 2.2);',
  '  col += (hash(vUv * uRes + fract(uTime)) - 0.5) * 0.022;',
  '  gl_FragColor = vec4(col, 1.0);',
  '}'
].join('\n');

export function createHeroSurface(canvas, src, { focal = [0.55, 0.42], reduced = false } = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const sh = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  } catch { return null; }
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(prog, n);
  const u = { res: U('uRes'), img: U('uImg'), mouse: U('uMouse'), focal: U('uFocal'), time: U('uTime'), scroll: U('uScroll'), hover: U('uHover'), tint: U('uTint') };
  gl.uniform2f(u.focal, focal[0], focal[1]);
  const tex = gl.createTexture();
  const state = { ready: false, visible: true, scroll: 0, tint: [0.13, 0.37, 0.65], mx: 0.6, my: 0.45, tx: 0.6, ty: 0.45, hover: 0, th: 0 };
  let raf = 0, t0 = performance.now(), onReady = () => {};

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(u.res, w, h);
  };
  const draw = (now) => {
    resize();
    state.mx += (state.tx - state.mx) * 0.08; state.my += (state.ty - state.my) * 0.08; state.hover += (state.th - state.hover) * 0.06;
    gl.uniform1f(u.time, reduced ? 12.0 : (now - t0) / 1000);
    gl.uniform2f(u.mouse, state.mx, state.my);
    gl.uniform1f(u.hover, reduced ? 0 : state.hover);
    gl.uniform1f(u.scroll, state.scroll);
    gl.uniform3f(u.tint, state.tint[0], state.tint[1], state.tint[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = (now) => { raf = 0; if (!state.ready) return; draw(now); if (state.visible && !reduced) raf = requestAnimationFrame(loop); };
  const kick = () => { if (!raf && state.ready) raf = requestAnimationFrame(loop); };

  const img = new Image(); img.decoding = 'async'; img.src = src;
  img.decode().then(() => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.uniform2f(u.img, img.naturalWidth, img.naturalHeight);
    state.ready = true; draw(performance.now()); onReady(); kick();
  }).catch(() => {});

  const host = canvas.parentElement.parentElement;
  host.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const r = canvas.getBoundingClientRect(); state.tx = (e.clientX - r.left) / r.width; state.ty = (e.clientY - r.top) / r.height; state.th = 1; kick(); });
  host.addEventListener('pointerleave', () => { state.th = 0; });
  new IntersectionObserver(([en]) => { state.visible = en.isIntersecting; if (state.visible) kick(); }).observe(canvas);
  addEventListener('resize', () => { if (state.ready) { draw(performance.now()); } });

  return {
    set scroll(v) { state.scroll = v; if (reduced && state.ready) draw(performance.now()); },
    set tint(rgb) { state.tint = rgb; if (reduced && state.ready) draw(performance.now()); },
    onReady(fn) { onReady = fn; if (state.ready) fn(); },
  };
}

/* The moving figure: about 28,000 points sampled from a rigged human body,
   posed on the graphics card. It runs in the hero, then stands still in the
   "Where does it hurt?" section. Warm colour marks pain, cool colour is relief. */
(() => {
  const cv = document.getElementById('figure');
  const gl = cv.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  const F = (window.Figure = { ready: false, area: null, drag: 0, onframe: null, playing: false });
  if (!gl) { document.documentElement.classList.add('no-gl'); return; }

  const qs = new URLSearchParams(location.search);
  const small = innerWidth < 900 || matchMedia('(pointer:coarse)').matches;
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches && qs.get('motion') !== 'full';
  F.playing = !reduce;
  F.reduce = reduce;

  const VS = `#version 300 es
  precision highp float; precision highp sampler2D; precision highp int;
  layout(location=0) in vec3 p; layout(location=1) in vec3 n;
  layout(location=2) in uvec4 bi; layout(location=3) in vec4 bw;
  uniform sampler2D T; uniform vec4 uF; // rowA rowB mixAB count
  uniform vec3 uG;                      // rowC rowD mixCD  (second clip)
  uniform float uBlend, uRot, uS, uPt, uAlpha, uPre, uDx; uniform vec2 uC, uR; uniform vec4 uHeat;
  out vec4 c;
  mat3x4 row(int r,int b){ return mat3x4(texelFetch(T,ivec2(b*3,r),0),texelFetch(T,ivec2(b*3+1,r),0),texelFetch(T,ivec2(b*3+2,r),0)); }
  mat3x4 pose(int b){
    mat3x4 a=row(int(uF.x),b)*(1.-uF.z)+row(int(uF.y),b)*uF.z;
    if(uBlend>0.){ mat3x4 d=row(int(uG.x),b)*(1.-uG.z)+row(int(uG.y),b)*uG.z; a=a*(1.-uBlend)+d*uBlend; }
    return a; }
  void main(){
    vec3 b=p*2.2;
    mat3x4 m=pose(int(bi.x))*bw.x+pose(int(bi.y))*bw.y+pose(int(bi.z))*bw.z+pose(int(bi.w))*bw.w;
    vec3 w=vec4(b,1.)*m; vec3 k=normalize(vec4(n,0.)*m);
    float s=sin(uRot),co=cos(uRot);
    w=vec3(w.x*co+w.z*s,w.y-.9,-w.x*s+w.z*co); k=vec3(k.x*co+k.z*s,k.y,-k.x*s+k.z*co);
    w.x+=uDx;
    float f=6./(6.-w.z);
    vec2 px=uC+vec2(w.x,-w.y)*uS*f;
    gl_Position=vec4(px.x/uR.x*2.-1.,1.-px.y/uR.y*2.,-w.z*.3+uPre*.006,1.);
    float face=k.z, rim=pow(1.-clamp(face,0.,1.),1.6);
    float h=exp(-dot(b-uHeat.xyz,b-uHeat.xyz)/.0075)*uHeat.w;
    float hs=exp(-dot(b-uHeat.xyz,b-uHeat.xyz)/.024)*uHeat.w;
    float lit=.5+.5*dot(k,normalize(vec3(-.5,.75,.45)));
    vec3 col=mix(vec3(.05,.40,.42),vec3(.62,.96,.88),clamp(lit*.65+rim*.55,0.,1.));
    col=mix(col,vec3(1.,.42,.26),clamp(hs*1.25,0.,1.)); col=mix(col,vec3(1.,.86,.55),clamp(h*h*1.1,0.,1.));
    float a=face<-.05?0.:(.34+rim*.5+lit*.25+hs*.5)*uAlpha;
    c=vec4(col*a,a);
    if(uPre>.5){ // solid under-layer: a dark glass body lit from the left
      vec3 g=mix(vec3(.012,.13,.155),vec3(.07,.47,.47),pow(lit,2.2)); g+=vec3(.20,.52,.48)*pow(1.-clamp(face,0.,1.),2.6);
      g=mix(g,vec3(.93,.30,.17),clamp(hs*1.05,0.,.92)); g=mix(g,vec3(1.,.70,.36),clamp(h*.95,0.,1.));
      c=vec4(g,1.)*uAlpha; }
    gl_PointSize=uPre>.5?(face<-.05?0.:uS*uPt*f):uPt*f*(1.+hs*.55);
    if(a==0.&&uPre<.5||face<-.05) gl_Position=vec4(9.,9.,9.,1.);
  }`;
  const FS = `#version 300 es
  precision mediump float; in vec4 c; out vec4 o; uniform float uS2;
  void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; o=uS2>.5?c:c*smoothstep(.5,.34,d); }`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const U = {}; ['T', 'uF', 'uG', 'uBlend', 'uRot', 'uS', 'uPt', 'uAlpha', 'uPre', 'uDx', 'uC', 'uR', 'uHeat', 'uS2'].forEach(k => (U[k] = gl.getUniformLocation(pr, k)));

  const slotA = document.getElementById('slot-hero'), slotB = document.getElementById('slot-map');
  const tag = document.getElementById('tag');
  let M, W = 0, H = 0, D = 1, t = 0, last = 0, rot = Math.PI / 2, heat = 0, area = null, busy = false, dirty = true, slow = 0, count;
  const lerp = (a, b, k) => a + (b - a) * k, cl = x => Math.max(0, Math.min(1, x));

  // Areas used by both scenes: where the heat sits (bind pose) and which way to turn
  const AREAS = (F.AREAS = {
    head: { off: [0, .06, .08], rot: -.35, j: 'head' }, neck: { off: [0, .0, -.05], rot: 2.7, j: 'neck' },
    shoulder: { off: [-.035, .02, .045], rot: .45, j: 'shoulder' }, wrist: { off: [0, 0, 0], rot: .7, j: 'wrist' },
    back: { off: [0, .03, -.11], rot: Math.PI + .35, j: 'back' }, hip: { off: [-.05, 0, .06], rot: .55, j: 'hip' },
    knee: { off: [0, 0, .04], rot: .5, j: 'knee' }, ankle: { off: [0, -.01, .0], rot: .8, j: 'ankle' },
  });
  const TOUR = [['knee', 'Knee'], ['shoulder', 'Shoulder'], ['ankle', 'Ankle'], ['hip', 'Hip']];

  Promise.all([fetch('assets/data/body.json').then(r => r.json()), fetch('assets/data/body.bin').then(r => r.arrayBuffer())]).then(([m, b]) => {
    M = m; count = small ? 16000 : M.n;
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(b, 0, M.n * 20), gl.STATIC_DRAW);
    [0, 1, 2, 3].forEach(i => gl.enableVertexAttribArray(i));
    gl.vertexAttribPointer(0, 3, gl.SHORT, true, 20, 0); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 20, 8);
    gl.vertexAttribIPointer(2, 4, gl.UNSIGNED_BYTE, 20, 12); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 20, 16);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, M.bones * 3, M.rows, 0, gl.RGBA, gl.HALF_FLOAT, new Uint16Array(b, M.n * 20));
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);
    F.ready = true; size(); document.documentElement.classList.add('fig-ready'); kick();
  }).catch(e => { console.error(e); document.documentElement.classList.add('no-gl'); });

  function size() {
    D = Math.min(devicePixelRatio || 1, small ? 1.5 : 2) * (slow > 40 ? .7 : 1);
    const w = cv.clientWidth, h = cv.clientHeight;
    if (Math.round(w * D) !== cv.width || Math.round(h * D) !== cv.height) { cv.width = Math.round(w * D); cv.height = Math.round(h * D); }
    W = w; H = h; dirty = true;
  }
  const frame = (clip, time) => { const c = M.clips[clip], x = ((time / c.dur) % 1 + 1) % 1 * c.frames, i = Math.floor(x) % c.frames; return [c.row + i, c.row + (i + 1) % c.frames, x - Math.floor(x), i, (i + 1) % c.frames]; };

  function draw(now) {
    busy = false;
    const dt = Math.max(0, Math.min(.05, (now - last) / 1000 || .016)); last = now;
    const cr = cv.getBoundingClientRect();
    if (cr.bottom < 0 || document.hidden) return;
    if (F.playing) { t += dt; if (dt > .034) { if (++slow === 41) size(); } }

    const a = slotA.getBoundingClientRect(), b = slotB.getBoundingClientRect();
    // 0 while the hero is in view, 1 once the body map has arrived
    // (on phones the two scenes are far apart, so the figure switches instead of travelling)
    const raw = W <= 760 ? +(b.top - cr.top < H) : cl(1 - (b.top - cr.top - H * .12) / (H * .72)), k = raw * raw * (3 - 2 * raw);
    F.k = k;
    const cx = lerp(a.left + a.width / 2, b.left + b.width / 2, k) - cr.left, cy = lerp(a.top + a.height / 2, b.top + b.height / 2, k) - cr.top;
    const S = lerp(Math.min(a.height / 1.95, a.width / .95), Math.min(b.height / 1.98, b.width / 1.0), k);

    // choose the hot area
    let name, inten;
    const cyc = 4.6, ti = Math.floor(t / cyc) % TOUR.length, tp = (t % cyc) / cyc;
    if (k < .55) { name = TOUR[ti][0]; inten = F.playing ? Math.sin(Math.PI * cl(tp * 1.15)) ** .7 : 1; inten *= 1 - k * 1.8; }
    else { name = F.area || 'knee'; inten = F.playing ? .86 + .14 * Math.sin(t * 3) : 1; }
    if (!F.playing) { area = name; heat = inten; }
    else if (name !== area) { heat = F.playing ? Math.max(0, heat - dt * 5) : 0; if (heat < .03) area = name; }
    else heat = F.playing ? heat + (inten - heat) * Math.min(1, dt * 6) : inten;
    if (!area) area = name;
    const A = AREAS[area], bj = M.bind[A.j];

    const want = lerp(Math.PI / 2 - .32, AREAS[F.area || 'knee'].rot, k) + F.drag * k;
    let diff = want - rot; rot += F.playing ? diff * Math.min(1, dt * 5) : diff;

    const run = frame('run', F.playing || t ? t * .82 : .12), idle = frame('idle', t);
    const blend = cl((k - .15) / .6);

    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(U.uR, W, H); gl.uniform2f(U.uC, cx, cy); gl.uniform1f(U.uS, S); gl.uniform1f(U.uRot, rot);
    gl.uniform3f(U.uG, idle[0], idle[1], idle[2]); gl.uniform1f(U.uBlend, blend);
    const base = Math.max(1.5, S / 190) * D;

    // chronophotography trail: earlier moments of the same stride
    gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    const trail = 1 - cl(k * 2.6);
    if (trail > 0) {
      gl.uniform4f(U.uHeat, 0, 0, 0, 0); gl.uniform1f(U.uPre, 0);
      for (let g = small ? 3 : 5; g > 0; g--) {
        const f = frame('run', (t ? t * .82 : .12) - g * .115);
        gl.uniform4f(U.uF, f[0], f[1], f[2], 0); gl.uniform1f(U.uDx, -g * .36); gl.uniform1f(U.uPt, base * .85);
        gl.uniform1f(U.uAlpha, trail * .34 * (1 - g / 6.5)); gl.drawArrays(gl.POINTS, 0, small ? 2600 : 5200);
      }
    }
    gl.uniform4f(U.uF, run[0], run[1], run[2], 0); gl.uniform1f(U.uDx, 0);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND); gl.uniform1f(U.uS2, 1); gl.uniform1f(U.uPre, 1); gl.uniform1f(U.uAlpha, 1);
    gl.uniform1f(U.uPt, (small ? .034 : .0235) * D); gl.uniform4f(U.uHeat, bj[0] + A.off[0], bj[1] + A.off[1], bj[2] + A.off[2], heat); gl.drawArrays(gl.POINTS, 0, count);
    gl.enable(gl.BLEND); gl.uniform1f(U.uS2, 0); gl.depthMask(false); gl.uniform1f(U.uPre, 0); gl.uniform1f(U.uPt, base);
    gl.uniform4f(U.uHeat, bj[0] + A.off[0], bj[1] + A.off[1], bj[2] + A.off[2], heat); gl.drawArrays(gl.POINTS, 0, count); gl.depthMask(true);

    // screen position of each joint, for labels and hotspots
    const R = M.clips.run.joints, I = M.clips.idle.joints;
    const pos = j => {
      const v = [0, 1, 2].map(i => lerp(lerp(R[run[3]][j][i], R[run[4]][j][i], run[2]), lerp(I[idle[3]][j][i], I[idle[4]][j][i], idle[2]), blend));
      const s = Math.sin(rot), c = Math.cos(rot), x = v[0] * c + v[2] * s, z = -v[0] * s + v[2] * c, f = 6 / (6 - z);
      return [cx + x * S * f, cy - (v[1] - .9) * S * f];
    };
    const lab = TOUR.find(x => x[0] === area);
    if (k < .3 && lab) { const q = pos(A.j); tag.style.transform = `translate(${q[0]}px,${q[1]}px)`; tag.style.opacity = heat > .35 ? 1 : 0; if (tag.firstChild.textContent !== lab[1]) tag.firstChild.textContent = lab[1]; }
    else tag.style.opacity = 0;
    if (F.onframe) F.onframe(pos, k, cr, b);
    dirty = false;
    if (F.playing) kick();
  }
  function kick() { if (!busy && F.ready) { busy = true; requestAnimationFrame(draw); } }
  F.kick = kick;
  addEventListener('scroll', kick, { passive: true }); addEventListener('resize', () => { size(); kick(); });
  document.addEventListener('visibilitychange', () => { last = performance.now(); kick(); });
  F.toggle = () => { F.playing = !F.playing; last = performance.now(); kick(); return F.playing; };
})();

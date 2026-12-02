// The running system: a WebGL2 replay of three real results on the home page.
// Services are nodes, units of work are dots flowing along the edges, and dot rates keep the
// true before/after ratios (1x to 10x, 500 to 8,000 a day, same output on 12 or 5 GPUs).
// Raw WebGL2, no library. Falls back to the inline SVG still when WebGL2 is missing,
// motion is reduced, the device is low-power, or the context is lost.
(function () {
  'use strict';
  function later(fn) {
    var go = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 120); })(fn, { timeout: 1500 }); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
  }
  later(init);
  function init() {
  var fig = document.querySelector('.system');
  if (!fig || !window.matchMedia) return;
  var stage = fig.querySelector('.system-stage');
  var rm = matchMedia('(prefers-reduced-motion: reduce)');
  if (rm.matches) return;
  var nav = navigator, conn = nav.connection;
  if ((conn && conn.saveData) || (nav.deviceMemory && nav.deviceMemory < 2) || (nav.hardwareConcurrency && nav.hardwareConcurrency < 3)) return;

  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  var gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return;

  // ---------- Scenes (layout in 0..1 stage units) ----------
  // n(id, x0, y0, x1, y1, alive0, alive1, size, label)
  function n(id, x0, y0, x1, y1, a0, a1, size, label) {
    return { id: id, x0: x0, y0: y0, x1: x1, y1: y1, a0: a0, a1: a1, size: size, label: label || '', heat: 0 };
  }
  function buildKafka() {
    var nodes = [], routes = [], ys = [0.42, 0.63, 0.84], ks = [0.36, 0.52, 0.68, 0.84];
    ys.forEach(function (y, i) { nodes.push(n('p' + i, 0.1, y, 0.1, y, 1, 1, 26, i ? '' : 'Producers')); });
    ks.forEach(function (y, i) { nodes.push(n('k' + i, 0.5, y, 0.5, y, 1, 1, 21, i ? '' : 'Kafka topics')); });
    ys.forEach(function (y, i) { nodes.push(n('c' + i, 0.9, y, 0.9, y, 1, 1, 26, i ? '' : 'Consumers')); });
    for (var p = 0; p < 3; p++) for (var k = 0; k < 4; k++) for (var c = 0; c < 3; c++) routes.push(['p' + p, 'k' + k, 'c' + c]);
    return {
      key: 'kafka', row: 0, nodes: nodes, routes: routes, rate: [5, 50],
      read: [['1x', 'Kafka throughput before the fix'], ['10x', 'Same servers. A JVM concurrency fix in code.']]
    };
  }
  function buildGpu() {
    var nodes = [n('src', 0.08, 0.62, 0.08, 0.62, 1, 1, 26, 'Image jobs'),
      n('qp', 0.3, 0.46, 0.3, 0.46, 1, 1, 22, 'Premium queue'),
      n('qs', 0.3, 0.8, 0.3, 0.8, 1, 1, 22, 'Standard queue')];
    var routes = [];
    for (var i = 0; i < 12; i++) {
      var col = i % 2, row = (i / 2) | 0;
      var bx = 0.59 + col * 0.1, by = 0.33 + row * 0.112;
      var keep = i < 5;
      var ax = 0.64, ay = keep ? 0.38 + i * 0.115 : 0.38 + Math.min(4, row) * 0.115;
      nodes.push(n('g' + i, bx, by, ax, ay, 1, keep ? 1 : 0, 19, i ? '' : 'GPU servers'));
      routes.push(['src', 'qp', 'g' + i, 'out'], ['src', 'qs', 'g' + i, 'out']);
    }
    nodes.push(n('out', 0.92, 0.62, 0.92, 0.62, 1, 1, 26, 'First images'));
    return {
      key: 'gpu', row: 1, nodes: nodes, routes: routes, rate: [22, 22],
      read: [['12', 'GPU servers before'], ['5', 'GPU servers, same output']]
    };
  }
  function buildOrders() {
    var mx = 0.44, my = 0.62;
    var nodes = [n('src', 0.08, my, 0.08, my, 1, 1, 26, 'Orders in'),
      n('mono', mx, my, mx, my, 1, 0, 66, 'Magento monolith')];
    [0.4, 0.62, 0.84].forEach(function (y, i) { nodes.push(n('s' + i, mx, my, 0.4, y, 0, 1, 24, i ? '' : 'Java microservices')); });
    nodes.push(n('kafka', mx, my, 0.64, 0.62, 0, 1, 22, 'Kafka'),
      n('mongo', mx, my, 0.88, 0.47, 0, 1, 24, 'MongoDB'),
      n('redis', mx, my, 0.88, 0.8, 0, 1, 24, 'Redis'));
    var routes = [['src', 'mono']];
    for (var s = 0; s < 3; s++) routes.push(['src', 's' + s, 'kafka', 'mongo'], ['src', 's' + s, 'kafka', 'redis']);
    return {
      key: 'orders', row: 2, nodes: nodes, routes: routes, rate: [3, 48],
      read: [['300–500', 'Orders a day on the Magento monolith'], ['8,000+', 'Orders a day on Java microservices, same small team']]
    };
  }
  var BUILDERS = [buildKafka, buildGpu, buildOrders];
  var NAMES = ['Kafka throughput', 'GPU servers', 'Orders a day'];

  // ---------- DOM: labels, readout, controls ----------
  var labelsEl = document.createElement('div');
  labelsEl.className = 'sys-labels';
  labelsEl.setAttribute('aria-hidden', 'true');
  var readout = document.createElement('div');
  readout.className = 'sys-readout';
  readout.setAttribute('aria-hidden', 'true');
  readout.innerHTML = '<b></b><span></span>';
  var live = document.createElement('p');
  live.className = 'visually-hidden';
  live.setAttribute('role', 'status');

  var controls = document.createElement('div');
  controls.className = 'sys-controls';
  controls.innerHTML =
    '<div class="seg" role="group" aria-label="Result to replay on the live system">' +
    NAMES.map(function (nm, i) { return '<button type="button" data-scene="' + i + '" aria-pressed="false">' + nm + '</button>'; }).join('') +
    '</div><div class="seg" role="group" aria-label="State"><button type="button" data-k="0" aria-pressed="false">Before</button><button type="button" data-k="1" aria-pressed="false">After</button></div>' +
    '<button type="button" class="sys-pause" aria-pressed="false">Pause motion</button>';
  var rows = fig.querySelectorAll('.dim-set > div');

  // ---------- GL setup ----------
  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }
  var lineProg, pointProg, lineVao, pointVao, lineBuf, pointBuf, uLineRes, uPtRes, uDpr;
  var PSTRIDE = 9, LSTRIDE = 6;
  var pts = new Float32Array(2600 * PSTRIDE);
  var lines = new Float32Array(60000);
  var maxPoint = 256;
  try {
    lineProg = program(
      '#version 300 es\nin vec2 a_pos;in vec4 a_col;uniform vec2 u_res;out vec4 v_col;' +
      'void main(){vec2 c=a_pos/u_res*2.0-1.0;gl_Position=vec4(c.x,-c.y,0.0,1.0);v_col=a_col;}',
      '#version 300 es\nprecision mediump float;in vec4 v_col;out vec4 o;void main(){o=vec4(v_col.rgb*v_col.a,v_col.a);}');
    pointProg = program(
      '#version 300 es\nin vec2 a_pos;in float a_size;in vec4 a_col;in vec2 a_kind;uniform vec2 u_res;' +
      'out vec4 v_col;out vec2 v_kind;out float v_size;' +
      'void main(){vec2 c=a_pos/u_res*2.0-1.0;gl_Position=vec4(c.x,-c.y,0.0,1.0);gl_PointSize=a_size;v_col=a_col;v_kind=a_kind;v_size=a_size;}',
      '#version 300 es\nprecision mediump float;in vec4 v_col;in vec2 v_kind;in float v_size;uniform float u_dpr;out vec4 o;' +
      'const vec3 FILL=vec3(0.043,0.153,0.325);const vec3 HOT=vec3(0.98,0.67,0.21);' +
      'void main(){vec2 p=gl_PointCoord*2.0-1.0;float px=2.0/v_size;' +
      'if(v_kind.x<0.5){float d=length(p);float core=1.0-smoothstep(0.26-px,0.26+px,d);float glow=exp(-d*d*7.0)*0.5;' +
      'float a=max(core,glow)*v_col.a;vec3 c=mix(v_col.rgb,vec3(1.0),core*0.3);o=vec4(c*a,a);}' +
      'else if(v_kind.x<1.5){float b=0.58;float r=0.17;vec2 q=abs(p)-vec2(b-r);float d=length(max(q,0.0))+min(max(q.x,q.y),0.0)-r;' +
      'float h=v_kind.y;float inside=1.0-smoothstep(-px,px,d);float sw=1.5*u_dpr*px;float ring=1.0-smoothstep(sw-px,sw+px,abs(d));' +
      'vec3 fill=mix(FILL,HOT*0.55,h*0.8);vec3 col=mix(fill,mix(v_col.rgb,HOT,h*0.6),ring);float a=max(inside,ring)*v_col.a;' +
      'float g=h*exp(-max(d,0.0)*7.0)*0.55*(1.0-inside)*v_col.a;o=vec4(col*a+HOT*g*(1.0-a),a+g*(1.0-a));}' +
      'else{float d=length(p);float a=(1.0-smoothstep(0.4,1.0,d))*v_col.a;o=vec4(v_col.rgb*a,a);}}');
  } catch (err) { return; }

  function attrib(prog, name, size, stride, off) {
    var loc = gl.getAttribLocation(prog, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, off * 4);
  }
  lineVao = gl.createVertexArray(); gl.bindVertexArray(lineVao);
  lineBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
  gl.bufferData(gl.ARRAY_BUFFER, lines.byteLength, gl.DYNAMIC_DRAW);
  attrib(lineProg, 'a_pos', 2, LSTRIDE, 0); attrib(lineProg, 'a_col', 4, LSTRIDE, 2);
  pointVao = gl.createVertexArray(); gl.bindVertexArray(pointVao);
  pointBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pointBuf);
  gl.bufferData(gl.ARRAY_BUFFER, pts.byteLength, gl.DYNAMIC_DRAW);
  attrib(pointProg, 'a_pos', 2, PSTRIDE, 0); attrib(pointProg, 'a_size', 1, PSTRIDE, 2);
  attrib(pointProg, 'a_col', 4, PSTRIDE, 3); attrib(pointProg, 'a_kind', 2, PSTRIDE, 7);
  gl.bindVertexArray(null);
  uLineRes = gl.getUniformLocation(lineProg, 'u_res');
  uPtRes = gl.getUniformLocation(pointProg, 'u_res');
  uDpr = gl.getUniformLocation(pointProg, 'u_dpr');
  var range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE);
  if (range && range[1]) maxPoint = range[1];
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  // ---------- State ----------
  var W = 0, H = 0, dpr = 1, unit = 1;
  var scene = null, byId = {}, edges = [], labels = [];
  var particles = [];
  var k = 0, kFrom = 0, kTo = 0, kT = 1, KDUR = 1.5;
  var fade = 0, fadeDir = 1, pendingScene = -1;
  var acc = 0, clock = 0, phaseT = 0, autoplay = true, sceneIdx = 0;
  var pointer = { x: -1e4, y: -1e4, on: false }, hover = null;
  var running = false, visible = true, paused = false, raf = 0, last = 0, firstFrame = true;

  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function alive(nd) { return lerp(nd.a0, nd.a1, k); }
  function nx(nd) { return lerp(nd.x0, nd.x1, k) * W; }
  function ny(nd) { return lerp(nd.y0, nd.y1, k) * H; }

  function loadScene(i) {
    sceneIdx = i;
    scene = BUILDERS[i]();
    byId = {};
    scene.nodes.forEach(function (nd) { byId[nd.id] = nd; });
    var seen = {};
    edges = [];
    scene.routes.forEach(function (r) {
      for (var j = 0; j < r.length - 1; j++) {
        var key = r[j] + '>' + r[j + 1];
        if (!seen[key]) { seen[key] = 1; edges.push([byId[r[j]], byId[r[j + 1]]]); }
      }
    });
    particles = [];
    acc = 0;
    k = kFrom = kTo = 0; kT = 1;
    phaseT = 0;
    labelsEl.textContent = '';
    labels = scene.nodes.filter(function (nd) { return nd.label; }).map(function (nd) {
      var s = document.createElement('span');
      s.textContent = nd.label;
      labelsEl.appendChild(s);
      return { nd: nd, el: s, x: -1, y: -1, o: -1 };
    });
    Array.prototype.forEach.call(controls.querySelectorAll('[data-scene]'), function (b) {
      b.setAttribute('aria-pressed', String(+b.getAttribute('data-scene') === i));
    });
    Array.prototype.forEach.call(rows, function (row, ri) { row.classList.toggle('is-active', ri === scene.row); });
    setReadout(0);
    syncK();
  }
  function setReadout(state) {
    readout.firstChild.textContent = scene.read[state][0];
    readout.lastChild.textContent = scene.read[state][1];
  }
  function syncK() {
    Array.prototype.forEach.call(controls.querySelectorAll('[data-k]'), function (b) {
      b.setAttribute('aria-pressed', String(+b.getAttribute('data-k') === kTo));
    });
  }
  function goK(target) {
    if (target === kTo && kT >= 1) return;
    kFrom = k; kTo = target; kT = 0;
    setReadout(target);
    syncK();
  }
  function switchScene(i) {
    if (scene && i === sceneIdx) return;
    pendingScene = i;
    fadeDir = -1;
  }
  function announce() {
    live.textContent = NAMES[sceneIdx] + ', ' + (kTo ? 'after' : 'before') + ': ' + scene.read[kTo][0] + '. ' + scene.read[kTo][1];
  }

  // ---------- Simulation ----------
  function rate() {
    var r0 = scene.rate[0], r1 = scene.rate[1];
    return r0 * Math.pow(r1 / r0, k);
  }
  function pickRoute() {
    var total = 0, ws = [];
    for (var i = 0; i < scene.routes.length; i++) {
      var r = scene.routes[i], w = 1;
      for (var j = 0; j < r.length; j++) w *= alive(byId[r[j]]);
      ws.push(w); total += w;
    }
    if (total <= 0) return null;
    var x = Math.random() * total;
    for (i = 0; i < ws.length; i++) { x -= ws[i]; if (x <= 0) return scene.routes[i]; }
    return scene.routes[ws.length - 1];
  }
  function bez(ax, ay, bx, by, t, out) {
    var dx = (bx - ax) * 0.5, u = 1 - t;
    var c1x = ax + dx, c2x = bx - dx;
    out[0] = u * u * u * ax + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * bx;
    out[1] = u * u * u * ay + 3 * u * u * t * ay + 3 * u * t * t * by + t * t * t * by;
    return out;
  }
  var tmp = [0, 0];
  function step(dt) {
    // State tween and autoplay timeline.
    if (kT < 1) { kT = Math.min(1, kT + dt / KDUR); k = lerp(kFrom, kTo, ease(kT)); }
    if (fadeDir < 0) {
      fade = Math.max(0, fade - dt / 0.35);
      if (fade === 0 && pendingScene >= 0) { loadScene(pendingScene); pendingScene = -1; fadeDir = 1; }
    } else fade = Math.min(1, fade + dt / 0.45);
    if (autoplay) {
      phaseT += dt;
      if (kTo === 0 && phaseT > 2.2) goK(1);
      else if (kTo === 1 && phaseT > 8.5 && pendingScene < 0) switchScene((sceneIdx + 1) % BUILDERS.length);
    }
    // Spawn at a rate that keeps the true ratio between before and after.
    acc += rate() * dt;
    while (acc >= 1 && particles.length < 420) {
      acc -= 1;
      var r = pickRoute();
      if (r) particles.push({ r: r, seg: 0, t: Math.random() * 0.04, life: 1 });
    }
    if (acc > 1) acc = 1;
    var speed = 150 * unit;
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      var a = byId[p.r[p.seg]], b = byId[p.r[p.seg + 1]];
      var len = Math.hypot(nx(b) - nx(a), ny(b) - ny(a)) * 1.12 + 1;
      p.t += speed * dt / len;
      if (p.t >= 1) {
        b.heat += 1;
        p.seg++;
        p.t -= 1;
        if (p.seg >= p.r.length - 1) { particles.splice(i, 1); continue; }
      }
    }
    var decay = Math.exp(-dt / 0.6);
    scene.nodes.forEach(function (nd) { nd.heat *= decay; });
    // Pointer: nearest live node within reach.
    hover = null;
    if (pointer.on) {
      var best = 34 * unit * 34 * unit;
      scene.nodes.forEach(function (nd) {
        if (alive(nd) < 0.5) return;
        var dx = nx(nd) - pointer.x, dy = ny(nd) - pointer.y, d = dx * dx + dy * dy;
        if (d < best) { best = d; hover = nd; }
      });
    }
  }

  // ---------- Draw ----------
  function pushPt(i, x, y, size, r, g, b, a, kind, heat) {
    var o = i * PSTRIDE;
    pts[o] = x * dpr; pts[o + 1] = y * dpr; pts[o + 2] = Math.min(size * dpr, maxPoint);
    pts[o + 3] = r; pts[o + 4] = g; pts[o + 5] = b; pts[o + 6] = a; pts[o + 7] = kind; pts[o + 8] = heat;
    return i + 1;
  }
  function vtx(o, x, y, r, g, b, a) {
    lines[o] = x; lines[o + 1] = y; lines[o + 2] = r; lines[o + 3] = g; lines[o + 4] = b; lines[o + 5] = a;
    return o + 6;
  }
  function draw() {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    var i, np = 0;
    // Blueprint grid with a pointer lens.
    var gap = 26, R = 90 * unit;
    for (var gy = gap / 2; gy < H; gy += gap) {
      for (var gx = gap / 2; gx < W; gx += gap) {
        var x = gx, y = gy, a = 0.2;
        if (pointer.on) {
          var dx = gx - pointer.x, dy = gy - pointer.y, d2 = dx * dx + dy * dy;
          var f = Math.exp(-d2 / (R * R));
          if (f > 0.01) { var d = Math.sqrt(d2) + 0.001; x += dx / d * f * 9; y += dy / d * f * 9; a += f * 0.45; }
        }
        np = pushPt(np, x, y, 2.6, 0.48, 0.62, 0.76, a, 2, 0);
      }
    }
    var nGrid = np;
    // Edges as thin bezier ribbons.
    var nl = 0, SEG = 22, w = 0.7 * dpr;
    for (i = 0; i < edges.length; i++) {
      var A = edges[i][0], B = edges[i][1];
      var ea = Math.min(alive(A), alive(B)) * fade;
      if (ea < 0.01) continue;
      var hot = hover && (A === hover || B === hover);
      var al = (hot ? 0.85 : 0.3) * ea;
      var cr = hot ? 0.98 : 0.42, cg = hot ? 0.75 : 0.58, cb = hot ? 0.4 : 0.72;
      var ax = nx(A) * dpr, ay = ny(A) * dpr, bx = nx(B) * dpr, by = ny(B) * dpr;
      var px0 = ax, py0 = ay;
      for (var s = 1; s <= SEG; s++) {
        bez(ax, ay, bx, by, s / SEG, tmp);
        var px1 = tmp[0], py1 = tmp[1];
        var ddx = px1 - px0, ddy = py1 - py0, L = Math.hypot(ddx, ddy) || 1;
        var ox = -ddy / L * w, oy = ddx / L * w;
        if (nl + 6 * LSTRIDE <= lines.length) {
          nl = vtx(nl, px0 + ox, py0 + oy, cr, cg, cb, al); nl = vtx(nl, px0 - ox, py0 - oy, cr, cg, cb, al);
          nl = vtx(nl, px1 + ox, py1 + oy, cr, cg, cb, al); nl = vtx(nl, px0 - ox, py0 - oy, cr, cg, cb, al);
          nl = vtx(nl, px1 - ox, py1 - oy, cr, cg, cb, al); nl = vtx(nl, px1 + ox, py1 + oy, cr, cg, cb, al);
        }
        px0 = px1; py0 = py1;
      }
    }
    // Nodes, heated by the work passing through them.
    for (i = 0; i < scene.nodes.length; i++) {
      var nd = scene.nodes[i], na = alive(nd) * fade;
      if (na < 0.01) continue;
      var heat = 1 - Math.exp(-nd.heat / 2.2);
      var big = nd === hover ? 1.15 : 1;
      np = pushPt(np, nx(nd), ny(nd), nd.size * unit * 1.75 * big * (0.6 + 0.4 * alive(nd)), 0.66, 0.77, 0.87, na, 1, heat);
    }
    // Units of work.
    for (i = 0; i < particles.length; i++) {
      var p = particles[i];
      var a2 = byId[p.r[p.seg]], b2 = byId[p.r[p.seg + 1]];
      bez(nx(a2), ny(a2), nx(b2), ny(b2), p.t, tmp);
      np = pushPt(np, tmp[0], tmp[1], 15 * unit, 0.98, 0.67, 0.21, 0.95 * fade, 0, 0);
    }
    var res = [canvas.width, canvas.height];
    gl.useProgram(pointProg);
    gl.uniform2fv(uPtRes, res);
    gl.uniform1f(uDpr, dpr);
    gl.bindVertexArray(pointVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, pointBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, pts, 0, np * PSTRIDE);
    gl.drawArrays(gl.POINTS, 0, nGrid);
    if (nl) {
      gl.useProgram(lineProg);
      gl.uniform2fv(uLineRes, res);
      gl.bindVertexArray(lineVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, lines, 0, nl);
      gl.drawArrays(gl.TRIANGLES, 0, nl / LSTRIDE);
    }
    gl.useProgram(pointProg);
    gl.bindVertexArray(pointVao);
    gl.drawArrays(gl.POINTS, nGrid, np - nGrid);
    gl.bindVertexArray(null);
    // DOM labels: only touch the ones that moved.
    for (i = 0; i < labels.length; i++) {
      var lb = labels[i], n2 = lb.nd;
      var lx = Math.round(nx(n2)), ly = Math.round(ny(n2) - n2.size * unit * 0.5 - 30);
      var lo = Math.round(alive(n2) * fade * 100) / 100;
      if (lx !== lb.x || ly !== lb.y) { lb.el.style.transform = 'translate(' + lx + 'px,' + ly + 'px)'; lb.x = lx; lb.y = ly; }
      if (lo !== lb.o) { lb.el.style.opacity = lo; lb.o = lo; }
      lb.el.classList.toggle('hot', n2 === hover);
    }
    readout.style.opacity = fade;
  }

  function frame(now) {
    raf = 0;
    if (!running) return;
    var dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    clock += dt;
    step(dt);
    draw();
    if (firstFrame) { firstFrame = false; fig.classList.add('gl-ready'); }
    raf = requestAnimationFrame(frame);
  }
  function update() {
    var should = visible && !paused && !document.hidden && !rm.matches;
    if (should && !running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
    else if (!should && running) { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  }
  function resize() {
    var r = stage.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, W < 640 ? 1.5 : 2);
    unit = Math.max(0.62, Math.min(1.15, W / 760));
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (!running && scene) draw();
  }
  function teardown() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    fig.classList.remove('gl-ready');
    [canvas, labelsEl, readout, controls, live].forEach(function (el) { if (el.parentNode) el.parentNode.removeChild(el); });
    Array.prototype.forEach.call(rows, function (row) { row.classList.remove('is-active'); });
  }

  // ---------- Mount ----------
  stage.appendChild(canvas);
  stage.appendChild(labelsEl);
  stage.appendChild(readout);
  fig.insertBefore(controls, fig.querySelector('figcaption'));
  fig.appendChild(live);
  loadScene(0);
  fade = 0;
  resize();

  controls.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('sys-pause')) {
      paused = !paused;
      b.setAttribute('aria-pressed', String(paused));
      b.textContent = paused ? 'Play motion' : 'Pause motion';
      update();
      return;
    }
    autoplay = false;
    if (b.hasAttribute('data-scene')) {
      var i = +b.getAttribute('data-scene');
      if (i !== sceneIdx) {
        switchScene(i);
        // Replay the change: show "before", then scale to "after".
        var t0 = setInterval(function () {
          if (pendingScene < 0 && fade > 0.9) { clearInterval(t0); setTimeout(function () { goK(1); announce(); }, 900); }
        }, 100);
      } else { goK(kTo ? 0 : 1); }
      setTimeout(announce, 450);
    } else if (b.hasAttribute('data-k')) {
      goK(+b.getAttribute('data-k'));
      announce();
    }
    if (paused) { paused = false; var pb = controls.querySelector('.sys-pause'); pb.setAttribute('aria-pressed', 'false'); pb.textContent = 'Pause motion'; update(); }
  });
  Array.prototype.forEach.call(rows, function (row, ri) {
    row.addEventListener('click', function (e) {
      if (e.target.closest('a')) return;
      var b = controls.querySelector('[data-scene="' + ri + '"]');
      if (b) b.click();
    });
  });
  stage.addEventListener('pointermove', function (e) {
    var r = stage.getBoundingClientRect();
    pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.on = true;
  });
  stage.addEventListener('pointerleave', function () { pointer.on = false; });

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);
  else window.addEventListener('resize', resize);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; update(); }, { rootMargin: '80px' }).observe(stage);
  }
  document.addEventListener('visibilitychange', update);
  var onRm = function () { if (rm.matches) teardown(); };
  if (rm.addEventListener) rm.addEventListener('change', onRm); else if (rm.addListener) rm.addListener(onRm);
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); teardown(); });
  update();
  }
})();

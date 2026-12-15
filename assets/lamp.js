/* The Lamp Project: an interactive 3D tin can that turns into a glowing lamp.
   Plain WebGL with one raymarching shader, so there is no library to load.
   The lamp shapes here are made up for play; they are not the real designs. */
(function () {
  'use strict';

  var VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

  var FRAG = [
    'precision highp float;',
    'uniform vec2 uRes;',
    'uniform float uYaw,uPitch,uMorph,uOn;',
    'uniform vec3 uWarm;',
    'uniform vec4 uA,uB,uC;',
    'float box2(vec2 d){return min(max(d.x,d.y),0.)+length(max(d,0.));}',
    // A tin can: ribbed body, rolled rims, recessed lid.
    'float sdCan(vec3 p){',
    '  float r=length(p.xz),y=p.y,R=.42;',
    '  float band=smoothstep(.16,.2,y)*(1.-smoothstep(.7,.74,y));',
    '  R+=.005*band*sin(y*75.);',
    '  R+=.014*(exp(-pow((y-.035)/.016,2.))+exp(-pow((y-.865)/.016,2.)));',
    '  float s=box2(vec2(r-R+.01,abs(y-.45)-.44))-.01;',
    '  float rec=box2(vec2(r-.385,abs(y-.9)-.022));',
    '  return max(s,-rec);',
    '}',
    // A lathe-turned lamp shade with ribs, twist and fine print layer lines.
    'float lampR(float y,float th){',
    '  float t=clamp(y/uA.x,0.,1.);',
    '  float r=uA.y+uA.z*pow(max(sin(3.14159*t),0.),uC.z)+uA.w*sin(6.28318*uB.x*t+uB.y);',
    '  r*=mix(1.,uC.y,t*t);',
    '  r+=uB.w*r*cos(uB.z*(th+uC.x*6.28318*t));',
    '  r+=.0025*sin(y*150.);',
    '  return max(r,.05);',
    '}',
    'float sdLamp(vec3 p){',
    '  float r=length(p.xz),th=atan(p.z,p.x);',
    '  return box2(vec2(r-lampR(p.y,th),abs(p.y-uA.x*.5)-uA.x*.5))*.55;',
    '}',
    'float obj(vec3 p){',
    '  float b=max(length(p.xz)-1.05,max(-p.y-.02,p.y-1.65));',
    '  if(b>.15)return b;',
    '  return mix(sdCan(p),sdLamp(p),uMorph);',
    '}',
    'vec3 nrm(vec3 p){vec2 e=vec2(.0015,-.0015);return normalize(e.xyy*obj(p+e.xyy)+e.yyx*obj(p+e.yyx)+e.yxy*obj(p+e.yxy)+e.xxx*obj(p+e.xxx));}',
    'void main(){',
    '  vec2 uv=(2.*gl_FragCoord.xy-uRes)/uRes.y;',
    '  vec3 ta=vec3(0.,.62,0.);',
    '  vec3 ro=ta+3.7*vec3(cos(uPitch)*sin(uYaw),sin(uPitch),cos(uPitch)*cos(uYaw));',
    '  vec3 ww=normalize(ta-ro),uu=normalize(cross(ww,vec3(0.,1.,0.))),vv=cross(uu,ww);',
    '  vec3 rd=normalize(uv.x*uu+uv.y*vv+2.6*ww);',
    '  float glow=uOn*uMorph;',
    '  vec3 bg=vec3(.045,.042,.04)*(1.-.25*length(uv));',
    '  float tF=rd.y<0.?-ro.y/rd.y:1e3;',
    '  float t=0.;bool hit=false;',
    '  for(int i=0;i<110;i++){',
    '    float d=obj(ro+rd*t);',
    '    if(d<.0012){hit=true;break;}',
    '    t+=d;if(t>tF||t>9.)break;',
    '  }',
    '  vec3 col=bg;',
    '  vec3 L=normalize(vec3(-.55,.85,.5));',
    '  if(hit&&t<tF){',
    '    vec3 p=ro+rd*t,n=nrm(p);',
    '    float ndv=clamp(dot(n,-rd),0.,1.),dif=clamp(dot(n,L),0.,1.);',
    '    float lab=smoothstep(.26,.27,p.y)*(1.-smoothstep(.63,.64,p.y));',
    '    vec3 alb=mix(vec3(.6,.62,.64),vec3(.94,.63,.29),lab);',
    '    vec3 rf=reflect(rd,n);',
    '    vec3 can=alb*(.28+.7*dif)+pow(clamp(dot(rf,L),0.,1.),40.)*(1.-.6*lab)+alb*(.5+.5*rf.y)*.25*(1.-lab);',
    '    float ll=.9+.1*sin(p.y*150.);',
    '    vec3 off=vec3(.86,.82,.76)*(.1+.6*dif)*ll;',
    '    vec3 on=uWarm*(.45+.75*ndv)*ll*1.25+uWarm*.35*smoothstep(.9,1.,p.y/uA.x);',
    '    col=mix(can,mix(off,on,uOn),uMorph);',
    '  }else if(tF<9.){',
    '    vec3 p=ro+rd*tF;',
    '    float rr=max(length(p.xz)-.25,0.);',
    '    float ao=clamp(.35+obj(p)*2.2,0.,1.);',
    '    vec3 fl=vec3(.075,.068,.062)*(.5+.5*L.y);',
    '    fl+=uWarm*glow*.55/(1.+10.*rr*rr);',
    '    col=mix(fl*ao,bg,smoothstep(2.5,7.,tF));',
    '  }',
    '  float tc=-dot(ro.xz,rd.xz)/max(dot(rd.xz,rd.xz),1e-4);',
    '  float yc=ro.y+rd.y*tc;',
    '  float da=length(vec2(length(ro.xz+rd.xz*tc),max(max(-yc,yc-uA.x),0.)));',
    '  col+=uWarm*glow*.32*exp(-max(da-.3,0.)*3.5)*(hit?.25:1.);',
    '  col=1.-exp(-col*1.5);',
    '  gl_FragColor=vec4(col,1.);',
    '}'
  ].join('\n');

  // Ten made-up shapes: height, base radius, bulge, wave | wave count, phase, ribs, rib depth | twist, neck, bulge power
  var SHAPES = [
    [1.0, .22, .28, .02, 3, 0, 0, 0, 0, .6, 1],
    [1.3, .30, .05, .03, 2, 0, 12, .06, 0, .5, 1],
    [.9, .18, .40, 0, 1, 0, 8, .05, .25, .4, 2],
    [1.2, .32, 0, .08, 3.5, .5, 0, 0, 0, .8, 1],
    [1.0, .20, .30, .04, 2, 1.6, 6, .12, .5, .7, .6],
    [1.4, .16, .14, .05, 5, 0, 0, 0, 0, 1, 1],
    [.85, .40, .12, 0, 1, 0, 5, .10, 0, .35, 1.5],
    [1.1, .25, .22, .03, 2.5, 3, 10, .04, 1, .55, .8],
    [1.25, .34, -.1, .02, 1.5, 0, 0, 0, 0, .4, 1],
    [1.0, .28, .20, .06, 4, .8, 16, .03, .3, .65, 1.2]
  ];

  var KELVIN = [[2200, [1, .5, .18]], [2700, [1, .62, .3]], [3500, [1, .76, .5]], [4500, [1, .88, .72]], [6500, [.9, .95, 1]]];
  function warmColour(k) {
    for (var i = 1; i < KELVIN.length; i++) {
      if (k <= KELVIN[i][0]) {
        var a = KELVIN[i - 1], b = KELVIN[i], f = (k - a[0]) / (b[0] - a[0]);
        return [0, 1, 2].map(function (j) { return a[1][j] + (b[1][j] - a[1][j]) * f; });
      }
    }
    return KELVIN[KELVIN.length - 1][1];
  }
  function warmName(k) { return k < 2600 ? 'candle' : k < 3300 ? 'cosy' : k < 4800 ? 'soft white' : 'daylight'; }

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function init(el) {
    var mini = el.dataset.lamp === 'mini';
    var root = el.closest('[data-lamp-root]') || el;
    var canvas = el.querySelector('canvas');
    var gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) { el.classList.add('lamp-fallback'); return; }

    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    var prog = gl.createProgram();
    try {
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) { el.classList.add('lamp-fallback'); return; }
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    ['uRes', 'uYaw', 'uPitch', 'uMorph', 'uOn', 'uWarm', 'uA', 'uB', 'uC'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

    var s = {
      yaw: 0.7, pitch: 0.3, morph: 0, morphT: 0, on: 0, onT: 0, kelvin: 2700,
      slot: 0, from: SHAPES[0], to: SHAPES[0], k: 1, quality: mini ? 0.85 : 1,
      visible: false, started: false, lastTouch: 0
    };

    var btnMorph = root.querySelector('[data-act=morph]');
    var btnLight = root.querySelector('[data-act=light]');
    var range = root.querySelector('[data-act=warm]');
    var warmOut = root.querySelector('[data-warm-out]');
    var slots = Array.prototype.slice.call(root.querySelectorAll('[data-slot]'));

    function sync() {
      if (btnMorph) btnMorph.textContent = s.morphT ? 'Back to a tin can' : 'Turn it into a lamp';
      if (btnLight) { btnLight.setAttribute('aria-pressed', s.onT ? 'true' : 'false'); btnLight.textContent = s.onT ? 'Light on' : 'Light off'; }
      if (warmOut) warmOut.textContent = s.kelvin + ' K, ' + warmName(s.kelvin);
      slots.forEach(function (b, i) { b.setAttribute('aria-pressed', s.morphT && i === s.slot ? 'true' : 'false'); });
      if (reduce) { s.morph = s.morphT; s.on = s.onT; }
      kick();
    }
    function setMorph(v) { s.morphT = v; if (!v) s.onT = 0; sync(); }
    function setLight(v) { if (v && !s.morphT) s.morphT = 1; s.onT = v; sync(); }
    function setSlot(i) {
      if (i !== s.slot) { s.from = current(); s.to = SHAPES[i]; s.k = reduce ? 1 : 0; s.slot = i; }
      s.morphT = 1; s.onT = 1; sync();
    }
    function current() {
      var k = s.k, e = k * k * (3 - 2 * k), a = s.from, b = s.to, out = [];
      for (var i = 0; i < 11; i++) out[i] = a[i] + (b[i] - a[i]) * e;
      // Rib count can't blend smoothly: fade the ribs out, switch the count, fade them back in.
      out[6] = k < 0.5 ? a[6] : b[6];
      out[7] = k < 0.5 ? a[7] * (1 - 2 * k) : b[7] * (2 * k - 1);
      return out;
    }

    if (btnMorph) btnMorph.addEventListener('click', function () { s.lastTouch = performance.now(); setMorph(s.morphT ? 0 : 1); });
    if (btnLight) btnLight.addEventListener('click', function () { s.lastTouch = performance.now(); setLight(s.onT ? 0 : 1); });
    if (range) range.addEventListener('input', function () { s.kelvin = +range.value; s.lastTouch = performance.now(); sync(); });
    slots.forEach(function (b, i) { b.addEventListener('click', function () { s.lastTouch = performance.now(); setSlot(i); }); });

    // Drag to spin; a tap without dragging switches the light.
    var drag = null;
    canvas.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, moved: false }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
      s.yaw -= dx * 0.009; s.pitch = Math.min(0.8, Math.max(0.04, s.pitch + dy * 0.006));
      drag.x = e.clientX; drag.y = e.clientY; s.lastTouch = performance.now(); kick();
    });
    function end() { if (drag && !drag.moved) { s.lastTouch = performance.now(); setLight(s.onT ? 0 : 1); } drag = null; }
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', function () { drag = null; });
    canvas.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') s.yaw += 0.2; else if (e.key === 'ArrowRight') s.yaw -= 0.2;
      else if (e.key === 'ArrowUp') s.pitch = Math.min(0.8, s.pitch + 0.1);
      else if (e.key === 'ArrowDown') s.pitch = Math.max(0.04, s.pitch - 0.1);
      else if (e.key === 'Enter' || e.key === ' ') setLight(s.onT ? 0 : 1);
      else return;
      e.preventDefault(); s.lastTouch = performance.now(); kick();
    });

    var raf = 0, last = 0, slow = 0, frames = 0, cycleAt = 0;
    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5) * s.quality;
      var w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min((now - last) / 1000, 0.1) : 0.016; last = now;
      // Drop the resolution on slow devices.
      if (++frames > 20) {
        slow = slow * 0.9 + (dt > 0.034 ? 1 : 0) * 0.1;
        if (slow > 0.6 && s.quality > 0.45) { s.quality *= 0.8; slow = 0; }
      }
      if (!reduce) {
        if (!drag) s.yaw += dt * 0.25;
        s.morph += (s.morphT - s.morph) * (1 - Math.exp(-dt * 3));
        s.on += (s.onT - s.on) * (1 - Math.exp(-dt * 5));
        if (s.k < 1) s.k = Math.min(1, s.k + dt / 0.9);
        if (mini && s.morphT && now - s.lastTouch > 6000 && now > cycleAt) {
          if (cycleAt) setSlot((s.slot + 1) % SHAPES.length);
          cycleAt = now + 4500;
        }
      }
      resize();
      gl.viewport(0, 0, canvas.width, canvas.height);
      var sh = current(), w = warmColour(s.kelvin);
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform1f(U.uYaw, s.yaw); gl.uniform1f(U.uPitch, s.pitch);
      gl.uniform1f(U.uMorph, s.morph); gl.uniform1f(U.uOn, s.on);
      gl.uniform3f(U.uWarm, w[0], w[1], w[2]);
      gl.uniform4f(U.uA, sh[0], sh[1], sh[2], sh[3]);
      gl.uniform4f(U.uB, sh[4], sh[5], sh[6], sh[7]);
      gl.uniform4f(U.uC, sh[8], sh[9], sh[10], 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (s.visible && !document.hidden && !reduce) kick();
    }
    function kick() { if (!raf && s.visible) { raf = requestAnimationFrame(frame); } }

    new IntersectionObserver(function (es) {
      s.visible = es[0].isIntersecting;
      if (s.visible) {
        last = 0; kick();
        if (!s.started) {
          s.started = true;
          // First look: the tin can turns into a lamp, then the light comes on.
          setTimeout(function () { if (!s.lastTouch) setMorph(1); }, reduce ? 0 : 900);
          setTimeout(function () { if (!s.lastTouch) setLight(1); }, reduce ? 0 : 2000);
        }
      }
    }, { threshold: 0.2 }).observe(el);
    document.addEventListener('visibilitychange', function () { last = 0; kick(); });
    window.addEventListener('resize', kick);
    sync();
  }

  document.querySelectorAll('[data-lamp]').forEach(init);
})();

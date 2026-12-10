/* Mavionix 3D layer — drop-in. Adds: (1) a scroll-driven WebGL scene behind the whole page,
   (2) 3D tilt on cards, (3) 3D depth on the hero title. No changes to your content needed. */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var touch = matchMedia('(hover:none)').matches;

  /* ---------- CSS: let the 3D scene show through the sections ---------- */
  var st = document.createElement('style');
  st.textContent =
    '#bg3d{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;opacity:.95}' +
    'main,footer{position:relative;z-index:1}' +
    '.marquee{background:rgba(var(--card-rgb),.62)!important;backdrop-filter:blur(6px)}' +
    '.bednear{background:linear-gradient(180deg,rgba(var(--ink-rgb),.2),rgba(var(--card-rgb),.7))!important}' +
    '.contact{background:rgba(var(--card-rgb),.8)!important;backdrop-filter:blur(6px)}' +
    'footer{background:rgba(var(--ink-rgb),.92)!important}' +
    '.bento-item,.work-card,.cust-card{background:rgba(var(--card-rgb),.66)!important;backdrop-filter:blur(10px)}' +
    '.hero-inner,.bento,.work-track,.cust-wrap,.bednear-visual{perspective:1100px}' +
    '.bento-item:hover,.work-card:hover,.cust-card:hover{background:rgba(var(--acc-rgb),.12)!important}' +
    '.tilt3d{transform-style:preserve-3d;will-change:transform}' +
    '@media(max-width:900px){#bg3d{opacity:.45}}';
  document.head.appendChild(st);

  /* ---------- 3D tilt on cards ---------- */
  if (!touch && !reduce) {
    document.querySelectorAll('.bento-item,.work-card,.cust-card,.bednear-window,.mock-property').forEach(function (el) {
      el.classList.add('tilt3d');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.transition = 'transform .1s linear';
        el.style.transform = 'perspective(900px) rotateX(' + (-y * 9) + 'deg) rotateY(' + (x * 11) + 'deg) translateZ(14px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transition = ''; el.style.transform = ''; });
    });
    /* hero title depth */
    var ht = document.querySelector('.hero-title');
    if (ht) {
      ht.style.transformStyle = 'preserve-3d';
      addEventListener('pointermove', function (e) {
        var x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
        ht.style.transform = 'rotateY(' + (x * 7) + 'deg) rotateX(' + (-y * 5) + 'deg)';
      });
    }
  }

  /* ---------- WebGL scene ---------- */
  var s = document.createElement('script');
  s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  s.onload = function () { try { scene3d(); } catch (err) { console.warn('3D background disabled:', err); } };
  document.head.appendChild(s);

  function scene3d() {
    var cv = document.createElement('canvas'); cv.id = 'bg3d'; document.body.prepend(cv);
    var R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    R.setPixelRatio(Math.min(devicePixelRatio, 2));
    var sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .1, 100);
    cam.position.z = 7;
    var cs = getComputedStyle(document.documentElement); var GOLD = new THREE.Color(cs.getPropertyValue('--gold').trim() || '#7c8cff'), GOLD2 = new THREE.Color(cs.getPropertyValue('--gold-2').trim() || '#5eead4');
    var wire = function (c, o) { return new THREE.MeshBasicMaterial({ color: c, wireframe: true, transparent: true, opacity: o }); };

    /* the "core" */
    var core = new THREE.Group(); sc.add(core);
    var outer = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), wire(GOLD, .5));
    var inner = new THREE.Mesh(new THREE.OctahedronGeometry(.85, 0), wire(GOLD2, .9));
    var ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.3, .012, 8, 120), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .55 }));
    var ring2 = ring1.clone(); ring2.scale.set(.82, .82, .82); ring1.rotation.x = 1.2; ring2.rotation.y = 1.2;
    core.add(outer, inner, ring1, ring2);

    /* floating wire cubes for depth */
    var cubes = [];
    for (var i = 0; i < 16; i++) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), wire(GOLD, .22));
      var k = .15 + Math.random() * .4; m.scale.set(k, k, k);
      m.position.set((Math.random() - .5) * 16, (Math.random() - .5) * 10, -Math.random() * 8 - 1);
      m.userData.s = .2 + Math.random() * .5; sc.add(m); cubes.push(m);
    }

    /* gold particle field */
    var N = 900, pos = new Float32Array(N * 3);
    for (var j = 0; j < N; j++) {
      var r = 5 + Math.random() * 10, a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1);
      pos[j * 3] = r * Math.sin(b) * Math.cos(a); pos[j * 3 + 1] = r * Math.sin(b) * Math.sin(a); pos[j * 3 + 2] = r * Math.cos(b) - 3;
    }
    var pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: GOLD, size: .035, transparent: true, opacity: .7 }));
    sc.add(pts);

    var mx = 0, my = 0, sp = 0, t = 0, last = performance.now();
    addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
    function rs() { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
    addEventListener('resize', rs); rs();

    (function loop(now) {
      requestAnimationFrame(loop);
      var dt = Math.min(.05, (now - last) / 1000); last = now; if (!reduce) t += dt;
      var h = document.documentElement.scrollHeight - innerHeight, p = h > 0 ? scrollY / h : 0;
      sp += (p - sp) * .06;
      var mob = innerWidth < 900;
      /* path through the page: right of hero → swings left/right as you scroll */
      var tx = mob ? 0 : Math.cos(sp * Math.PI * 4) * 2.9, ty = Math.sin(sp * Math.PI * 3) * .7 + (mob ? 1.4 : 0), tz = Math.sin(sp * Math.PI * 6) * 1.2;
      core.position.x += (tx - core.position.x) * .08; core.position.y += (ty - core.position.y) * .08; core.position.z += (tz - core.position.z) * .08;
      var sc1 = (mob ? .65 : 1) * (1 + Math.sin(t * 1.2) * .03); core.scale.set(sc1, sc1, sc1);
      core.rotation.x = t * .2 + sp * 6; core.rotation.y = t * .3 + sp * 9;
      inner.rotation.x = -t * .6; inner.rotation.z = t * .4;
      ring1.rotation.z = t * .25; ring2.rotation.x = -t * .3;
      cubes.forEach(function (c, i) { c.rotation.x += dt * c.userData.s; c.rotation.y += dt * c.userData.s * .7; c.position.y += Math.sin(t + i) * .0015; });
      pts.rotation.y = t * .02 + sp * 1.5; pts.rotation.x = sp * .6;
      cam.position.x += (mx * .8 - cam.position.x) * .05; cam.position.y += (-my * .6 - cam.position.y) * .05; cam.lookAt(0, 0, 0);
      R.render(sc, cam);
    })(last);
  }
})();

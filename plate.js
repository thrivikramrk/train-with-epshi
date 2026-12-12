/*
 * Orthographic projection of a competition bumper plate.
 * The sidewall and the bore use the two projected circular faces of a
 * finite cylinder. The face and the small brass insert have independent
 * texture resolutions so the interior stays crisp during the fly-through.
 */
(() => {
  const tau = Math.PI * 2;
  const bore = .14;
  const sleeve = .32;
  const halfDepth = .118;
  const ring = (ctx, radius, width, color) => {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, tau);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  function colorStops(gradient, stops) {
    for (let i = 0; i < stops.length; i += 2) gradient.addColorStop(stops[i], stops[i + 1]);
    return gradient;
  }
  function texture(size) {
    const target = document.createElement('canvas');
    target.width = target.height = size;
    const ctx = target.getContext('2d');
    ctx.translate(size / 2, size / 2);
    ctx.scale(size / 2, size / 2);
    return ctx;
  }
  function reflections(ctx, turn, colors) {
    const sweep = ctx.createConicGradient?.(turn, 0, 0) || ctx.createLinearGradient(-1, 1, 1, -1);
    const [black, dark, bronze, light, white, cool] = colors;
    return colorStops(sweep, [
      0, dark, .045, bronze, .10, light, .111, white, .135, bronze, .18, dark,
      .23, black, .30, cool, .34, dark, .41, black, .50, dark, .56, bronze, .615, light,
      .63, bronze, .676, dark, .72, black, .78, dark, .852, light, .903, white,
      .923, light, .96, bronze, .99, dark, 1, dark
    ]);
  }
  const copper = ['#211716','#663923','#af6a39','#fdb971','#fff1cf','#9c9081'];
  const rubber = ['#020608','#070d10','#1b2427','#5c5750','#c79066','#335567'];

  function materials(size) {
    const face = texture(size);
    const hub = texture(1024);
    const logo = texture(size);
    const stamp = texture(size);
    const metal = reflections(face, -.07, copper);
    const inverse = reflections(face, Math.PI, copper);
    const gloss = reflections(face, -.24, rubber);
    const inside = reflections(face, Math.PI - .24, rubber);
    // A deterministic grain field is shared by the cast rubber and the stamp.
    let seed = 47153;
    const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
    const noise = document.createElement('canvas');
    noise.width = noise.height = 320;
    const src = noise.getContext('2d');
    const grain = src.createImageData(320, 320);
    for (let i = 0; i < grain.data.length; i += 4) {
      const v = rand();
      grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = v < .6 ? 0 : 220;
      grain.data[i+3] = (rand() ** 3) * (v < .6 ? 104 : 42);
    }
    src.putImageData(grain, 0, 0);
    function dust(ctx, intensity) {
      const n = ctx.canvas.width;
      ctx.save();
      ctx.resetTransform();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = intensity;
      ctx.fillStyle = ctx.createPattern(noise, 'repeat');
      ctx.fillRect(0, 0, n, n);
      ctx.restore();
    }
    function cast(base) {
      return colorStops(face.createLinearGradient(-.8, .85, .74, -.74), base);
    }
    const body = cast([0,'#233943',.16,'#0e191e',.44,'#080e12',.76,'#17262c',.9,'#333330',1,'#925434']);
    const rim = cast([0,'#305361',.2,'#0b171c',.4,'#070b0d',.68,'#1b2d33',.88,'#3c3931',1,'#af6036']);
    // Outer bumper, broad lettering field and concentric compression ridges.
    ring(face, .648, .693, body);
    ring(face, .993, .014, gloss);
    ring(face, .955, .066, rim);
    ring(face, .982, .003, gloss);
    ring(face, .970, .002, '#ffffff17');
    ring(face, .925, .014, inside);
    ring(face, .913, .012, '#020506');
    ring(face, .907, .004, gloss);
    ring(face, .901, .003, metal);
    ring(face, .893, .005, '#020608');
    ring(face, .561, .016, inside);
    ring(face, .541, .023, '#03090c');
    ring(face, .533, .012, gloss);
    ring(face, .523, .005, metal);
    ring(face, .515, .012, rim);
    ring(face, .5, .015, inside);
    ring(face, .484, .018, '#020608');
    ring(face, .47, .012, gloss);
    ring(face, .4, .13, rim);
    for (let j = 0; j < 10; j++) {
      ring(face, .365 + .0096*j, .0022, '#0009');
      ring(face, .368 + .0096*j, .002, '#ffffff0b');
    }
    ring(face, .347, .017, inside);
    ring(face, .337, .008, inverse);
    ring(face, .322, .022, '#010407');
    dust(face, .85);

    // Circular machining marks, turned chamfers and inset polished lip.
    hub.scale(1/sleeve, 1/sleeve);
    const brass = reflections(hub, -.025, copper);
    const edge = reflections(hub, Math.PI + .19, copper);
    ring(hub, .23, .18, brass);
    ring(hub, .313, .012, edge);
    ring(hub, .306, .002, '#160b07');
    ring(hub, .292, .024, brass);
    ring(hub, .279, .004, '#fff6eaba');
    ring(hub, .275, .005, edge);
    ring(hub, .223, .10, 'rgba(18,12,7,.43)');
    for (let j = 0; j < 180; j++) {
      ring(hub, .162 + rand()*.145, .00025+rand()*.0006, rand()>.55 ? '#ffffff30' : '#090e1240');
    }
    ring(hub, .183, .004, '#110b0c');
    ring(hub, .18, .003, brass);
    ring(hub, .173, .009, edge);
    ring(hub, .166, .006, '#160f11');
    ring(hub, .161, .004, '#382018');
    ring(hub, .154, .011, brass);
    ring(hub, .148, .002, '#ffdeab');
    ring(hub, .144, .008, edge);
    dust(hub, .25);

    // Stamp on a separate transparent layer. The raised printing physically
    // rotates with the plate while the bright reflections stay in world space.
    stamp.save();
    stamp.resetTransform();
    stamp.translate(size/2,size/2);
    stamp.scale(size/2000,size/2000);
    stamp.fillStyle = 'white';
    stamp.textAlign = 'center';
    stamp.textBaseline = 'middle';
    function type(text, start, sweep, radius, width, height) {
      stamp.font = '900 180px Arial, sans-serif';
      for (let j = 0; j < text.length; j++) {
        const letter = text[j];
        if (letter === ' ') continue;
        stamp.save();
        stamp.rotate(start + sweep * j/(text.length - 1));
        stamp.translate(0, -radius);
        const m = stamp.measureText(letter);
        stamp.scale(width*(letter === 'I' ? .48 : 1)/m.width,height/(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
        stamp.fillText(letter, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent)/2);
        stamp.restore();
      }
    }
    type('ELITE', -.367, .734, 729, 109, 142);
    type('KINETICS', .625, -1.25, -729, 104, 139);
    for (const side of [-1, 1]) {
      stamp.save();
      stamp.translate(side*731,0);
      stamp.scale(.82,1);
      stamp.font = '900 172px Arial, sans-serif';
      stamp.fillText('20',0,-28);
      stamp.font = '900 56px Arial, sans-serif';
      stamp.fillText('K G',0,78);
      stamp.restore();
    }
    for (const sign of [-1,1]) {
      for (const side of [-1,1]) {
        stamp.save();
        stamp.rotate(sign * (side<0 ? .933 : Math.PI-.99));
        stamp.translate(0,-733);
        stamp.transform(1,0,-.28,1,0,0);
        for(let j=-1;j<=1;j++) stamp.fillRect(j*38-12,-27,24,54);
        stamp.restore();
      }
    }
    stamp.restore();
    const emboss = (x,y,color) => {
      const g = logo.createLinearGradient(-1,1,1,-1);
      colorStops(g,color);
      stamp.globalCompositeOperation = 'source-in';
      stamp.fillStyle = g;
      stamp.fillRect(-1,-1,2,2);
      logo.drawImage(stamp.canvas,-1+x,-1+y,2,2);
    };
    emboss(-.008,.009,[0,'#000',1,'#010505']);
    emboss(.002,-.002,[0,'#a8825a',.4,'#f3b774',1,'#ffedc8']);
    emboss(0,0,[0,'#ffe1bb',.22,'#ad7849',.48,'#dda768',.72,'#ffdeb0',1,'#f9af62']);
    dust(logo,.48);
    // Narrow reflected key light follows the rolled outer bevel on tilt.
    const key = texture(896);
    key.scale(1/1.08,1/1.08);
    const glint = colorStops(key.createLinearGradient(-.8,-.8,.8,.8),
      [0,'#ffad5200',.29,'#ffad5200',.44,'#ffa33d80',.5,'#ffdaa4',.56,'#ffa33d80',.71,'#ffad5200',1,'#ffad5200']);
    key.beginPath();
    key.arc(0,0,.998,-Math.PI/2,0);
    key.strokeStyle = glint;
    for (const [width,opacity] of [[.12,.035],[.065,.075],[.03,.11],[.018,.15],[.008,.25],[.0035,.96]]) {
      key.lineWidth = width;
      key.globalAlpha = opacity;
      key.stroke();
    }
    // Pre-filter the fine machining marks to avoid shimmer at small sizes.
    const inserts = [hub.canvas];
    for(let n=512; n>=128; n/=2) {
      const level = texture(n);
      level.drawImage(inserts[inserts.length - 1],-1,-1,2,2);
      inserts.push(level.canvas);
    }
    return {face:face.canvas, inserts, logo:logo.canvas, key:key.canvas};
  }

  window.createPlate = function createPlate(parent) {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    parent.append(canvas);
    const ctx = canvas.getContext('2d');
    const {face,inserts,logo,key} = materials(innerWidth < 720 ? 1280 : 1792);
    const pi = Math.PI;
    return function update({x, y, radius:r, yaw=0, roll=0, pitch=0}) {
      const w = parent.clientWidth, h = parent.clientHeight;
      const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2600000/(w*h)));
      if (canvas.width !== Math.round(w*d) || canvas.height !== Math.round(h*d)) {
        canvas.width = Math.round(w*d);
        canvas.height = Math.round(h*d);
      }
      ctx.resetTransform();
      ctx.clearRect(0,0,canvas.width,canvas.height);
      if (r <= 0 || !w || !h) return;
      const sy = Math.sin(yaw), cy = Math.cos(yaw);
      const sp = Math.sin(pitch), cp = Math.cos(pitch);
      const nz = cy * cp, front = nz >= 0 ? 1 : -1;
      const ax = sy * cp * front, ay = -sp * front;
      const angle = Math.atan2(ay,ax);
      const flat = Math.max(.00001,Math.abs(nz));
      const depth = Math.hypot(ax, ay) * halfDepth;
      ctx.setTransform(d*r,0,0,d*r,x*d,y*d);
      ctx.rotate(angle);
      // In profile the projected depth runs along local X.
      if (depth > 1e-6) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(-depth,0,flat,1,0,pi/2,pi*1.5);
        ctx.ellipse(depth,0,flat,1,0,-pi/2,pi/2);
        ctx.closePath();
        const side = ctx.createLinearGradient(0,-1,0,1);
        const ramp = ['#ce8c55','#413832','#19272c','#071219','#020708','#13232e','#5b7b7e'];
        if(Math.cos(angle)+Math.sin(angle)<0) ramp.reverse();
        ramp.forEach((color,i)=>side.addColorStop([0,.045,.17,.39,.78,.95,1][i],color));
        ctx.fillStyle = side;
        ctx.fill();
        ctx.clip();
        ctx.lineWidth = .006;
        for(const i of [-.91,-.7,.7,.91]){
          ctx.beginPath();
          ctx.ellipse(i*depth,0,flat,1,0,pi/2,pi*1.5);
          ctx.strokeStyle = Math.abs(i)>.8 ? '#ffffff27':'#0009';
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.translate(depth,0);
      ctx.scale(flat,1);
      ctx.save();
      ctx.rotate(-angle);
      const farthest = Math.hypot(Math.max(w-x,x), Math.max(h-y,y))/r;
      if(farthest > .31*flat-depth) {
        ctx.drawImage(face,-1,-1,2,2);
        ctx.save();
        const turn = Math.atan2(-sp * sy * front, cp + cy * front);
        ctx.rotate(turn + roll*front);
        ctx.drawImage(logo,-1,-1,2,2);
        ctx.restore();
        ctx.save();
        ctx.rotate(.36*ax + .28*ay);
        ctx.drawImage(key,-1.08,-1.08,2.16,2.16);
        ctx.restore();
      }
      ctx.save();
      ctx.rotate(.7*ax + .52*ay);
      const level = Math.min(3,Math.max(0,Math.floor(Math.log2(1024/(2*sleeve*r*d)))));
      ctx.drawImage(inserts[level],-sleeve,-sleeve,2*sleeve,2*sleeve);
      ctx.restore();
      ctx.restore();
      // The visible aperture is the intersection of front and rear bores.
      ctx.save();
      ctx.beginPath();
      ctx.arc(0,0,bore,0,tau);
      ctx.clip();
      if(depth>0){
        ctx.fillStyle = colorStops(ctx.createLinearGradient(0,-bore,0,bore),
          [0,'#311b13',.19,'#d99458',.26,'#fee6bc',.35,'#91421f',.57,'#3a2019',.94,'#080b0e',1,'#ca854d']);
        ctx.fillRect(-bore,-bore,2*bore,2*bore);
      }
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'black';
      ctx.beginPath();
      ctx.arc(-2*depth/flat,0,bore,0,tau);
      ctx.fill();
      ctx.restore();
    };
  };
})();

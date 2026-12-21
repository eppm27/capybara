// ---------- The water floor: pebbles, dancing sunlight and ripples, drawn on the GPU ----------
const FRAG = `
    precision highp float;
    uniform vec2 uRes; uniform float uTime; uniform vec4 uRip[8]; uniform vec3 uTint; uniform float uSun;
    // A sine-free hash stays smooth at the fine scales the sand and glints use.
    float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    vec3 pebbles(vec2 p){vec2 n=floor(p),f=fract(p);float d1=8.,d2=8.;float id=0.;
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j));
        vec2 o=vec2(hash(n+g),hash(n+g+19.1));vec2 r=g+o-f;float d=dot(r,r);
        if(d<d1){d2=d1;d1=d;id=hash(n+g+7.3);}else if(d<d2){d2=d;}}
      return vec3(sqrt(d1),sqrt(d2),id);}
    float caustic(vec2 p,float t){vec2 i=p;float c=1.;float k=.005;
      for(int n=0;n<4;n++){float tt=t*(1.-(3.5/float(n+1)));
        i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));
        c+=1./length(vec2(p.x/(sin(i.x+tt)/k),p.y/(cos(i.y+tt)/k)));}
      c/=4.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}
    float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
    // The water's surface: two slow layers of gentle swell drifting different ways.
    float surf(vec2 p,float t){return fbm(p*2.6+vec2(t*.13,t*.07))+.5*fbm(p*4.8-vec2(t*.09,-t*.16));}
    void main(){
      vec2 uv=gl_FragCoord.xy/uRes; uv.y=1.-uv.y;
      float asp=uRes.x/uRes.y; vec2 q=vec2(uv.x*asp,uv.y);
      // Distance in from the rocks: shallow at the edge, deepest in the middle.
      float edge=min(min(uv.x,1.-uv.x)*asp,min(uv.y,1.-uv.y));
      float depth=smoothstep(.06,.42,edge);
      vec2 e=vec2(.004,0.);
      vec2 slope=vec2(surf(q+e.xy,uTime)-surf(q-e.xy,uTime),surf(q+e.yx,uTime)-surf(q-e.yx,uTime))/(2.*e.x);
      vec2 off=vec2(0.); float ring=0.;
      for(int k=0;k<8;k++){vec4 r=uRip[k]; if(r.w<=0.) continue;
        float age=uTime-r.z; if(age<0.||age>3.) continue;
        vec2 d=q-vec2(r.x*asp,r.y); float dist=length(d); float rad=age*.22;
        float w=sin((dist-rad)*70.)*exp(-abs(dist-rad)*26.)*exp(-age*1.3)*r.w;
        off+=normalize(d+1e-4)*w*.012; ring+=w;}
      // Looking through moving water bends the floor, more where it's deeper.
      off+=slope*.0011*(.35+depth);
      off.x+=ring*.004;
      vec2 fq=q+off;
      vec3 pb=pebbles(fq*11.);
      float seam=smoothstep(0.,.16,pb.y-pb.x);
      // Rounded pebbles in soft pastel stone: lit on top, darker toward the gaps, with fine sand between.
      float dome=1.-smoothstep(.0,.75,pb.x);
      vec3 stone=mix(vec3(.58,.56,.62),vec3(.80,.74,.70),pb.z)*(.78+.3*dome);
      vec3 sand=vec3(.66,.64,.62)*(.85+.3*noise(fq*160.));
      vec3 floorC=mix(sand,stone,seam)*(.9+.12*noise(fq*38.));
      // Caustics, split slightly by colour the way real light is, softer in the deep middle.
      float t1=uTime*.42+23.,t2=uTime*.35+7.;
      vec2 cq=fq*6.2831;
      vec3 cs=vec3(caustic(cq*1.1-250.+.012,t1),caustic(cq*1.1-250.,t1),caustic(cq*1.1-250.-.012,t1))*.8
             +caustic(cq*1.8-170.,t2)*.35;
      vec3 col=floorC+vec3(1.,.97,.9)*cs*.6*uSun*(1.-.45*depth);
      // The milky spring water: pale mint at the edge, deeper aqua and cloudier in the middle.
      vec3 shallowW=vec3(.72,.92,.88), deepW=vec3(.42,.73,.75);
      col=mix(col,mix(shallowW,deepW,depth),.34+.34*depth);
      col*=.95+.1*fbm(fq*2.4+uTime*.03);
      // Wet, shaded water tucked under the rocks.
      col*=mix(.66,1.,smoothstep(.03,.12,edge));
      // The sky caught on the surface: a soft sheen, then small bright glints where the swell faces the sun.
      vec3 N=normalize(vec3(-slope*.035,1.));
      vec3 H=normalize(normalize(vec3(-.45,.55,1.))+vec3(0.,0.,1.));
      float spec=pow(max(dot(N,H),0.),180.);
      float sheen=smoothstep(.0,.06,1.-N.z);
      col+=vec3(.92,.96,1.)*sheen*.07;
      col+=vec3(1.,.98,.94)*spec*.8*uSun;
      col+=vec3(.95,1.,1.)*ring*.07;
      col*=uTint;
      float vig=smoothstep(.95,.3,length((uv-.5)*vec2(1.1,1.3)));
      col*=mix(.82,1.,vig);
      gl_FragColor=vec4(col,1.);
    }`;

let gl = null, uRes, uTime, uRip, uTint, uSun, flatDim = '', waterTried = false, waterNever = false, restoring = false;
// The plain painted floor's two colours (as in css/screen.css), tinted with the light like the water.
const FLAT_IN = [179, 226, 216], FLAT_OUT = [110, 174, 165];
const flatWater = (tint) => {
  const rgb = (c) => `rgb(${c.map((v, i) => Math.min(255, Math.round(v * tint[i]))).join(',')})`;
  return `radial-gradient(80% 80% at 50% 50%,${rgb(FLAT_IN)},${rgb(FLAT_OUT)})`;
};
// Sets the water up on the GPU, or a plain painted floor when it can't be.
const setupWater = () => {
  const first = !waterTried;
  waterTried = true;
  try {
    gl = water.getContext('webgl', { antialias: false });
    if (!gl) throw new Error('WebGL is not available');
    if (gl.isContextLost()) throw new Error('the GPU is busy');
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader failed');
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link failed');
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    uRes = gl.getUniformLocation(prog, 'uRes');
    uTime = gl.getUniformLocation(prog, 'uTime');
    uRip = gl.getUniformLocation(prog, 'uRip');
    uTint = gl.getUniformLocation(prog, 'uTint');
    uSun = gl.getUniformLocation(prog, 'uSun');
    water.classList.remove('flat');
    water.style.background = flatDim = '';
  } catch (err) {
    // A plain painted floor stands in when the GPU can't draw the water.
    // Not there from the start means this phone has no GPU water at all.
    if (first) { console.warn('Hot spring water shader unavailable:', err); waterNever = true; }
    gl = null;
    water.classList.add('flat');
  }
};
// A phone takes the GPU back from an app left unseen for a while, which wipes the water. The painted
// floor stands in until the phone hands it back, and then the water is set up again (wakeUp, further
// down, starts on a new one if it never is).
const watchWater = () => {
  water.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (e.target !== water) return;
    gl = null;
    water.classList.add('flat');
  });
  water.addEventListener('webglcontextrestored', (e) => {
    if (e.target !== water) return;
    restoring = false;
    setupWater();
    if (gl && !document.hidden) resize();
  });
};
setupWater();
watchWater();

// ---------- Pre-drawn soft shapes ----------
// Each is kept with how to paint it again, since a phone can wipe them while the app sits unseen.
const sprites = [];
const sprite = (size, stops) => {
  const c = document.createElement('canvas');
  const paint = () => {
    c.width = c.height = size;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([o, col]) => grad.addColorStop(o, col));
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  };
  paint();
  sprites.push(paint);
  return c;
};
const shadowSprite = sprite(128, [[0, 'rgba(40,40,70,.36)'], [.55, 'rgba(40,40,70,.17)'], [1, 'rgba(40,40,70,0)']]);
const steamSprite = sprite(128, [[0, 'rgba(255,255,255,.55)'], [.45, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,255,0)']]);
const glowSprite = sprite(256, [[0, 'rgba(255,206,150,.8)'], [.3, 'rgba(255,170,140,.32)'], [1, 'rgba(255,150,150,0)']]);
const cloudSprite = sprite(128, [[0, 'rgba(52,46,92,.42)'], [.5, 'rgba(52,46,92,.24)'], [1, 'rgba(52,46,92,0)']]);
const flySprite = sprite(64, [[0, 'rgba(255,252,200,1)'], [.22, 'rgba(236,255,150,.65)'], [1, 'rgba(210,255,120,0)']]);
const softShadow = (x, y, rx, ry, a = 1) => {
  ctx.globalAlpha = a;
  ctx.drawImage(shadowSprite, x - rx, y - ry, rx * 2, ry * 2);
  ctx.globalAlpha = 1;
};
// A little game controller, long side across, d-pad on the left and four coloured buttons on the right.
const gamepad = (c, color) => {
  c.fillStyle = color;
  ellipse(c, -11, 4, 8, 8.5); c.fill();
  ellipse(c, 11, 4, 8, 8.5); c.fill();
  rrect(c, -17, -8, 34, 15, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; rrect(c, -14, -7, 28, 3, 1.5); c.fill();
  c.fillStyle = '#6f5a80';
  c.fillRect(-14, -1.8, 7.5, 2.6); c.fillRect(-11.55, -4.3, 2.6, 7.6);
  for (const [x, y, col] of [[10, -3.2, '#ff8fae'], [13.4, 0, '#7fd3b8'], [10, 3.2, '#ffcf6e'], [6.6, 0, '#8fbaff']]) {
    c.fillStyle = col; ellipse(c, x, y, 1.7, 1.7); c.fill();
  }
};
const flower = (c, x, y, r, color) => {
  c.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    ellipse(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, r * 0.36, a);
    c.fill();
  }
  c.fillStyle = '#ffd86b';
  ellipse(c, x, y, r * 0.3, r * 0.3);
  c.fill();
};

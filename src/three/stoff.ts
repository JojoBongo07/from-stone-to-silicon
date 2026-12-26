import * as THREE from 'three';

/**
 * Prozedurale Stoffe. Alle Oberflächen entstehen im Shader aus dreidimensionalem Rauschen; es
 * gibt keine Bilddateien. Jede Geometrie trägt dafür das Attribut `aTex`: xyz ist die Lage im
 * Werkstoff (Faserrichtung = y), w ein freier Zusatz (Kortex, Ruß, Bewuchs, Glut …).
 */
export const uZeit = { value: 0 };

export type StoffArt = keyof typeof MUSTER;

export interface StoffWahl {
  farbe?: string;
  farbe2?: string;
  farbe3?: string;
  rau?: number;
  metall?: number;
  /** Musterdichte; 1 passt zu einem Exponat von etwa zwei Einheiten Größe */
  skala?: number;
  relief?: number;
  /** vier freie Musterwerte */
  p?: [number, number, number, number];
  deckkraft?: number;
  doppelseitig?: boolean;
  glut?: string;
  glutstaerke?: number;
  klarlack?: number;
}

const RAUSCHEN = /* glsl */ `
varying vec4 vTex;
uniform vec3 uC2; uniform vec3 uC3; uniform vec4 uP; uniform float uSkala; uniform float uRelief; uniform float uZeit;
float h31(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
// Rauschen, das unterhalb der Bildauflösung in seinen Mittelwert übergeht (kein Flimmern)
float n3(vec3 p){ vec3 w=fwidth(p); float fw=max(w.x,max(w.y,w.z)); vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  float v=mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);
  return mix(v,.5,smoothstep(.35,1.1,fw)); }
float f3(vec3 p){ return (n3(p)*.5+n3(p*2.03+7.1)*.27+n3(p*4.1+3.3)*.15+n3(p*8.2+1.7)*.08); }
vec2 zell(vec3 p){ vec3 w=fwidth(p); float fw=max(w.x,max(w.y,w.z)); vec3 i=floor(p), f=fract(p); float a=8., b=8.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z);
    vec3 o=vec3(h31(i+g),h31(i+g+17.3),h31(i+g+41.7)); float d=dot(g+o-f,g+o-f); if(d<a){b=a;a=d;}else if(d<b){b=d;} }
  return mix(sqrt(vec2(a,b)),vec2(.5,.85),smoothstep(.3,.95,fw)); }
vec2 ebene(vec3 p){ vec3 n=abs(cross(dFdx(vTex.xyz),dFdy(vTex.xyz))); n/=max(1e-9,max(n.x,max(n.y,n.z)));
  return n.y>.8? p.xz : (n.x>n.z? p.zy : p.xy); }
float fein(vec2 q){ return 1.-smoothstep(.25,.8,max(fwidth(q.x),fwidth(q.y))); }
`;

/** Jedes Muster liefert eine Höhe H und verändert Farbe c, Rauheit r, Metall m, Leuchten e. */
interface Muster {
  h: string;
  f: string;
  grund: {
    farbe: string;
    farbe2?: string;
    farbe3?: string;
    rau: number;
    metall?: number;
    relief: number;
    p?: [number, number, number, number];
  };
}
const M = (h: string, f: string, grund: Muster['grund']): Muster => ({ h, f, grund });

const MUSTER = {
  glatt: M(`return n3(p*30.)*.3;`, `c*=.96+.08*n3(p*3.);`, { farbe: '#c9c4b8', rau: 0.55, relief: 0.0006 }),
  stein: M(
    `return f3(p*5.)*.8+n3(p*38.)*.12;`,
    `float a=f3(p*1.9+4.); c=mix(c,uC2,smoothstep(.36,.66,a)); c*=.72+.56*h; c=mix(c,uC3,smoothstep(.62,.7,n3(p*22.))*.35); r=clamp(r+.2*(h-.5),.2,1.);`,
    { farbe: '#8d8a83', farbe2: '#6f6c68', farbe3: '#b9b4a8', rau: 0.86, relief: 0.035 },
  ),
  granit: M(
    `return n3(p*26.)*.4+f3(p*4.)*.4;`,
    `float a=n3(p*15.+2.),b=n3(p*21.+9.),g=n3(p*34.); c=mix(c,uC2,smoothstep(.5,.6,a)); c=mix(c,uC3,smoothstep(.62,.68,b)); c*=.88+.24*g; r=mix(r,.35,smoothstep(.62,.68,b)*.5);`,
    { farbe: '#b8aea5', farbe2: '#8d8a88', farbe3: '#26272a', rau: 0.62, relief: 0.008 },
  ),
  holz: M(
    `float k=n3(vec3(p.x*62.,p.y*2.6,p.z*62.)); return k*.7+n3(vec3(p.x*18.,p.y*1.1,p.z*18.))*.5;`,
    `vec3 q=p; q.xz+=(vec2(n3(p*vec3(1.3,.32,1.3)+3.),n3(p*vec3(1.3,.32,1.3)+13.))-.5)*.42;
     float d=length(q.xz+vec2(.23,.17))*15.*uP.x+n3(p*vec3(2.4,.5,2.4))*1.4; float g=fract(d);
     float ring=smoothstep(0.,.72,g)*(1.-smoothstep(.86,1.,g)); c=mix(c,uC2,ring*.62); c*=.74+.42*h; r=clamp(r+.16*(ring-.5),.2,1.);`,
    { farbe: '#a57a4d', farbe2: '#6d4728', rau: 0.68, relief: 0.006, p: [1, 0, 0, 0] },
  ),
  rinde: M(
    `float a=n3(vec3(p.x*9.,p.y*2.2,p.z*9.)),b=n3(vec3(p.x*22.,p.y*5.,p.z*22.)); a=(a-.5)*2.; b=(b-.5)*2.; return sqrt(a*a+.02)*.8+sqrt(b*b+.06)*.25;`,
    `c=mix(uC2,c,smoothstep(.1,.7,h)); c*=.8+.4*n3(p*4.);`,
    { farbe: '#7b6552', farbe2: '#3b2f27', rau: 0.95, relief: 0.045 },
  ),
  knochen: M(
    `return n3(vec3(p.x*30.,p.y*4.,p.z*30.))*.5+n3(p*9.)*.4;`,
    `float a=f3(p*2.6); c=mix(c,uC2,smoothstep(.42,.72,a)*.7); float k=smoothstep(.7,.8,n3(vec3(p.x*52.,p.y*9.,p.z*52.))); c=mix(c,uC3,k*.5); c*=.88+.2*h;`,
    { farbe: '#e2d7bd', farbe2: '#c0a77c', farbe3: '#7c6442', rau: 0.55, relief: 0.006 },
  ),
  ton: M(
    `return n3(vec3(p.x*4.,p.y*46.,p.z*4.))*.35*uP.x+f3(p*14.)*.6;`,
    `float a=f3(p*1.6+2.); c=mix(c,uC2,smoothstep(.4,.7,a)*.75); c=mix(c,uC3,clamp(w,0.,1.)*smoothstep(.2,.6,f3(p*2.4+8.)+w*.4-.2)); c*=.86+.26*h; r=clamp(r+.1*(h-.5),.2,1.);`,
    { farbe: '#b8714a', farbe2: '#94543a', farbe3: '#2c2522', rau: 0.84, relief: 0.012, p: [1, 0, 0, 0] },
  ),
  lehm: M(
    `return f3(p*7.)*.9+smoothstep(.62,.7,n3(vec3(p.x*34.,p.y*7.,p.z*34.)))*.35;`,
    `float s=smoothstep(.64,.72,n3(vec3(p.x*8.,p.y*42.,p.z*20.))); c=mix(c,uC2,smoothstep(.35,.65,f3(p*1.7))); c=mix(c,uC3,s*.55); c*=.8+.36*h;`,
    { farbe: '#a98660', farbe2: '#8c6b4a', farbe3: '#d2b87e', rau: 0.95, relief: 0.03 },
  ),
  metall: M(
    `return n3(vec3(p.x*70.,p.y*3.,p.z*70.))*.5+n3(p*9.)*.3;`,
    `float a=f3(p*2.1+1.); float pt=smoothstep(1.-uP.x,1.25-uP.x,a+.22*n3(p*13.)); c=mix(c,uC2,pt); m=mix(m,.15,pt*.85); r=clamp(mix(r+.16*(h-.4),.88,pt),.12,1.); c*=.92+.14*h;`,
    { farbe: '#b9bcc0', farbe2: '#4d6f63', rau: 0.36, metall: 1, relief: 0.0022, p: [0, 0, 0, 0] },
  ),
  gehaemmert: M(
    `vec2 z=zell(p*7.); return z.x*.9+n3(p*40.)*.05;`,
    `float a=f3(p*2.1+1.); float pt=smoothstep(1.-uP.x,1.25-uP.x,a+.2*n3(p*11.)); c=mix(c,uC2,pt); m=mix(m,.15,pt*.85); r=clamp(mix(r+.1*(n3(p*24.)-.5),.86,pt),.12,1.);`,
    { farbe: '#c97b52', farbe2: '#3f7f6d', rau: 0.34, metall: 1, relief: 0.022, p: [0, 0, 0, 0] },
  ),
  rost: M(
    `return f3(p*11.)*.9;`,
    `float a=f3(p*3.+3.); c=mix(c,uC2,smoothstep(.35,.65,a)); c=mix(c,uC3,smoothstep(.55,.75,f3(p*6.))*.6); c*=.75+.45*h; m*=1.-smoothstep(.3,.55,a)*.8; r=clamp(.55+.4*a,.3,1.);`,
    { farbe: '#4c4a49', farbe2: '#7d472c', farbe3: '#a7673a', rau: 0.75, metall: 0.75, relief: 0.018 },
  ),
  guss: M(`return n3(p*48.)*.35+f3(p*8.)*.4;`, `c*=.82+.34*f3(p*3.); r=clamp(r+.12*(h-.4),.2,1.);`, {
    farbe: '#3b3f42',
    rau: 0.55,
    metall: 0.85,
    relief: 0.006,
  }),
  leder: M(
    `vec2 z=zell(p*16.); return smoothstep(.0,.5,z.y-z.x)*.5+n3(p*5.)*.6;`,
    `c=mix(c,uC2,smoothstep(.38,.7,f3(p*2.2))); c*=.78+.34*h; r=clamp(r-.12*h+.05,.2,1.);`,
    { farbe: '#8a5b37', farbe2: '#5f3b23', rau: 0.68, relief: 0.012 },
  ),
  fell: M(
    `return n3(vec3(p.x*46.,p.y*7.,p.z*46.))*.8+n3(p*6.)*.5;`,
    `c=mix(c,uC2,smoothstep(.35,.7,f3(p*2.5))); c*=.6+.6*h;`,
    { farbe: '#8b6a4a', farbe2: '#4b382a', rau: 1, relief: 0.05 },
  ),
  gewebe: M(
    `vec2 q=vec2(p.x+p.z,p.y)*30.*uP.x; vec2 i=floor(q),f=fract(q)-.5; float k=mod(i.x+i.y,2.); float a=cos(f.x*3.1416),b=cos(f.y*3.1416); return mix(.5,(k<.5? a*(.65+.35*b): b*(.65+.35*a)),fein(q));`,
    `vec2 q=vec2(p.x+p.z,p.y)*30.*uP.x; vec2 i=floor(q); float k=mod(i.x+i.y,2.); vec3 t=mix(mix(c,uC2,.5),k<.5?c:uC2,fein(q)); c=t*(.7+.42*h)*(.9+.2*n3(vec3(i*.37,1.)));`,
    { farbe: '#d8cdb4', farbe2: '#c7b893', rau: 0.95, relief: 0.02, p: [1, 0, 0, 0] },
  ),
  papier: M(
    `return n3(p*60.)*.5+n3(vec3(p.x*8.,p.y*40.,p.z*8.))*.2;`,
    `c=mix(c,uC2,smoothstep(.45,.8,f3(p*2.))*.6); c*=.95+.08*h;`,
    { farbe: '#e9e2cf', farbe2: '#cdbb93', rau: 0.95, relief: 0.0014 },
  ),
  papyrus: M(
    `return n3(vec3(p.x*55.,p.y*2.5,p.z*3.))*.5+n3(vec3(p.x*2.5,p.y*55.,p.z*3.))*.4;`,
    `float s=n3(vec3(p.x*11.,p.y*.7,1.)),t=n3(vec3(p.x*.7,p.y*11.,7.)); c=mix(c,uC2,(s*.6+t*.4-.3)*1.1); c*=.86+.26*h;`,
    { farbe: '#d7bf8a', farbe2: '#a98a50', rau: 0.9, relief: 0.008 },
  ),
  seil: M(`return n3(vec3(p.x*40.,p.y*9.,p.z*40.));`, `c=mix(c,uC2,n3(p*vec3(9.,2.,9.))*.7); c*=.62+.6*h;`, {
    farbe: '#b99a63',
    farbe2: '#8a6c3f',
    rau: 0.95,
    relief: 0.012,
  }),
  stroh: M(
    `return n3(vec3(p.x*34.,p.y*2.2,p.z*34.))*.9+n3(vec3(p.x*90.,p.y*5.,p.z*90.))*.35;`,
    `c=mix(uC2,c,h); c*=.75+.4*n3(p*3.);`,
    { farbe: '#cdb06b', farbe2: '#6d552b', rau: 1, relief: 0.05 },
  ),
  erde: M(
    `return f3(p*3.)*1.+n3(p*24.)*.18;`,
    `float a=f3(p*1.1+5.); c=mix(c,uC2,smoothstep(.38,.62,a)); float g=clamp(w,0.,1.)*smoothstep(.25,.55,f3(p*3.2+2.)+w*.35-.1); c=mix(c,uC3*(.7+.6*n3(p*vec3(38.,8.,38.))),g); c*=.76+.44*h; r=1.;`,
    { farbe: '#7a6248', farbe2: '#94794f', farbe3: '#6f7d3e', rau: 1, relief: 0.06 },
  ),
  sand: M(
    `return f3(p*2.2)*.8+(.5+.5*sin((p.x*.9+p.z*.4+n3(p*1.4)*.9)*uP.x))*.18+n3(p*60.)*.06;`,
    `c=mix(c,uC2,smoothstep(.36,.66,f3(p*1.3+9.))); c*=.85+.26*h; c*=.94+.12*n3(p*80.); r=1.;`,
    { farbe: '#d3b27c', farbe2: '#b98f5a', rau: 1, relief: 0.045, p: [26, 0, 0, 0] },
  ),
  schnee: M(
    `return f3(p*1.6)*1.2+n3(p*40.)*.05;`,
    `c=mix(c,uC2,smoothstep(.45,.75,f3(p*1.4+3.))*.6); c=mix(c,uC3,clamp(w,0.,1.)*smoothstep(.35,.6,f3(p*4.)+w*.3-.1)); r=.75;`,
    { farbe: '#e6ebee', farbe2: '#b9c8d6', farbe3: '#6c6553', rau: 0.8, relief: 0.05 },
  ),
  wasser: M(
    `return n3(vec3(p.x*3.2+uZeit*.35,uZeit*.4,p.z*4.6))*.45+n3(vec3(p.x*7.-uZeit*.5,uZeit*.7+4.,p.z*11.+uZeit*.3))*.3+n3(vec3(p.x*17.+uZeit*.6,uZeit*.9,p.z*23.))*.12;`,
    `c=mix(c,uC2,smoothstep(.2,.85,h)*.55); r=.08;`,
    { farbe: '#21414b', farbe2: '#386a72', rau: 0.06, metall: 0.05, relief: 0.05 },
  ),
  glut: M(
    `return f3(p*8.);`,
    `float k=f3(p*7.+vec3(0.,uZeit*.12,0.)); float g=smoothstep(.42,.62,k)*(.65+.35*n3(vec3(p.xz*4.,uZeit*1.3))); g*=clamp(uP.x+w,0.,1.2); e+=mix(uC2,uC3,g)*g*uP.y; c=mix(c,c*.4,g); r=.95;`,
    { farbe: '#221d1a', farbe2: '#c21d02', farbe3: '#ff7a14', rau: 0.95, relief: 0.05, p: [1, 2.6, 0, 0] },
  ),
  mauer: M(
    `vec2 q=ebene(p)/uP.xy; float rz=floor(q.y); q.x+=.5*mod(rz,2.); vec2 f=abs(fract(q)-.5); vec2 g=(.5-f)*uP.xy; float fuge=mix(.85,smoothstep(uP.z*.4,uP.z*1.4,min(g.x,g.y)),fein(q)); return fuge*.8+f3(p*6.)*.35;`,
    `vec2 q=ebene(p)/uP.xy; float rz=floor(q.y); q.x+=.5*mod(rz,2.); vec2 i=floor(q); vec2 f=abs(fract(q)-.5); vec2 g=(.5-f)*uP.xy; float k=fein(q); float fuge=mix(.85,smoothstep(uP.z*.4,uP.z*1.4,min(g.x,g.y)),k); float z=mix(.5,h31(vec3(i,3.)),k); c=mix(c,uC2,z*.8); c*=.78+.4*f3(p*4.); c=mix(uC3,c,fuge);`,
    {
      farbe: '#b7a688',
      farbe2: '#93825f',
      farbe3: '#5b5140',
      rau: 0.92,
      relief: 0.02,
      p: [0.4, 0.2, 0.016, 0],
    },
  ),
  raster: M(
    `vec2 q=ebene(p)/uP.xy; vec2 g=(.5-abs(fract(q)-.5))*uP.xy; return mix(.85,smoothstep(uP.z*.4,uP.z*1.4,min(g.x,g.y)),fein(q))*.8;`,
    `vec2 q=ebene(p)/uP.xy; vec2 g=(.5-abs(fract(q)-.5))*uP.xy; float k=fein(q); c=mix(c,uC2,mix(.5,h31(vec3(floor(q),3.)),k)); c=mix(uC3,c,mix(.9,smoothstep(uP.z*.45,uP.z*.75,min(g.x,g.y)),k));`,
    {
      farbe: '#c9cecd',
      farbe2: '#bfc5c4',
      farbe3: '#8b9392',
      rau: 0.6,
      relief: 0.004,
      p: [0.6, 0.6, 0.02, 0],
    },
  ),
  dielen: M(
    `vec2 q=ebene(p); float b=floor(q.x/uP.x); float g=min(fract(q.x/uP.x),1.-fract(q.x/uP.x))*uP.x; return mix(.9,smoothstep(0.,uP.z,g),fein(vec2(q.x/uP.x,0.)))*.8+n3(vec3(q.x*60.,q.y*3.,b*7.))*.3;`,
    `vec2 q=ebene(p); float b=floor(q.x/uP.x); float g=min(fract(q.x/uP.x),1.-fract(q.x/uP.x))*uP.x; float k=fein(vec2(q.x/uP.x,0.)); c=mix(c,uC2,mix(.5,h31(vec3(b,1.,4.)),k)*.8); c*=.72+.42*n3(vec3(q.x*26.,q.y*1.6,b*3.)); c*=.35+.65*mix(.92,smoothstep(0.,uP.z,g),k);`,
    { farbe: '#8d6a45', farbe2: '#6b4c2f', rau: 0.8, relief: 0.012, p: [0.2, 0, 0.012, 0] },
  ),
  schindel: M(
    `vec2 q=ebene(p)/uP.xy; float z=floor(q.y); q.x+=.5*mod(z,2.); vec2 f=fract(q); return mix(.8,(1.-f.y)*.9+smoothstep(.0,.12,min(f.x,1.-f.x))*.4,fein(q));`,
    `vec2 q=ebene(p)/uP.xy; float z=floor(q.y); q.x+=.5*mod(z,2.); vec2 i=floor(q),f=fract(q); float k=fein(q); c=mix(c,uC2,mix(.5,h31(vec3(i,2.)),k)); c*=.8+.3*f3(p*5.); c*=.45+.55*mix(.86,smoothstep(.0,.1,min(f.x,1.-f.x))*smoothstep(0.,.14,1.-f.y),k);`,
    { farbe: '#a4553a', farbe2: '#7f3e2c', rau: 0.9, relief: 0.035, p: [0.16, 0.2, 0, 0] },
  ),
  beton: M(
    `return f3(p*7.)*.5+smoothstep(.72,.8,n3(p*17.))*-.5;`,
    `c=mix(c,uC2,smoothstep(.36,.68,f3(p*1.4))); float a=smoothstep(.6,.66,n3(p*19.+4.)); c=mix(c,uC3,a*uP.x); c*=.86+.26*h;`,
    { farbe: '#a7a49b', farbe2: '#8a877f', farbe3: '#6b5a4a', rau: 0.93, relief: 0.014, p: [0.35, 0, 0, 0] },
  ),
  laub: M(
    `return n3(p*13.)*.8+n3(p*31.)*.4;`,
    `float a=n3(p*9.+3.); c=mix(uC2,c,smoothstep(.25,.75,a)); c=mix(c,uC3,smoothstep(.62,.85,n3(p*17.))*.6); c*=.62+.6*h;`,
    { farbe: '#5f7238', farbe2: '#2f3f20', farbe3: '#9aa552', rau: 0.95, relief: 0.14 },
  ),
  kunststoff: M(`return n3(p*90.)*.4;`, `c*=.98+.04*n3(p*2.);`, {
    farbe: '#2c2f33',
    rau: 0.42,
    relief: 0.0012,
  }),
  gummi: M(`return n3(p*70.)*.5;`, `c*=.85+.3*n3(p*5.);`, { farbe: '#1c1c1d', rau: 0.85, relief: 0.003 }),
  glas: M(
    `return n3(p*2.);`,
    `float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.6); diffuseColor.a=mix(opacity,.92,fr);`,
    {
      farbe: '#b9cfcf',
      rau: 0.05,
      relief: 0.002,
    },
  ),
  wafer: M(
    `return 0.;`,
    `float mu=dot(normalize(vViewPosition),normal); vec2 q=p.xz*uP.x; vec2 f=abs(fract(q)-.5); float ritz=smoothstep(.44,.48,max(f.x,f.y)); vec2 i=floor(q);
     float ph=mu*(9.-14.*uP.z)+n3(vec3(p.xz*1.2,2.))*1.2+dot(p.xz,vec2(.7,.4)); vec3 ir=.5+.5*cos(6.2831*(ph+vec3(0.,.33,.67)));
     float innen=step(length(p.xz),uP.y); float bl=h31(vec3(floor(q*7.),3.)); c=mix(c,mix(c,ir,.62-uP.z)*(.72+.4*bl),innen*(1.-ritz)); c=mix(c,vec3(.5,.52,.55),ritz*innen*.6); r=mix(.16,.3,innen)+uP.w;`,
    { farbe: '#8b9096', rau: 0.18, metall: 1, relief: 0, p: [9, 0.93, 0, 0] },
  ),
  schalttafel: M(
    `vec2 q=ebene(p)*uP.x; vec2 i=floor(q),f=fract(q); float k=h31(vec3(i,1.)); return k>.5?smoothstep(.3,.36,abs(f.x-.5))*.5:smoothstep(.3,.36,abs(f.y-.5))*.5;`,
    `vec2 q=ebene(p)*uP.x; vec2 i=floor(q),f=fract(q); float k=h31(vec3(i,1.)); float ln=k>.5?1.-smoothstep(.08,.12,abs(f.x-.5)):1.-smoothstep(.08,.12,abs(f.y-.5)); float pd=1.-smoothstep(.16,.2,length(f-.5)); float cu=max(ln*.8,step(.8,h31(vec3(i,8.)))*pd)*fein(q); c=mix(c,uC2,cu); m=mix(m,.9,cu*.7); r=mix(r,.35,cu);`,
    { farbe: '#1d4a3a', farbe2: '#c79a55', rau: 0.55, relief: 0.002, p: [18, 0, 0, 0] },
  ),
  chip: M(
    `return 0.;`,
    `vec2 q=ebene(p)*uP.x; float gr=h31(vec3(floor(q/4.),5.)); vec2 z=gr>.5?q:q*vec2(.5,2.); vec2 i=floor(z),f=fract(z); float k=h31(vec3(i,1.+floor(gr*9.))); vec3 a=mix(uC2,uC3,h31(vec3(floor(q/4.),2.))); c=mix(c,a*(.55+.7*k),smoothstep(.04,.1,min(f.x,f.y))*fein(q*.6)); vec2 g=fract(q/4.); c*=.35+.65*smoothstep(.0,.04,min(g.x,g.y));`,
    {
      farbe: '#3a3f47',
      farbe2: '#6f7fa8',
      farbe3: '#b9964f',
      rau: 0.3,
      metall: 0.7,
      relief: 0,
      p: [14, 0, 0, 0],
    },
  ),
} satisfies Record<string, Muster>;

const lager = new Map<string, THREE.MeshStandardMaterial>();

/** Gemeinsam genutzter Stoff; nicht verändern und nicht freigeben. */
export function stoff(art: StoffArt, wahl: StoffWahl = {}): THREE.MeshStandardMaterial {
  const key = art + JSON.stringify(wahl);
  let m = lager.get(key);
  if (!m) lager.set(key, (m = neuerStoff(art, wahl)));
  return m;
}

/** Eigener Stoff, dessen Werte sich zur Laufzeit ändern dürfen. */
export function neuerStoff(
  art: StoffArt,
  wahl: StoffWahl = {},
): THREE.MeshStandardMaterial & { userData: { u: StoffWerte } } {
  const mu: Muster = MUSTER[art];
  const g = mu.grund;
  const glas = art === 'glas';
  const opt: THREE.MeshPhysicalMaterialParameters = {
    color: wahl.farbe ?? g.farbe,
    roughness: wahl.rau ?? g.rau,
    metalness: wahl.metall ?? g.metall ?? 0,
    transparent: glas || (wahl.deckkraft ?? 1) < 1,
    opacity: wahl.deckkraft ?? (glas ? 0.16 : 1),
    depthWrite: !glas && (wahl.deckkraft ?? 1) > 0.5,
    side: wahl.doppelseitig ? THREE.DoubleSide : THREE.FrontSide,
    emissive: wahl.glut ?? '#000000',
    emissiveIntensity: wahl.glutstaerke ?? 1,
  };
  const m = wahl.klarlack
    ? new THREE.MeshPhysicalMaterial({ ...opt, clearcoat: wahl.klarlack, clearcoatRoughness: 0.12 })
    : new THREE.MeshStandardMaterial(opt);
  const u: StoffWerte = {
    uC2: { value: new THREE.Color(wahl.farbe2 ?? g.farbe2 ?? wahl.farbe ?? g.farbe) },
    uC3: { value: new THREE.Color(wahl.farbe3 ?? g.farbe3 ?? wahl.farbe ?? g.farbe) },
    uP: { value: new THREE.Vector4(...(wahl.p ?? g.p ?? [0, 0, 0, 0])) },
    uSkala: { value: wahl.skala ?? 1 },
    uRelief: { value: (wahl.relief ?? 1) * g.relief },
    uZeit,
  };
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 aTex; varying vec4 vTex;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvTex = aTex;\n#ifdef USE_INSTANCING\nvTex.xyz += fract(instanceMatrix[3].xyz * .713) * 9.;\n#endif`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${RAUSCHEN}\nfloat H(vec3 p){ ${mu.h} }
        vec3 beule(vec3 n, vec3 s, vec3 p, float h){
          vec3 sx=dFdx(s), sy=dFdy(s);
          #ifdef FEIN
            float hx=H(p+dFdx(p))-h, hy=H(p+dFdy(p))-h;
          #else
            float hx=dFdx(h), hy=dFdy(h);
          #endif
          // Muster feiner als die Bildpunkte: Relief zurücknehmen statt flimmern
          float eng=1./(1.+60.*(hx*hx+hy*hy)); hx*=eng; hy*=eng;
          vec3 a=cross(sy,n), b=cross(n,sx); float d=dot(sx,a);
          vec3 g=sign(d)*(hx*a+hy*b)*uRelief;
          return normalize(abs(d)*n-g);
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          vec3 p=vTex.xyz*uSkala; float w=vTex.w; float h=H(p);
          vec3 c=diffuseColor.rgb; float r=roughnessFactor; float m=metalnessFactor; vec3 e=totalEmissiveRadiance;
          if(uRelief>0.) normal=beule(normal,-vViewPosition,p,h);
          ${mu.f}
          diffuseColor.rgb=max(c,0.); roughnessFactor=r; metalnessFactor=m; totalEmissiveRadiance=e;
        }`,
      );
  };
  m.customProgramCacheKey = () => 'stoff:' + art + (m.defines?.FEIN !== undefined ? ':fein' : '');
  if (feinRelief) m.defines = { ...m.defines, FEIN: '' };
  return m as never;
}

export interface StoffWerte {
  uC2: { value: THREE.Color };
  uC3: { value: THREE.Color };
  uP: { value: THREE.Vector4 };
  uSkala: { value: number };
  uRelief: { value: number };
  uZeit: { value: number };
}

let feinRelief = false;
/** Feines Relief wertet die Höhenfunktion dreifach aus; nur auf schneller Hardware. */
export function setzeFein(an: boolean): void {
  if (feinRelief === an) return;
  feinRelief = an;
  lager.clear();
}

/** Häufige Stoffe mit festem Aussehen, damit Exponate zueinander passen */
export const S = {
  holz: () => stoff('holz'),
  holzHell: () => stoff('holz', { farbe: '#c9a271', farbe2: '#96693c' }),
  holzDunkel: () => stoff('holz', { farbe: '#6b4a30', farbe2: '#3e2919' }),
  bambus: () => stoff('holz', { farbe: '#c6a75e', farbe2: '#9a7c3b', p: [0.3, 0, 0, 0], rau: 0.5 }),
  stein: () => stoff('stein'),
  kalkstein: () => stoff('stein', { farbe: '#cdbf9f', farbe2: '#b3a27d', farbe3: '#e3d8bf' }),
  marmor: () =>
    stoff('stein', { farbe: '#e4e0d8', farbe2: '#cfcac1', farbe3: '#f2efe9', rau: 0.5, relief: 0.25 }),
  basalt: () => stoff('stein', { farbe: '#4a4b4c', farbe2: '#343536', farbe3: '#6f706e' }),
  sandstein: () => stoff('stein', { farbe: '#b98f63', farbe2: '#9a7049', farbe3: '#d8b88a', relief: 0.7 }),
  granit: () => stoff('granit'),
  knochen: () => stoff('knochen'),
  elfenbein: () => stoff('knochen', { farbe: '#ece1c6', farbe2: '#d3bf95', rau: 0.42 }),
  horn: () => stoff('knochen', { farbe: '#7d5f42', farbe2: '#443223', farbe3: '#b2946d', rau: 0.42 }),
  ton: () => stoff('ton'),
  tonHell: () => stoff('ton', { farbe: '#cfa67a', farbe2: '#b88a5e' }),
  tonDunkel: () => stoff('ton', { farbe: '#6a4536', farbe2: '#4b3129' }),
  lehm: () => stoff('lehm'),
  bronze: () => stoff('metall', { farbe: '#b08345', farbe2: '#4c7566', p: [0.34, 0, 0, 0], rau: 0.36 }),
  bronzeNeu: () => stoff('metall', { farbe: '#c79250', farbe2: '#7a5a2f', p: [0.12, 0, 0, 0], rau: 0.28 }),
  messing: () => stoff('metall', { farbe: '#cda356', farbe2: '#6f5426', p: [0.16, 0, 0, 0], rau: 0.27 }),
  kupfer: () => stoff('metall', { farbe: '#c4724b', farbe2: '#3f7c6b', p: [0.22, 0, 0, 0], rau: 0.33 }),
  kupferNeu: () => stoff('metall', { farbe: '#d27e55', farbe2: '#8f4c31', p: [0.1, 0, 0, 0], rau: 0.25 }),
  gold: () => stoff('metall', { farbe: '#e2b04a', farbe2: '#b57f2a', p: [0.1, 0, 0, 0], rau: 0.22 }),
  silber: () => stoff('metall', { farbe: '#d5d6d6', farbe2: '#6c6a66', p: [0.18, 0, 0, 0], rau: 0.25 }),
  eisen: () => stoff('metall', { farbe: '#6d6e70', farbe2: '#5a3a28', p: [0.3, 0, 0, 0], rau: 0.5 }),
  schmiedeeisen: () =>
    stoff('gehaemmert', { farbe: '#55575a', farbe2: '#6b412b', p: [0.22, 0, 0, 0], rau: 0.5, relief: 0.7 }),
  rost: () => stoff('rost'),
  guss: () => stoff('guss'),
  stahl: () => stoff('metall', { farbe: '#b3b8bc', farbe2: '#83888c', p: [0, 0, 0, 0], rau: 0.26 }),
  aluminium: () => stoff('metall', { farbe: '#cfd3d6', farbe2: '#a9adb0', p: [0, 0, 0, 0], rau: 0.38 }),
  leder: () => stoff('leder'),
  fell: () => stoff('fell'),
  leinen: () => stoff('gewebe'),
  segel: () => stoff('gewebe', { farbe: '#d9ccad', farbe2: '#c9b98f', doppelseitig: true, relief: 0.4 }),
  papier: () => stoff('papier'),
  papyrus: () => stoff('papyrus'),
  seil: () => stoff('seil'),
  stroh: () => stoff('stroh'),
  glas: () => stoff('glas'),
  schwarz: () => stoff('kunststoff', { farbe: '#17181a' }),
  kunststoff: () => stoff('kunststoff'),
  weiss: () => stoff('kunststoff', { farbe: '#dcdcd6', rau: 0.5 }),
  gummi: () => stoff('gummi'),
  beton: () => stoff('beton'),
  figur: () => stoff('glatt', { farbe: '#8f8577', rau: 0.85 }),
} as const;
export type Stoffname = keyof typeof S;

/**
 * Dünnschliff unter gekreuzten Polarisatoren. Kornfarbe = Interferenzfarbe des Gangunterschieds
 * (Nachschlagetabelle aus interferenz.ts), Kornhelligkeit = sin²(2(θ−φ)) mit der Orientierung θ des
 * Korns und der Stellung φ der Polarisatoren. Von alt nach neu werden Körner kleiner und
 * geordneter, die letzten drei Schichten sind Schaltkreise.
 */
export const VERTEX = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;

// Ganzzahlen und Nachschlagetabelle ausdrücklich in voller Genauigkeit: Im Fragmentshader gilt sonst „mediump“ und
// „lowp“. Treiber, die das wörtlich nehmen (viele Telefone), rechnen die Zufallszahlen dann mit 16 Bit, alle Körner
// werden gleich und das Bild fast schwarz.
export const FRAGMENT = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform vec2 R;uniform float phi,portrait,skala,wellen;uniform sampler2D lut;uniform float edge[18];uniform float gmax[17];uniform float hell[17];
out vec4 o;
vec4 h4(ivec3 p){uvec3 v=uvec3(p+4000);v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return vec4(v.x&0xffffu,v.y&0xffffu,v.z&0xffffu,(v.x>>16u))/65535.;}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=h4(ivec3(i,7)).x,b=h4(ivec3(i+vec2(1,0),7)).x,c=h4(ivec3(i+vec2(0,1),7)).x,d=h4(ivec3(i+vec2(1,1),7)).x;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
vec3 pol(float G){return texture(lut,vec2(clamp(G/2000.,0.,1.),.5)).rgb;}
vec4 chip(vec2 p,int seed,out float bd){
 vec2 t=floor(p);vec2 lo=vec2(0),hi=vec2(1);vec2 f=fract(p);vec4 h=h4(ivec3(ivec2(t),seed));float idv=h.x;
 for(int k=0;k<5;k++){
  vec4 r=h4(ivec3(ivec2(idv*60000.,h.y*60000.),seed+k*13+5));vec2 s=hi-lo;if(k>2&&r.w<.35)break;
  bool vx=s.x>s.y*mix(.8,1.3,r.x);float c=mix(.28,.72,r.y);
  if(vx){float m=lo.x+s.x*c;if(f.x<m){hi.x=m;idv=fract(idv*7.13+.11);}else{lo.x=m;idv=fract(idv*5.71+.37);}}
  else{float m=lo.y+s.y*c;if(f.y<m){hi.y=m;idv=fract(idv*3.97+.53);}else{lo.y=m;idv=fract(idv*9.31+.71);}}
 }
 vec2 e=min(f-lo,hi-f);bd=min(e.x,e.y);return vec4(idv,h.z,(f-lo)/(hi-lo));}
void main(){
 vec2 px=gl_FragCoord.xy;float along=portrait>.5?px.y/R.y:px.x/R.x;float across=portrait>.5?px.x:px.y;
 float L=portrait>.5?R.y:R.x;float S=skala;
 float wob=((fbm(vec2(across*.004/S,3.))-.5)*.07*smoothstep(.95,.2,along)+(fbm(vec2(across*.03/S,9.))-.5)*.012*smoothstep(.95,.4,along))*wellen;
 float t=along+wob;int b=0;for(int i=0;i<17;i++){if(t>edge[i])b=i;}
 float fb=float(b)/16.;float ord=smoothstep(.35,.85,fb),jit=1.-ord;float cell=mix(92.,13.,pow(fb,.62))*S;
 vec2 q=vec2(along*L,across);vec2 wq=q+(vec2(fbm(q/(38.*S)),fbm(q/(38.*S)+40.))-.5)*26.*S*jit*mix(1.,.35,fb);
 float eb=1e3;for(int i=1;i<17;i++)eb=min(eb,abs(t-edge[i])*L/S);vec3 col;
 if(b<14){
  vec2 p=wq/cell;ivec2 ip=ivec2(floor(p));vec2 fp=fract(p);vec2 mr;ivec2 mc;float md=9.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 g=ivec2(i,j);vec4 h=h4(ivec3(ip+g,b));vec2 r=vec2(g)+.5+(h.xy-.5)*jit-fp;float d=dot(r,r)-h.z*.22*jit;if(d<md){md=d;mr=r;mc=g;}}
  float me=9.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){ivec2 g=mc+ivec2(i,j);vec4 h=h4(ivec3(ip+g,b));vec2 r=vec2(g)+.5+(h.xy-.5)*jit-fp;vec2 dd=r-mr;float l2=dot(dd,dd);if(l2>1e-5){vec4 h0=h4(ivec3(ip+mc,b));float wA=h0.z*.22*jit,wB=h.z*.22*jit;float m=(dot(r,r)-wB-dot(mr,mr)+wA)/(2.*sqrt(l2));me=min(me,m);}}
  vec4 id=h4(ivec3(ip+mc,b+31));vec4 id2=h4(ivec3(ip+mc,b+77));
  float th=mix(id.x*3.14159,.785+floor(id.x*3.)*.16,ord);th+=(fbm(q/(46.*S)+id.y*9.)-.5)*.5*jit;
  float G=gmax[b]*mix(.10+.98*id.y,.5+.55*floor(id.y*5.)/4.,ord);G+=(fbm(q/(16.*S)+id.z*20.)-.5)*40.*jit;
  float I=pow(sin(2.*(th-phi)),2.);I=mix(I,.12+.88*step(.3,id2.x)*(.6+.4*id2.y),ord*.8);
  col=pol(G)*I;col*=mix(1.,step(.06,id2.y),jit);
  float lam=step(.90,id2.z)*jit;vec2 ld=vec2(cos(id2.w*6.28),sin(id2.w*6.28));float st=smoothstep(.42,.5,fract(dot(q,ld)/(9.*S)));
  col=mix(col,pol(G*.8)*pow(sin(2.*(th+.55-phi)),2.),lam*st);
  col*=1.-.10*jit*smoothstep(.55,.75,fbm(q/(3.2*S)+id.x*50.));
  float w=1.3*S/cell;col*=mix(.22,1.,smoothstep(w*.4,w*1.8,me));
  float cr=abs(fbm(q/(150.*S)+4.)-.5);col*=mix(1.,smoothstep(.0,.0035,cr)*.7+.3,jit);
 }else{
  float bd;float sz=(b==16?84.:b==15?78.:64.)*S;vec4 k=chip(q/sz,b+3,bd);vec4 id=h4(ivec3(ivec2(k.x*60000.,k.y*60000.),b));
  float G=gmax[b]*(.42+.62*floor(id.x*6.)/5.);float I=.10+.9*step(.22,id.y)*(.45+.55*id.z);
  float per=mix(3.,7.,id.w)*S;float ln=id.w>.5?q.x:q.y;float line=smoothstep(.35,.5,abs(fract(ln/per)-.5)*2.);
  float dots=smoothstep(.25,.4,length(fract(q/(5.*S))-.5));float pat=id.x<.45?mix(.55,1.,line):id.x<.7?mix(.6,1.,dots):1.;
  col=pol(G)*I*pat;col*=mix(.12,1.,smoothstep(1.2*S/sz,2.4*S/sz,bd));
 }
 col*=smoothstep(.6,2.6,eb)*.85+.15;col*=hell[b];col=col*1.15;col=col/(1.+.18*col);
 vec3 base=vec3(.0085,.0105,.0125);col=base+col*.9;o=vec4(pow(col,vec3(1./2.2)),1.);
}`;

/** Höchster Gangunterschied je Epoche (nm); bestimmt die Farbigkeit der Körner. */
export const GMAX = [
  170, 260, 340, 420, 480, 530, 580, 640, 710, 790, 860, 930, 1000, 1080, 1150, 1230, 1320,
];
/** Gestauchte Schichtdicken der Startseite: alt = breit, neu = schmal, aber keine unlesbar. */
export const BREITEN = [
  2.2, 1.9, 1.9, 1.5, 1.4, 1.2, 1.2, 1.1, 1, 0.95, 0.95, 0.9, 0.85, 0.8, 0.75, 0.75, 0.9,
];

export function gestauchteKanten(): Float32Array {
  const sum = BREITEN.reduce((a, b) => a + b, 0);
  const k = new Float32Array(18);
  let x = 0;
  BREITEN.forEach((b, i) => {
    k[i] = x / sum;
    x += b;
  });
  k[17] = 1;
  return k;
}

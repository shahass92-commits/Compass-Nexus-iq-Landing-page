/** Shaders for the dot section. They write light only (alpha 0), so they add to the page behind. */

/** Where the beam starts, by layout. Kept beside the shader that uses it. */
export const beamCore = (wide: number): [number, number] => (wide ? [0.12, -0.16] : [-0.16, 0.12]);

export const dotVert = /* glsl */ `
attribute vec4 aSeed;attribute vec3 aCell;
uniform float uTime;uniform vec4 uNow,uWas,uAt,uView;uniform vec2 uShow;uniform vec3 uPtr,uTap;
varying vec3 vC;varying vec4 vS;varying vec2 vDir;

mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 hash3(float n){return fract(sin(vec3(n,n+1.7,n+3.1)*vec3(12.9898,78.233,37.719))*43758.5453);}
/** Each dot starts and lands at its own time. */
float own(float k,float s){return smoothstep(s*.42,s*.42+.58,k);}
vec3 beamCore(){return uAt.w>.5?vec3(.12,-.16,0.):vec3(-.16,.12,0.);}

/** One dot in ten stays behind as a far star. */
bool isStar(){return aSeed.w>.9;}
vec3 far(){return vec3((aSeed.xy*2.-1.)*vec2(uView.x,1.)*1.9,-1.1-aSeed.z*1.6);}

float burstU(){return fract(aSeed.x+uTime*(.012+.03*aSeed.z));}
vec3 burst(){
 float on=step(aSeed.w,.5);
 vec3 ray=normalize(hash3(floor(aSeed.y*72.))-.5);
 vec3 d=normalize(mix(position,ray+position*.03,on));
 return vec3(uAt.xy,0.)+d*mix(.03,2.5,pow(burstU(),mix(1.15,1.9,on)));}

vec3 ball(float near,float form){
 vec3 d=position;d.xz=rot(uTime*.1+near*.9+(1.-form)*2.4*aSeed.x)*d.xz;d.xy=rot(.36)*d.xy;
 vec3 close=uAt.w>.5?vec3(uView.x*.93,.02,-.25):vec3(uView.x*.55,.62,-.2);
 return mix(vec3(uAt.xy,0.),close,near)+d*uAt.z*mix(1.,uAt.w>.5?2.35:2.1,near);}

float beamU(){return fract(aSeed.x+uTime*(.03+.05*aSeed.z));}
vec3 beam(){
 float s=pow(beamU(),1.25)*3.1;
 vec3 ax=normalize(uAt.w>.5?vec3(.84,.5,.12):vec3(.5,.84,.1)),e=normalize(cross(ax,vec3(0.,0.,1.))),g=cross(ax,e);
 vec2 c=normalize(position.xy)*sqrt(aSeed.y)*(.006+s*.17);
 return beamCore()+ax*s+e*c.x+g*c.y;}

vec3 where(vec4 k){
 vec2 out_=aCell.xy-uAt.xy;
 float a=own(k.x,aSeed.y),b=own(k.y,aSeed.z),c=own(k.z,aSeed.y);
 vec3 p=vec3(aCell.xy,0.);
 if(isStar())return mix(p,far(),a);
 p=mix(p,burst(),a);
 // The arrow is thrown outwards before the burst takes over.
 p+=vec3(out_*(.5+aSeed.x*1.1),aSeed.z*1.3-.3)*sin(a*3.1416)*.62;
 p=mix(p,ball(k.w,b),b);
 // Everything falls into one point, then leaves as a beam.
 p=mix(p,beamCore()+position*.03,smoothstep(0.,.5,c));
 return mix(p,beam(),smoothstep(.42,1.,c));}

vec4 project(vec3 p){return projectionMatrix*modelViewMatrix*vec4(p,1.);}

void main(){
 vec4 k=uNow;
 vec3 P=where(k);
 vec4 q=project(P),o=project(where(uWas));
 float a=own(k.x,aSeed.y),b=own(k.y,aSeed.z),c=smoothstep(.42,1.,own(k.z,aSeed.y));
 float depth=q.w,near=2.747/max(depth,.05);

 /* ------------------------------------------------------------ the finger */
 vec2 s=q.xy/q.w*vec2(uView.x,1.),was=o.xy/max(o.w,.05)*vec2(uView.x,1.);
 vec2 g=s-uPtr.xy*vec2(uView.x,1.);float d=length(g)+1e-4;
 float reach=mix(.2,.3,uAt.w),push=exp(-d*d/(reach*reach))*uPtr.z;
 vec2 away=g/d;
 vec2 shove=(away*.17+vec2(-away.y,away.x)*.06)*push*(.45+aSeed.x*.9);
 vec2 h=s-uTap.xy*vec2(uView.x,1.);float hd=length(h)+1e-4;
 float wave=(hd-uTap.z*1.5)/.13;
 float ring=exp(-wave*wave)*exp(-uTap.z*2.1)*step(uTap.z,3.);
 shove+=h/hd*ring*.13*(.5+aSeed.y);
 s+=shove;was+=shove*(1.-.5*push);
 q.xy=s/vec2(uView.x,1.)*q.w;gl_Position=q;

 /* ------------------------------------------------------------- how it looks */
 vec3 cyan=vec3(.2,.82,1.),blue=vec3(.07,.24,1.),pink=vec3(1.,.24,.78),white=vec3(1.);
 bool lit=aCell.z>.5;
 float big=pow(aSeed.z,5.);
 vec3 cGrid=lit?white:vec3(.46,.52,.66);
 float rGrid=lit?uView.z*uView.y*.29:(aCell.z<-.5?0.:.75*uView.w);
 vec3 cBurst=mix(mix(blue,cyan,step(.45,aSeed.x)),pink,step(.8,aSeed.z)*step(aSeed.w,.8));
 float uB=burstU(),fB=smoothstep(0.,.05,uB)*smoothstep(1.,.86,uB);
 float rBurst=(.55+1.5*big)*uView.w*fB;
 vec3 cBall=mix(blue,cyan,smoothstep(.45,.95,aSeed.x*.6+big*.8));
 float rBall=(.5+1.5*big)*uView.w*mix(1.,1.5,k.w*b);
 float uU=beamU();
 vec3 cBeam=mix(cyan,mix(blue,vec3(.2,.1,.86),.45),smoothstep(.12,.62,uU));
 float rBeam=(.8+.8*big)*uView.w*smoothstep(0.,.02,uU)*smoothstep(1.,.9,uU);
 if(isStar()){cBurst=cBall=cBeam=mix(white,cyan,aSeed.x*.4);rBurst=rBall=rBeam=(.6+1.5*pow(aSeed.x,6.))*uView.w;}
 vec3 col=mix(mix(mix(cGrid,cBurst,a),cBall,b),cBeam,c);
 float r=mix(mix(mix(rGrid,rBurst*near,a),rBall*pow(near,1.6),b),rBeam*near,c);
 // Dots light up one by one as the grid arrives.
 r*=mix(smoothstep(aSeed.x*.6,aSeed.x*.6+.4,uShow.x),1.,a);
 r*=1.+(push+ring)*.6*a;
 float glow=mix(1.,.72+.28*sin(uTime*1.3+aSeed.y*40.),a);
 glow*=uShow.y*smoothstep(.12,.5,depth);
 // Words sit on the left of a wide screen and at the foot of a narrow one.
 vec2 n=s/vec2(uView.x,1.);
 float words=uAt.w>.5?smoothstep(-.02,-.26,n.x)*smoothstep(.62,.4,abs(n.y)):smoothstep(-.2,-.36,n.y);
 glow*=1.-.72*words*max(a,.35);

 vec2 m=(s-was)*uView.y;float len=min(length(m),70.*uView.w)*.5;
 // Moving dots are drawn thinner, the way a fast light blurs.
 r*=mix(1.,.5,smoothstep(2.,30.*uView.w,len));
 vDir=len>.4?normalize(m):vec2(1.,0.);
 float halo=2.+r*1.5;
 vS=vec4(r,len,1.-a,2.*(r+len+halo));
 vC=col*glow/(1.+len*.05/max(r*.5,.6));
 gl_PointSize=vS.w;
 if(r<.04||depth<.1)gl_Position=vec4(2.,2.,2.,1.);
}`;

export const dotFrag = /* glsl */ `
varying vec3 vC;varying vec4 vS;varying vec2 vDir;
void main(){
 vec2 p=(gl_PointCoord-.5)*vec2(1.,-1.)*vS.w;
 p=vec2(dot(p,vDir),dot(p,vec2(-vDir.y,vDir.x)));p.x-=clamp(p.x,-vS.y,vS.y);
 float d=mix(length(p),max(abs(p.x),abs(p.y)),step(.5,vS.z))-vS.x;
 float ink=smoothstep(.6,-.6,d);
 float halo=(1.-vS.z)*.34*pow(max(1.-max(d,0.)/(2.+vS.x*1.5),0.),2.);
 gl_FragColor=vec4(vC*(ink+halo)+ink*(1.-vS.z)*vC*.35,0.);
}`;

export const coreVert = /* glsl */ `
varying vec2 vUv;uniform vec4 uCore;
void main(){vUv=position.xy;vec4 m=modelViewMatrix*vec4(uCore.xyz,1.);m.xy+=position.xy*1.1;gl_Position=projectionMatrix*m;}`;
export const coreFrag = /* glsl */ `
varying vec2 vUv;uniform vec4 uCore;uniform vec3 uTint;uniform float uRays,uTime;
void main(){
 float r=length(vUv);if(r>1.||uCore.w<.004)discard;
 float a=atan(vUv.y,vUv.x),fall=pow(1.-r,3.);
 float ray=pow(.5+.5*sin(a*23.+sin(a*7.)*3.+uTime*.05),5.)+.7*pow(.5+.5*sin(a*41.-uTime*.04),9.);
 float bar=exp(-pow(abs(dot(vUv,vec2(-.64,.77)))*38.,2.))*pow(1.-r,1.6);
 float core=exp(-r*r*2600.)*1.6+exp(-r*26.)*.95;
 vec3 c=vec3(.8,.95,1.)*core+uTint*(fall*.34+uRays*(fall*ray*.42+bar*.5));
 gl_FragColor=vec4(c*uCore.w,0.);
}`;

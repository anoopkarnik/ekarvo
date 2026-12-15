// Twelve strips of cloth, one per hundred requests. The same (u,v)
// coordinates survive every camera move, including the approval fork.
export const vertex = `#version 300 es
precision highp float;
uniform vec2 size, pointer;
uniform float phase, clockTime, intro, decision, transfer, columns, pixel;
uniform bool particles, mobile, shuttle;
out vec2 uv;
out float glow, depth, metal, grain, focus, exposure;
const float tau=6.283185;
float hash(float k){return fract(sin(k*41.31)*13758.53);}
float bell(float t){return exp(-t*t);}
float beat(float k){return smoothstep(.08,.92,phase-k);}

vec3 cloth(float u,float v,float b,float f,float t){
 float wind=.055*sin(t+v*2.);
 float x=(u-.5)*1.28+.5;
 float a=x*6.8+v*2.5+wind*3.;
 float fold=.5+.5*cos(7.4*x+v*3.6+t*.29);
 float edge=pow(abs(x-.51)*1.92,2.);
 float h=.69-.29*edge+.28*(v-.5)+.116*sin(a+1.65)
       +.101*sin(x*10.-v*4.+sin(t*.53)*.82)+.057*cos(17.*x+v*4.+wind*5.);
 float z=fold*.6+.4*v;
 h+=.055*sin(3.*a+v*6.)*edge+.015*sin(21.*v+3.*x+t*.6);
 // Keep the central valley below the type as highlights travel over the folds.
 float center=bell((x-.49)*3.6);
 h=mix(h,.753+(h-.68)*.54,center);
 h+=.048*sin(5.*x-1.9)*(.6+v);
 if(mobile)h=.777+(h-.67)*.48;
 vec3 opening=vec3(x,h,z);

 // Pulse separates the fabric into the twelve lines of the plan.
 float excess=smoothstep(9.96,10.,b);
 float wave=.047*sin(6.*u+t*.54+v*2.);
 vec3 plan=vec3(.535+.41*u,.215+v*.47+.07*excess+wave+.06*pow(1.-u,2.)*sin(b*2.),.5+.33*sin(a));
 plan.y+=.016*(1.-f)-.035*transfer*excess;

 // Zoom into one request. The two ends only meet with the owner's approval.
 float side=step(.5,u);
 float gate=mix(.075,0.,decision);
 float endX=x*(1.-2.*gate)+side*2.*gate;
 float span=abs(x-.5)*2.;
 float fan=(v-.5)*.32*span;
 vec3 authority=vec3(endX,.715+fan+.14*sin(span*4.7)*span+.026*sin(a+t)*span,.5+.37*sin(a));
 authority.y+=.028*sin(v*13.+u*6.+t)*span;

 // The request and the read-back follow separate paths and rejoin.
 float arc=sin(u*3.14159);
 float braid=sin(2.*tau*u+t*.36+v*2.1);
 vec3 run=vec3(.04+.427*u-.235*(1.-decision)*u,
    .69-.42*u+arc*(.158*braid+.11*(v-.5))+.018*sin(a),.5+.47*cos(2.*tau*u+t*.36+v*2.1));
 run.y+=.24*(1.-decision)*u;
 float angle=u*tau;
 float radius=.145+.081*v+.012*cos(3.*angle+t+v*5.);
 angle=angle*(.86+.14*decision)+.43*(1.-decision);
 float aspect=size.y/size.x;
 vec3 proof=vec3(.735+radius*cos(angle)*aspect,.48+radius*sin(angle),.5+.48*cos(angle+v*3.+t*.28));

 if(mobile){
   plan.xy=vec2(.1+.80*u,.195+(plan.y-.49)*.45);
   authority.y=.215+(authority.y-.715)*.54;
   run.xy=vec2(.08+(run.x-.04)*1.94,.205+(run.y-.48)*.39);
   proof.xy=vec2(.5+(proof.x-.735)*.64,.195+(proof.y-.48)*.64);
 }
 vec3 finish=vec3(x,.805+(h-.69)*.53+.045*sin(x*5.+v*2.),z);
 vec3 p=mix(opening,plan,beat(0.));
 p=mix(p,authority,beat(1.));
 p=mix(p,run,beat(2.));
 p=mix(p,proof,beat(3.));
 p=mix(p,finish,beat(4.));
 return p;
}
void main(){
 float id=float(gl_VertexID);
 float row=float(gl_InstanceID);
 float b=floor(row/12.);
 float f=(mod(row,12.)+mod(id,2.))/12.;
 float u=floor(id*.5)/columns;
 float seed=hash(id+row*17.);
 if(particles){
   u=fract(id/columns+clockTime*(.012+.018*hash(row)));
   f=(mod(row,12.)+seed)/12.;
 }
 if(shuttle){
   b=11.; f=.6;
   u=fract(.19+.091*clockTime);
   float blocked=(1.-decision)*smoothstep(1.,2.,phase)*(1.-smoothstep(2.,3.,phase));
   u=mix(u,min(.496,u),blocked);
 }
 float v=(b+f)/12.;
 float t=clockTime*.56;
 vec3 p=cloth(u,v,b,f,t);
 float ripple=sin(phase*3.14159);
 // On narrow screens the copy sits below the fabric. Let the threads
 // dip into the space between successive chapters as the text moves up.
 exposure=1.;
 if(mobile&&phase>1.&&phase<4.){
   float progress=fract(phase);
   exposure-=.78*bell((progress-.255)*8.);
   p.y+=.46*smoothstep(.12,.49,progress)*(1.-smoothstep(.49,1.,progress));
 }
 float distanceToLight=length((p.xy-.5-pointer*.5)*vec2(1.,.72));
 focus=bell(distanceToLight*5.);
 float scatter=(1.-intro)*.45+.035*ripple*ripple;
 p.y+=scatter*sin(b*1.5+u*4.)+.014*(p.z-.5)*pointer.y+.014*focus;
 p.x+=(p.z-.5)*.021*pointer.x;
 if(particles&&!shuttle){
   float fluff=pow(hash(id+row*3.),4.);
   p.xy+=(vec2(hash(id+row*.7),seed)-.5)*(.014+fluff*.5+scatter);
   p.y+=fluff*.02*sin(t+u*tau);
 }
 depth=p.z;
 uv=vec2(u,v);
 metal=mix(smoothstep(.83,.84,v),smoothstep(.832+transfer*.10,.837+transfer*.10,v),beat(0.));
 metal=mix(metal,smoothstep(.69,.72,v)+.3*(1.-decision),beat(1.));
 metal=mix(metal,.16+.84*(1.-decision),beat(3.));
 metal=mix(metal,smoothstep(.81,.84,v),beat(4.));
 glow=pow(max(0.,cos(u*12.-t*1.7+v*4.)),12.);
 grain=seed;
 gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);
 gl_PointSize=pixel*(shuttle?41.:1.25+seed*1.7+glow*1.6);
}`;

export const fragment = `#version 300 es
precision highp float;
in vec2 uv;
in float glow,depth,metal,grain,focus,exposure;
uniform bool particles, shuttle;
uniform float clockTime, intro, decision, phase;
out vec4 color;
void main(){
 float gold=clamp(metal,0.,1.);
 vec3 shade=mix(vec3(.025,.36,.295),vec3(.84,.31,.045),gold);
 vec3 silk=mix(vec3(.62,1.,.86),vec3(1.,.81,.41),gold);
 if(particles){
   float d=length(gl_PointCoord-.5);
   if(shuttle){
     color=vec4(1.,.84,.46,(1.-smoothstep(.05,.085,d)+.57*exp(-d*8.))*intro*exposure);
     return;
   }
   color=vec4(silk,(1.-smoothstep(.08,.5,d))*(.13+.72*grain)*(.23+.67*glow+.46*focus)*exposure);
   return;
 }
 // Clip the triangle spanning the held ends of the fabric.
 float opening=(1.-decision)*smoothstep(1.,2.,phase)*(1.-smoothstep(2.,3.,phase));
 if(abs(uv.x-.5)<.005*opening)discard;
 float u=uv.x,v=uv.y;
 float light=.17+.66*depth+.16*cos(23.*u+5.*v-.3*clockTime)+.25*focus;
 float rim=pow(abs(cos(v*12.*3.141593)),22.);
 float spec=pow(max(0.,cos(u*15.+v*8.-clockTime*.38)),13.);
 float thread=v*118.;
 float aa=clamp(1.-fwidth(thread)*.45,0.,1.);
 float fine=mix(.27,pow(abs(cos(thread*3.141593)),5.),aa);
 float crossgrain=.88+.12*cos(900.*u+v*230.);
 float sheen=.065+fine*1.12+rim*.88+spec*.19;
 vec3 dye=mix(shade,silk,smoothstep(.53,1.27,light+.3*spec));
 float intensity=(.12+.86*light+.33*glow)*sheen*crossgrain;
 color=vec4(dye,intensity*(.3+.7*intro)*exposure);
}`;

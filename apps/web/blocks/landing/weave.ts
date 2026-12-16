// A single set of threads survives every transformation. u is travel along
// a thread, v is its place across the fabric. The shuttle follows the same path.
export const vertex = `#version 300 es
precision highp float;
uniform vec2 size, pointer;
uniform float phase, clockTime, intro, decision, columns, pixel, trend[5];
uniform bool particles, mobile, shuttle;
out float glow, depth, metal, grain, focus, exposure;
out vec2 uv;
const float tau=6.283185;
float hash(float k){return fract(sin(k*41.31)*13758.53);}
float bell(float t){return exp(-t*t);}
float beat(float k){return smoothstep(.05,.95,phase-k);}

vec3 emblem(float u,float v,float t){
 // The three lobes are different views of the same strand.
 float angle=u*tau+.22+.16*sin(.35*t)+.14*pointer.x;
 float twist=angle*3.+t*.34;
 float r=1.88+.38*cos(twist+v*4.)+.67*(v-.5);
 vec3 p=vec3(sin(angle)+r*sin(2.*angle),cos(angle)-r*cos(2.*angle),-sin(3.*angle)+.68*(v-.5));
 float tilt=.42+.14*sin(.47*t)+pointer.y*.12;
 p.yz=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p.yz;
 float turn=.34+.13*sin(.19*t)+pointer.x*.07;
 p.xy=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p.xy;
 p.xy*=1.+.09*p.z;
 bool portrait=mobile&&size.x<1.6*size.y;
 float scale=portrait?min(.137*size.x,.068*size.y):min(.080*size.x,.142*size.y);
 return vec3((portrait?vec2(.5,.69):vec2(.74,.46))+p.xy*scale/size,.52+.31*p.z);
}

vec3 trace(float u,float v,float b,float t){
 float group=floor(b/4.);
 float local=v*3.-group;
 float x=(u-.5)*1.32+.5;
 float a=x*6.8+v*2.5+sin(t+v*2.)*.18;
 vec3 opening=phase<1.?emblem(u,v,t):vec3(0.);
 // Loose incoming strands enter the central weave from outside the frame.
 if(b<2.){
   float k=v*6.;
   float y=.80-.61*smoothstep(.48,1.21,x)+.056*sin(a+k*3.+t*.29)+.14*k;
   opening=vec3(x,mobile?.77+(y-.75)*.44:y,.28+.3*sin(a));
 }
 if(phase<=.05)return opening;
 // The shared fabric separates into three disconnected sources.
 float cut=u*.293+.353*group;
 float fold=.073*sin(u*5.+group*1.7+t*.37+local*2.);
 vec3 split=vec3(cut,.71+fold+(local-.5)*.115+.045*sin(cut*12.),.54+.41*cos(a+v*8.));

 // Pulse measures all three operating signals over the same five days.
 int i=min(3,int(u*4.));
 float v0=trend[i],v1=trend[i+1];
 float value=mix(v0,v1,smoothstep(0.,1.,u*4.-float(i)));
 float width=(v-.5)*(.028+.13*abs(sin(u*4.*3.141593)));
 vec3 plan=vec3(.56+.36*u,.61-.28*value+width,.5+.42*cos(u*15.-v*6.+t*.4));

 // Drive compares the three sources before acting. Exceptions leave the main path.
 float fan=(group-1.)*(1.-smoothstep(.04,.49,u));
 float edge=smoothstep(.49,.94,u);
 float thread=(local-.5)*(.032+.062*abs(sin(u*tau)));
 vec3 run=vec3(.13+.31*u,.46+.19*fan+thread-.197*(1.-decision)*edge,.5+.46*cos(a+t*.45));
 run.y+=.026*sin(tau*u*2.+group*2.+t*.34)*sin(u*tau);

 // Planning and execution close a loop through the same point of evidence.
 float angle=u*tau;
 float spread=(v-.5);
 vec3 loop=vec3(.735+(.193+.055*spread)*cos(angle),.46+(.164+.117*spread)*sin(2.*angle),.5+.47*sin(angle));
 if(mobile){
   split.y=.165+(split.y-.71)*.7;
   plan.xy=vec2(.12+.76*u,.238-.132*value+width*.48);
   run.xy=vec2(.29+.53*u,.175+(run.y-.46)*.46);
   loop.xy=vec2(.5+(loop.x-.735)*1.98,.176+(loop.y-.46)*.54);
 }
 vec3 finish=vec3(x,.773+.062*sin(a+v*6.+t*.35)+.125*sin(x*6.+v*3.-.54*t)+.15*(v-.5),.53+.44*sin(a));
 if(mobile)finish.y=.785+.48*(finish.y-.77);
 vec3 p=mix(opening,split,beat(0.));
 p=mix(p,plan,beat(1.));
 p=mix(p,run,beat(2.));
 p=mix(p,loop,beat(3.));
 return mix(p,finish,beat(4.));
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
   b=9.;f=.7;
   u=fract(.19+.091*clockTime);
 }
 float v=(b+f)/12.;
 float t=clockTime*.56;
 vec3 p=trace(u,v,b,t);
 float ripple=sin(phase*3.14159);
 exposure=1.;
 if(mobile&&phase>1.&&phase<5.){
   float progress=fract(phase);
   exposure-=.81*bell((progress-.255)*8.);
   if(phase<4.)p.y+=.46*smoothstep(.12,.49,progress)*(1.-smoothstep(.49,1.,progress));
 }
 // Keep labels readable where many paths converge.
 float reading=beat(1.)-beat(3.);
 exposure*=1.-.26*reading;
 float distanceToLight=length((p.xy-.5-pointer*.5)*vec2(1.,.72));
 focus=bell(distanceToLight*5.);
 float scatter=(1.-intro)*.36+.047*ripple*ripple;
 p.y+=scatter*sin(b*1.5+u*4.)+.009*(p.z-.5)*pointer.y;
 p.x+=(p.z-.5)*.012*pointer.x;
 if(particles&&!shuttle){
   float fluff=pow(hash(id+row*3.),4.);
   exposure*=1.-.52*reading;
   p.xy+=(vec2(hash(id+row*.7),seed)-.5)*(.022+fluff*.45+scatter);
   p.y+=fluff*.02*sin(t+u*tau);
 }
 depth=p.z;
 uv=vec2(u,v);
 metal=mix(smoothstep(.78,.81,v)+.75*bell((v-.31)*48.),step(8.,b),beat(0.));
 metal=mix(metal,smoothstep(.79,.82,v),beat(1.));
 metal=mix(metal,mix(step(8.,b),1.-decision+step(10.,b),smoothstep(.40,.54,u)),beat(2.));
 metal=mix(metal,smoothstep(.46,.54,cos(u*tau)*.5+.5),beat(3.));
 metal=mix(metal,smoothstep(.79,.81,v),beat(4.));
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
uniform float clockTime, intro;
out vec4 color;
void main(){
 float gold=clamp(metal,0.,1.);
 vec3 shade=mix(vec3(.025,.36,.295),vec3(.93,.43,.075),gold);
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
 float u=uv.x,v=uv.y;
 float light=.14+.78*depth+.16*cos(23.*u+5.*v-.3*clockTime)+.25*focus;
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

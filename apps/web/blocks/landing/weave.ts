// The same parametric surface carries each strand through all six scenes.
// Emerald and gold identify the human and autonomous sides of the plan.
export const vertex = `#version 300 es
precision highp float;
uniform vec2 size, pointer;
uniform vec4 story;
uniform float phase, clockTime, intro, columns, pixel;
uniform bool particles, mobile, shuttle;
out float glow, depth, metal, grain, focus, exposure;
out vec2 uv;
const float tau=6.283185;
float hash(float k){return fract(sin(k*41.31)*13758.53);}
float bell(float t){return exp(-t*t);}
float beat(float k){return smoothstep(.05,.95,phase-k);}

vec3 horizon(float u,float v,float t,float band){
 // The lower threads wrap over a sphere. The two outer currents meet at its rim.
 float x=(u-.5)*1.19;
 float extent=abs(x)*2.;
 float y=0.,z=0.;
 if(band<4.){
   float f=v*3.;
   float latitude=f*1.29;
   float r=cos(latitude);
   float a=x*2.62;
   x=sin(a)*r*.715;
   y=.69+.68*(1.-cos(a)*r);
   z=sin(latitude);
   y+=.009*sin(t+14.*x+v*36.)*f;
 }else{
   float f=(v-.33333)*1.5;
   float arc=pow(extent,1.12);
   float w=sin(x*9.+f*5.+t*.6);
   float h=cos(x*12.-f*5.+sin(t*.39));
   y=.691+.014*(f-.5)+arc*(-.18+.52*(f-.5)+.137*w+.084*h)+.048*sin(23.*x+f*7.+t*.41)*extent;
   z=.42+.4*sin(9.*x+f*5.+.49*t);
   y+=.065*sin(x*5.2+t*.38)*extent;
 }
 if(mobile)y=.723+(y-.69)*.43;
 return vec3(.5+x,y,z);
}

vec3 trace(float u,float v,float b,float t){
 float group=floor(b/4.);
 float lane=v*3.-group;
 float a=u*6.8+v*2.5+sin(t+v*2.)*.18;
 vec3 p=phase<1.?horizon(u,v,t,b):vec3(0.);
 if(phase<=.05)return p;

 // Work is separated across three routes. The selected route rises into focus.
 float selectWeight=bell((story.x-group)*2.2);
 float cut=.045+u*.26+.325*group;
 float fold=sin(u*5.+group*1.7+t*.42+lane*2.);
 float dy=fold*.058+(lane-.5)*.125+.021*sin(a*2.);
 vec3 paths=vec3(cut,mobile?.151+.7*dy:.731+dy,.25+.38*selectWeight+.32*cos(a+v*8.));
 p=mix(p,paths,beat(0.));
 if(!mobile&&phase<1.)p.y-=.31*pow(abs(sin(phase*tau*.5)),2.);

 // Pulse. A quarter of the cases need specialists. The boundary between
 // assisted and autonomous work follows the eligible share in the model.
 float angle=tau*u;
 float r=.76+.25*(v-.5)+.04*sin(angle*6.+t*.3+v*6.);
 float radius=mobile?min(size.x*.31,size.y*.165):min(size.x*.227,size.y*.361);
 vec2 orbit=vec2(sin(angle),-cos(angle))*r*radius/size;
 vec3 plan=vec3((mobile?vec2(.5,.17):vec2(.735,.46))+orbit,.5+.46*sin(a+v*7.-t*.44));
 p=mix(p,plan,beat(1.));

 // Drive. A demonstration becomes a procedure with a human checkpoint,
 // then a closed loop only when the carrier has confirmed the change.
 float amp=bell((u-.32)*8.)+.88*bell((u-.57)*11.)+.64*bell((u-.77)*10.);
 float wave=.046*sin(12.*u+v*5.+t)+amp*(.20*sin(36.*u+t*.46+v*3.)+.17*(v-.5));
 vec2 capture=vec2(u-.5,wave);
 float gate=(group-1.)*.24*(1.-smoothstep(.03,.5,u));
 vec2 action=vec2(u-.5,gate+sin(u*tau)*(.17*(lane-.5)+.06*sin(a+t)));
 float ring=.28+.097*(v-.5)+.02*cos(angle*3.+t+v*6.);
 vec2 check=ring*vec2(cos(angle),sin(angle));
 float aspect=mobile?min(.81,.54*size.y/size.x):size.y/size.x;
 vec2 reach=mobile?vec2(.76,.38):vec2(.425,.85);
 check.x*=aspect*reach.y/reach.x;
 vec2 task=mix(capture,action,smoothstep(0.,1.,story.z));
 task=mix(task,check,smoothstep(1.,2.,story.z));
 vec3 run=vec3((mobile?vec2(.5,.16):vec2(.26,.45))+task*reach,.55+.42*cos(a+t*.45));
 p=mix(p,run,beat(2.));

 // One point per case. Two columns detach until the missing proof arrives.
 float col=particles?mod(float(gl_VertexID),40.):u*39.;
 float row=particles?mod(float(gl_InstanceID),30.):v*29.;
 float shift=step(37.5,col)*story.w;
 vec2 matrix=vec2(col/39.,row/29.);
 vec2 grid=mobile?vec2(.12,.035)+matrix*vec2(.72,.216):vec2(.535,.165)+matrix*vec2(.373,.495);
 grid.x+=shift*(mobile?.045:.029);
 vec3 cells=vec3(grid,.5);
 p=mix(p,cells,beat(3.));

 float x=(u-.5)*1.27+.5;
 vec3 finish=vec3(x,.786+.087*sin(a+v*6.+t*.35)+.123*sin(x*6.+v*3.-.54*t)+.10*(v-.5),.53+.44*sin(a));
 if(mobile)finish.y=.785+.48*(finish.y-.77);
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
   b=9.;f=.7;u=fract(.19+.091*clockTime);
 }
 float v=(b+f)/12.;
 float t=clockTime*.56;
 vec3 p=trace(u,v,b,t);
 float ripple=sin(phase*3.14159);
 float ledger=beat(3.)-beat(4.);
 float allocation=beat(1.)-beat(2.);
 float first=1.-beat(0.);
 exposure=1.;
 if(mobile&&phase>1.&&phase<5.){
   float progress=fract(phase);
   exposure-=.81*bell((progress-.255)*8.);
   if(phase<4.)p.y+=.46*smoothstep(.12,.49,progress)*(1.-smoothstep(.49,1.,progress));
 }
 float distanceToLight=length((p.xy-.5-pointer*.5)*vec2(1.,.72));
 focus=bell(distanceToLight*5.);
 float scatter=(1.-intro)*.36+.067*ripple*ripple;
 p.y+=scatter*sin(b*1.5+u*4.)+.017*(p.z-.5)*pointer.y*(1.-ledger);
 p.x+=(p.z-.5)*.024*pointer.x*(1.-ledger);
 if(particles&&!shuttle){
   float fluff=pow(hash(id+row*3.),4.);
   p.xy+=(vec2(hash(id+row*.7),seed)-.5)*(.012+fluff*.39+scatter)*(1.-ledger);
   p.y+=fluff*.02*sin(t+u*tau)*(1.-ledger);
 }
 depth=p.z;
 uv=vec2(u,v);
 float edge=step(.33333,v);
 float gold=mix(.14+step(.92,seed)*.52,smoothstep(.46,.54,u+.08*sin(v*7.+t*.29)),edge);
 metal=mix(gold,step(8.,b)+.31*step(4.,b),beat(0.));
 metal=mix(metal,step(1.-story.y,u)+.31*step(.25,u),beat(1.));
 metal=mix(metal,.17+.83*step(.77,v),beat(2.));
 metal=mix(metal,step(37.5,id)*story.w,beat(3.));
 metal=mix(metal,smoothstep(.78,.81,v),beat(4.));
 glow=pow(max(0.,cos(u*12.-t*1.7+v*4.)),12.);
 grain=seed;
 float weight=bell((floor(b/4.)-story.x)*2.2);
 exposure*=mix(1.,.25+weight*.83,beat(0.)-beat(1.));
 exposure*=mix(1.,particles?.93:.73,allocation);
 float gap=min(min(abs(u-.25),min(u,1.-u)),abs(u-(1.-story.y)));
 exposure*=mix(1.,smoothstep(.002,.009,gap),allocation);
 if(b<4.)exposure*=mix(1.,particles?1.65:.20,first);
 else exposure*=1.-.12*first;
 if(ledger>0.){
   bool visible=particles&&!shuttle&&id<40.&&row<30.;
   exposure*=mix(1.,visible?1.:0.,smoothstep(.01,.95,ledger));
   grain=mix(grain,.95,smoothstep(.72,1.,ledger));
   glow=mix(glow,.9,smoothstep(.72,1.,ledger));
 }
 float dotSize=min(size.x*(mobile?.011:.0055),size.y*(mobile?.0072:.013))/pixel;
 gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);
 gl_PointSize=pixel*mix(shuttle?41.:1.25+seed*1.7+glow*1.6,dotSize,smoothstep(.74,1.,ledger));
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

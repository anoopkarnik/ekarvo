// The same parametric surface carries each strand through all six scenes.
// Emerald carries operational signals. Gold traces the path of a procedure.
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


 // Pulse. The enterprise resolves into one luminous, corrugated sphere.
 // Each orbit is a different thread of work. Unfold the surface to
 // compare diverging plans, then close it around what actually happened.
 float angle=u*tau;
 float radius=mobile?min(size.x*.36,size.y*.118):min(size.x*.207,size.y*.31);
 vec2 scale=radius/size;
 float az=angle+t*.19;
 float lat=(v*1.2-.5)*3.04;
 float scan=sin(lat*5.-t*1.45+2.*sin(az*2.));
 float r= .935+.042*scan+.02*cos(lat*9.+az*4.+t);
 vec3 shell=r*vec3(cos(lat)*cos(az),sin(lat),cos(lat)*sin(az));
 shell.yz=mat2(.96,.28,-.28,.96)*shell.yz;
 if(b>=10.){
    float h=1.16+(v-.92)*.46;
    shell=h*vec3(cos(az),.30*sin(az)+(v-.92)*.39,.95*sin(az));
    if(b>=11.)shell.xy=mat2(.68,-.733,.733,.68)*shell.xy;
 }
 shell.xy=mat2(.9397,-.342,.342,.9397)*shell.xy;
 vec2 wide=mobile?vec2(.8,.239):vec2(.426,.56);
 float branch=smoothstep(.15,.9,u);
 float terrain=.068*cos(8.*u-t+lane*2.)+.054*sin(15.*u+lane*2.+t*.38);
 float fork=(group-1.)*branch*.32+terrain*(.37+.63*branch)+.102*(lane-.5);
 vec3 futures=vec3((u-.5)*wide.x,fork*wide.y,.35*cos(a+lane*2.));
 vec3 response=vec3(cos(angle),sin(angle),0.)*(.76+.115*cos(3.*angle-t+v*7.)+.19*(v-.5));
 response.z=.55*sin(angle*3.+v*8.+t);
 vec3 plan=mix(vec3(shell.xy*scale,shell.z),futures,smoothstep(0.,1.,story.y));
 plan=mix(plan,vec3(response.xy*scale,response.z),smoothstep(1.,2.,story.y));
 plan.xy+=mobile?vec2(.5,.147):vec2(.731,.433);
 plan.z=.5+.47*plan.z;
 p=mix(p,plan,beat(1.));

 // Drive. Two intertwined ribbons (demonstration and policy) bind
 // into a procedure. Its strands fan out across channels and rejoin.
 float turn=angle*1.64-t*.68+floor(b/6.)*tau*.5;
 float along=fract(v*2.);
 float twist=turn+1.06*(along-.5);
 vec2 fiber=vec2((u-.5)*2.42, (.435+.22*(along-.5))*sin(twist));
 float deep=.5+.44*cos(twist);
 if(particles&&mod(b,6.)<2.){
    float rung=floor(u*36.)/36.;
    float w=rung*tau*1.64-t*.68;
    fiber=vec2((rung-.5)*2.42,.42*sin(w)*(v*2.-1.));
    deep=.5+.41*cos(w)*(v*2.-1.);
 }
 fiber=mat2(.74,-.6726,.6726,.74)*fiber;
 vec2 skill=fiber*scale*.92;
 if(mobile)skill.x*=1.24;
 float fan=pow(max(0.,sin(u*tau*.5)),1.35);
 float conduit=fan*((group-1.)*.30+.16*(lane-.5)+.048*sin(angle*2.+lane*3.+t))-.044*sin(angle+t);
 vec2 run=vec2(u-.5,conduit)*wide;
 float q=angle*3.+t*.51+v*5.;
 float ring=.775+.156*cos(q)+.071*sin(angle*5.+v*11.);
 vec2 seal=ring*vec2(cos(angle),sin(angle))*scale;
 vec2 drive=mix(skill,run,smoothstep(0.,1.,story.z));
 drive=mix(drive,seal,smoothstep(1.,2.,story.z));
 vec2 hub=mobile?vec2(.5,.147):vec2(.264,.433);
 p=mix(p,vec3(hub+drive,mix(deep,.5+.42*sin(q),smoothstep(0.,2.,story.z))),beat(2.));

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
 float pulse=beat(1.)-beat(2.);
 float drive=beat(2.)-beat(3.);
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
   float fluff=pow(hash(id+row*3.),4.+(pulse+drive)*6.);
   p.xy+=(vec2(hash(id+row*.7),seed)-.5)*(.012+fluff*.39+scatter)*(1.-ledger);
   p.y+=fluff*.02*sin(t+u*tau)*(1.-ledger);
 }
 depth=p.z;
 uv=vec2(u,v);
 float edge=step(.33333,v);
 float gold=mix(.14+step(.92,seed)*.52,smoothstep(.46,.54,u+.08*sin(v*7.+t*.29)),edge);
 metal=mix(gold,step(8.,b)+.31*step(4.,b),beat(0.));
 float channel=mix(step(10.,b),step(8.,b)+.25*step(4.,b),smoothstep(.1,.9,story.y));
 metal=mix(metal,channel,beat(1.));
 metal=mix(metal,mix(.38+.62*step(6.,b),.06+.94*step(4.,b),smoothstep(0.,1.,story.z)),beat(2.));
 metal=mix(metal,step(37.5,id)*story.w,beat(3.));
 metal=mix(metal,smoothstep(.78,.81,v),beat(4.));
 glow=pow(max(0.,cos(u*12.-t*1.7+v*4.)),12.);
 grain=seed;
 float weight=bell((floor(b/4.)-story.x)*2.2);
 exposure*=mix(1.,.25+weight*.83,beat(0.)-beat(1.));
 float globe=pulse*(1.-smoothstep(0.,1.,story.y));
 float orbit=step(10.,b);
 float flare=globe*orbit*bell(sin(u*tau-clockTime*.82+b)*14.);
 glow+=flare*2.;
 float shade=mix(.16,1.06,smoothstep(.07,.79,p.z));
 exposure*=mix(1.,shade*mix(.86,particles?.82:.68,orbit),globe);
 exposure*=mix(1.,.67+glow*.45,pulse-globe);
 exposure*=mix(1.,.36+.69*depth,drive);
 float ends=smoothstep(0.,.092,min(u,1.-u));
 exposure*=mix(1.,ends,drive*(1.-smoothstep(0.,1.,story.z)));
 if(!mobile){
   // Clear the reading line as the two products cross the centre.
   float crossing=bell((phase-2.5)*5.)+bell((phase-3.5)*5.);
   exposure*=1.-crossing*.76*smoothstep(.38,.64,p.x);
 }

 if(particles)exposure*=1.+.22*drive;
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

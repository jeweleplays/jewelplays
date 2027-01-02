'use strict';
// Dimensions in mm. The four models have independent viewing scales.
// Surface patches and centreline tubes share one indexed triangle format.
const GearModels = (() => {
  const {cos,sin,PI,sqrt,abs,pow} = Math, tau=2*PI;
  const add=(a,b)=>a.map((v,i)=>v+b[i]);
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const mul=(a,k)=>a.map(v=>k*v);
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  const norm=a=>mul(a,1/(Math.hypot(...a)||1));
  function model(view) {
    const chunks=[], anchors=[];
    function surface(part,mat,offset,nu,nv,at,tag='',flip=1) {
      const buffer=[],faces=[];
      for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
        const u=i/nu,v=j/nv,pt=at(u,v);
        const du=sub(at(Math.min(1,u+.0004),v),at(Math.max(0,u-.0004),v));
        const dv=sub(at(u,Math.min(1,v+.0004)),at(u,Math.max(0,v-.0004)));
        buffer.push(...pt,...mul(norm(cross(du,dv)),flip));
        if(i<nu&&j<nv){
          const a=i*(nv+1)+j,b=a+nv+1;
          faces.push(a,b,a+1,b,b+1,a+1);
        }
      }
      chunks.push({part,mat,offset,tag,points:new Float32Array(buffer),tri:new Uint16Array(faces)});
    }
    // Stable parallel-transport frame along a tube, including closed loops.
    function tube(part,mat,offset,curve,rad,steps=16,n=8,tag=''){
      const rows=[];
      let e;
      for(let i=0;i<=steps;i++){
        const t=i/steps, p=curve(t),d=norm(sub(curve(t+.00001),curve(t-.00001)));
        if(!e)e=abs(d[2])<.92?[0,0,1]:[1,0,0];
        const f=norm(cross(d,e));e=cross(f,d);
        rows.push([p,e,f,typeof rad==='function'?rad(t):rad]);
      }
      const buffer=[],faces=[];
      rows.forEach(([p,a,b,r],i)=>{
        for(let j=0;j<n;j++){
          const normal=add(mul(a,cos(j*tau/n)),mul(b,sin(j*tau/n)));
          buffer.push(...add(p,mul(normal,r)),...normal);
          if(i<steps){
            const x=i*n+j,y=i*n+(j+1)%n;
            faces.push(x,y,x+n,y,y+n,x+n);
          }
        }
      });
      chunks.push({part,mat,offset,tag,points:new Float32Array(buffer),tri:new Uint16Array(faces)});
    }
    function line(i,m,d,a,b,r,n=8,tag=''){tube(i,m,d,t=>add(a,mul(sub(b,a),t)),r,1,n,tag)}
    function pin(i,point,offset,side){anchors[i]={point,offset,side}}
    return {...view,chunks,anchors,surface,tube,line,pin};
  }

  function ball(){
    const m=model({yaw:-.48,pitch:-.06,roll:.29,height:82,span:86,growth:132});
    const {surface,tube,pin}=m;
    // The two inspection cuts expose the wall and the hollow interior.
    for(const s of [-1,1]){
      const felt=[s*64,0,0],rubber=[s*31,0,0];
      const sphere=(a,b,r)=>[s*r*sin(a),r*cos(a)*cos(b),r*cos(a)*sin(b)];
      for(const [i,d,out,inside,outer,inner,edge] of [
        [0,felt,33.5,31.8,'felt','lining','feltEdge'],
        [2,rubber,31.7,28.1,'rubber','inside','cut']
      ]){
        surface(i,outer,d,25,80,(u,v)=>sphere(u*PI*.4999,v*tau,out));
        surface(i,inner,d,20,64,(u,v)=>sphere(u*PI*.4999,v*tau,inside));
        surface(i,edge,d,1,80,(u,v)=>sphere(0,v*tau,inside+u*(out-inside)));
      }
      // A continuous, stitchless spherical seam split only by the inspection cut.
      const seam=t=>{
        const a=PI*(t-.5),h=.16;
        const x=s*((1-h)*cos(a)+h*cos(3*a)), z=(1-h)*sin(a)-h*sin(3*a);
        const y=s*2*sqrt(h*(1-h))*sin(2*a);
        return mul([x,y*.94+z*.341174,z*.94-y*.341174],33.48);
      };
      tube(1,'seam',felt,seam,1.08,100,10,'seam');
      if(s===-1){pin(0,[-24,14,18],felt,-1);pin(1,seam(.83),felt,-1)}
      if(s===1)pin(2,[6,19,24],rubber,1);
    }
    surface(3,'air',[0,0,0],40,56,(u,v)=>{
      const a=PI*(u-.5);return mul([cos(a)*cos(tau*v),sin(a),cos(a)*sin(tau*v)],27.7);
    });
    pin(3,[2,-8,26],[0,0,0],1);
    return m;
  }

  function shuttle(){
    const m=model({yaw:.13,pitch:.28,roll:-.48,height:114,span:102,growth:54,clearance:45});
    const {surface,tube,line,pin}=m;
    const crown=[0,14,0],bindings=[-28,1,0],cover=[29,-9,0],base=[-5,-17,0];
    const y=-23, rise=sqrt(66*66-22*22);
    function polar(a,r,h,b=0){return [r*cos(a)-b*sin(a),y+h,r*sin(a)+b*cos(a)]}
    for(let k=0;k<16;k++){
      const a=tau*k/16;
      const stem=t=>polar(a+t*.055,9.4+22*t,rise*t);
      const blade=(u,v)=>{
        const t=.322+.678*u;
        const w=(v*2-1)*7.65*pow(Math.max(.0001,sin(PI*u)),.34);
        const offset=w*.34-w*w*.019;
        return polar(a+t*.055,9.4+22*t+offset,rise*t,w);
      };
      surface(0,k%2?'ivory':'feather',crown,22,6,blade,'vane');
      tube(0,'quill',crown,stem,t=>.63-.49*t,12,6,'quill');
      // Short oblique barbs follow the curvature of each vane.
      for(let j=0;j<24;j++)for(const side of [-1,1]){
        const u=.024+j*.037;
        line(0,j%3?'barb':'quill',crown,blade(u,.5),blade(u+.068,.5+side*.465),.065,3);
      }
    }
    for(const h of [9,15]){
      const r=9.4+22*h/rise+.55;
      tube(1,'thread',bindings,t=>polar(tau*t,r+.16*cos(tau*16*t),h),.51,96,6,'binding');
      for(let i=0;i<16;i++){
        const a=tau*i/16+.01;
        line(1,'quill',bindings,polar(a-.038,r+.34,h-.64),polar(a+.038,r+.34,h+.64),.27,5);
      }
    }
    for(const [i,d,r,mat] of [[3,base,12.65,'cork'],[2,cover,13.35,'leather']]){
      surface(i,mat,d,42,1,(u,v)=>polar(tau*u,r,-v*8.4));
      surface(i,mat,d,42,14,(u,v)=>polar(tau*u,r*cos(1.5707*v),-8.4-r*sin(1.5707*v)));
      surface(i,i===3?'cork':'lining',d,42,1,(u,v)=>polar(tau*u,r*(1-v),0));
    }
    surface(2,'green',cover,46,1,(u,v)=>polar(u*tau,13.5,-3.6*v));
    tube(2,'gold',cover,t=>polar(t*tau,13.5,-3.5),.18,50,5);
    pin(0,polar(1.36,27,49),crown,1);
    pin(1,[-12,-6,8],bindings,-1);pin(2,[6,-32,10],cover,1);pin(3,[-6,-32,10],base,-1);
    return m;
  }

  // Each strand meets the inside of the frame. Avoid counting the frame as a string.
  function strings(m,i,d,a,b,y,nMain,nCross,r){
    for(let j=0;j<nMain;j++){
      const x=a*(2*(j+1)/(nMain+1)-1), h=b*sqrt(1-x*x/(a*a));
      m.line(i,'string',d,[x,y-h,r*.6],[x,y+h,r*.6],r,5,'main');
    }
    for(let j=0;j<nCross;j++){
      const dy=b*(2*(j+1)/(nCross+1)-1), w=a*sqrt(1-dy*dy/(b*b));
      m.line(i,'string',d,[-w,y+dy,-r*.6],[w,y+dy,-r*.6],r,5,'cross');
    }
  }
  function racket(badminton){
    const m=model({yaw:-.28,pitch:.04,roll:-.45,height:764,span:516,growth:362,clearance:260});
    const {surface,tube,line,pin}=m;
    const frame=[-154,32,0],mesh=[176,8,35],stem=[-66,-10,0],shaft=[-24,-64,0],wrap=[107,-54,0],cap=[-24,-111,0];
    const [a,b,y,r]=badminton?[98,124,206,4.4]:[132,172,163,7.2];
    const oval=(t,dr=0,z=0)=>[(a+dr)*sin(t),(b+dr)*cos(t)+y,z];
    tube(0,'carbon',frame,t=>oval(tau*t),r,120,12,'frame');
    tube(0,badminton?'green':'wine',frame,t=>oval(tau*t,0,r*.82),r*.35,112,7);
    tube(0,'gold',frame,t=>oval(tau*t,-r*.5,r*.83),r*.115,112,5);
    for(const s of [-1,1]){
      tube(0,'gold',frame,t=>oval(s*(1.19+t*.38)),r*1.03,11,10);
      tube(0,badminton?'jade':'scarlet',frame,t=>oval(s*(1.21+t*.34)),r*1.05,11,10);
    }
    pin(0,oval(-1.7),frame,-1);
    const idx=badminton?1:2;
    strings(m,idx,mesh,a-r*.83,b-r*.83,y,badminton?22:16,badminton?23:19,badminton?.68:.91);
    pin(idx,[35,y+18,0],mesh,1);
    if(badminton){
      line(2,'wine',stem,[-19,83,0],[19,83,0],6,10,'t-bar');
      line(2,'gold',stem,[0,83,0],[0,58,0],6,10,'t-joint');
      line(3,'jade',stem,[0,59,0],[0,-148,0],3.8,10,'shaft');
      line(3,'gold',stem,[0,-124,0],[0,-148,0],5);
      pin(2,[0,76,4],stem,-1);pin(3,[0,-53,4],stem,1);
    }else{
      const guard=[-154,113,0],damper=[192,-31,45];
      tube(1,'bumper',guard,t=>oval((t-.5)*1.48,4.5),6.1,42,9);
      for(let j=0;j<13;j++){
        const q=(j-6)*.105;
        line(1,'black',guard,oval(q,2,5.3),oval(q,6,5.3),1.65,5);
      }
      pin(1,oval(-.34,5),guard,-1);
      // Located below the last cross string and between the centre mains.
      line(3,'jade',damper,[0,6,-3],[0,6,4],7.1,20);
      surface(3,'jade',damper,22,1,(u,v)=>[7.1*v*cos(u*tau),6+7.1*v*sin(u*tau),4]);
      pin(3,[0,6,4],damper,1);
      for(const s of [-1,1]){
        const path=t=>[s*(99-98*t+7*t*t),50-193*t,0];
        tube(4,'wine',stem,path,t=>7.4+1.4*t,35,10,'throat');
        tube(4,'gold',stem,t=>add(path(t),[0,0,7.8]),1.1,26,5);
      }
      pin(4,[-47,-55,4],stem,-1);
    }
    const i=badminton?4:5,bottom=badminton?-330:-334,top=-146,R=badminton?13:16;
    const corner=(t,r,y)=>[r*sin(t+PI/8),y,r*cos(t+PI/8)];
    function oct(id,material,d,lo,hi,r0,r1,tag){
      for(let k=0;k<8;k++)surface(id,material,d,1,1,(u,v)=>{
        const t=k*PI/4,h=lo+(hi-lo)*v,r=r0+(r1-r0)*v;
        return add(mul(corner(t,r,h),1-u),mul(corner(t+PI/4,r,h),u));
      },tag);
    }
    oct(i,'graphite',shaft,bottom,top,R,R,'bevel');
    oct(i,'wine',shaft,top,top+20,R+.8,badminton?5:13);
    oct(i,'gold',shaft,top-5,top,R+2.4,R+2.4);
    oct(i+1,badminton?'green':'leather',wrap,bottom,top-5,R+2.3,R+2.3,'grip');
    // Spiral follows each flat and corner, rather than passing through a cylinder.
    tube(i+1,badminton?'jade':'wrap',wrap,t=>{
      const a=10*tau*t,d=(a+PI/8)%(PI/4)-PI/8;
      const r=(R+2.5)*cos(PI/8)/cos(d);
      return [r*sin(a),bottom+(top-5-bottom)*t,r*cos(a)];
    },.95,240,5,'spiral');
    oct(i+2,'wine',cap,bottom-10,bottom+4,R+6,R+3);
    oct(i+2,'gold',cap,bottom-10,bottom-8,R+6.5,R+6.5);
    surface(i+2,'graphite',cap,8,1,(u,v)=>corner(tau*u,(R+6)*v,bottom-10));
    pin(i,[-10,-235,12],shaft,-1);pin(i+1,[8,-218,13],wrap,1);pin(i+2,[0,bottom-6,16],cap,-1);
    return m;
  }
  return [ball,shuttle,()=>racket(false),()=>racket(true)];
})();
if(typeof module!=='undefined')module.exports=GearModels;

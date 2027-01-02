'use strict';
// Local orthographic triangle renderer. A shared depth buffer and part-ID buffer
// keep picking aligned with the visible geometry even without a GPU or a CDN.
function gearView(canvas) {
  const ctx=canvas.getContext('2d');
  const colors={
    felt:0xd6e42a,lining:0x878e32,feltEdge:0xe8e990,seam:0xfffee8,
    rubber:0x524644,inside:0x352f35,cut:0xbe8a66,air:0x437f79,
    quill:0xd2b497,feather:0xfffaf1,ivory:0xf5e4d4,barb:0xdac6af,thread:0xffefd5,
    green:0x32735a,cork:0xc2925f,leather:0xf3e8da,wrap:0xa88b78,
    wine:0xbd3f54,scarlet:0xfa5862,jade:0x70b99a,gold:0xe6b267,carbon:0x574956,
    string:0xffebca,graphite:0x615459,black:0x151018,bumper:0x403643
  };
  const {sin,cos,min,max,abs,sqrt,round,floor,ceil}=Math;
  let image,depth,ids,materials,W,H,ratio;
  const keys=Object.keys(colors);
  const mats=keys.map(k=>{
    const val=colors[k];
    return [val>>16,val>>8&255,val&255].concat(
      /carbon|jade|wine|gold|green|graphite|scarlet|bumper/.test(k)?.68:k==='air'?.47:.11);
  });
  const grain=new Int8Array(65536);
  let seed=115;
  for(let i=0;i<grain.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;grain[i]=(seed>>>24)-128}
  function render(m,state,w,h,moving,margin=0){
    if(!w||!h)return [];
    const {yaw,pitch,zoom,open,active}=state;
    const {roll}=m;
    const s=min(h/(m.height+(m.clearance||29)*open),(w-margin)/(m.span+m.growth*open))*zoom;
    ratio=min(moving?1:2.15,(moving?710:1650)/max(w,h));
    W=round(w*ratio);H=round(h*ratio);
    if(!image||W!==canvas.width||H!==canvas.height){
      canvas.width=W;canvas.height=H;
      image=ctx.createImageData(W,H);depth=new Float32Array(W*H);
      ids=new Uint8Array(W*H);materials=new Uint8Array(W*H);
    }
    const rgba=image.data;
    rgba.fill(0);depth.fill(-1e6);ids.fill(0);materials.fill(255);
    // Rotate about Y and X, then apply the model's presentation tilt.
    const a=cos(yaw),b=sin(yaw),c=cos(pitch),d=sin(pitch),e=cos(roll),f=sin(roll);
    const xx=e*a-f*d*b,xy=-f*c,xz=e*b+f*d*a;
    const yx=f*a+e*d*b,yy=e*c,yz=f*b-e*d*a;
    const zx=-c*b,zy=d,zz=c*a;
    const S=ratio*s;
    const shadow=active>=0;
    for(let chunk of m.chunks){
      const {part,offset,points,tri,mat}=chunk;
      const id=keys.indexOf(mat),rgb=mats[id], spec=rgb[3];
      const focus=active===part,muted=shadow&&!focus;
      const gain=muted?.43:focus?1.16:1;
      const air=mat==='air';
      const buf=chunk.screen||(chunk.screen=new Float32Array(points.length/6*5));
      const ox=open*offset[0],oy=open*offset[1],oz=open*offset[2];
      for(let i=0,j=0;i<points.length;i+=6,j+=5){
        const X=points[i]+ox,Y=points[i+1]+oy,Z=points[i+2]+oz;
        buf[j]=W*.5+S*(xx*X+xy*Y+xz*Z);
        buf[j+1]=H*.5-S*(yx*X+yy*Y+yz*Z);
        buf[j+2]=zx*X+zy*Y+zz*Z;
        const nx=points[i+3],ny=points[i+4],nz=points[i+5];
        let l=xx*nx+xy*ny+xz*nz,u=yx*nx+yy*ny+yz*nz,t=zx*nx+zy*ny+zz*nz;
        if(t<0){t=-t;l=-l;u=-u}
        const diffuse=max(0,-.48*l+.70*u+.53*t);
        const rim=(1-t)*(1-t),back=max(0,.87*l+.25*u+.11*t);
        const glint=max(0,-.28*l+.4*u+.87*t);
        let lit=.38+.78*diffuse+.36*rim+.2*back;
        if(mat==='seam'||mat==='string')lit=.8+.37*diffuse;
        if(air)lit=.44+1.45*rim+.45*diffuse;
        if(mat==='lining'||mat==='inside')lit*=.73;
        buf[j+3]=lit*gain;
        buf[j+4]=gain*(spec*(glint**36)*245+(rim*.43+back**10*.8)*128+(focus?16:0));
      }
      for(let q=0;q<tri.length;q+=3){
        const A=tri[q]*5,B=tri[q+1]*5,C=tri[q+2]*5;
        const ax=buf[A],ay=buf[A+1],bx=buf[B],by=buf[B+1],cx=buf[C],cy=buf[C+1];
        const lo=max(0,ceil(min(ax,bx,cx))),hi=min(W-1,floor(max(ax,bx,cx)));
        const top=max(0,ceil(min(ay,by,cy))),bottom=min(H-1,floor(max(ay,by,cy)));
        if(lo>hi||top>bottom)continue;
        const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
        if(abs(den)<.0001)continue;
        const da=(by-cy)/den,db=(cy-ay)/den,ea=(cx-bx)/den,eb=(ax-cx)/den;
        const za=buf[A+2],zb=buf[B+2],zc=buf[C+2];
        for(let y=top;y<=bottom;y++){
          let ka=da*(lo-cx)+ea*(y-cy),kb=db*(lo-cx)+eb*(y-cy);
          let ix=y*W+lo;
          for(let x=lo;x<=hi;x++,ix++,ka+=da,kb+=db){
            if(ka<-.0001||kb<-.0001||ka+kb>1.0001)continue;
            const kc=1-ka-kb;
            const z=ka*za+kb*zb+kc*zc;
            if(z<=depth[ix])continue;
            depth[ix]=z;ids[ix]=part+1;materials[ix]=id;
            const light=ka*buf[A+3]+kb*buf[B+3]+kc*buf[C+3];
            const shine=ka*buf[A+4]+kb*buf[B+4]+kc*buf[C+4];
            const p=ix*4;
            rgba[p]=rgb[0]*light+shine;
            rgba[p+1]=rgb[1]*light+shine*.87;
            rgba[p+2]=rgb[2]*light+shine*.69;
            rgba[p+3]=255;
          }
        }
      }
    }
    // Seeded felt fibres, leather grain and a symbolic, luminous gas pocket.
    const felt=keys.indexOf('felt'),air=keys.indexOf('air'),cork=keys.indexOf('cork');
    const hair=max(1,round(S*.65));
    for(let i=0;i<ids.length;i++){
      if(!ids[i])continue;
      const id=materials[i],k=i*4,n=grain[(i*43+(i/W|0)*5)&65535];
      let texture=n*(id===felt?.235:id===cork?.32:.049);
      if(id===air){
        texture=n>124?110:n*.04;
        rgba[k+2]+=15;
      }else if(id===felt){
        texture+=grain[(i+(i/W|0)*16)&65535]*.085;
        if(!moving&&n>63){
          const dx=round(grain[(i*31)&65535]/128*hair),dy=round(grain[(i*51)&65535]/128*hair);
          const len=max(abs(dx),abs(dy));
          for(let j=1;j<=len;j++){
            const h=i+round(dx*j/len)+W*round(dy*j/len);
            if(h<0||h>=ids.length||ids[h]||abs((h%W)-(i%W))>hair)continue;
            rgba[4*h]=rgba[k]+25;rgba[4*h+1]=rgba[k+1]+25;rgba[4*h+2]=rgba[k+2]+8;rgba[4*h+3]=170-90*j/len;
          }
        }
      }
      rgba[k]+=texture;rgba[k+1]+=texture;rgba[k+2]+=texture*.72;
    }
    ctx.putImageData(image,0,0);
    return m.anchors.map(({point,offset,side})=>{
      const [x,y,z]=point.map((v,i)=>v+offset[i]*open);
      return {x:w/2+s*(xx*x+xy*y+xz*z),y:h/2-s*(yx*x+yy*y+yz*z),side};
    });
  }
  function pick(x,y){
    if(!ids)return -1;
    const X=round(x*ratio),Y=round(y*ratio);
    let best=(9*ratio)**2,part=-1;
    const r=ceil(9*ratio);
    for(let j=max(0,Y-r);j<=min(H-1,Y+r);j++)for(let i=max(0,X-r);i<=min(W-1,X+r);i++){
      const d=(i-X)**2+(j-Y)**2,k=ids[i+j*W];
      if(k&&d<best){part=k-1;best=d}
    }
    return part;
  }
  return {render,pick};
}

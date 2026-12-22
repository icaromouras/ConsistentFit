import {V,v} from "./boneco.js"; export {V,v}; const G=Math.PI/180;
export const m=(a,b,t)=>Array.isArray(a)?a.map((x,i)=>x+(b[i]-x)*t):a+(b-a)*t;
export const esp=(h)=>{const e=(a)=>a&&[-a[0],a[1],a[2]];return{...h,ub:e(h.ub),fa:e(h.fa),co:e(h.co),ca:e(h.ca),cima:e(h.cima),p:e(h.p),g:e(h.g),cot:e(h.cot),d:e(h.d),dir:e(h.dir),joe:e(h.joe),de:e(h.de)};};
export const par=(h)=>{const l=Object.fromEntries(Object.entries(h).filter(([,x])=>x!==undefined));const r=esp(l);for(const k in r)if(r[k]===undefined)delete r[k];return{L:l,R:r};};
export const pol=(az,el)=>[Math.sin(az*G)*Math.cos(el*G),Math.sin(el*G),Math.cos(az*G)*Math.cos(el*G)];
/** de pé: afast = meia distância entre os pés */
export const empe=({x=0,z=0,y=.95,afast=.12,inc=0,giro=0,fora=8,passo=0,coluna,cabeca,lado=0,joeF}={})=>{const c=Math.cos(giro*G),s=Math.sin(giro*G);const w=(a,b)=>[x+a*c+b*s,0,z-a*s+b*c];const d=(a)=>[Math.sin((giro+a)*G),0,Math.cos((giro+a)*G)];
  return{quadril:{p:[x,y,z],inc,giro,lado},coluna,cabeca,pes:{L:{p:w(afast,-passo),dir:d(fora),joe:d(joeF??fora)},R:{p:w(-afast,passo),dir:d(-fora),joe:d(-(joeF??fora))}}};};
/** dobra de quadril: tronco inclinado `inc`, com o quadril para trás e os pés sob o corpo */
export const dobra=({inc=45,x=0,z=0,y=.9,tras=.16,afast=.12,...r}={})=>{const p=empe({x,z,y,afast,inc,...r});p.quadril.p=[x,y,z-tras];return p;};
/** deitado de costas num banco com encosto a `enc` graus (cabeça para -z) */
export const deitado=({enc=0,x=0,z=0,alt=.45,pes=.27,frente,cabeca=[0,0],arco=-6})=>{const e=enc*G,k=.118;const s=enc>3?Math.max(.05,(.105-k*Math.cos(e))/Math.sin(e)):.02;const p=[x,alt+s*Math.sin(e)+k*Math.cos(e),z-s*Math.cos(e)+k*Math.sin(e)];
  return{quadril:{p,inc:-(90-enc)},coluna:[arco,0,0],cabeca,pes:par({p:[pes,0,z+(frente??.5)],dir:[.25,0,1],joe:[.35,.9,.6]})};};
export const sentado=({x=0,z=0,alt=.45,enc=90,pes=.2,frente=.46,cabeca,coluna,giro=0})=>({quadril:{p:[x,alt+.1,z+.12*Math.sin(enc*G)],inc:-(90-enc)},coluna:coluna??[0,0,0],cabeca,pes:par({p:[pes,0,z+frente],dir:[.2,0,1],joe:[.2,.6,1]})});
/** de bruços no banco a `enc` graus (banco com giro 180: o encosto sobe para +z, para onde a cabeça aponta) */
export const bruco=({enc=35,x=0,z=0,alt=.45,sobe=.34,pes=.17,tras=.575,cabeca=[-14,0],k=.125})=>{const e=enc*G;const p=[x,alt+sobe*Math.sin(e)+k*Math.cos(e),z+sobe*Math.cos(e)-k*Math.sin(e)];
  return{quadril:{p,inc:90-enc},coluna:[0,0,0],cabeca,pes:par({p:[pes,0,p[2]-tras],dir:[.1,0,1],joe:[.15,-.6,1],pont:42,ponta:true,dedos:42})};};
export const unit=(a)=>{const l=Math.hypot(...a);return a.map(x=>x/l);}; export const men=(a,b)=>a.map((x,i)=>x-b[i]); export const mais=(a,b,k=1)=>a.map((x,i)=>x+b[i]*k);
export const arr=(p)=>[p.x,p.y,p.z];

/** eixos do tronco no mundo: t(lado, rumo à cabeça, à frente do peito) */
export const costas=(enc)=>{const e=enc*G;return(x,c,n)=>[x,c*Math.sin(e)+n*Math.cos(e),-c*Math.cos(e)+n*Math.sin(e)];};
export const pe=(inc=0)=>{const i=inc*G;return(x,c,n)=>[x,c*Math.cos(i)-n*Math.sin(i),c*Math.sin(i)+n*Math.cos(i)];};
/** direção no plano de lado: 0 = para baixo, 90 = à frente, 180 = para cima */
export const sag=(a,fora=0)=>[fora,-Math.cos(a*G),Math.sin(a*G)];
/** polia dupla: uma torre de cada lado, puxador em cada mão (cruz = cabos cruzados) */
export const dupla=(A,b,{alt,x=1.35,z=0,txt,cruz,maos=["L","R"],sem,ro=1})=>{const o={};for(const[s,k]of[["L",1],["R",-1]])o[s]=A.torre({x:k*x,z,giro:-k*90,alt});for(const s of maos){const t=cruz?o[s==="L"?"R":"L"]:o[s];if(sem){const p=b.ult[s].mao.clone();A.bola(p.clone().add(o[cruz?(s==="L"?"R":"L"):s].clone().sub(p).normalize().multiplyScalar(.03)),.02,A.constructor.preto);A.cabo(p,t);}else A.puxador(b.ult[s].mao,b.ult[s].g,t);}
  const e=ro>0?o.L:o.R;return{o,rot:txt?[[txt,e,alt>1.6?-ro*70:-ro*60,alt>1.6?-60:alt<.4?-95:-90]]:[]};};
/** torre única; rótulo do ajuste da polia */
export const uma=(A,{alt,x=0,z=0,giro=0,txt,dx=0,dy,h})=>{const o=A.torre({x,z,giro,alt,h});return{o,rot:txt?[[txt,o,dx,dy??(alt>1.6?-60:alt<.4?95:-90)]]:[]};};
export const no=(a,b,orig,k=.13)=>{const c=v(a).add(v(b)).multiplyScalar(.5);return c.add(v(orig).sub(c).normalize().multiplyScalar(k));};
export const ajoelhado=({z=0,inc=0,afast=.13,y=.49,coxa=0,coluna,cabeca,giro=0}={})=>({quadril:{p:[0,y,z],inc,giro},coluna,cabeca,pes:par({co:[.06,-Math.cos(coxa*G),Math.sin(coxa*G)],ca:[0,-.02,-1],dir:[0,-.1,-1],cima:[0,-1,.1]})});
export const cintura=(s=1)=>({p:[.2*s,1.02,.06],g:[-.25*s,.15,1],cot:[1*s,.1,-.7],solta:.3});
/** três marcos em vez de dois */
export const m3=(a,b,c,t)=>a.map((x,i)=>{const k=2*b[i]-(x+c[i])/2;return(1-t)*(1-t)*x+2*t*(1-t)*k+t*t*c[i];});
/** posições presas ao tronco inclinado */
export const maosDe=(b)=>[b.ult.L.mao,b.ult.R.mao];

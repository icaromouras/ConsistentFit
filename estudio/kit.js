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
export const dupla=(A,b,{alt,x=1.35,z=0,txt,cruz,maos=["L","R"],sem,ro=1,dx,dy})=>{const o={};for(const[s,k]of[["L",1],["R",-1]])o[s]=A.torre({x:k*x,z,giro:-k*90,alt});for(const s of maos){const t=cruz?o[s==="L"?"R":"L"]:o[s];if(sem){const p=b.ult[s].mao.clone();A.bola(p.clone().add(o[cruz?(s==="L"?"R":"L"):s].clone().sub(p).normalize().multiplyScalar(.03)),.02,A.constructor.preto);A.cabo(p,t);}else A.puxador(b.ult[s].mao,b.ult[s].g,t);}
  const e=ro>0?o.L:o.R;return{o,rot:txt?[[txt,e,dx??(alt>1.6?-ro*70:-ro*60),dy??(alt>1.6?-60:alt<.4?-95:-90)]]:[]};};
/** torre única; rótulo do ajuste da polia */
export const uma=(A,{alt,x=0,z=0,giro=0,txt,dx=0,dy,h})=>{const o=A.torre({x,z,giro,alt,h});return{o,rot:txt?[[txt,o,dx,dy??(alt>1.6?-60:alt<.4?95:-90)]]:[]};};
export const no=(a,b,orig,k=.13)=>{const c=v(a).add(v(b)).multiplyScalar(.5);return c.add(v(orig).sub(c).normalize().multiplyScalar(k));};
export const ajoelhado=({z=0,inc=0,afast=.13,y=.49,coxa=0,coluna,cabeca,giro=0}={})=>({quadril:{p:[0,y,z],inc,giro},coluna,cabeca,pes:par({co:[.06,-Math.cos(coxa*G),Math.sin(coxa*G)],ca:[0,-.02,-1],dir:[0,-.1,-1],cima:[0,-1,.1]})});
export const cintura=(s=1)=>({p:[.2*s,1.02,.06],g:[-.25*s,.15,1],cot:[1*s,.1,-.7],solta:.3});
/** três marcos em vez de dois */
export const m3=(a,b,c,t)=>a.map((x,i)=>{const k=2*b[i]-(x+c[i])/2;return(1-t)*(1-t)*x+2*t*(1-t)*k+t*t*c[i];});
/** posições presas ao tronco inclinado */
export const maosDe=(b)=>[b.ult.L.mao,b.ult.R.mao];

/* ---- no chão: a cabeça aponta para -z de costas e para +z de bruços ---- */
/** deitado de costas; pel > 0 enrola a pelve (lombar no chão) */
export const decostas=({y=.088,z=0,pel=0,coluna=[0,0,0],cabeca=[-3,0],pes}={})=>({quadril:{p:[0,y,z],inc:-90-pel},coluna,cabeca,pes:pes??par({p:[.15,0,z+.42],dir:[.12,0,1],joe:[.12,1,.3]})});
/** perna no ar, pelos ângulos da coxa e da canela no plano de lado (0 = ao longo do chão, para os pés; 90 = para cima) */
export const pernaAr=(cx,cn,fora=.02,pe)=>{const d=(a)=>[fora,Math.sin(a*G),Math.cos(a*G)];const n=cn+(pe??70);return{co:d(cx),ca:d(cn),joe:[fora,Math.sin((cx+90)*G),Math.cos((cx+90)*G)],dir:[fora,Math.sin(n*G),Math.cos(n*G)]};};
/** pé que apoia só a ponta, com a sola para trás (prancha, flexão) */
export const PT=78*G,SO=.045,TY=.088*Math.cos(PT)+.125*Math.sin(PT)+SO,TZ=.088*Math.sin(PT)-.125*Math.cos(PT); // SO: altura da dobra dos dedos sobre a sola
/** corpo reto de bruços: ombros na altura hs e em z = zo; hp = quadril fora da linha (+ sobe) */
export const reto=({hs=.3,zo=.46,ha=TY,hp=0,afast=.07,cabeca=[-8,0],coluna}={})=>{const a=Math.asin((hs+.026-ha)/1.335),c=[0,Math.sin(a),Math.cos(a)],q=[0,hs+.026-.456*c[1]+hp,zo-.456*c[2]];const tz=q[2]-.873*c[2];const d=hp?Math.atan2(hp,.456)/G:0;
  return{quadril:{p:q,inc:90-a/G+d},coluna:coluna??[-d,0,0],cabeca,pes:par({p:[afast,ha-TY+SO,tz-TZ],dir:[0,0,1],joe:[0,-1,.2],pont:78,ponta:true,dedos:74})};};
/** quatro apoios: joelhos sob o quadril (em z), mãos sob os ombros */
export const quatro=({z=0,y=.49,inc=77,afast=.0,coluna=[0,0,0],cabeca=[-10,0],giro=0,lado=0}={})=>({quadril:{p:[0,y,z],inc,giro,lado},coluna,cabeca,pes:par({co:[afast,-1,0],ca:[0,-.05,-1],dir:[0,-.12,-1],cima:[0,-1,.12]})});
/** mão espalmada no chão (ou em y), dedos para a frente */
export const palma=(x,z,{y=0,dir=[0,0,1],g=[-1,0,0],cot=[.35,0,-1]}={})=>({p:[x,y+.013,z],g,dir,cot,solta:.07});
/** antebraço no chão */
export const antebraco=(x=-.12)=>({ub:[.02,-1,0],fa:[x,.05,1],g:[0,1,0]});
/** de lado, apoiado no braço direito: cabeça para -x, frente para +z; hs = altura do ombro de baixo, hp = quadril fora da linha */
export const delado=({hs=.315,hp=0,ha=.115,cabeca,pes}={})=>{const L1=.16,L2=.30,g=Math.PI/180;const a=Math.asin((hs+.2-ha)/1.335);const S=[-.456*Math.cos(a),hs+.208*Math.cos(a)];const qy=S[1]-.456*Math.sin(a)+hp;
  const l=Math.asin((qy-ha)/.873);let tr=a,pv=a;for(let i=0;i<30;i++){pv=(tr+l)/2;const y=qy+L1*Math.sin(pv)+L2*Math.sin(tr);tr+=(S[1]-y)/.35;}const qx=S[0]+L1*Math.cos(pv)+L2*Math.cos(tr);
  const pt=(k,z)=>{const u=[Math.cos(l+k*g),-Math.sin(l+k*g),z];return{co:u,ca:u,joe:[0,0,1],dir:[0,0,1],cima:[-u[0],-u[1],0]};};
  return{quadril:{p:[qx,qy,0],inc:0,lado:90-pv/g},coluna:[0,(pv-tr)/g,0],cabeca:cabeca??[0,0,(tr-a)/g],pes:pes??{R:pt(-3.6,0),L:pt(3.4,0)}};};
/** onde ficam os ombros [y, z], com a pelve em q inclinada `inc` e a coluna flexionada `fx` (mesma divisão por vértebra do boneco) */
export const ombros=(q,inc,fx)=>{let y=q[1],z=q[2];for(const[l,w]of[[.092,.15],[.061,.40],[.061,.65],[.137,.85],[.105,1]]){const a=(inc+fx*w)*G;y+=l*Math.cos(a);z+=l*Math.sin(a);}const a=(inc+fx)*G;return[y-.03*Math.sin(a),z+.03*Math.cos(a)];};
/** a flexão da coluna que deixa os ombros na altura y */
export const flexao=(q,inc,y)=>{let a=-90,b=110;for(let i=0;i<30;i++){const k=(a+b)/2;ombros(q,inc,k)[0]>y?a=k:b=k;}return(a+b)/2;};
/** eixos do tronco inclinado `inc` e girado `gi` no próprio eixo (+ = para a esquerda dele) */
export const peR=(inc,gi)=>{const T=pe(inc),c=Math.cos(gi*G),s=Math.sin(gi*G);return(x,k,n)=>T(x*c+n*s,k,-x*s+n*c);};
/** perna dobrada: u = direção da coxa, w = da canela; pl = ponta do pé esticada, em graus */
export const dobrada=(u,w,pl=20)=>{const U=unit(u),W=unit(w),c=Math.cos(pl*G),s=Math.sin(pl*G);return{co:U,ca:W,joe:U,dir:U.map((x,i)=>c*x+s*W[i]),cima:U.map((x,i)=>s*x-c*W[i])};};
/** corpo reto de bruços, `a` graus acima do chão, com a ponta dos pés parada em zp; `ombro` = [y, z] dos ombros */
export const rampa=({a,zp=-.9,afast=.07,cabeca=[-6,0]})=>{const p=Math.min(78,97-a),t=p*G,so=SO*Math.max(0,(p-30)/48),ay=so+.088*Math.cos(t)+.125*Math.sin(t),az=zp+.088*Math.sin(t)-.125*Math.cos(t),s=Math.sin(a*G),c=Math.cos(a*G);
  return{ombro:[ay+1.335*s-.026,az+1.335*c],pose:{quadril:{p:[0,ay+.879*s,az+.879*c],inc:90-a},coluna:[0,0,0],cabeca,pes:par({p:[afast,so,zp],dir:[0,0,1],joe:[0,-1,.2],pont:p,ponta:true,dedos:p-4})}};};
/** mão livre pousada na barriga, para quem está deitado de costas no banco reto (lado direito) */
export const naBarriga=(y=.70,z=-.20)=>({p:[-.05,y,z],g:[0,0,-1],dir:[1,.05,.15],cot:[-1,-.25,.35],solta:.14});
/** o joelho de quem tem o quadril em h e o tornozelo em a, os dois [y, z] */
export const ondeJoelho=(h,a,lc=.433,lp=.440)=>{const dy=a[0]-h[0],dz=a[1]-h[1],D=Math.min(Math.hypot(dy,dz),lc+lp-.001),k=(lc*lc+D*D-lp*lp)/(2*lc*D),A=Math.atan2(dy,dz)+Math.acos(Math.max(-1,Math.min(1,k)));return[h[0]+lc*Math.sin(A),h[1]+lc*Math.cos(A)];};
/** mãos na cintura de quem tem a pelve em q e o tronco inclinado `inc` */
export const naCintura=(q,inc=0)=>{const T=pe(inc),mao=(s)=>({p:mais(q,T(.2*s,.075,.055)),g:T(-.25*s,.15,1),cot:T(s,.1,-.7),solta:.3});return{L:mao(1),R:mao(-1)};};
/** braços esticados à frente; el = 90 na horizontal */
export const aFrente=(el=88,abre=.05)=>par({ub:sag(el,abre),fa:sag(el+3,-abre*.6),g:[-1,0,-.1],solta:.15});
/** mãos juntas na frente do peito */
export const noPeito=(q,inc=0)=>{const T=pe(inc),mao=(s)=>({p:mais(q,T(.034*s,.335,.25)),g:T(-.12*s,.75,-.5),dir:T(-.55*s,.45,.45),cot:T(.9*s,-.75,.1),solta:.35});return{L:mao(1),R:mao(-1)};};
/** braços cruzados no peito, com o tronco inclinado `inc` */
export const cruzadas=(inc=0)=>{const T=pe(inc);return{L:{ub:T(.12,-.84,.46),fa:T(-.93,.30,.02),g:T(.30,.92,.1),solta:.1},R:{ub:T(-.12,-.80,.58),fa:T(.93,.26,.10),g:T(-.30,.92,.1),solta:.1}};};
/** halter em pé, seguro com as duas mãos junto ao peito: centro dele e as mãos */
export const goblet=(q,inc=0)=>{const c=mais(q,pe(inc)(0,.42,.24)),mao=(s)=>({p:[c[0]+.05*s,c[1],c[2]],g:[-.2*s,0,-1],dir:[-.25*s,.9,.15],cot:[.35*s,-1,.1],solta:.55});return{c:[c[0],c[1]-.01,c[2]],maos:{L:mao(1),R:mao(-1)}};};

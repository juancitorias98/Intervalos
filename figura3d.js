// Maniquí 3D articulado, dibujado por código. x = adelante, y = arriba, z = derecha del cuerpo.
import * as T from './three.module.min.js';

const V=(x,y,z=0)=>new T.Vector3(x,y,z);
const UA=.28,FA=.25,TH=.43,SH=.42;               // largos: brazo, antebrazo, muslo, pantorrilla
const PI=Math.PI,cl=x=>Math.max(0,Math.min(1,x));
const es=x=>(1-Math.cos(PI*cl(x)))/2;            // arranque y frenada suaves
const pp=u=>(1-Math.cos(2*PI*u))/2;              // ida y vuelta
const hold=u=>u<.35?es(u/.35):u<.6?1:1-es((u-.6)/.35); // va, sostiene, vuelve
const mix=(a,b,t)=>a+(b-a)*t;
const mv=(a,b,t)=>a.clone().lerp(b,t);

// codo o rodilla: intersección de dos huesos de largo fijo, doblando hacia "pole"
function joint(a,b,l1,l2,pole){
  const d=b.clone().sub(a),L=Math.min(d.length(),(l1+l2)*.999),n=d.normalize();
  const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x));
  const p=pole.clone().sub(a);p.addScaledVector(n,-p.dot(n));
  if(p.lengthSq()<1e-6)p.set(0,1,0).addScaledVector(n,-n.y);
  p.normalize();
  return{mid:a.clone().addScaledVector(n,x).addScaledVector(p,h),end:a.clone().addScaledVector(n,L)};
}

/* Cada ejercicio devuelve la postura para u (0..1).
   P cadera, N base del cuello, C curva de la columna, hs/ss lado derecho de cadera/hombros,
   hd hacia dónde sale la cabeza, g mirada, wR/wL muñecas, aR/aL tobillos,
   eR/eL y kR/kL hacia dónde doblan codo y rodilla, fR/fL dirección del pie */
const Z=V(0,0,1);
const kneel=(o={})=>({P:V(0,.5),N:V(.02,1),hs:Z,ss:Z,hd:V(.1,1),g:V(1,0),
  aR:V(-.4,.06,.1),kR:V(.3,0,.1),fR:V(-1,-.1),aL:V(.44,.08,-.12),kL:V(1,.8,-.14),fL:V(1,0),...o});

export const EX={
  catcow:{name:'Cat-cow',secs:4.5,cam:[78,12],look:.38,dist:2.5,hot:()=>['torso'],
    note:'Subís la espalda llevando la mirada al ombligo y después la hundís mirando al frente.',
    pose(u){const t=pp(u);return{P:V(-.24,.5),N:V(mix(.25,.21,t),mix(.6,.57,t)),C:V(.0,mix(.38,.86,t)),hs:Z,ss:Z,
      hd:V(1,mix(.75,-1.1,t)).normalize(),g:V(mix(1,-.35,t),mix(.25,-1,t)),
      wR:V(.27,.07,.19),wL:V(.27,.07,-.19),eR:V(-.6,.3,.5),eL:V(-.6,.3,-.5),
      aR:V(-.67,.06,.1),aL:V(-.67,.06,-.1),kR:V(.5,-.2,.1),kL:V(.5,-.2,-.1),fR:V(-1,-.1),fL:V(-1,-.1)}}},

  wgs:{name:'Pie delante y rotación',secs:6,cam:[50,16],look:.55,dist:3.35,side:1,hot:()=>['armR','torso'],
    note:'Bajás el codo hacia el piso, por dentro del pie, y abrís el brazo al techo siguiéndolo con la mirada.',
    pose(u){const t=hold(u),a=mix(-.5*PI,.5*PI,t),tw=mix(-.25,1.25,t),y=mix(.43,.62,t),f=es(t/.45);
      const ss=V(0,Math.sin(tw),Math.cos(tw));const N=V(.4,y,-.02);
      const S=N.clone().addScaledVector(ss,.17),r=mix(.4,.525,t);
      return{P:V(-.04,.4),N,C:V(.18,mix(.5,.54,t)),hs:Z,ss,hd:V(1,mix(.1,.45,t),0).normalize(),
      g:V(mix(.5,.15,t),mix(-1,1,t),mix(0,.35,t)),
      wR:mv(V(S.x+.17,.08,.02),V(S.x,Math.max(.09,S.y+Math.sin(a)*r),S.z+Math.cos(a)*r),f),eR:mv(V(S.x-.1,-.6,S.z),V(S.x-.4,S.y,S.z+.3),f),
      wL:V(.46,.07,-.2),eL:V(0,.3,-.8),
      aR:V(.42,.08,.24),kR:V(1,.9,.3),fR:V(1,0),aL:V(-.84,.13,-.1),kL:V(-.4,-.3,-.1),fL:V(.35,-1)}}},

  wall:{name:'Apertura en la pared',secs:11,cam:[-52,24],look:.8,dist:3.45,side:1,wall:.36,
    hot:u=>u<.5?['armR','torso']:['armL','torso'],
    note:'El brazo de la pared hace medio círculo por arriba y el torso gira hacia la pared. Volvés, y abrís el otro brazo girando hacia afuera.',
    pose(u){let th=0,ph=0;
      if(u<.2)th=es(u/.2);else if(u<.27)th=1;else if(u<.47)th=1-es((u-.27)/.2);
      else if(u<.52){}else if(u<.72)ph=es((u-.52)/.2);else if(u<.8)ph=1;else ph=1-es((u-.8)/.2);
      const yaw=(ph-th)*PI*.42,ss=V(Math.sin(yaw),0,Math.cos(yaw)),N=V(.02,1.0);
      const SR=N.clone().addScaledVector(ss,.17),SL=N.clone().addScaledVector(ss,-.17),A=.529;
      const a=th*PI,b=ph*PI;
      return kneel({N,ss,hd:V(.08,1).normalize(),
        g:th>0?V(Math.cos(a)*.7+.1,Math.sin(a)*.7,.35+th*.5):V(Math.cos(b)*.8+.15,0,-Math.sin(b)-ph*.4),
        wR:V(SR.x+Math.cos(a)*A,SR.y-.05+Math.sin(a)*A,mix(.17,.28,Math.max(th,ph*.8))),eR:V(0,.2,.4),
        wL:V(SL.x+Math.cos(b)*A,SL.y-.05,mix(SL.z,.1,th)-Math.sin(b)*A),eL:V(0,.2,-.5)})}},

  ankle:{name:'Dorsiflexión de tobillo',secs:4.5,cam:[78,10],look:.62,dist:3.05,side:1,hot:()=>['legR'],
    note:'Llevás la rodilla de adelante por encima de los dedos sin despegar el talón.',
    pose(u){const a=mix(-.06,.56,hold(u)),kx=-.1,P=V(kx+.43*Math.sin(a),.07+.43*Math.cos(a));
      const aR=V(.3,.08,.12),k=joint(V(P.x,P.y,.09),aR,TH,SH,V(1.2,.9,.14)).mid;
      return{P,N:V(P.x+.12,P.y+.485),hs:Z,ss:Z,hd:V(.15,1).normalize(),g:V(1,-.35),
      aR,kR:V(1.2,.9,.14),fR:V(1,0),aL:V(kx-.415,.06,-.1),kL:V(.5,-.3,-.1),fL:V(-1,-.1),
      wR:V(k.x-.02,k.y+.07,.17),wL:V(k.x-.02,k.y+.07,.05),eR:V(0,.6,.7),eL:V(0,.6,-.6)}}},

  cossack:{name:'Sentadilla lateral',secs:7,cam:[14,12],look:.5,dist:3.1,hot:u=>Math.cos(2*PI*u)>0?['legR']:['legL'],
    note:'Bajás hacia un lado con el talón apoyado y la otra pierna estirada, y pasás al otro lado.',
    pose(u){let c=Math.cos(2*PI*u);c=Math.sign(c)*Math.pow(Math.abs(c),.7);const k=1-c*c;
      const P=V(mix(-.22,-.12,k),mix(.36,.62,k),c*.36),N=V(P.x+.29,P.y+.41,P.z*.98);
      return{P,N,C:V(P.x+.1,P.y+.23,P.z),hs:Z,ss:Z,hd:V(.12,1).normalize(),g:V(1,-.05),
      aR:V(0,.08,.52),aL:V(0,.08,-.52),kR:V(1,.6,.95),kL:V(1,.6,-.95),fR:V(1,0,.45),fL:V(1,0,-.45),
      wR:V(N.x+.27,N.y-.1,N.z+.035),wL:V(N.x+.27,N.y-.1,N.z-.035),eR:V(N.x,N.y-.5,N.z+.5),eL:V(N.x,N.y-.5,N.z-.5)}}},

  fig4:{name:'Glúteo acostado',secs:5,cam:[52,20],look:.32,dist:2.5,side:1,hot:()=>['legR'],
    note:'Cruzás el tobillo sobre la otra rodilla y tirás del muslo hacia el pecho.',
    pose(u){const a=mix(.12,.62,hold(u)),P=V(.1,.13),h=V(.1,.13,-.09);
      const kn=V(h.x-Math.sin(a)*TH,h.y+Math.cos(a)*TH,-.09),an=V(kn.x+.41,kn.y+mix(-.04,.06,hold(u)),-.09);
      const md=mv(h,kn,.62);
      return{P,N:V(-.4,.14),hs:Z,ss:Z,hd:V(-1,.1).normalize(),g:V(.15,1),
      aL:an,kL:kn,fL:V(.25,1),aR:V(kn.x+.06,kn.y+.1,-.14),kR:V(kn.x+.1,kn.y-.1,1),fR:V(.2,.6,-1),
      wR:V(md.x+.07,md.y,-.03),wL:V(md.x+.07,md.y,-.17),eR:V(-.1,.3,.8),eL:V(-.1,.3,-.8)}}},

  quad:{name:'Cuádriceps',secs:8,cam:[62,8],look:.88,dist:3.5,hot:u=>u<.5?['legR']:['legL'],
    note:'Rodilla mirando al piso, talón al glúteo y glúteo apretado. Alternás las piernas.',
    pose(u){const R=u<.5,t=hold((u%.5)*2),s=R?1:-1,P=V(0,.943,-s*.025*t),N=V(.01,1.443,-s*.02*t);
      const b=t*2.62,kn=V(0,P.y-TH,s*.09+P.z),up=V(kn.x-Math.sin(b)*SH,kn.y-Math.cos(b)*SH,kn.z);
      const down=V(0,.08,-s*.09),h1=mv(V(.03,.92,s*.27),V(up.x-.03,up.y+.03,up.z+s*.03),es(t*1.6-.5));
      const h2=mv(V(.03,.92,-s*.27),V(.12,1.33,-s*.68),t);
      const o={P,N,hs:Z,ss:Z,hd:V(.06,1).normalize(),g:V(1,-.03)};
      const A=R?'R':'L',B=R?'L':'R';
      o['a'+A]=up;o['k'+A]=V(kn.x+.5,kn.y,kn.z);o['f'+A]=V(Math.cos(b),-Math.sin(b));
      o['a'+B]=down;o['k'+B]=V(1,.5,-s*.09);o['f'+B]=V(1,0);
      o['w'+A]=h1;o['e'+A]=V(-.6,1.1,s*.5);o['w'+B]=h2;o['e'+B]=V(-.3,.9,-s*.6);return o}},

  walkout:{name:'Caminata de manos',secs:6,cam:[74,14],look:.32,dist:2.8,hot:()=>['armR','armL'],
    note:'Caminás las manos lejos, dejás caer el pecho y volvés. La cadera queda sobre las rodillas.',
    pose(u){const t=u<.4?es(u/.4):u<.62?1:1-es((u-.62)/.38),b=u>.4&&u<.62?Math.sin((u-.4)/.22*4*PI)*.015:0;
      const w=(t>0&&t<1)?Math.sin(t*4*PI):0,N=V(mix(.2,.13,t),mix(.59,.29,t)+b),x=mix(.24,.63,t);
      return{P:V(-.3,.5),N,C:V(-.06,mix(.56,.36,t)+b),hs:Z,ss:Z,hd:V(1,mix(.05,-.15,t)).normalize(),g:V(mix(.45,.3,t),-1),
      wR:V(x+w*.05,.07+Math.max(0,w)*.06,.19),wL:V(x-w*.05,.07+Math.max(0,-w)*.06,-.19),eR:V(0,.35,.8),eL:V(0,.35,-.8),
      aR:V(-.72,.06,.1),aL:V(-.72,.06,-.1),kR:V(.5,-.2,.1),kL:V(.5,-.2,-.1),fR:V(-1,-.1),fL:V(-1,-.1)}}},

  ham:{name:'Isquios acostado',secs:5,cam:[66,14],look:.42,dist:2.8,side:1,hot:()=>['legR'],
    note:'Sostenés el muslo quieto y estirás la rodilla llevando el pie al techo.',
    pose(u){const t=hold(u),P=V(.05,.13),h=V(.05,.13,.09),a=.12,kn=V(h.x-Math.sin(a)*TH,h.y+Math.cos(a)*TH,.09);
      const b=mix(-.25,1.45,t),md=mv(h,kn,.6);
      return{P,N:V(-.45,.14),hs:Z,ss:Z,hd:V(-1,.12).normalize(),g:V(.2,1),
      aR:V(kn.x+Math.cos(b)*SH,kn.y+Math.sin(b)*SH,.09),kR:V(kn.x-.6*Math.sin(b)-.05,kn.y+.4,.09),fR:V(-Math.sin(b),Math.cos(b)),
      aL:V(.9,.07,-.1),kL:V(.4,1,-.1),fL:V(.3,1),
      wR:V(md.x+.07,md.y,.16),wL:V(md.x+.07,md.y,.03),eR:V(-.1,.3,.8),eL:V(-.1,.3,-.8)}}},

  deep:{name:'Sentadilla profunda',secs:5,cam:[40,12],look:.45,dist:2.6,hot:()=>['torso'],
    note:'Te quedás abajo con los talones apoyados, abrís las rodillas con los codos y estirás la espalda.',
    pose(u){const t=pp(u),P=V(-.2,mix(.27,.3,t)),N=V(mix(.14,.03,t),mix(.6,.74,t));
      return{P,N,C:V(mix(-.12,-.06,t),mix(.55,.5,t)),hs:Z,ss:Z,hd:V(mix(.8,.15,t),1).normalize(),g:V(1,mix(-.8,.05,t)),
      aR:V(0,.08,.19),aL:V(0,.08,-.19),kR:V(.7,.7,.75),kL:V(.7,.7,-.75),fR:V(1,0,.4),fL:V(1,0,-.4),
      wR:V(N.x+.25,N.y-.17,.03),wL:V(N.x+.25,N.y-.17,-.03),eR:V(N.x+.1,N.y-.6,.5),eL:V(N.x+.1,N.y-.6,-.5)}}}
};

function mirror(o){const m={},f=v=>V(v.x,v.y,-v.z);
  for(const k in o){const e=k.slice(-1),K=k.length===2&&(e==='R'||e==='L')?k[0]+(e==='R'?'L':'R'):k;m[K]=(k==='hs'||k==='ss')?V(-o[k].x,-o[k].y,o[k].z):f(o[k])}
  return m}

export class Figura{
  constructor(canvas,{bg=0x1d1f22,body=0xe4e6ea,hot=0xff5a14,floor=0x2a2d31}={}){
    this.r=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
    this.r.shadowMap.enabled=true;this.r.shadowMap.type=T.PCFSoftShadowMap;
    this.r.setPixelRatio(Math.min(2,devicePixelRatio||1));
    const s=this.s=new T.Scene();this.cam=new T.PerspectiveCamera(30,1,.1,30);
    s.add(new T.HemisphereLight(0xffffff,0x8a8078,1.7));
    const k=new T.DirectionalLight(0xffffff,2.3);k.position.set(1.6,3.4,1.8);k.castShadow=true;
    k.shadow.mapSize.set(1024,1024);Object.assign(k.shadow.camera,{left:-1.5,right:1.5,top:1.8,bottom:-1.2,near:.5,far:8});k.shadow.radius=5;k.shadow.bias=-.0008;k.shadow.normalBias=.02;s.add(k);this.key=k;
    const rim=new T.DirectionalLight(0xbfd4ff,1.1);rim.position.set(-2,2,-2.5);s.add(rim);
    const fl=new T.Mesh(new T.CircleGeometry(1.25,72),new T.MeshStandardMaterial({color:floor,roughness:1}));
    fl.rotation.x=-PI/2;fl.receiveShadow=true;s.add(fl);this.floor=fl;
    this.wall=new T.Mesh(new T.BoxGeometry(2.1,1.75,.03),new T.MeshStandardMaterial({color:0x8fa3b8,transparent:true,opacity:.3,roughness:1,depthWrite:false}));s.add(this.wall);
    this.cb=new T.Color(body);this.ch=new T.Color(hot);
    this.mat={};for(const p of['torso','armR','armL','legR','legL','head'])this.mat[p]=new T.MeshStandardMaterial({color:body,roughness:.62});
    this.dark=new T.MeshStandardMaterial({color:0x3a3f47,roughness:.7});
    this.b={};
    const lathe=(pts,L)=>{const g=new T.LatheGeometry(pts.map(([y,r])=>new T.Vector2(r,y*L)),24);g.computeVertexNormals();return g};
    const add=(n,g,m)=>{const o=new T.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;s.add(o);this.b[n]=o};
    const ball=r=>new T.SphereGeometry(r,24,18);
    for(const q of['R','L']){const A=this.mat['arm'+q],G=this.mat['leg'+q];
      add('ua'+q,lathe([[0,.05],[.25,.05],[.55,.045],[1,.036]],UA),A);add('fa'+q,lathe([[0,.036],[.25,.041],[.6,.034],[1,.025]],FA),A);
      add('th'+q,lathe([[0,.082],[.3,.08],[.7,.064],[1,.052]],TH),G);add('sh'+q,lathe([[0,.05],[.28,.057],[.6,.044],[1,.034]],SH),G);
      add('js'+q,ball(.057),A);add('je'+q,ball(.037),A);add('jw'+q,ball(.027),this.dark);
      add('jh'+q,ball(.084),G);add('jk'+q,ball(.053),G);add('ja'+q,ball(.037),this.dark);
      add('hand'+q,new T.CapsuleGeometry(.03,.075,6,14),A);this.b['hand'+q].geometry.scale(1,1,.55);
      const fg=new T.CapsuleGeometry(.042,.15,6,16);fg.scale(1,1,.78);add('foot'+q,fg,this.dark)}
    add('neck',lathe([[0,.052],[1,.046]],.13),this.mat.head);
    const hg=new T.SphereGeometry(.1,30,22);hg.scale(.95,1.22,.86);add('head',hg,this.mat.head);
    const ng=new T.SphereGeometry(.02,12,10);add('nose',ng,this.mat.head);
    this.RN=17;this.RS=26;const tg=this.tg=new T.BufferGeometry(),n=(this.RN+2)*(this.RS+1),ix=[];
    tg.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));
    for(let i=0;i<this.RN+1;i++)for(let j=0;j<this.RS;j++){const a=i*(this.RS+1)+j,c=a+this.RS+1;ix.push(a,a+1,c,c,a+1,c+1)}
    tg.setIndex(ix);this.mat.torso.side=T.DoubleSide;add('torso',tg,this.mat.torso);this.b.torso.frustumCulled=false;
    this.az=0;this.el=0;this.zoom=1;this.set('catcow');
  }
  set(id,mir=false){this.id=id;this.ex=EX[id];this.mir=mir;this.az=0;this.el=0;
    this.wall.visible=!!this.ex.wall;if(this.ex.wall)this.wall.position.set(0,.875,(mir?-1:1)*(this.ex.wall+.015));}
  bone(n,a,b){const o=this.b[n];o.position.copy(a);o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())}
  apply(o){
    const B=this.b,P=o.P,N=o.N,C=o.C||P.clone().add(N).multiplyScalar(.5);
    const hs=o.hs.clone().normalize(),ss=o.ss.clone().normalize();
    const cv=t=>V(0,0).addScaledVector(P,(1-t)*(1-t)).addScaledVector(C,2*t*(1-t)).addScaledVector(N,t*t);
    const dv=t=>C.clone().sub(P).multiplyScalar(2*(1-t)).addScaledVector(N.clone().sub(C),2*t).normalize();
    // torso: anillos elípticos sobre la curva de la columna
    const pr=[[-.16,.02,.02],[-.14,.09,.07],[-.08,.135,.1],[0,.148,.108],[.12,.142,.102],[.28,.122,.088],[.42,.118,.086],[.58,.137,.1],[.74,.157,.108],[.86,.162,.1],[.95,.14,.082],[1.02,.09,.06],[1.06,.02,.02]];
    const pa=this.tg.attributes.position;let k=0;const RN=this.RN+1;
    for(let i=0;i<=RN;i++){const q=i/RN*(pr.length-1),j=Math.min(pr.length-2,Math.floor(q)),f=q-j,a=pr[j],b=pr[j+1];
      const t=mix(a[0],b[0],f),w=mix(a[1],b[1],f),d=mix(a[2],b[2],f),tt=cl(t),c=cv(tt),up=dv(tt);c.addScaledVector(up,(t-tt)*.5);
      const s=hs.clone().lerp(ss,es(t)).normalize();s.addScaledVector(up,-s.dot(up)).normalize();const fw=up.clone().cross(s);
      for(let m=0;m<=this.RS;m++){const an=m/this.RS*2*PI,cs=Math.cos(an),sn=Math.sin(an);
        pa.setXYZ(k++,c.x+s.x*cs*w+fw.x*sn*d,c.y+s.y*cs*w+fw.y*sn*d,c.z+s.z*cs*w+fw.z*sn*d)}}
    pa.needsUpdate=true;this.tg.computeVertexNormals();
    { // sin costura
      const nm=this.tg.attributes.normal;for(let i=0;i<=RN;i++){const a=i*(this.RS+1),b=a+this.RS;const x=nm.getX(a)+nm.getX(b),y=nm.getY(a)+nm.getY(b),z=nm.getZ(a)+nm.getZ(b),l=Math.hypot(x,y,z)||1;nm.setXYZ(a,x/l,y/l,z/l);nm.setXYZ(b,x/l,y/l,z/l)}}
    const uN=dv(1),uP=dv(0);this.J={};
    for(const [q,sg] of[['R',1],['L',-1]]){
      const S=N.clone().addScaledVector(ss,sg*.17).addScaledVector(uN,-.045),H=P.clone().addScaledVector(hs,sg*.088).addScaledVector(uP,-.015);
      const a=joint(S,o['w'+q],UA,FA,o['e'+q]),l=joint(H,o['a'+q],TH,SH,o['k'+q]);
      this.bone('ua'+q,S,a.mid);this.bone('fa'+q,a.mid,a.end);this.bone('th'+q,H,l.mid);this.bone('sh'+q,l.mid,l.end);
      B['js'+q].position.copy(S);B['je'+q].position.copy(a.mid);B['jw'+q].position.copy(a.end);
      B['jh'+q].position.copy(H);B['jk'+q].position.copy(l.mid);B['ja'+q].position.copy(l.end);
      // mano: sigue al antebrazo, o se apoya plana si está en el piso
      let hd=a.end.clone().sub(a.mid).normalize();const flat=a.end.y<.1;if(flat)hd=V(1,-.12,0).normalize();
      const h=B['hand'+q];h.quaternion.setFromUnitVectors(V(0,1,0),hd);
      if(flat){const m=new T.Matrix4().makeBasis(V(0,0,1),hd,V(0,0,1).cross(hd));h.quaternion.setFromRotationMatrix(m)}
      h.position.copy(a.end).addScaledVector(hd,.055);
      const fd=o['f'+q].clone().normalize(),ft=B['foot'+q],sole=l.end.clone().sub(l.mid).normalize();
      let nz=sole.clone().addScaledVector(fd,-sole.dot(fd));if(nz.lengthSq()<.01)nz=V(0,-1,0).addScaledVector(fd,fd.y);nz.normalize();
      ft.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(fd.clone().cross(nz),fd,nz));
      ft.position.copy(l.end).addScaledVector(fd,.065).addScaledVector(nz,.03);
      this.J['S'+q]=S;this.J['E'+q]=a.mid;this.J['W'+q]=a.end;this.J['H'+q]=H;this.J['K'+q]=l.mid;this.J['A'+q]=l.end}
    const hd=o.hd.clone().normalize(),hc=N.clone().addScaledVector(hd,.215);
    this.bone('neck',N.clone().addScaledVector(hd,-.02),hc);
    let g=o.g.clone().normalize();const gy=hd.clone().lerp(uN,.1).normalize();
    let gx=g.clone().addScaledVector(gy,-g.dot(gy));if(gx.lengthSq()<.02)gx=uN.clone().cross(ss).negate();gx.normalize();
    const M=new T.Matrix4().makeBasis(gx,gy,gx.clone().cross(gy));B.head.quaternion.setFromRotationMatrix(M);B.head.position.copy(hc);
    B.nose.position.copy(hc).addScaledVector(gx,.097).addScaledVector(gy,-.012);
  }
  frame(u){
    const e=this.ex;let o=e.pose(u);let hot=e.hot(u);
    if(this.mir){o=mirror(o);hot=hot.map(h=>h.endsWith('R')?h.slice(0,-1)+'L':h.endsWith('L')?h.slice(0,-1)+'R':h)}
    this.apply(o);
    for(const p in this.mat)this.mat[p].color.lerp(hot.includes(p)?this.ch:this.cb,this.snap?1:.16);
    // cámara: 0° de frente, 90° del lado derecho
    const s=this.mir?-1:1,az=(e.cam[0]*s)*PI/180+this.az,el=Math.max(.02,Math.min(1.5,e.cam[1]*PI/180+this.el));
    const w=this.r.domElement.clientWidth||1,h=this.r.domElement.clientHeight||1;
    if(this.w!==w||this.h!==h){this.w=w;this.h=h;this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix()}
    const d=e.dist*this.zoom*Math.max(1.08,1.45/this.cam.aspect)*1.02;
    this.cam.position.set(Math.cos(az)*Math.cos(el)*d,e.look+Math.sin(el)*d,Math.sin(az)*Math.cos(el)*d);
    this.cam.lookAt(0,e.look,0);this.r.render(this.s,this.cam);
  }
}

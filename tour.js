/* The 3D walk through an event: door, office, the couple, the booth, the party, the morning after.
   Loaded only when someone opens it. index.html never depends on this file.
   createWorld() draws any moment from (stage, local time, global time), so the live tour and the film share one scene. */
import * as T from './three.min.js?v=188';

const INK='#17132B',PINK='#FF3D6E',AMB='#FFB020',TEAL='#12B5A5',PUR='#7C5CFF',PALE='#F2F1F7',GREEN='#0B7A4B';
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k,seg=(t,a,b)=>cl((t-a)/(b-a));
const out=k=>1-Math.pow(1-k,3),io=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,back=k=>k<=0?0:k>=1?1:1+2.2*Math.pow(k-1,3)+1.2*Math.pow(k-1,2);
const rnd=(a,b=0)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)};
export const BEAT=60/123;
const DISP='700 {}px Karantina, "Arial Hebrew", sans-serif',BODY='{}px "IBM Plex Sans Hebrew", "Arial Hebrew", Arial, sans-serif';
const font=(f,n)=>f.replace('{}',n);

export const STAGES=[
  {id:'door',title:'השם שלכם על הדלת',text:'זה המשרד שלכם. כל אירוע מתחיל כאן.',len:0},
  {id:'office',title:'נכנס אירוע',text:'במקום הודעות בלי סוף, קישור אחד. הלקוח קורא, חותם, והאירוע סגור.',len:8.2},
  {id:'couple',title:'הלקוח ממלא לבד',text:'שירים, שעות וגל הרחבה, מהטלפון ובלי הרשמה.',len:7.4},
  {id:'booth',title:'העמדה מוכנה',text:'לו"ז, שירי חובה והשעה מול העיניים. עובד גם בלי אינטרנט.',len:5.6},
  {id:'party',title:'הערב',text:'אתם מנגנים. כל השאר כבר סגור.',len:9.5},
  {id:'after',title:'הבוקר שאחרי',text:'הביקורת כבר סטורי, והיומן מתמלא.',len:0},
];

export function createWorld(canvas,opt={}){
  const low=!!opt.low;
  const R=new T.WebGLRenderer({canvas,antialias:opt.aa!==false,powerPreference:'high-performance',preserveDrawingBuffer:!!opt.film});
  R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.02;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.02,60);scene.add(cam);scene.fog=new T.Fog(INK,8,26);scene.background=new T.Color(INK);
  const junk=[]; // textures made on canvases, freed on dispose

  /* ---- small kit ---- */
  const mats={},geos={};
  const M=(c,o={})=>{const k=c+JSON.stringify(o);return mats[k]||(mats[k]=new T.MeshStandardMaterial({color:c,roughness:.72,metalness:0,envMapIntensity:.55,...o}))};
  const G=(k,f)=>geos[k]||(geos[k]=f());
  const add=(p,g,m,x=0,y=0,z=0,sh=3)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!!(sh&1);o.receiveShadow=!!(sh&2);p.add(o);return o};
  const box=(p,w,h,d,c,x,y,z,r=.02,o)=>add(p,G('b'+[w,h,d,r],()=>r?new T.RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2,h/2,d/2)):new T.BoxGeometry(w,h,d)),typeof c==='string'?M(c,o):c,x,y,z);
  const cyl=(p,r1,r2,h,c,x,y,z,n=28,o)=>add(p,G('c'+[r1,r2,h,n],()=>new T.CylinderGeometry(r1,r2,h,n)),typeof c==='string'?M(c,o):c,x,y,z);
  const cap=(p,r,h,c,x,y,z)=>add(p,G('k'+[r,h],()=>new T.CapsuleGeometry(r,h,6,16)),M(c),x,y,z);
  const sph=(p,r,c,x,y,z,o)=>add(p,G('s'+r,()=>new T.SphereGeometry(r,26,18)),typeof c==='string'?M(c,o):c,x,y,z);
  const grp=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
  const tex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.direction='rtl';x.textBaseline='middle';const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;junk.push(t);
    const o={t,x,w,h,key:null,draw(key,...a){if(key!=null&&key===o.key)return;o.key=key;x.clearRect(0,0,w,h);draw(x,w,h,...a);t.needsUpdate=true}};return o};
  const plane=(p,w,h,m,x,y,z)=>add(p,G('p'+[w,h],()=>new T.PlaneGeometry(w,h)),m,x,y,z,0);
  const lit=(t,o={})=>new T.MeshBasicMaterial({map:t.t,toneMapped:false,fog:false,...o});
  const rr=(x,a,b,w,h,r,f)=>{x.beginPath();x.roundRect?x.roundRect(a,b,w,h,r):x.rect(a,b,w,h);if(f){x.fillStyle=f;x.fill()}};
  const say=(x,s,px,py,f,c,al='right')=>{x.font=f;x.fillStyle=c;x.textAlign=al;x.fillText(s,px,py)};
  const fit=(x,s,f,max,w)=>{let n=max;do{x.font=font(f,n);n-=4}while(x.measureText(s).width>w&&n>18);return n+4};
  const eqMark=(x,px,py,s,c)=>{[.45,.75,1,.6].forEach((v,i)=>rr(x,px-i*s*.34-s*.2,py+s*.5-s*v,s*.2,s*v,s*.1,c))};
  const glowT=tex(128,128,(x,w)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.38)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w)});glowT.draw(1);
  const glow=(p,c,w,h,x,y,z,o=.5)=>{const m=new T.MeshBasicMaterial({map:glowT.t,color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});return plane(p,w,h,m,x,y,z)};

  /* soft surroundings so surfaces have something to reflect */
  {const s=new T.Scene();const b=(c,i,w,h,d,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);s.add(m)};
    b('#6B6480',1,20,12,20,0,4,0);b('#FFE6C4',7,5,.2,5,-3,9,2);b('#FFC9D6',4,.2,4,5,8,4,-2);b('#C9F2EC',3,.2,4,5,-8,4,1);
    const pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(s,.05).texture;pm.dispose()}

  const hemi=new T.HemisphereLight('#FFF4E6','#5B4A55',.9),key=new T.DirectionalLight('#FFF1DC',2.2),pA=new T.PointLight('#FFB36B',0,9,1.6),pB=new T.PointLight(PINK,0,9,1.6),pC=new T.PointLight(TEAL,0,14,1.4);
  key.castShadow=true;key.shadow.mapSize.set(low?1024:2048,low?1024:2048);key.shadow.bias=-.0006;key.shadow.normalBias=.03;Object.assign(key.shadow.camera,{left:-4.5,right:4.5,top:5,bottom:-3,near:.5,far:20});key.shadow.radius=4;
  scene.add(hemi,key,key.target,pA,pB,pC);

  /* ---- people ---- */
  function person(p,o,x,y,z){
    const g=grp(p,x,y,z),b=grp(g),sk=o.skin||'#E2A67C';
    if(o.sit){[-.1,.1].forEach(k=>{const l=cap(b,.075,.3,o.pants||INK,k,.02,.2);l.rotation.x=Math.PI/2;cap(b,.065,.26,o.pants||INK,k,-.2,.42)})}
    else [-.1,.1].forEach(k=>{cap(b,.075,.34,o.pants||INK,k,-.2,0);box(b,.13,.08,.22,o.shoes||'#F7F4FF',k,-.43,.04,.035)});
    if(o.dress){const s=add(b,G('dress',()=>new T.CylinderGeometry(.16,.36,.55,28)),M(o.shirt),0,o.sit?.12:-.12,0);s.scale.z=o.sit?1.1:1}
    cap(b,.2,.26,o.shirt||PINK,0,.26,0);
    const h=grp(b,0,.74,0);sph(h,.18,sk,0,0,0);[-.062,.062].forEach(k=>sph(h,.018,INK,k,.015,.168));const sm=add(h,G('smile',()=>new T.TorusGeometry(.055,.009,8,18,Math.PI)),M('#8E3B3B'),0,-.05,.163);sm.rotation.set(.25,0,Math.PI);
    if(o.hair){const a=add(h,G('hair',()=>new T.SphereGeometry(.192,26,16,0,Math.PI*2,0,Math.PI*.5)),M(o.hair),0,.012,-.012);a.rotation.x=-.32;if(o.long){cap(h,.13,.24,o.hair,0,-.12,-.1)}}
    if(o.cap){const a=add(h,G('hair',()=>new T.SphereGeometry(.192,26,16,0,Math.PI*2,0,Math.PI*.5)),M(o.cap),0,.03,0);a.rotation.x=-.08;const v=add(h,G('brim',()=>new T.CylinderGeometry(.13,.14,.022,24)),M(o.cap),0,.055,.17);v.scale.set(1,1,.85)}
    if(o.phones){const a=add(h,G('arc',()=>new T.TorusGeometry(.2,.02,10,28,Math.PI)),M('#F7F4FF'),0,.02,0);[-1,1].forEach(k=>{const e=cyl(h,.07,.07,.055,PINK,k*.195,0,0,20);e.rotation.z=Math.PI/2})}
    const arm=s=>{const a=grp(b,s*.235,.4,0);cap(a,.055,.3,o.shirt||PINK,0,-.17,0);sph(a,.062,sk,0,-.37,0);a.rotation.z=s*.16;return a};
    return{g,b,h,m:sm,l:arm(-1),r:arm(1)};
  }
  const DJ={shirt:'#F7F4FF',pants:INK,cap:PINK,phones:1,skin:'#D99A6C',shoes:PINK};

  /* ---- screens and signs ---- */
  let name='';const shown=()=>name||'השם שלכם',brand=()=>name||'סגרנו אירוע';
  const doorT=tex(640,220,(x,w,h,s,typing)=>{rr(x,0,0,w,h,44,'#FFFDF8');eqMark(x,w-44,h/2,64,PINK);const n=fit(x,s,DISP,128,w-220);say(x,s,w-164,h/2+6,font(DISP,n),name?INK:'#8D86A3');if(typing){const m=x.measureText(s).width;rr(x,w-164-m-16,h/2-44,7,88,3,PINK)}});
  const signDraw=(x,w,h,s,on)=>{const n=fit(x,s,DISP,250,w-120);x.lineJoin='round';x.textAlign='center';x.font=font(DISP,n);
    if(on){x.shadowColor=PINK;x.shadowBlur=60;x.fillStyle='#FF7A9B';x.fillText(s,w/2,h/2+8);x.shadowBlur=26;x.fillStyle='#FFE3EA';x.fillText(s,w/2,h/2+8);x.shadowBlur=0}else{x.fillStyle='#5A3440';x.fillText(s,w/2,h/2+8)}};
  const signT=tex(1024,340,signDraw),signOff=tex(1024,340,signDraw);
  const lapT=tex(800,512,(x,w,h,k)=>{x.fillStyle=PALE;x.fillRect(0,0,w,h);eqMark(x,w-36,52,40,PINK);say(x,'האירועים שלי',w-100,56,font(DISP,58),INK);
    [['מאיה ועידו','חתונה, 14.02','נחתם',GREEN],['בר המצווה של איתי','21.02','בטיפול','#8A5200'],['יום ההולדת של נגה','02.03','הטופס מלא',GREEN]].forEach((r,i)=>{const y=104+i*130;rr(x,28,y,w-56,112,22,'#fff');const first=i===0,okd=!first||k>=1;say(x,r[0],w-58,y+42,font('600 '+BODY,34),INK);say(x,r[1],w-58,y+82,font(BODY,25),'#625C7A');rr(x,50,y+32,170,48,24,okd?(r[3]===GREEN?'#DDF3E8':'#FFF0D2'):'#E9E6F2');say(x,okd?r[2]:'ממתין',135,y+57,font('600 '+BODY,24),okd?r[3]:'#625C7A','center')})});
  const boothT=tex(800,512,(x,w,h,p)=>{x.fillStyle='#120E22';x.fillRect(0,0,w,h);say(x,'מאיה ועידו',w-34,58,font(DISP,66),'#fff');say(x,'22:47',34,58,font(DISP,76),'#fff','left');
    [['21:30','חופה'],['22:15','ארוחה'],['22:40','סבב ריקודים ראשון'],['23:30','מנה עיקרית'],['00:10','סבב שני']].forEach((r,i)=>{const y=116+i*76,on=i===2;if(on){rr(x,24,y-2,w-48,68,16,'#D98E0A');x.save();rr(x,24,y-2,w-48,68,16);x.clip();x.fillStyle=AMB;x.fillRect(24+(w-48)*(1-p),y-2,(w-48)*p,68);x.restore()}const c=on?INK:i<2?'#6F688A':'#F4F1FF';say(x,r[0],w-44,y+34,font(DISP,44),c);say(x,r[1],w-150,y+33,font('600 '+BODY,32),c)})});
  const formT=tex(420,840,(x,w,h,n)=>{x.fillStyle=PALE;x.fillRect(0,0,w,h);say(x,'האירוע שלכם',w-32,112,font(DISP,66),INK);say(x,'מאיה ועידו, 14.02',w-32,164,font(BODY,27),'#625C7A');
    for(let i=0;i<4;i++)rr(x,32+(3-i)*91,204,80,10,5,i<n?PINK:'#D9D5E6');
    ['פרטי האירוע','שירי חובה','ציר זמן','גל הרחבה'].forEach((s,i)=>{const y=246+i*112;rr(x,28,y,w-56,94,20,'#fff');say(x,s,w-52,y+49,font('600 '+BODY,30),INK);x.beginPath();x.arc(74,y+47,22,0,7);x.fillStyle=i<n?GREEN:'#E9E6F2';x.fill();if(i<n){x.strokeStyle='#fff';x.lineWidth=6;x.lineCap='round';x.beginPath();x.moveTo(64,y+48);x.lineTo(72,y+56);x.lineTo(86,y+39);x.stroke()}});
    rr(x,28,h-118,w-56,80,20,n>3?PINK:INK);say(x,n>3?'נשלח':'הבא',w/2,h-76,font('600 '+BODY,31),'#fff','center')});
  const storyT=tex(420,840,(x,w,h,n)=>{x.fillStyle=INK;x.fillRect(0,0,w,h);[PINK,AMB,TEAL].forEach((c,i)=>{const g=x.createLinearGradient(0,0,0,h*.8);g.addColorStop(0,c);g.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=.42;x.fillStyle=g;x.beginPath();const p=w*(.2+i*.3);x.moveTo(p-6,0);x.lineTo(p+6,0);x.lineTo(p+110-i*110,h*.8);x.lineTo(p+10-i*110,h*.8);x.fill()});x.globalAlpha=1;
    for(let i=0;i<5;i++)star2(x,w/2+(2-i)*66,230,27,i<n?AMB:'#4A4463');['הרחבה הייתה','מלאה מהשיר','הראשון'].forEach((s,i)=>say(x,s,w/2,350+i*66,font(DISP,68),'#fff','center'));say(x,'מאיה ועידו',w/2,566,font('600 '+BODY,28),'#FF8AA6','center');
    const n2=fit(x,brand(),DISP,54,w-60);say(x,brand(),w/2,636,font(DISP,n2),'#fff','center');for(let i=0;i<11;i++)rr(x,28+i*34,h-40-(40+90*Math.abs(Math.sin(i*1.7+1))),22,40+90*Math.abs(Math.sin(i*1.7+1)),11,[PINK,AMB,'#F4F1FF'][i%3])});
  const star2=(x,a,b,r,f)=>{x.beginPath();for(let i=0;i<10;i++){const q=i%2?r*.45:r,an=-Math.PI/2+i*Math.PI/5;x[i?'lineTo':'moveTo'](a+Math.cos(an)*q,b+Math.sin(an)*q)}x.closePath();x.fillStyle=f;x.fill()};
  const papT=tex(560,740,(x,w,h,k)=>{x.fillStyle='#FFFDF8';x.fillRect(0,0,w,h);eqMark(x,w-44,74,46,PINK);say(x,'הסכם הזמנה',w-112,78,font(DISP,76),INK);
    [.86,.8,.9,.62].forEach((l,i)=>rr(x,w-44-(w-88)*l,150+i*34,(w-88)*l,13,6,'#DAD6E4'));[['מחיר','4,500 ₪'],['מקדמה','1,000 ₪']].forEach((r,i)=>{say(x,r[0],w-44,336+i*58,font(BODY,32),'#625C7A');x.direction='ltr';say(x,r[1],44,336+i*58,font('600 '+BODY,34),INK,'left');x.direction='rtl'});
    [.9,.74].forEach((l,i)=>rr(x,w-44-(w-88)*l,450+i*34,(w-88)*l,13,6,'#DAD6E4'));say(x,'חתימה',w-44,666,font(BODY,28),'#625C7A');x.fillStyle='#8D86A3';x.fillRect(44,690,w-88,3);
    if(k>0){const P=[[390,640],[360,570],[330,650],[305,585],[270,655],[250,600],[215,648],[190,610],[150,650],[96,618]],n=(P.length-1)*k;x.strokeStyle='#2446C8';x.lineWidth=9;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(...P[0]);for(let i=1;i<=n+1&&i<P.length;i++){const q=cl(n-i+1),a=P[i-1],b=P[i];x.quadraticCurveTo(a[0]-8,a[1],mix(a[0],b[0],q),mix(a[1],b[1],q))}x.stroke()}});
  const stampT=tex(420,420,(x,w)=>{x.translate(w/2,w/2);x.strokeStyle=GREEN;x.lineWidth=15;x.beginPath();x.arc(0,0,184,0,7);x.stroke();x.lineWidth=6;x.beginPath();x.arc(0,0,158,0,7);x.stroke();say(x,'נחתם',0,8,font(DISP,150),GREEN,'center');x.setTransform(1,0,0,1,0,0)});stampT.draw(1);
  const bubT=(s,c)=>{const t=tex(512,120,(x,w,h)=>{rr(x,0,0,w,h,38,c);say(x,s,w/2,h/2+3,font('500 '+BODY,43),INK,'center')});t.draw(1);return t};
  const linkT=tex(640,170,(x,w,h)=>{rr(x,0,0,w,h,85,'#FFFDF8');eqMark(x,w-74,h/2-2,72,PINK);say(x,'קישור אחד',w-190,h/2+6,font(DISP,112),INK)});linkT.draw(1);
  const songT=(s,c,i)=>{const t=tex(420,116,(x,w,h)=>{rr(x,0,0,w,h,26,'#fff');rr(x,w-104,14,88,88,18,c);say(x,'♪',w-60,60,font(BODY,54),'#fff','center');say(x,s,w-124,46,font('600 '+BODY,32),INK);rr(x,w-124-(120+i*22),76,120+i*22,12,6,'#D9D5E6')});t.draw(1);return t};
  const ledT=tex(768,432,(x,w,h,m,t,e)=>{x.fillStyle='#0E0A1C';x.fillRect(0,0,w,h);
    if(m==='n'){const n=Math.ceil(t);say(x,String(cl(n,1,3)),w/2,h/2+16,font(DISP,340+60*(t-Math.floor(t))),'#fff','center');return}
    if(m==='wait'){eqMark(x,w/2+66,h/2,130,'#3A3354');return}
    const cols=[PINK,AMB,TEAL,PUR],N=24;for(let i=0;i<N;i++){const v=.16+.84*Math.abs(Math.sin(t*(2.3+rnd(i)*3)+i*1.6))*e,H=h*.72*v;rr(x,i*w/N+4,h-H,w/N-8,H,10,cols[i%4])}
    const s=brand(),n=fit(x,s,DISP,230,w-70);x.lineWidth=26;x.lineJoin='round';x.strokeStyle='#0E0A1C';x.textAlign='center';x.font=font(DISP,n);x.strokeText(s,w/2,h/2+10);x.fillStyle='#fff';x.fillText(s,w/2,h/2+10)});

  /* ================= 0+1+5: the door and the office ================= */
  const O=new T.Group();scene.add(O);const wallO='#138A80',o={};
  box(O,9,.1,11,'#C98F5E',0,-.05,.6,0);for(let i=-5;i<6;i++)box(O,.012,.004,6,'#A8733F',i*.62,.003,0,0);
  box(O,9,6,.1,wallO,0,3,-2.05,0);box(O,.1,6,6,'#0F7A71',-3.4,3,1,0);box(O,.1,6,6,'#0F7A71',3.4,3,1,0);box(O,9,.16,.05,'#F2E4CF',0,.08,-1.98,.01);
  const rug=add(O,G('rug',()=>new T.CylinderGeometry(1.75,1.75,.03,60)),M('#F3E3CC'),0,.015,.2);rug.scale.z=.62;const rug2=add(O,G('rug2',()=>new T.CylinderGeometry(1.4,1.4,.034,60)),M(PINK),0,.017,.2);rug2.scale.z=.62;
  box(O,2.1,.07,.86,'#F6EBDB',0,.78,-.75,.03);[-.92,.92].forEach(x=>{[-1.08,-.42].forEach(z=>cyl(O,.032,.024,.76,'#8A5A34',x,.38,z,14))});box(O,.5,.3,.62,'#EBD9BF',.68,.6,-.75,.03);box(O,.12,.025,.02,INK,.68,.6,-.43,.008);
  /* laptop */
  const laptop=(p,x,y,z,t,s=1,c='#D9D6E6')=>{const g=grp(p,x,y,z);g.scale.setScalar(s);box(g,.62,.025,.42,c,0,.013,.05,.012);box(g,.54,.006,.2,'#3A3450',0,.028,.0,0);const l=grp(g,0,.025,-.16);l.rotation.x=-.24;box(l,.62,.41,.018,c,0,.21,0,.012);const s2=plane(l,.585,.3744,lit(t),0,.21,.011);return{g,l,s:s2}};
  o.lap=laptop(O,0,.815,-.78,lapT);
  /* the phone on the desk that never stops */
  o.ph=grp(O,.52,.83,-.52);box(o.ph,.16,.016,.32,INK,0,0,0,.012);o.phs=box(o.ph,.142,.004,.29,'#CFF5DD',0,.009,0,.001,{emissive:'#8FF0B8',emissiveIntensity:.6});
  cyl(O,.05,.042,.11,PINK,-.55,.87,-.5,24);const hd=add(O,G('hd',()=>new T.TorusGeometry(.03,.009,8,18)),M(PINK),-.605,.875,-.5);
  /* lamp */
  const lm=grp(O,.86,.815,-.95);cyl(lm,.09,.1,.02,INK,0,.01,0);cyl(lm,.011,.011,.42,INK,0,.22,0,10);const sh=add(lm,G('shade',()=>new T.ConeGeometry(.13,.15,28,1,true)),M(AMB,{side:T.DoubleSide,emissive:AMB,emissiveIntensity:.35}),.0,.43,.05);sh.rotation.x=-.2;o.lampG=glow(lm,'#FFC46B',.8,.8,.08,.36,.1,.45);
  /* wall: sign, shelf, records, calendar, plant, window */
  o.sign=plane(O,2.5,.83,lit(signT,{transparent:true,depthWrite:false}),0,2.62,-1.95);o.signOff=plane(O,2.5,.83,lit(signOff,{transparent:true,depthWrite:false}),0,2.62,-1.96);o.signG=glow(O,PINK,4.4,2.6,0,2.62,-1.97,.4);
  const rec=(x,y,c)=>{const r=cyl(O,.23,.23,.018,INK,x,y,-1.97,40,{roughness:.32});r.rotation.x=Math.PI/2;const a=cyl(O,.085,.085,.022,c,x,y,-1.965,28);a.rotation.x=Math.PI/2;return r};
  rec(-1.42,1.95,PINK);rec(-1.42,1.4,AMB);rec(-1.98,1.95,TEAL);rec(-1.98,1.4,'#F7F4FF');rec(-2.54,1.95,AMB);rec(-2.54,1.4,PINK);
  box(O,3.2,.05,.26,'#8A5A34',0,3.32,-1.88,.01);[-1.2,-.95,-.72,.55,.8,1.02,1.28].forEach((x,i)=>box(O,.16,.3+rnd(i)*.14,.2,[PINK,AMB,'#F7F4FF',TEAL,INK,AMB,PINK][i],x,3.49+rnd(i)*.07,-1.88,.012));
  const spk=(p,x,y,z,s=1)=>{const g=grp(p,x,y,z);g.scale.setScalar(s);box(g,.5,.86,.4,INK,0,.43,0,.035);[[.28,.17],[.65,.1]].forEach(a=>{const c=cyl(g,a[1],a[1],.03,'#3A3354',0,a[0],.2,30);c.rotation.x=Math.PI/2;const d=add(g,G('dome'+a[1],()=>new T.SphereGeometry(a[1]*.42,20,12)),M('#F7F4FF'),0,a[0],.205)});return g};
  o.spk=[spk(O,-1.62,0,-1.5),spk(O,1.62,0,-1.5)];
  const cal=grp(O,1.07,1.86,-1.97);cal.scale.setScalar(.8);box(cal,1.02,.86,.04,'#FFFDF8',0,0,0,.02);box(cal,1.02,.16,.045,PINK,0,.35,.004,.02);o.cal=[];for(let r=0;r<4;r++)for(let c=0;c<6;c++){const m=new T.MeshStandardMaterial({color:'#E9E3F0',roughness:.7});const q=add(cal,G('cell',()=>new T.RoundedBoxGeometry(.125,.12,.02,2,.012)),m,-.385+c*.154,.18-r*.148,.03);o.cal.push({q,m,on:rnd(r*7+c,3)>.45,k:rnd(c,r)})}
  const plant=(p,x,z,s=1)=>{const g=grp(p,x,0,z);g.scale.setScalar(s);cyl(g,.2,.15,.34,'#F7F4FF',0,.17,0);for(let i=0;i<9;i++){const l=add(g,G('leaf',()=>new T.SphereGeometry(.16,14,10)),M(i%2?'#2E9E5B':'#227C47'),0,0,0),a=i*2.4;l.scale.set(.42,1.9,.16);l.position.set(Math.cos(a)*.15,.62+rnd(i)*.24,Math.sin(a)*.15);l.rotation.set(Math.sin(a)*.5,-a,Math.cos(a)*-.5)}return g};
  plant(O,-2.45,-1.2,1.15);plant(O,2.6,-.9,1.3);
  o.dj=person(O,DJ,-.78,.46,-1.42);o.mug=cyl(o.dj.r,.05,.042,.1,AMB,.02,-.42,.06,20);
  /* messages, the one link, the contract */
  o.bub=[['אחי מה עם השיר?',1],['שלחתי לך בפרטי',0],['שינינו את השעה',1],['סבתא רוצה ולס',0],['כמה זה יוצא?',1],['תזכיר לי מתי',0]].map((b,i)=>{const m=lit(bubT(b[0],b[1]?'#FFFFFF':'#CFF5DD'),{transparent:true});const g=grp(O);const q=plane(g,.74,.173,m,0,0,0);g.visible=false;return{g,m,x:(b[1]?.12:-.1)+(rnd(i)-.5)*.1,y:1.22+i*.2,z:.16+i*.012,r:(rnd(i,2)-.5)*.16}});
  o.link=plane(O,.98,.26,lit(linkT,{transparent:true}),0,1.6,.3);o.linkG=glow(O,PINK,2,1.1,0,1.6,.27,.6);
  o.pap=grp(O,.13,1.32,.42);box(o.pap,.68,.9,.012,'#FFFDF8',0,0,-.008,.004);plane(o.pap,.68,.898,lit(papT),0,0,.002);o.stamp=plane(o.pap,.38,.38,lit(stampT,{transparent:true}),0,-.14,.012);
  /* the story and its stars */
  const phone=(p,x,y,z,t,s=1)=>{const g=grp(p,x,y,z);g.scale.setScalar(s);box(g,.54,1.06,.045,INK,0,0,-.026,.05,{roughness:.35});const q=plane(g,.5,1,lit(t),0,0,.001);return{g,s:q}};
  o.story=phone(O,.1,1.25,-.28,storyT,.8);o.story.g.rotation.x=-.05;
  const starG=(()=>{const s=new T.Shape();for(let i=0;i<10;i++){const q=i%2?.075:.165,a=Math.PI/2+i*Math.PI/5;s[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)}s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.045,bevelEnabled:true,bevelSize:.014,bevelThickness:.014,bevelSegments:3});g.center();return g})();
  o.stars=[0,1,2,3,4].map(i=>add(O,starG,M(AMB,{metalness:.35,roughness:.3,emissive:'#A05A00',emissiveIntensity:.35}),0,0,0,1));
  /* the front wall with the door */
  const D=grp(O,0,0,3.1);box(D,4.6,6.4,.16,PINK,-2.86,3.2,0,0);box(D,4.6,6.4,.16,PINK,2.86,3.2,0,0);box(D,1.2,4.1,.16,PINK,0,4.31,0,0);
  [[-.6,1.13,.09,2.26],[.6,1.13,.09,2.26]].forEach(a=>box(D,a[2],a[3],.24,'#FFFDF8',a[0],a[1],0,.015));box(D,1.29,.09,.24,'#FFFDF8',0,2.28,0,.015);
  box(D,14,.1,5,'#4A2433',0,-.055,2.55,0);box(D,1.1,.03,.6,AMB,0,.012,.62,.012);
  o.door=grp(D,.55,0,0);box(o.door,1.09,2.22,.07,INK,-.55,1.12,0,.012,{roughness:.5});[[1.62,.86],[.52,.72]].forEach(a=>box(o.door,.78,a[1]-.06,.02,'#241D40',-.55,a[0]-.02,.034,.02));
  const hnd=sph(o.door,.045,AMB,-.98,1.05,.09,{metalness:.7,roughness:.25});plane(o.door,.86,.296,lit(doorT,{transparent:true}),-.55,1.62,.056);
  const lampW=add(D,G('lampw',()=>new T.SphereGeometry(.12,24,16)),new T.MeshBasicMaterial({color:'#FFE9C2',toneMapped:false}),0,2.62,.16,0);glow(D,'#FFC46B',1.7,1.7,0,2.62,.2,.5);
  o.seam=glow(D,AMB,1.5,.3,0,.03,.12,.6);plant(D,-1.12,.45,1.05);const pst=plane(D,.66,.92,null,1.28,1.6,.09);
  const pstT=tex(330,460,(x,w,h)=>{rr(x,0,0,w,h,16,INK);[PINK,AMB,TEAL].forEach((c,i)=>{x.beginPath();x.arc(w/2,190,130-i*42,0,7);x.fillStyle=c;x.fill()});say(x,'פחות וואטסאפ',w/2,366,font(DISP,58),'#fff','center');say(x,'יותר רחבה',w/2,416,font(DISP,58),AMB,'center')});pstT.draw(1);pst.material=lit(pstT);

  /* ================= 2: the couple ================= */
  const C=new T.Group();scene.add(C);const c={};
  box(C,9,.1,9,'#E9C9A2',0,-.05,1,0);box(C,9,6,.1,'#F2955C',0,3,-2.05,0);box(C,.1,6,7,'#E4824A',-3.4,3,1,0);box(C,.1,6,7,'#E4824A',3.4,3,1,0);box(C,9,.16,.05,'#FFF3E2',0,.08,-1.98,.01);
  const rg=add(C,G('rug',()=>0),M('#FFF3E2'),0,.015,.1);rg.scale.z=.7;
  box(C,2.3,.34,.9,TEAL,0,.3,-1.05,.1);box(C,2.3,.74,.28,'#0FA093',0,.74,-1.42,.11);[-1.14,1.14].forEach(x=>box(C,.26,.56,.92,'#0FA093',x,.46,-1.05,.1));[-.92,.92].forEach(x=>cyl(C,.035,.03,.14,'#8A5A34',x,.07,-.72,12));box(C,.42,.42,.14,AMB,.76,.72,-1.2,.09).rotation.z=.2;
  c.a=person(C,{shirt:'#FFFDF8',pants:'#FFFDF8',hair:'#5A2F1E',long:1,sit:1,dress:1,skin:'#EDB78F'},-.36,.58,-.98);c.b=person(C,{shirt:'#2A4FD0',pants:'#1D2547',hair:'#1E1712',sit:1,skin:'#C98A5C'},.34,.58,-.98);c.a.g.rotation.y=.18;c.b.g.rotation.y=-.18;
  /* the cat who is also getting invited */
  const cat=grp(C,-1.12,.76,-.9);c.cat=cat;sph(cat,.13,'#3A3450',0,.1,0).scale.set(1,.9,1.25);const ch=grp(cat,.02,.27,.1);sph(ch,.1,'#3A3450',0,0,0);[-.055,.055].forEach(x=>{const e=add(ch,G('ear',()=>new T.ConeGeometry(.035,.07,4)),M('#3A3450'),x,.1,0);sph(ch,.014,AMB,x*.65,.015,.092)});c.tail=grp(cat,-.02,.08,-.14);const tl=cap(c.tail,.024,.26,'#3A3450',0,.14,0);
  const fl=grp(C,1.36,0,-1.72);cyl(fl,.17,.19,.03,INK,0,.015,0);cyl(fl,.014,.014,1.75,INK,0,.88,0,10);add(fl,G('sh2',()=>new T.CylinderGeometry(.17,.27,.32,30,1,true)),M('#FFE4B0',{side:T.DoubleSide,emissive:'#FFC266',emissiveIntensity:.75}),0,1.82,0);glow(fl,'#FFD08A',1.9,1.9,0,1.8,.1,.5);
  plant(C,-1.95,-1.45,1.25);
  c.ph=phone(C,0,.6,.62,formT,.92);c.ph.g.rotation.x=-.06;
  c.songs=['שיר הכניסה','ריקוד ראשון','השיר של סבתא','שיר מהצבא','השיר של החבר׳ה','שיר הסיום'].map((s,i)=>{const g=grp(C);plane(g,.72,.199,lit(songT(s,[PINK,AMB,TEAL,PUR,'#FF7A3D','#2A4FD0'][i],i),{transparent:true}),0,0,0);return g});
  /* the energy wave, as a ribbon in the air */
  const WN=64,wg=new T.BufferGeometry(),wp=new Float32Array((WN+1)*6),wc=new Float32Array((WN+1)*6),wi=[];for(let i=0;i<WN;i++){const a=i*2;wi.push(a,a+1,a+2,a+1,a+3,a+2)}wg.setAttribute('position',new T.Float32BufferAttribute(wp,3));wg.setAttribute('color',new T.Float32BufferAttribute(wc,3));wg.setIndex(wi);
  c.wave=new T.Mesh(wg,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false,transparent:true,opacity:.96}));c.wave.frustumCulled=false;C.add(c.wave);c.dots=[0,1,2,3,4].map(()=>sph(C,.062,new T.MeshBasicMaterial({color:'#fff',toneMapped:false}),0,0,0));
  const EN=[.16,.3,.72,1,.5],enAt=u=>{const f=cl(u,0,1)*4,i=Math.min(3,Math.floor(f)),k=f-i,s=k*k*(3-2*k);return mix(EN[i],EN[i+1],s)};

  /* ================= 3+4: the booth and the party ================= */
  const H=new T.Group();scene.add(H);const h={},NP=low?74:130,NC=low?110:190;
  box(H,16,.1,18,'#1A1430',0,-.06,-4,0);
  const TX=low?10:12,TZ=low?12:15,tileM=new T.MeshBasicMaterial({color:'#fff',toneMapped:false}),tiles=new T.InstancedMesh(new T.PlaneGeometry(.62,.62),tileM,TX*TZ);H.add(tiles);const q=new T.Object3D(),col=new T.Color(),col2=new T.Color();
  for(let i=0;i<TX*TZ;i++){q.position.set((i%TX-(TX-1)/2)*.68,.002,-1.3-Math.floor(i/TX)*.68);q.rotation.set(-Math.PI/2,0,0);q.updateMatrix();tiles.setMatrixAt(i,q.matrix);tiles.setColorAt(i,col.set('#241D40'))}
  /* booth, on a riser so the DJ shows above the crowd */
  const BR=grp(H,0,.5,0);
  box(BR,2.5,1.02,.12,INK,0,.51,-.42,.03);box(BR,2.5,.06,.82,'#2A2246',0,1.0,-.05,.02);[-1.2,1.2].forEach(x=>box(BR,.1,1,.7,INK,x,.5,-.05,.02));
  h.front=plane(BR,2.36,.62,null,0,.52,-.49);h.front.rotation.y=Math.PI;const frT=tex(760,200,(x,w,hh,s)=>{x.fillStyle=PINK;x.fillRect(0,0,w,hh);const n=fit(x,s,DISP,170,w-60);say(x,s,w/2,hh/2+8,font(DISP,n),'#fff','center')});h.front.material=lit(frT);
  h.pl=[-.72,.72].map(x=>{const g=grp(BR,x,1.04,-.05);box(g,.56,.05,.5,'#D9D6E6',0,.02,0,.02);const d=cyl(g,.2,.2,.024,INK,-.03,.06,0,44,{roughness:.28});cyl(d,.07,.07,.03,x<0?PINK:AMB,0,0,0,24);box(d,.11,.032,.014,'#fff',.12,0,0,.004);const a=box(g,.018,.02,.32,'#8D86A3',.22,.075,0,.006);a.rotation.y=.35;return d});
  box(BR,.5,.07,.5,'#3A3354',0,1.065,-.02,.02);for(let i=0;i<12;i++)cyl(BR,.017,.017,.03,[PINK,AMB,TEAL,'#fff'][i%4],-.17+(i%4)*.113,1.115,-.16+Math.floor(i/4)*.1,14);
  const st=grp(BR,.0,1.1,-.3);box(st,.5,.02,.3,'#8D86A3',0,.13,0,.008);[-.2,.2].forEach(x=>box(st,.02,.15,.2,'#8D86A3',x,.06,0,.005));h.lap=laptop(BR,0,1.24,-.26,boothT,1.12,'#2E2748');
  h.dj=person(BR,DJ,-.56,.5,.62);h.dj.g.rotation.y=Math.PI;[-2.1,2.1].forEach((x,i)=>{const s=spk(BR,x,0,-.5,1.5);s.rotation.y=Math.PI;const s2=spk(BR,x,1.3,-.5,1.1);s2.rotation.y=Math.PI;(h.spk=h.spk||[]).push(s,s2)});
  h.led=plane(H,5.9,3.32,lit(ledT),0,2.95,4.3);h.led.rotation.y=Math.PI;box(H,6.2,3.6,.12,'#0B0816',0,2.95,4.4,.03);box(H,6.4,.5,5,'#1F1838',0,.25,1.95,.02);box(H,6.4,.03,.03,PINK,0,.49,-.56,.01);
  /* truss, heads, beams */
  [-.12,.12].forEach(d=>{const b=cyl(H,.03,.03,7.4,'#8D86A3',0,4.95+d,1.2,10);b.rotation.z=Math.PI/2});[-3.6,3.6].forEach(x=>cyl(H,.06,.06,4.8,'#8D86A3',x,2.5,1.2,10));
  const beamT=tex(8,256,(x,w,hh)=>{const g=x.createLinearGradient(0,0,0,hh);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,hh)});beamT.draw(1);
  const bg=new T.CylinderGeometry(.045,.85,8.5,28,1,true);bg.translate(0,-4.25,0);const NB=low?6:8;h.beam=[];for(let i=0;i<NB;i++){const g=grp(H,(i-(NB-1)/2)*(6.4/NB),4.8,1.2);box(g,.2,.24,.2,INK,0,-.02,0,.04);const m=new T.MeshBasicMaterial({map:beamT.t,color:[PINK,AMB,TEAL,PUR][i%4],transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false,fog:false});const b=new T.Mesh(bg,m);g.add(b);const s=glow(g,[PINK,AMB,TEAL,PUR][i%4],.8,.8,0,-.14,-.12,.9);s.rotation.y=Math.PI;h.beam.push({g,m,s:s.material})}
  /* before the party: tables with candles. The count-in floats over the floor */
  h.tab=grp(H);h.can=[];[[-1.5,-2.6],[1.4,-2.9],[-.1,-4.1],[-2.5,-4.9],[2.4,-5.0],[0.2,-6.2]].forEach(a=>{const g=grp(h.tab,a[0],0,a[1]);cyl(g,.56,.66,.72,'#E9E3F5',0,.36,0,36);cyl(g,.1,.07,.16,TEAL,0,.8,0,18);for(let i=0;i<5;i++)sph(g,.075,[PINK,'#FF8AA6',AMB][i%3],Math.cos(i*1.26)*.08,.93+(i%2)*.05,Math.sin(i*1.26)*.08);h.can.push(glow(g,'#FFC46B',.9,.9,0,1.0,.1,.5));for(let i=0;i<5;i++){const w=i*1.26+.4;cyl(g,.15,.15,.05,PINK,Math.cos(w)*.92,.44,Math.sin(w)*.92,18);cyl(g,.02,.02,.44,'#8D86A3',Math.cos(w)*.92,.22,Math.sin(w)*.92,8)}});
  const numT=tex(360,420,(x,w,hh,n)=>say(x,String(cl(n,1,3)),w/2,hh/2+20,font(DISP,400),'#fff','center')),num=plane(H,1.9,2.2,lit(numT,{transparent:true}),0,3.45,-2.6);
  /* the crowd */
  const cm=()=>new T.MeshStandardMaterial({roughness:.75,envMapIntensity:.5}),I=(g)=>{const m=new T.InstancedMesh(g,cm(),NP);m.castShadow=false;m.receiveShadow=false;m.frustumCulled=false;H.add(m);return m};
  const cBody=I(new T.CapsuleGeometry(.2,.62,5,12)),cHead=I(new T.SphereGeometry(.18,16,12)),cHair=I(new T.SphereGeometry(.194,16,10,0,Math.PI*2,0,Math.PI*.5)),cE1=I(new T.SphereGeometry(.02,8,6)),cE2=I(cE1.geometry),cAL=I(new T.CapsuleGeometry(.052,.42,4,8)),cAR=I(cAL.geometry);
  const SK=['#F0C09A','#D99A6C','#B97A4C','#8A5534','#E8B088'],SH=[PINK,AMB,TEAL,'#F7F4FF','#2A4FD0','#FF7A3D','#8BD450',PUR],HR=['#1E1712','#5A2F1E','#C98F45','#2B1D3A','#7A3B1D'];
  const ppl=[];for(let i=0,n=0;n<NP&&i<900;i++){const x=(rnd(i,1)-.5)*7,z=-1.6-rnd(i,2)*5.1;if(ppl.some(p=>Math.hypot(p.x-x,p.z-z)<(low?.52:.44)))continue;ppl.push({x,z,s:.92+rnd(i,3)*.18,ph:rnd(i,4),am:.5+rnd(i,5)*.6,arm:rnd(i,6),turn:(rnd(i,7)-.5)*.7});col.set(SH[Math.floor(rnd(i,8)*8)]);cBody.setColorAt(n,col);cAL.setColorAt(n,col);cAR.setColorAt(n,col);cHead.setColorAt(n,col.set(SK[Math.floor(rnd(i,9)*5)]));cHair.setColorAt(n,col.set(HR[Math.floor(rnd(i,10)*5)]));n++}
  const CR=[cBody,cHead,cHair,cAL,cAR,cE1,cE2];for(let i=0;i<ppl.length;i++){cE1.setColorAt(i,col.set(INK));cE2.setColorAt(i,col)}CR.forEach(m=>{m.count=ppl.length});
  /* confetti */
  const conf=new T.InstancedMesh(new T.PlaneGeometry(.075,.15),new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),NC);conf.frustumCulled=false;H.add(conf);for(let i=0;i<NC;i++)conf.setColorAt(i,col.set([PINK,AMB,TEAL,'#fff','#FF8AA6'][i%5]));
  /* someone is filming */
  const camT=tex(210,420,(x,w,hh,k)=>{x.fillStyle='#0E0A1C';x.fillRect(0,0,w,hh);[PINK,AMB,TEAL].forEach((c2,i)=>{x.globalAlpha=.75;x.fillStyle=c2;x.beginPath();x.moveTo(40+i*60,60);x.lineTo(50+i*60,60);x.lineTo(90+i*50,250);x.lineTo(i*50,250);x.fill()});x.globalAlpha=1;rr(x,45,110,120,68,6,PINK);for(let i=0;i<9;i++){x.beginPath();x.arc(20+i*22,268+(i%2)*10,14,0,7);x.fillStyle='#2A2246';x.fill()}x.beginPath();x.arc(w/2,hh-52,24,0,7);x.fillStyle='#fff';x.fill();x.beginPath();x.arc(w/2,hh-52,17,0,7);x.fillStyle='#E0244F';x.fill()});
  h.film=phone(H,.42,2.12,-4.5,camT,.36);h.film.g.rotation.y=Math.PI;const fa=cap(H,.052,.5,AMB,.42,1.72,-4.44);h.fa=fa;

  /* veil: the screen we dive into fills the view, then opens on the next room */
  const veil=new T.Mesh(new T.PlaneGeometry(4,4),new T.MeshBasicMaterial({color:PALE,transparent:true,opacity:0,depthTest:false,depthWrite:false,toneMapped:false,fog:false}));veil.position.z=-.5;veil.renderOrder=999;cam.add(veil);

  /* ---- camera ---- */
  let W=1,HH=1,tall=true,px=0,py=0;
  function resize(w,hh,dpr){W=w;HH=hh;tall=w<hh;R.setPixelRatio(dpr);R.setSize(w,hh,false);cam.aspect=w/hh;const hf=34*Math.PI/180;cam.fov=cl(2*Math.atan(Math.tan(hf/2)/cam.aspect)*180/Math.PI,37,66);if(tall)cam.setViewOffset(w,hh,0,hh*.085,w,hh);else cam.clearViewOffset();cam.updateProjectionMatrix()}
  const P=new T.Vector3(),L=new T.Vector3(),P2=new T.Vector3(),L2=new T.Vector3(),Q=new T.Vector3();
  const keys=(ks,t)=>{let i=0;while(i<ks.length-2&&t>ks[i+1][0])i++;const a=ks[i],b=ks[i+1]||a,k=io(seg(t,a[0],b[0]||1));P.set(mix(a[1],b[1],k),mix(a[2],b[2],k),mix(a[3],b[3],k));L.set(mix(a[4],b[4],k),mix(a[5],b[5],k),mix(a[6],b[6],k))};
  const partyP=new T.CatmullRomCurve3([[.5,2.62,3.45],[.45,3.3,1.7],[-.4,3.9,-1.0],[-1.7,3.7,-3.6],[-1.2,3.0,-6.0],[0,2.62,-7.0]].map(a=>new T.Vector3(...a))),partyL=new T.CatmullRomCurve3([[-.08,1.72,-.6],[0,1.4,-2.4],[1.0,1.0,-4.6],[2.6,1.4,-3.0],[1.2,2.1,0],[0,2.42,2.4]].map(a=>new T.Vector3(...a)));
  /* what the camera dives into at the end of each stage: mesh, distance factor, veil colour */
  const DIVE={1:()=>[o.lap.s,PALE],2:()=>[c.ph.s,PALE],4:()=>[h.film.s,'#0E0A1C']};
  const LAND={2:PALE,3:'#120E22',5:INK};

  function camera(s,t,T0,o2){
    if(s===0){P.set(0,1.5,6.75-out(seg(t,0,3))*.35);L.set(0,1.42,3)}
    else if(s===1)keys(tall?[[0,0,1.5,6.4,0,1.42,3],[1.7,0,1.62,2.55,0,1.72,-1],[2.6,0,1.52,2.3,0,1.6,-1],[5,0,1.42,2.0,0,1.42,-1],[7,0,1.5,2.35,0,1.52,-1]]:[[0,0,1.5,6.4,0,1.42,3],[1.7,0,1.75,2.7,0,1.72,-1],[3,.25,1.6,2.45,0,1.55,-1],[7,-.2,1.6,2.6,0,1.55,-1]],t);
    else if(s===2)keys(tall?[[0,0,.6,.9,0,.6,.6],[1.5,0,1.5,3.5,0,1.42,-1],[4,.16,1.55,3.6,0,1.62,-1],[7,-.12,1.55,3.75,0,1.6,-1]]:[[0,0,.6,.95,0,.6,.6],[1.5,0,1.7,4.5,.35,1.62,-1],[7,-.3,1.75,4.7,.35,1.66,-1]],t);
    else if(s===3)keys([[0,0,2.0,.02,0,1.98,-.45],[1.9,.62,2.6,3.3,-.06,1.74,-.6],[5.6,.5,2.62,3.45,-.08,1.72,-.6]],t);
    else if(s===4){const k=io(seg(t,o2.drop-(o2.quick?1:1.5),o2.drop+(o2.quick?1.5:2.6)));partyP.getPoint(k,P);partyL.getPoint(k,L);const d=seg(t,o2.drop+2.6,o2.drop+9);P.x+=Math.sin(d*2.4)*.5;P.y+=d*.1;P.z+=d*.35}
    else keys(tall?[[0,.1,1.25,.05,.1,1.25,-.3],[1.7,.1,1.62,2.75,.05,1.72,-1],[6,-.06,1.62,2.95,0,1.74,-1]]:[[0,.1,1.25,.1,.1,1.25,-.3],[1.7,.3,1.7,2.7,.1,1.72,-1],[6,-.1,1.7,2.95,.05,1.72,-1]],t);
    if(o2.cam){P.set(o2.cam[0],o2.cam[1],o2.cam[2]);L.set(o2.cam[3],o2.cam[4],o2.cam[5])}
    if(!opt.film){P.x+=px*.14;P.y+=py*.07}P.x+=Math.sin(T0*.5)*.018;P.y+=Math.sin(T0*.7)*.012;
    const x=o2.exit||0;let v=0,vc=PALE;
    if(x>0&&DIVE[s]){const [m,cc]=DIVE[s](),k=x*x*(3-2*x)*x;m.updateWorldMatrix(true,false);m.getWorldPosition(P2);m.getWorldDirection(Q);L2.copy(P2);P2.addScaledVector(Q,.09);P.lerp(P2,cl(k*1.02));L.lerp(L2,cl(out(x)));v=seg(x,.62,.94);vc=o2.into||cc}
    else if(LAND[s]&&t<.6){v=1-seg(t,.05,.6);vc=LAND[s]}
    if(s===4&&t<.8){v=.96*seg(t,0,.34)*(1-seg(t,.46,.8));vc='#0D0A19'}
    if(o2.fade){v=Math.max(v,o2.fade);vc=o2.fadeC||INK}
    cam.position.copy(P);cam.up.set(0,1,0);cam.lookAt(L);veil.visible=v>.002;veil.material.opacity=v;veil.material.color.set(vc);
  }

  /* ---- one frame ---- */
  function frame(s,t,T0,o2={}){
    const bt=T0/BEAT,ph=bt-Math.floor(bt),pulse=Math.pow(1-ph,2.2);
    O.visible=s===0||s===1||s===5;C.visible=s===2;H.visible=s===3||s===4;
    if(O.visible)office(s,t,T0,pulse,o2);else if(C.visible)couple(t,T0,pulse);else hall(s,t,T0,bt,pulse,o2);
    camera(s,t,T0,o2);R.render(scene,cam);
  }
  const sky=(b,n,f)=>{scene.background.set(b);scene.fog.color.set(b);scene.fog.near=n;scene.fog.far=f};
  const show=(m,v)=>{m.visible=v>.001;if(v>.001)m.scale.setScalar(v)};

  function office(s,t,T0,pulse,o2){
    const day=s===5,open=s===0?0:s===1?out(seg(t,.1,1.15)):1;D.visible=s===0||(s===1&&t<1.55);
    sky(s===0?PINK:day?'#CFEDE6':'#0F6E68',9,30);
    hemi.color.set(day?'#FFFFFF':'#FFEBD2');hemi.groundColor.set(day?'#C7A98A':'#59483F');hemi.intensity=s===0?1.5:day?1.75:1.0;
    key.color.set(day?'#FFE9C4':'#FFE0BC');key.intensity=day?3.1:s===0?2.1:1.7;key.position.set(day?4.2:-2.6,day?5.2:6,day?4.4:s===0?8:4.6);key.target.position.set(0,.8,s===0?2.5:-.8);
    pA.color.set('#FFB36B');pA.position.set(-.8,1.25,-.5);pA.intensity=day?.6:2.6;pB.color.set(PINK);pB.position.set(0,2.5,-1.3);pC.color.set(TEAL);pC.position.set(2.6,2,.5);pC.intensity=day?0:1.2;
    if(o2.night){hemi.intensity=.2;hemi.color.set('#8FA0FF');key.intensity=.22;key.color.set('#8FA0FF');pA.intensity=1.5;pB.intensity=0;sky('#0A2B33',9,30)}
    /* door */
    doorT.draw(name+'|'+(o2.typing?Math.floor(T0*2.5)%2:0),shown(),o2.typing&&Math.floor(T0*2.5)%2);o.door.rotation.y=open*1.75;hnd.rotation.x=open;o.seam.material.opacity=.35+pulse*.5;
    /* sign */
    signT.draw('on'+brand(),brand(),1);signOff.draw('off'+brand(),brand(),0);
    let on=1;if(s===1){const k=t-1.25;on=k<0?0:k<.09?1:k<.2?0:k<.27?.9:k<.42?.05:1}if(s===0||o2.night)on=0;o.sign.material.opacity=on;o.sign.visible=on>.02;o.sign.scale.setScalar(tall?.86:1);o.signOff.scale.setScalar(tall?.86:1);o.signG.material.opacity=on*(day?.18:.42+pulse*.08);pB.intensity=on*(day?.8:3.6);if(o2.night){o.phs.material.emissiveIntensity=2;pC.color.set('#9FE8C4');pC.position.set(.5,1.2,-.3);pC.intensity=1.6+pulse*1.2}
    if(o2.into){boothT.draw('b16',.4);if(o.lap.s.material.map!==boothT.t)o.lap.s.material.map=boothT.t}else lapT.draw(s===1&&t>5.7||day?'d':'w',s===1&&t>5.7||day?1:0);
    o.spk.forEach(g=>{const b=1+pulse*.02;g.scale.set(b,b,b)});
    /* the DJ */
    const d=o.dj,jump=s===1?Math.abs(Math.sin(seg(t,5.75,7.1)*Math.PI*2))*.17*(1-seg(t,6.7,7.1)):0;d.b.position.y=jump+Math.sin(T0*2)*.006;d.h.rotation.z=Math.sin(T0*Math.PI/BEAT/2)*.06;d.h.rotation.y=s===1&&t>2&&t<4.4?.55:.12;
    const hi=s===1&&t>5.7&&t<7.4,wave=s===1&&t>1&&t<2.2;d.r.rotation.z=mix(d.r.rotation.z,hi?2.75:day?.3:.2,.2);d.l.rotation.z=hi||wave?-2.7+Math.sin(T0*11)*.18*(wave?1.6:.5):-.18;d.r.rotation.x=day?-1.25+Math.sin(T0*1.4)*.1:0;o.mug.visible=day;
    if(opt.film&&hi)d.r.rotation.z=2.75;else if(opt.film&&!day)d.r.rotation.z=.2;
    d.m.rotation.z=o2.night?0:Math.PI;d.m.position.y=o2.night?-.095:-.05;if(o2.night){d.h.rotation.x=.16;d.h.rotation.z=-.1}else d.h.rotation.x=0;
    /* messages */
    const buzz=s===1&&t>1.7&&t<4.1;o.ph.rotation.z=buzz?Math.sin(T0*70)*.05:0;o.ph.position.y=.83+(buzz?Math.abs(Math.sin(T0*40))*.012:0);o.phs.material.emissiveIntensity=buzz?1.3:.5;
    o.bub.forEach((b,i)=>{const a=1.75+i*.27,k=back(seg(t,a,a+.4)),x=seg(t,3.95+i*.03,4.35+i*.03),e=x*x*x;b.g.visible=s===1&&k>.01&&x<1&&!o2.plain;if(!b.g.visible)return;b.g.position.set(mix(mix(.5,b.x,k),0,e),mix(mix(.95,b.y,k),1.6,e),mix(b.z,.3,e));b.g.scale.setScalar(Math.max(.001,k*(1-e*.92)));b.g.rotation.z=b.r*(1-e)+Math.sin(T0*3+i)*.018;b.m.opacity=1-e*.6});
    const lk=s===1?back(seg(t,4.28,4.7))*(1-out(seg(t,5.0,5.35))):0;show(o.link,lk);o.link.position.y=1.6+Math.sin(T0*3)*.012;o.linkG.visible=lk>.01;o.linkG.material.opacity=lk*.55;
    /* contract */
    const pk=s===1?back(seg(t,4.95,5.45)):0;show(o.pap,pk);if(pk>0){const sig=out(seg(t,5.35,5.85));papT.draw('p'+Math.round(sig*14),sig);const th=seg(t,5.95,6.12),hit=t>6.12?Math.exp(-(t-6.12)*7)*Math.sin((t-6.12)*42):0;o.stamp.visible=t>5.95;o.stamp.scale.setScalar(mix(2.6,1,th*th));o.stamp.material.opacity=th;o.stamp.rotation.z=.2;o.pap.rotation.z=-.045+hit*.05;o.pap.rotation.y=Math.sin(T0*.9)*.07;o.pap.position.y=1.32+Math.sin(T0*1.3)*.012;
      const x=o2.exit||0;o.pap.position.x=.13+out(x)*1.8}
    /* the morning after */
    o.story.g.visible=day;const ns=day?Math.floor(cl((t-1.5)/.24,0,5)):0;if(day)storyT.draw('s'+ns+brand(),ns);
    o.stars.forEach((m,i)=>{const k=day?back(seg(t,1.5+i*.24,1.95+i*.24)):0;show(m,k);if(k){const a=(2-i)*.34;m.position.set(.1+Math.sin(a)*.8,1.24+Math.cos(a)*.68+Math.sin(T0*1.6+i)*.014,-.1);m.rotation.set(0,(1-k)*5+Math.sin(T0*1.2+i*.7)*.32,-a*.5)}});
    o.cal.forEach((q2,i)=>{const k=day&&q2.on?seg(t,2.7+q2.k*2,2.95+q2.k*2):0;q2.m.color.set(k>.5||(!day&&i===8)?[PINK,TEAL,AMB][i%3]:'#E9E3F0');q2.q.scale.setScalar(1+Math.sin(k*Math.PI)*.5);q2.q.position.z=.03+Math.sin(k*Math.PI)*.05});
    o.lampG.material.opacity=day?.08:.45;o.lap.g.visible=true;
  }

  function couple(t,T0,pulse){
    sky('#F2955C',9,30);hemi.color.set('#FFF6EA');hemi.groundColor.set('#D98A58');hemi.intensity=1.35;key.color.set('#FFEBCB');key.intensity=2.3;key.position.set(-3,5.6,4.6);key.target.position.set(0,.8,-.8);pA.color.set('#FFC27A');pA.position.set(1.5,1.8,-1);pA.intensity=3;pB.color.set(PINK);pB.position.set(-1.4,2.4,-1);pB.intensity=.8;pC.intensity=0;
    const n=Math.floor(cl((t-1.7)/.95+.3,0,4));formT.draw('f'+n,n);c.ph.g.position.y=.6+Math.sin(T0*1.4)*.014;c.ph.g.rotation.y=Math.sin(T0*.8)*.07;
    [c.a,c.b].forEach((p,i)=>{const s=i?1:-1;p.b.position.y=Math.abs(Math.sin(T0*Math.PI/BEAT/2+i*.6))*.018;p.h.rotation.z=Math.sin(T0*Math.PI/BEAT/2+i)*.09;p.h.rotation.y=Math.sin(T0*.9+i*2)*.28;p.h.rotation.x=.12});
    const cheer=t>4.6?1:0;c.b.r.rotation.z=.2+cheer*out(seg(t,4.6,5))*2.3+Math.sin(T0*6)*.08*cheer;c.a.l.rotation.z=-.2-cheer*out(seg(t,4.8,5.2))*2.3-Math.sin(T0*6)*.08*cheer;c.a.r.rotation.z=.12;c.a.r.rotation.x=-.7;c.b.l.rotation.x=-.7;
    c.tail.rotation.z=Math.sin(T0*2.2)*.5;c.tail.rotation.x=-.5;c.cat.scale.y=1+Math.sin(T0*2)*.02;
    c.songs.forEach((g,i)=>{const a=1.45+i*.26,k=seg(t,a,a+.75),e=out(k),col2=i%2?1:-1,row=Math.floor(i/2),tx=col2*(tall?.42:.62+row*.12),ty=2.88-row*.26+(tall?.02:0),tz=.12-row*.06;g.visible=k>0;g.position.set(mix(0,tx,e),mix(.7,ty,e)+Math.sin(k*Math.PI)*.35+Math.sin(T0*1.7+i)*.013,mix(.7,tz,e)+Math.sin(k*Math.PI)*.4);g.scale.setScalar(mix(.2,.98,back(k)));g.rotation.set(0,(1-e)*3.2+Math.sin(T0*.8+i)*.08,Math.sin(T0*1.1+i*2)*.025)});
    /* wave */
    const g=out(seg(t,3.5,5.2)),w=tall?1.62:2.5,y0=1.62,hh=.48;const p=wg.attributes.position.array,cc=wg.attributes.color.array;for(let i=0;i<=WN;i++){const u=i/WN,x=w/2-u*w,k=cl(g*1.5-u*.5)*(1+Math.sin(T0*2.4-u*7)*.05),y=y0+enAt(u)*hh*k+.02,j=i*6,z=.02+Math.sin(u*3+T0*.7)*.03;p[j]=x;p[j+1]=y;p[j+2]=z;p[j+3]=x;p[j+4]=y0-.0;p[j+5]=z;col.set(TEAL).lerp(col2.set(AMB),cl(enAt(u)*1.7)).lerp(col2.set(PINK),cl(enAt(u)*2-1));cc[j]=col.r;cc[j+1]=col.g;cc[j+2]=col.b;col.multiplyScalar(.78);cc[j+3]=col.r;cc[j+4]=col.g;cc[j+5]=col.b}
    wg.attributes.position.needsUpdate=wg.attributes.color.needsUpdate=true;c.wave.visible=g>.01;c.dots.forEach((m,i)=>{const u=i/4*.96+.02,k=back(seg(t,3.9+i*.18,4.3+i*.18));show(m,k*(1+(i===3?pulse*.2:0)));m.position.set(w/2-u*w,y0+enAt(u)*hh*cl(g*1.5-u*.5)+.02,.07)});
  }

  function hall(s,t,T0,bt,pulse,o2){
    const live=s===4&&t>=o2.drop,since=s===4?t-o2.drop:-9,e=live?1:0,boom=live?Math.exp(-since*2.2):0,B=Math.floor(bt);
    sky(live?'#1B1233':'#0D0A19',live?7:5,live?30:22);
    hemi.color.set(live?'#FFD9E4':'#8E86C8');hemi.groundColor.set(live?'#7A3A5A':'#1A1430');hemi.intensity=live?.95+pulse*.35+boom*2:.78;key.color.set(live?'#FFE8D0':'#A9B4FF');key.intensity=live?1.25+boom*3:.5;key.position.set(2.4,6,s===4&&live?-7:4);key.target.position.set(0,1,-1);
    const c3=[PINK,AMB,TEAL,PUR];pA.color.set(live?c3[B%4]:'#FFB36B');pA.position.set(-2.6,3,-2.6);pA.intensity=live?9+pulse*12:0;pB.color.set(live?c3[(B+1)%4]:'#8FA4FF');pB.position.set(live?2.6:0,live?3:2.25,live?-3.4:.35);pB.intensity=live?9+pulse*12:3;pC.color.set(live?PINK:TEAL);pC.position.set(0,3.6,live?.6:-3.4);pC.intensity=live?10:7;
    boothT.draw('b'+Math.round(cl(.3+t*.05)*40),cl(.3+(s===3?t*.05:.3)));frT.draw(brand(),brand());
    h.pl.forEach((d,i)=>{d.rotation.y=-T0*(i?3.2:3.5)});
    const d=h.dj;d.b.position.y=Math.abs(Math.sin(bt*Math.PI))*(live?.09:.02);d.h.rotation.x=Math.sin(bt*Math.PI*2)*(live?.12:.07);d.h.rotation.y=live?0:-.35+Math.sin(T0*.8)*.12;
    d.l.rotation.set(live&&(B>>3)%2?-.9:-1.05,0,-.1);if(live){d.r.rotation.set(0,0,2.85+Math.sin(bt*Math.PI)*.22)}else d.r.rotation.set(-1.05+Math.sin(T0*3)*.06,0,-.12);
    h.spk.forEach(g=>{const b=1+(live?pulse*.03:0);g.children.forEach(m=>{if(m.geometry.type==='SphereGeometry')m.scale.setScalar(b*1+(live?pulse*.35:0))})});
    if(s===4&&!live)ledT.draw(null,'n',cl((o2.drop-t)/BEAT,0.01,3));else if(live){if(!low||frameN++%2===0)ledT.draw(null,'x',T0,.55+pulse*.45)}else ledT.draw('wait','wait');
    /* floor */
    for(let i=0;i<TX*TZ;i++){const x=i%TX,z=Math.floor(i/TX),r=rnd(x*3.1+z*7.7,B%16);if(live){const dist=Math.hypot(x-(TX-1)/2,z),ring=Math.abs(dist-since*9)<1.2?1:0,on=r>.45?1:.12;col.set(c3[Math.floor(rnd(x,z+B)*4)]).multiplyScalar(cl(on*(.35+pulse*.75)+ring,.06,1.15))}else{const w=.5+.5*Math.sin(T0*1.1-z*.55+x*.2);col.set('#4A2E63').multiplyScalar(.35+w*.4)}tiles.setColorAt(i,col)}tiles.instanceColor.needsUpdate=true;
    /* beams */
    h.beam.forEach((b,i)=>{const k=i-(h.beam.length-1)/2;if(live){b.g.rotation.set(-.62+Math.sin(bt*.55+i*.9)*.42,0,k*.09+Math.sin(bt*.4+i*1.7)*.5);b.m.opacity=.17+pulse*.2+boom*.25;b.s.opacity=.9;const cc=c3[(i+(B>>2))%4];b.m.color.set(cc);b.s.color.set(cc)}else{b.g.rotation.set(-.35,0,k*.05);const kk=s===4?seg(t,o2.drop-1.4,o2.drop)*.05:0;b.m.opacity=.035+kk;b.s.opacity=.25}});
    /* crowd */
    const full=s===4&&t>.42;CR.forEach(m=>{m.visible=full});h.tab.visible=!full;num.position.y=tall?3.0:2.72;num.visible=s===4&&!live&&t>.42;if(num.visible){const n=(o2.drop-t)/BEAT;numT.draw(Math.ceil(n),Math.ceil(n));num.scale.setScalar(1+(n-Math.floor(n))*.35)}h.can.forEach((g,i)=>{g.material.opacity=.5+Math.sin(T0*7+i*2)*.12});
    if(full){ppl.forEach((p,i)=>{
      const a=live?1:0,j=Math.abs(Math.sin((bt+p.ph*.35)*Math.PI))*(live?.24*p.am:.0)+(live?0:Math.sin(T0*1.6+p.ph*6)*.008),y=j,rot=Math.PI*0+p.turn*(live?.5:1)+Math.sin(T0*.8+p.ph*6)*.1,sw=live?Math.sin((bt+p.ph)*Math.PI)*.1:0;
      const put=(m,x,yy,z,rx,ry,rz,sc)=>{const cs=Math.cos(rot),sn=Math.sin(rot);q.position.set(p.x+(x*cs+z*sn)*p.s,(yy*p.s)+y,p.z+(-x*sn+z*cs)*p.s);q.rotation.set(rx,rot+ry,rz,'YXZ');q.scale.setScalar(p.s*(sc||1));q.updateMatrix();m.setMatrixAt(i,q.matrix)};
      put(cBody,0,.62,0,0,0,sw*.5);put(cHead,sw*.6,1.3,0,0,0,sw);put(cHair,sw*.6,1.315,-.014,-.36,0,sw);put(cE1,sw*.6-.065,1.315,.17,0,0,0);put(cE2,sw*.6+.065,1.315,.17,0,0,0);
      const up=live?(p.arm>.3?1:.25):0,an=mix(.18,2.75+Math.sin((bt+p.ph)*Math.PI)*.28,up),r=.23;
      put(cAR,.23+Math.sin(an)*r,.98-Math.cos(an)*r,0,0,0,an);const al=mix(.18,2.75-Math.sin((bt+p.ph)*Math.PI)*.28,live&&p.arm>.55?1:up*.2);put(cAL,-.23-Math.sin(al)*r,.98-Math.cos(al)*r,0,0,0,-al);
    });
    CR.forEach(m=>{m.instanceMatrix.needsUpdate=true});}
    /* confetti, two cannons at the booth and then a slow fall */
    conf.visible=live;if(live){for(let i=0;i<NC;i++){const life=5.2+rnd(i,3)*2,tt=(since+(since>2?rnd(i,5)*life:0))%life,first=since<life,sd=i%2?1:-1,vx=-sd*(rnd(i,1)*2.6),vz=-(1.2+rnd(i,2)*5.2),up=5.4+rnd(i,4)*2.6,k=1-Math.exp(-tt*1.7);let x=sd*2.5+vx*k*1.3,z=-.3+vz*k,y=1.6+up*k*.62-tt*tt*.34-tt*.12;x+=Math.sin(tt*2.1+i)*.18;q.position.set(x,Math.max(-.2,y),z);q.rotation.set(tt*(3+rnd(i)*4),tt*2.2+i,tt*(2+rnd(i,8)*3));q.scale.setScalar(y<0||q.position.distanceToSquared(cam.position)<3.2?.001:1);q.updateMatrix();conf.setMatrixAt(i,q.matrix)}conf.instanceMatrix.needsUpdate=true}
    h.film.g.visible=h.fa.visible=live;if(live){camT.draw(1);const j=Math.sin(bt*Math.PI)*.012;h.film.g.position.y=2.12+j;h.fa.position.y=1.7+j}
  }
  let frameN=0;

  return{tex:{form:formT,booth:boothT,lap:lapT,story:storyT},parts:{couple:c,office:o,hall:h},frame,resize,setName(n){name=(n||'').trim().slice(0,24)},pointer(x,y){px=x;py=y},shadows(v){R.shadowMap.enabled=v;Object.values(mats).forEach(m=>{m.needsUpdate=true});key.castShadow=v},warm(){[0,1,2,3].forEach(s=>{O.visible=s<2;C.visible=s===2;H.visible=s===3;R.compile(scene,cam)})},R,
    dispose(){junk.forEach(t=>t.dispose());scene.traverse(m=>{if(m.geometry)m.geometry.dispose();if(m.material)m.material.dispose()});if(scene.environment)scene.environment.dispose();R.dispose();R.forceContextLoss&&R.forceContextLoss()}};
}

/* ================= sound: made here, never downloaded. The same notes serve the tour and the film ================= */
const hz=m=>440*Math.pow(2,(m-69)/12),CH=[[57,60,64,67],[53,57,60,64],[60,64,67,71],[55,59,62,67]],RT=[33,29,36,31],HOOK={0:76,3:74,6:72,8:69,11:72,14:74};
export function band(x,dest){
  const f=x.createBiquadFilter(),g=x.createGain(),fx=x.createGain(),dl=x.createDelay(1),fb=x.createGain(),lim=x.createDynamicsCompressor();
  f.type='lowpass';f.frequency.value=260;f.Q.value=.6;g.gain.value=.62;fx.gain.value=.5;dl.delayTime.value=BEAT*.75;fb.gain.value=.28;f.connect(g);dl.connect(fb);fb.connect(dl);dl.connect(g);fx.connect(lim);g.connect(lim);lim.connect(dest);
  const nb=x.createBuffer(1,x.sampleRate,x.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  const env=(o,t,v,a,len,to)=>{const e=x.createGain();e.gain.setValueAtTime(.0001,t);e.gain.linearRampToValueAtTime(v,t+a);e.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(e);e.connect(to||f);return e};
  const osc=(type,fr,t,v,a,len,to,slide)=>{const o=x.createOscillator();o.type=type;o.frequency.setValueAtTime(fr,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+len*.5);env(o,t,v,a,len,to);o.start(t);o.stop(t+len+.02);return o};
  const noise=(t,type,fr,q,v,a,len,to,slide)=>{const s=x.createBufferSource(),b=x.createBiquadFilter();s.buffer=nb;s.loop=true;b.type=type;b.frequency.setValueAtTime(fr,t);if(slide)b.frequency.exponentialRampToValueAtTime(slide,t+len);b.Q.value=q;s.connect(b);env(b,t,v,a,len,to);s.start(t,Math.random()*.5);s.stop(t+len+.02)};
  const K={
    kick:(t,v=.9)=>osc('sine',150,t,v,.002,.34,f,44),clap:(t,v=.42)=>noise(t,'bandpass',1500,1,v,.002,.2),hat:(t,v=.13)=>noise(t,'highpass',8200,.7,v,.001,.06),
    bass:(t,m,v=.3)=>{const l=x.createBiquadFilter();l.type='lowpass';l.frequency.setValueAtTime(900,t);l.frequency.exponentialRampToValueAtTime(130,t+.22);l.connect(f);osc('sawtooth',hz(m),t,v,.004,.27,l)},
    chord:(t,c,v,len)=>c.forEach((m,i)=>{osc('triangle',hz(m),t+i*.006,v,.012,len);osc('sine',hz(m+12),t,v*.35,.012,len*.7)}),stab:(t,c,v)=>c.forEach(m=>osc('sawtooth',hz(m),t,v,.004,.17)),
    pluck:(t,m,v=.16)=>{osc('triangle',hz(m),t,v,.003,.3);osc('sine',hz(m+12),t,v*.4,.003,.22,dl)},
    pop:(t,i=0)=>osc('sine',420+i*70,t,.32,.004,.12,fx,900+i*90),ding:(t,i=0)=>{const m=[76,79,81,84,88,91][i%6];osc('sine',hz(m),t,.3,.003,.7,fx);osc('sine',hz(m+19),t,.08,.003,.35,fx)},
    whoosh:t=>noise(t,'bandpass',300,.9,.42,.42,.86,fx,3200),thud:t=>{osc('sine',120,t,.95,.002,.3,fx,38);noise(t,'lowpass',900,.7,.6,.002,.12,fx)},buzz:t=>{osc('sawtooth',100,t,.07,.01,.5,fx);noise(t,'highpass',5000,.7,.05,.002,.1,fx)},rise:(t,len)=>noise(t,'bandpass',400,1.2,.34,len*.96,len,fx,7000),boom:t=>{osc('sine',90,t,1,.002,1.3,fx,30);noise(t,'highpass',3500,.6,.35,.002,1.5,fx)},
  };
  return{x,K,filter(v,t,k=.12){f.frequency.setTargetAtTime(v,t,k)},level(v,t){g.gain.setTargetAtTime(v,t,.1)},
    /* one sixteenth note. s is the stage, i counts from the start of the bar, live tells if the drop has landed */
    step(s,i,t,live){const b=((i%16)+16)%16,bar=((Math.floor(i/16)%4)+4)%4,c=CH[bar],r0=RT[bar]+12;
      if(s===0||s===1){if(b%4===0)K.kick(t,s?.42:.62);if(b%4===2)K.hat(t,.1);if(b===0||b===6||b===10)K.bass(t,r0,.36);if(s===1&&(b===0||b===7))K.chord(t,c,.12,.8)}
      else if(s===2){if(b%2===0)K.pluck(t,c[(b/2+bar)%4]+12,.22);if(b===0)K.chord(t,c,.09,1.7);if(b%8===4)K.clap(t,.12);if(b%4===2)K.hat(t,.07)}
      else if(s===3||(s===4&&!live)){if(b%4===0)K.kick(t,.45);if(b%2===0)K.hat(t,.1);if(b===0)K.chord(t,c,.1,1.8);if(b%8===0)K.bass(t,r0,.34)}
      else if(s===4){if(b%4===0)K.kick(t,.82);if(b%8===4)K.clap(t,.46);if(b%4===2)K.hat(t,.2);if(b%2)K.hat(t,.05);if([2,3,6,7,10,11,14].includes(b))K.bass(t,r0,.56);if([2,5,10,13].includes(b))K.stab(t,c,.1);if(b===0)K.chord(t,c,.07,1.7);if(HOOK[b])K.pluck(t,HOOK[b]+(bar===3?-2:0),.34)}
      else{if(b===0)K.chord(t,c,.14,1.9);if(b===4||b===10)K.pluck(t,c[2]+12,.18);if(b%8===4)K.hat(t,.05)}},
  };
}
const LP=[240,2600,5200,1100,17000,5200];
const CUE=(s,drop)=>s===1?[[.05,'whoosh'],[1.25,'buzz'],...[0,1,2,3,4,5].map(i=>[1.8+i*.27,'pop',i]),[4.3,'ding',3],[4.95,'pop',5],[6.1,'thud']]:s===2?[...[0,1,2,3,4,5].map(i=>[1.5+i*.26,'pop',i]),...[0,1,2,3,4].map(i=>[4+i*.18,'ding',i])]:s===4?[[.3,'rise',drop-.3],[drop,'boom']]:s===5?[0,1,2,3,4].map(i=>[1.6+i*.24,'ding',i]):[];
const dropFor=T0=>Math.ceil((T0+1.6)/BEAT)*BEAT-T0; // the drop always lands on a beat

/* ================= the film: a fixed edit of the same scenes ================= */
export const FILM=(()=>{const a=[[0,2.7,0],[1,7.5,.8],[2,6.1,.8],[3,3.7,0],[4,8.2,.8],[5,7.4,0]];let at=0;const segs=a.map(([s,len,ex])=>{const g={s,at,len,ex,drop:s===4?dropFor(at):0};at+=len+ex;return g});return{segs,len:at}})();
export function filmAt(Tm){const g=[...FILM.segs].reverse().find(q=>Tm>=q.at)||FILM.segs[0],t=Tm-g.at;return{s:g.s,t,g,o:{drop:g.drop,exit:g.ex?seg(t,g.len,g.len+g.ex):0,typing:g.s===0}}}
export async function filmAudio(rate=48000){
  const x=new OfflineAudioContext(2,Math.ceil((FILM.len+.3)*rate),rate),b=band(x,x.destination);
  const P4=FILM.segs[4],base=Math.round((P4.at+P4.drop)/(BEAT/4));
  for(let i=0;i*BEAT/4<FILM.len-.4;i++){const t=i*BEAT/4,{s,t:lt,g}=filmAt(t);b.step(s,i-base,t+.001,s===4&&lt>=g.drop-.01)}
  FILM.segs.forEach(g=>{b.filter(LP[g.s],g.at+(g.s===1?.3:0),g.s===3?1.4:.16);if(g.s===4)b.filter(17000,g.at+g.drop,.01);CUE(g.s,g.drop).forEach(([t,k,v])=>b.K[k](g.at+t,v));if(g.ex)b.K.whoosh(g.at+g.len-.05)});b.level(.0001,FILM.len-.9);
  return x.startRendering();
}

/* ================= the live tour ================= */
const CSS=`.tr{position:fixed;inset:0;z-index:90;background:#17132B;color:#fff;overflow:hidden;touch-action:pan-y pinch-zoom;outline:0;-webkit-user-select:none;user-select:none}
.tr canvas,.tr .tr-img{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover}
.tr .tr-cap::before{content:"";position:absolute;inset:-96px 0 0;z-index:-1;background:linear-gradient(to top,#17132B 0,#17132BF0 calc(100% - 150px),#17132BA6 calc(100% - 84px),transparent);pointer-events:none}
.tr .tr-st{position:absolute;inset:0 0 auto;height:130px;background:linear-gradient(#17132BB3,transparent);pointer-events:none}
.tr .tr-bars{position:absolute;inset:calc(10px + env(safe-area-inset-top)) 14px auto;display:flex;gap:5px;z-index:2}.tr .tr-bars i{flex:1;height:4px;border-radius:4px;background:#ffffff59;overflow:hidden}.tr .tr-bars i b{display:block;height:100%;width:0;background:#fff;border-radius:4px}
.tr .tr-ctl{position:absolute;top:calc(22px + env(safe-area-inset-top));inset-inline:10px;display:flex;gap:4px;z-index:2}.tr .tr-ctl button{width:48px;height:48px;border:0;border-radius:50%;background:#17132B8C;color:#fff;display:grid;place-items:center;cursor:pointer;padding:0}.tr .tr-ctl .tr-x{margin-inline-start:auto}.tr .tr-ctl svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.tr .tr-cap{position:absolute;inset:auto 0 0;padding:0 22px calc(22px + env(safe-area-inset-bottom));max-width:560px;z-index:2}.tr h2{font-family:Karantina,sans-serif;font-weight:700;font-size:clamp(38px,11vw,54px);line-height:.95;margin:0 0 8px;color:#fff}.tr .tr-cap p{font-size:17px;line-height:1.45;margin:0 0 16px;color:#EFEBFA;max-width:34ch}
.tr label{display:block;font-size:15px;margin-bottom:6px;color:#EFEBFA}.tr input{width:100%;height:52px;border-radius:14px;border:2px solid transparent;background:#fff;color:#17132B;font:600 18px "IBM Plex Sans Hebrew",sans-serif;padding:0 16px;margin:0 0 12px;-webkit-user-select:text;user-select:text}.tr input:focus{outline:0;border-color:#FF3D6E}
.tr .tr-go{display:flex;gap:10px;flex-wrap:wrap}.tr .tr-go button,.tr .tr-go a{min-height:52px;padding:0 22px;border-radius:14px;border:0;font:600 17px "IBM Plex Sans Hebrew",sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}.tr .tr-go .tr-a{background:#D6305B;color:#fff;flex:1 1 auto}.tr .tr-go .tr-g{background:#ffffff24;color:#fff}
.tr button:focus-visible,.tr a:focus-visible{outline:3px solid #FFB020;outline-offset:3px}.tr .tr-in{animation:trin .5s cubic-bezier(.16,1,.3,1) both}@keyframes trin{from{opacity:0;transform:translateY(18px)}}
.tr.fl{background:transparent;transition:opacity .28s}.tr.fl.off{opacity:0;pointer-events:none}
@media (min-width:820px){.tr .tr-cap{padding:0 56px 48px}.tr h2{font-size:64px}.tr .tr-cap::before{inset:-140px 0 0 -160px;background:radial-gradient(100% 100% at 100% 100%,#17132BF5 0,#17132BD9 46%,transparent 78%)}}
@media (max-height:560px){.tr h2{font-size:32px}.tr .tr-cap p{margin-bottom:10px;font-size:15px}}
@media (prefers-reduced-motion:reduce){.tr .tr-in{animation:none}}`;
const IC={x:'<path d="M6 6l12 12M18 6L6 18"/>',on:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/>',off:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',pause:'<path d="M9 6v12M15 6v12"/>',play:'<path d="M8 5.5v13l10.5-6.5z"/>'};
const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[k]+'</svg>';
const css=()=>{if(!document.getElementById('trcss')){const s=document.createElement('style');s.id='trcss';s.textContent=CSS;document.head.appendChild(s)}};
const fonts=()=>Promise.race([Promise.all(['700 60px Karantina','600 30px "IBM Plex Sans Hebrew"','400 30px "IBM Plex Sans Hebrew"'].map(f=>document.fonts.load(f,'אבג DJ 123'))),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});
const weak=()=>innerWidth<820||(navigator.hardwareConcurrency||4)<=4||(navigator.deviceMemory||8)<=4;
const quiet=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;

/* o: {base, name, start, end:[label, fn], end2, onName, onClose} */
export async function openTour(o={}){
  css();await fonts();
  const el=document.createElement('div');el.className='tr';el.dir='rtl';el.tabIndex=-1;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','סיור בתלת מימד');
  el.innerHTML='<canvas aria-hidden="true"></canvas><div class="tr-st"></div><div class="tr-bars" aria-hidden="true">'+STAGES.map(()=>'<i><b></b></i>').join('')+'</div><div class="tr-ctl"><button type="button" class="tr-x" data-t="x" aria-label="סגירת הסיור">'+svg('x')+'</button></div><div class="tr-cap" aria-live="polite"></div>';
  const $=q=>el.querySelector(q),ctl=$('.tr-ctl');let W=null,still=quiet(),dead=false,name=o.name||'',s=o.start||0,t=0,G=0,last=0,exit=0,going=null,paused=false,drop=0,fade=0,snd=null,sound=false,stepI=0,base=0,cues=[];
  let cv=$('canvas');if(!still)try{W=createWorld(cv,{low:weak()});W.setName(name)}catch(e){still=true}
  if(still){const im=document.createElement('img');im.className='tr-img';im.alt='';cv.replaceWith(im);cv=im}
  const mk=(k,l,c)=>{const b=document.createElement('button');b.type='button';b.dataset.t=c;b.setAttribute('aria-label',l);b.innerHTML=svg(k);ctl.prepend(b);return b};
  const bP=still?null:mk('pause','השהיה','p'),bS=still?null:mk('off','הפעלת סאונד','s');
  let dpr=Math.min(devicePixelRatio||1,weak()?1.6:1.75);const size=()=>W&&W.resize(el.clientWidth||innerWidth,el.clientHeight||innerHeight,dpr);
  document.body.appendChild(el);const ovf=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';size();addEventListener('resize',size);el.focus({preventScroll:true});
  /* captions */
  const cap=$('.tr-cap'),esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function caption(){
    const held=cap.contains(document.activeElement);const q=s===0&&o.door?{title:o.door[0],text:o.door[1]}:STAGES[s],lastS=s===STAGES.length-1;
    cap.innerHTML='<div class="tr-in"><h2>'+q.title+'</h2><p>'+q.text+'</p>'+(s===0?'<label for="tr_n">איך קוראים לכם על הבמה?</label><input id="tr_n" maxlength="24" autocomplete="off" enterkeyhint="go" placeholder="DJ ישראל" value="'+esc(name)+'">':'')+
      '<div class="tr-go">'+(s===0?'<button type="button" class="tr-a" data-t="'+(still?'n':'in')+'">להיכנס למשרד</button>'+(still?'':'<button type="button" class="tr-g" data-t="mu">בלי סאונד</button>'):lastS?'<button type="button" class="tr-a" data-t="e">'+(o.end?o.end[0]:'סיום')+'</button><button type="button" class="tr-g" data-t="again">עוד סיבוב</button>':'<button type="button" class="tr-a" data-t="n">הבא</button>')+'</div></div>';
    [...el.querySelectorAll('.tr-bars b')].forEach((b,i)=>{b.style.width=i<s?'100%':'0'});if(still)cv.src=(o.base||'./')+'tour/'+s+'.jpg';
    if(held){const f=$('.tr-a');f&&f.focus({preventScroll:true})}
    const inp=$('#tr_n');if(inp){inp.oninput=()=>{name=inp.value;W&&W.setName(name);o.onName&&o.onName(name.trim())};inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();inp.blur();next()}}}
  }
  function enter(n){s=n;t=0;exit=0;going=null;if(s===4)drop=dropFor(G);cues=CUE(s,drop).slice();if(snd){const a=snd.x.currentTime;snd.filter(LP[s],a+(s===1?.3:0),s===3?1.4:.16);if(s===4)base=Math.round((G+drop)/(BEAT/4))}caption()}
  function next(){if(going!=null)return;if(s>=STAGES.length-1)return;const n=s+1;if(paused)pause(false);if(still||n===1||n===4){enter(n);return}going=n;if(snd)snd.K.whoosh(snd.x.currentTime)}
  function pause(v){paused=v;if(bP){bP.innerHTML=svg(v?'play':'pause');bP.setAttribute('aria-label',v?'המשך':'השהיה')}if(snd)v?snd.x.suspend():snd.x.resume();last=0}
  let a0=0;const sync=()=>{if(snd){a0=snd.x.currentTime-G;stepI=Math.ceil((G+.03)/(BEAT/4))}};
  function setSound(v){sound=v;if(v&&!snd){try{const x=new (window.AudioContext||window.webkitAudioContext)();snd=band(x,x.destination)}catch(_){sound=false}}if(snd){const a=snd.x.currentTime;snd.level(v?.62:.0001,a);if(v&&!paused)snd.x.resume();snd.filter(LP[s],a);sync();if(s===4)base=Math.round(((G-t)+drop)/(BEAT/4))}if(bS){bS.innerHTML=svg(sound?'on':'off');bS.setAttribute('aria-label',sound?'השתקת הסאונד':'הפעלת סאונד')}}
  function music(){if(!snd||!sound||paused)return;if(snd.x.state!=='running'){cues=cues.filter(q=>q[0]>t);return}const q4=BEAT/4;if(Math.abs(snd.x.currentTime-G-a0)>.08)sync();while(stepI*q4<G+.16){const at=stepI*q4+a0;if(at>snd.x.currentTime)snd.step(s,stepI-base,at,s===4&&stepI*q4>=G-t+drop-.01);stepI++}while(cues.length&&cues[0][0]<=t+.02){const [ct,k,v]=cues.shift();if(ct>t-.2){snd.K[k](snd.x.currentTime+.005,v);if(k==='boom')snd.filter(17000,snd.x.currentTime,.01)}}}
  /* frames, with a step down when the phone struggles */
  const dts=[];let tier=0;
  function loop(now){
    if(dead)return;requestAnimationFrame(loop);if(document.hidden){last=0;return}if(!last){last=now;sync()}let d=(now-last)/1000;last=now;
    if(d>0&&d<.5&&!paused){dts.push(d);if(dts.length>50){const m=dts.slice(8).sort()[21];dts.length=0;if(m>.042&&tier<3){tier++;if(tier===1)dpr=Math.min(dpr,1.15);else if(tier===2)W.shadows(false);else dpr=.8;size()}}}
    d=Math.min(d,.1);if(!paused){G+=d;if(going!=null){exit+=d/.85;if(exit>=1)enter(going)}else t+=d}if(fade>0)fade=Math.max(0,fade-d*2.6);
    const len=STAGES[s].len,typing=s===0&&document.activeElement&&document.activeElement.id==='tr_n';if(len&&going==null){const b=el.querySelectorAll('.tr-bars b')[s];if(b)b.style.width=cl(t/len)*100+'%';if(t>=len)next()}
    music();W.frame(s,t,G,{drop,exit:cl(exit),fade,typing});
  }
  const close=()=>{if(dead)return;dead=true;removeEventListener('resize',size);document.removeEventListener('keydown',keyd,true);document.documentElement.style.overflow=ovf;if(snd)snd.x.close().catch(()=>{});el.remove();if(W)W.dispose();o.onClose&&o.onClose()};
  const act=k=>{if(k==='x')close();else if(k==='in'){setSound(true);next()}else if(k==='mu'){if(sound)setSound(false);next()}else if(k==='n')next();else if(k==='p')pause(!paused);else if(k==='s')setSound(!sound);else if(k==='again'){fade=1;enter(0)}else if(k==='e'){const f=o.end&&o.end[1];close();f&&f(name.trim())}};
  el.addEventListener('click',e=>{if(snd&&sound&&!paused&&snd.x.state!=='running')snd.x.resume().catch(()=>{});const b=e.target.closest('[data-t]');if(b)act(b.dataset.t)});
  el.addEventListener('pointermove',e=>{if(W&&e.pointerType==='mouse')W.pointer(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)});
  let sx=null;el.addEventListener('pointerdown',e=>{sx=e.target.closest('button,input,a')?null:e.clientX});el.addEventListener('pointerup',e=>{if(sx==null)return;const dx=e.clientX-sx;sx=null;if(dx>50&&s>0)next();else if(dx<-50&&s>0&&going==null){fade=1;enter(s-1)}});
  const keyd=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}if(e.target.tagName==='INPUT')return;if(e.key==='ArrowLeft'){e.preventDefault();next()}else if(e.key==='ArrowRight'&&s>0&&going==null){e.preventDefault();fade=1;enter(s-1)}
    else if(e.key==='Tab'){const f=[...el.querySelectorAll('button,input,a')],i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}}};
  document.addEventListener('keydown',keyd,true);enter(s);if(W)requestAnimationFrame(loop);
  return{close,el,_:()=>({s,t,G,going,paused,sound,still,tier,name}),jump:(n,at=0)=>{enter(n);t=at}};
}

/* a short flight from the desk into the laptop, on top of the real booth screen that is already there */
export function boothFlight(name){
  css();if(quiet())return null;const el=document.createElement('div');el.className='tr fl';el.setAttribute('aria-hidden','true');const c=document.createElement('canvas');el.appendChild(c);let W;try{W=createWorld(c,{low:true,aa:devicePixelRatio<2})}catch(_){return null}
  W.setName(name);W.resize(innerWidth,innerHeight,Math.min(devicePixelRatio||1,1.5));W.frame(1,1.7,4,{into:'#120E22'});document.body.appendChild(el);let t0=0,gone=false;const end=()=>{if(gone)return;gone=true;el.classList.add('off');setTimeout(()=>{el.remove();W.dispose()},300)};
  el.addEventListener('pointerdown',end);const go=n=>{if(gone)return;if(!t0)t0=n;const k=(n-t0)/1000;W.frame(1,1.7,k+4,{exit:seg(k,.35,1.5),into:'#120E22'});if(k>=1.5)end();else requestAnimationFrame(go)};requestAnimationFrame(go);setTimeout(end,4000);return end;
}

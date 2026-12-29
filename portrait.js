// Orthographic voxel portrait. Draw only during interactions and short gestures.
(() => {
  const button = document.querySelector("#portrait");
  const canvas = button.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const grid = new Map();
  let part="body";
  const key = (x,y,z) => x*10000 + y*100 + z;
  function block(x,y,z,w,h,d,paint) {
    for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++)for(let k=z;k<z+d;k++){
      grid.set(key(i,j,k),{x:i,y:j,z:k,paint,part});
    }
  }
  const hair="#25242d", fringe="#343340", skin="#c98451", peach="#e9a66d";
  const blue="#2364ec", indigo="#1645b3", ice="#f4f8ff", black="#151932";
  // Trainers, cuffs and trousers
  for(const x of [-5,1]){
    block(x,0,-2,4,2,7,ice);
    block(x,1,-2,4,1,4,blue);
    block(x,2,-2,4,7,4,"#2b3347");
    block(x,2,-2,4,1,4,"#46506b");
  }
  block(-5,8,-2,10,2,4,black);
  // Hoodie, pocket, drawstrings and arms
  block(-5,9,-3,10,10,6,blue);
  block(-5,9,-3,10,1,6,indigo);
  block(-3,11,3,6,2,1,"#1a52d2");
  block(-2,13,3,4,1,1,"#1a52d2");
  for(const x of [-2,1])block(x,15,3,1,3,1,ice);
  block(-6,17,-5,12,3,6,indigo);
  block(-6,18,-5,12,1,7,blue);
  block(-8,11,-2,3,7,5,blue);
  block(-8,10,-2,3,1,5,indigo);
  block(-8,8,-1,3,2,3,peach);
  block(5,13,-2,3,5,5,blue);
  part="arm";
  block(5,12,0,3,3,5,blue);
  block(5,12,4,3,3,1,indigo);
  block(5,12,5,3,3,2,peach);
  // Coffee, in a ceramic mug
  block(4,13,7,4,4,4,ice);
  block(5,16,8,2,1,2,"#623c30");
  block(8,14,8,2,2,1,ice);
  // Face, hair and black frames
  part="head";
  block(-6,19,-5,12,11,10,peach);
  block(-6,19,-5,12,1,10,skin);
  block(-6,21,-5,12,10,4,hair);
  block(-7,27,-5,14,5,11,hair);
  block(-6,31,-4,11,2,9,fringe);
  block(-4,33,-2,6,1,6,hair);
  block(-7,29,2,4,3,5,fringe);
  block(-5,28,4,6,3,3,hair);
  block(0,29,5,4,3,2,fringe);
  block(3,28,4,4,2,2,hair);
  block(-7,26,3,3,3,3,hair);
  block(4,26,3,3,3,3,hair);
  block(-1,21,5,2,1,1,"#995338");
  for(const x of [-6,1]){
    block(x,23,5,5,4,1,black);
    block(x+1,24,5,3,2,1,"#f8d1a1");
    block(x+2,24,5,1,2,1,black);
  }
  block(-1,25,5,2,1,1,black);
  for (const x of [-7,6]){
    block(x,25,-1,1,1,6,black);
    block(x,23,-3,1,7,4,hair);
    block(x,24,-2,1,9,2,"#58617b");
  }
  block(-6,33,-2,12,1,2,"#414965");
  for(const x of [-8,6]){
    block(x,22,-3,2,5,5,black);
    block(x<0?-9:8,23,-2,1,3,3,"#497dff");
  }

  // Keep faces at moving joints even when they touch in the resting pose.
  const surfaces=[];
  for(const cell of grid.values()){
    const {x,y,z}=cell;
    const exposed=(i,j,k)=>grid.get(key(i,j,k))?.part!==cell.part;
    cell.sides=[-1,1].filter(s=>exposed(x+s,y,z));
    cell.top=exposed(x,y+1,z);
    cell.front=exposed(x,y,z+1);
    cell.eye=z===5 && (x===-4||x===3) && (y===24||y===25);
    if(cell.top||cell.front||cell.sides.length)surfaces.push(cell);
  }
  const shades=new Map();
  function shade(hex,factor){
    const id=hex+factor;
    if(!shades.has(id)){
      const rgb=hex.slice(1).match(/../g).map(x=>Math.min(255,Math.round(parseInt(x,16)*factor)));
      shades.set(id,`rgb(${rgb})`);
    }
    return shades.get(id);
  }
  const tilt=.29, up=Math.sqrt(1-tilt*tilt), pitchAtRest=Math.asin(tilt);
  function pose(angle,pitch=0,pivot=0){
    const t=Math.sin(pitchAtRest+pitch);
    return {co:Math.cos(angle),si:Math.sin(angle),t,u:Math.sqrt(1-t*t),pivot};
  }
  function draw(angle,gaze=0,nod=0,lift=0,blink=false){
    ctx.clearRect(0,0,900,800);
    const body=pose(angle),head=pose(angle+gaze,nod,25);
    // Bend the sleeve from the elbow, keeping the hand and cup level.
    const height=(part,y,z)=>part==="arm"?y+lift*Math.min(1,z/5):y;
    function face(points,c){
      ctx.beginPath();
      for(const p of points)ctx.lineTo(...p);
      ctx.closePath();
      ctx.strokeStyle=ctx.fillStyle=c;ctx.lineWidth=1.12;ctx.stroke();ctx.fill();
    }
    ctx.save();
    ctx.translate(450,728);ctx.scale(1,.22);
    const shadow=ctx.createRadialGradient(0,0,0,0,0,235);
    shadow.addColorStop(0,"#17234a50");shadow.addColorStop(1,"#17234a00");
    ctx.fillStyle=shadow;ctx.fillRect(-240,-240,480,480);ctx.restore();
    for(const cell of surfaces){
      const {co,si,t,u,pivot}=cell.part==="head"?head:body;
      const y=height(cell.part,cell.y,cell.z)-pivot;
      cell.depth=(co*cell.z-si*cell.x)*u+y*t+pivot*tilt;
    }
    surfaces.sort((a,b)=>a.depth-b.depth);
    for(const cell of surfaces){
      const {x,y,z,front,top,sides,part}=cell;
      const {co,si,t,u,pivot}=part==="head"?head:body;
      const paint=cell.eye && blink?"#f8d1a1":cell.paint;
      const p=(a,b,c)=>{
        const X=x+a,Z=z+c,Y=height(part,y+b,Z)-pivot;
        return [450+20*(co*X+si*Z),724+20*(t*(co*Z-si*X)-u*Y-pivot*up)];
      };
      if(front)face([p(0,0,1),p(1,0,1),p(1,1,1),p(0,1,1)],paint);
      if(top)face([p(0,1,0),p(0,1,1),p(1,1,1),p(1,1,0)],shade(paint,1.22));
      for(const s of sides)if(s*si<0){
        const a=s===1?1:0;
        face([p(a,0,0),p(a,0,1),p(a,1,1),p(a,1,0)],shade(paint,.68));
      }
    }
  }
  const durations={glance:1550,toast:1080,nod:740,blink:140};
  const idleGestures=["glance","blink","nod","blink"];
  let side=-1, angle=side*.46, gaze=0, aim=0;
  let frame=0, timer=0, last=0, start=0, gesture="", idle=0;
  let visible=false, hovering=false;
  const awake=()=>visible&&!document.hidden&&!reduce.matches;
  function wake(){
    clearTimeout(timer);
    if(awake()&&!frame)frame=requestAnimationFrame(animate);
  }
  function play(name){
    gesture=name;
    start=performance.now();
    wake();
  }
  function rest(){
    if(!awake()||hovering)return;
    const next=idleGestures[idle++%idleGestures.length];
    timer=setTimeout(()=>play(next),idle===1?1600:3600);
  }
  function animate(now){
    frame=0;
    if(!awake())return;
    const dt=Math.min(40,now-last);
    if(dt<28){wake();return}
    last=now;
    const elapsed=Math.max(0,now-start);
    const progress=gesture?Math.min(1,elapsed/durations[gesture]):1;
    if(progress===1)gesture="";
    const pulse=Math.sin(Math.PI*progress)**2;
    const target=side*.46;
    const look=gesture==="glance"?-side*.75*pulse:aim;
    const smooth=(from,to)=>Math.abs(to-from)<.003?to:to+(from-to)*Math.exp(-dt/72);
    angle=smooth(angle,target);
    gaze=smooth(gaze,look);
    const nod=gesture==="nod" ? .14*pulse : gesture==="toast" ? .09*pulse : 0;
    const blink=gesture==="blink"||(gesture==="nod"&&elapsed>220&&elapsed<350);
    draw(angle,gaze,nod,gesture==="toast"?2.8*pulse:0,blink);
    if(gesture||angle!==target||gaze!==aim)wake();
    else rest();
  }
  function reset(){
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame=0;
    gesture="";
    hovering=false;
    aim=gaze=0;
    angle=side*.46;
    draw(angle);
    rest();
  }
  button.onpointermove=e=>{
    if(e.pointerType!=="mouse"||!awake())return;
    hovering=true;
    const box=button.getBoundingClientRect();
    aim=((e.clientX-box.left)/box.width-.5)*.94-side*.25;
    if(gesture!=="toast")gesture="";
    wake();
  };
  button.onpointerleave=()=>{
    if(!hovering)return;
    hovering=false;
    aim=0;
    wake();
  };
  button.onclick=()=>{
    side*=-1;
    aim=0;
    if(awake())play("toast");
    else reset();
  };
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    reset();
  }).observe(button);
  document.addEventListener("visibilitychange",reset);
  reduce.addEventListener("change",reset);
  draw(angle);
})();

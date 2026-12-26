// A small orthographic voxel model. Only the visible faces are projected,
// and only when the viewer turns the figure. No WebGL or runtime downloads.
(() => {
  const button = document.querySelector("#portrait");
  const canvas = button.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const grid = new Map();
  const key = (x,y,z) => x*10000 + y*100 + z;
  function block(x,y,z,w,h,d,paint) {
    for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++)for(let k=z;k<z+d;k++){
      grid.set(key(i,j,k),{x:i,y:j,z:k,paint});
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
  block(5,12,0,3,3,5,blue);
  block(5,12,4,3,3,1,indigo);
  block(5,12,5,3,3,2,peach);
  // Coffee, in a ceramic mug
  block(4,13,7,4,4,4,ice);
  block(5,16,8,2,1,2,"#623c30");
  block(8,14,8,2,2,1,ice);
  // Face, hair and black frames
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

  // Two axis-aligned faces always meet on whole-cell boundaries. Sort by
  // cell depth, with a subpixel overdraw to avoid hairline seams.
  const surfaces=[];
  for(const cell of grid.values()){
    const {x,y,z}=cell;
    cell.sides=[-1,1].filter(s=>!grid.has(key(x+s,y,z)));
    cell.top=!grid.has(key(x,y+1,z));
    cell.front=!grid.has(key(x,y,z+1));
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
  function draw(angle){
    ctx.clearRect(0,0,900,800);
    const co=Math.cos(angle),si=Math.sin(angle);
    const scale=20,tilt=.29,up=Math.sqrt(1-tilt*tilt);
    function project(x,y,z){
      return [450+scale*(co*x+si*z),724+scale*(tilt*(co*z-si*x)-up*y)];
    }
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
    for(const cell of surfaces)cell.depth=(co*cell.z-si*cell.x)*up+cell.y*tilt;
    surfaces.sort((a,b)=>a.depth-b.depth);
    for(const {x,y,z,front,top,sides,paint} of surfaces){
      const p=(a,b,c)=>project(x+a,y+b,z+c);
      if(front)face([p(0,0,1),p(1,0,1),p(1,1,1),p(0,1,1)],paint);
      if(top)face([p(0,1,0),p(0,1,1),p(1,1,1),p(1,1,0)],shade(paint,1.22));
      for(const s of sides)if(s*si<0){
        const a=s===1?1:0;
        face([p(a,0,0),p(a,0,1),p(a,1,1),p(a,1,0)],shade(paint,.68));
      }
    }
  }
  let angle=-.46, target=angle, side=-1, frame;
  function turn(){
    frame=0;
    angle+= (target-angle)*.22;
    if(Math.abs(target-angle)<.003)angle=target;
    draw(angle);
    if(angle!==target)frame=requestAnimationFrame(turn);
  }
  function look(at){
    target=at;
    if(reduce.matches){cancelAnimationFrame(frame);frame=0;draw(angle=at)}
    else if(!frame)frame=requestAnimationFrame(turn);
  }
  button.onpointermove=e=>{
    if(e.pointerType!=="mouse"||reduce.matches)return;
    const box=button.getBoundingClientRect();
    look(side*.39+(e.clientX-box.left-box.width/2)*.66/box.width);
  };
  button.onpointerleave=()=>look(side*.46);
  button.onclick=()=>{side*=-1;look(side*.46)};
  draw(angle);
})();

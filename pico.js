// The page sets a destination, not a position. Pico has to get there on foot.
(() => {
  const rail=document.querySelector("main");
  const bot=document.getElementById("pico");
  const reply=document.getElementById("reply");
  const canvas=bot.querySelector("canvas");
  const ctx=canvas.getContext("2d");
  const dialog=document.querySelector("dialog");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
  const ink="#172335",gold="#ffaf19",light="#ffda60",eye="#54ecff";
  const tau=Math.PI*2;
  const tricks=["jump","paw","bow","shake"];
  let frame=0,last=0,restTimer,replyTimer;
  let width,unit,depth,x=0,y=0,aim=0,pace=0,speed=0,phase=0,face=1;
  let action="",since=0,trick=0,attention=0,curious=false,blink=false;
  let idle=0,wandering=false,catching=false,effort=0,wheelTime=-Infinity;
  let calledY=null;
  let previous=rail.scrollLeft,scrollTime=-Infinity;
  ctx.scale(2,2);

  function block(x,y,w,h,c){
    ctx.fillStyle=c;
    ctx.fillRect(x,y,w,h);
  }
  function link(x1,y1,x2,y2,width,color){
    ctx.save();ctx.translate(x1,y1);
    ctx.rotate(Math.atan2(y2-y1,x2-x1));
    block(0,-width/2,Math.hypot(x2-x1,y2-y1),width,color);
    ctx.restore();
  }
  function leg(front,near,pose){
    const {bob,pitch,sit,bow,tuck,paw,gallop}=pose;
    const side=front?1:-1;
    const hip=side*28+(near?0:-12);
    // Diagonal trot blends into a front/rear bound. Grounded feet travel
    // backwards relative to the body until the next swing.
    const trot=front===near?0:Math.PI;
    const bound=(front?0:Math.PI)+(near?0:.64);
    const cycle=phase+trot+(bound-trot)*gallop;
    const lift=Math.max(0,Math.sin(cycle))*pace;
    const offer=front&&near?paw:0;
    const foot=hip+side*(5+10*bow+7*sit)-Math.cos(cycle)*pace*24+offer*26-side*tuck*10;
    const floor=47-19*lift-33*offer-14*tuck;
    const knee=hip-side*(11+7*lift+9*tuck+12*sit)+offer*25;
    const hipY=bob+6+pitch*hip;
    const kneeY=(hipY+floor)*.5+3-7*tuck;
    const metal=near?"#415269":"#273246";
    link(hip,hipY,knee,kneeY,10,metal);
    link(knee,kneeY,foot,floor,7,ink);
    block(hip-7,hipY-6,14,14,near?gold:"#aa6a16");
    block(hip-3,hipY-2,6,6,ink);
    block(knee-5,kneeY-5,10,10,metal);
    block(foot-6,floor-4,15,8,ink);
    block(foot-6,floor+3,15,2,near?gold:"#b48a46");
  }
  function draw(now){
    const t=clamp((now-since)/(action==="sniff"?1400:950));
    const pulse=Math.sin(t*Math.PI);
    const paw=action==="paw"?pulse:0;
    const bow=action==="bow"?pulse:0;
    const shake=action==="shake"?pulse*Math.sin(t*tau*4):0;
    const sniff=action==="sniff"?pulse*(.86+.14*Math.sin(t*tau*4)):0;
    const sit=action==="sit"?clamp(t*2):0;
    const jump=action==="jump";
    const air=clamp((t-.18)/.58);
    const tuck=jump?4*air*(1-air):0;
    const crouch=jump?Math.sin(Math.PI*clamp(t/.18))+.7*Math.sin(Math.PI*clamp((t-.76)/.24)):0;
    const gallop=clamp((pace-.45)*2.2);
    const bound=gallop*Math.max(0,Math.sin(phase*2));
    const pitch=.31*bow-.28*sit+.22*sniff-.14*paw+.22*tuck*(2*air-1)+.07*gallop*Math.sin(phase);
    const bob=3*pace*Math.cos(phase*2)+10*bow+12*sit+6*sniff+14*crouch-4*bound;
    const pose={bob,pitch,bow,sit,paw,tuck,gallop};
    const wag=Math.sin(now*.029)*(attention+pulse+.4*pace);
    const tail=-25+pace*12+wag*12+sit*18;
    // Lift the drawing separately so the shadow stays put through a jump.
    canvas.style.transform=`translateY(${-unit*(75*tuck+5*bound)}px)`;
    ctx.clearRect(0,0,200,132);
    ctx.save();
    ctx.translate(100,78);ctx.scale(face,1);
    leg(false,false,pose);
    leg(true,false,pose);
    ctx.save();ctx.translate(0,bob);
    ctx.rotate(pitch);
    link(-36,-8,-55,tail,5,ink);
    block(-59,tail-4,9,9,gold);
    block(-45,-19,84,28,ink);
    block(-43,-23,78,6,light);
    block(-44,-17,79,15,gold);
    for(let i=0;i<3;i++)block(-21+i*6,-14,3,8,ink);
    block(-31,-27,24,4,ink);
    block(22,-24,13,14,ink);
    ctx.translate(46+shake*4,-24-6*attention-4*paw+10*bow+26*sniff+6*sit);
    ctx.rotate(-.24*attention-.19*paw+.22*bow+.57*sniff+.32*shake+.15*sit);
    block(-21,-16,42,34,ink);
    block(-22,-18,41,6,light);
    block(-23,-13,10,28,gold);
    block(-28,-8,10,15,"#46546e");
    block(-26,-5,5,8,curious?eye:light);
    for(const i of [-5,10]){
      if(blink||sniff>.7)block(i-1,1,5,2,eye);
      else if((t<1&&action)||attention>.5){
        block(i-3,-3,9,4,eye);block(i-3,1,3,4,eye);block(i+3,1,3,4,eye);
      }else block(i-1,-5,5,12,eye);
    }
    ctx.restore();
    leg(false,true,pose);
    leg(true,true,pose);
    ctx.restore();
    return !!action&&t<1;
  }
  function destination(){
    const progress=clamp(rail.scrollLeft/Math.max(1,rail.scrollWidth-rail.clientWidth));
    return width*(.11+.78*progress);
  }
  function pause(){
    cancelAnimationFrame(frame);
    clearTimeout(restTimer);
    frame=restTimer=last=0;
  }
  function wake(){
    if(!frame&&!document.hidden&&!dialog.open)frame=requestAnimationFrame(tick);
  }
  function act(name){
    clearTimeout(restTimer);
    restTimer=0;
    action=name;
    since=performance.now();
    wake();
  }
  function rest(){
    restTimer=0;
    if(reduced.matches||curious||document.hidden||dialog.open)return;
    // A short, interruptible investigation, then sit and stop rendering.
    if(idle===0){
      idle++;
      wandering=true;
      calledY=null;
      const stride=Math.min(unit*148,width*.22);
      aim=clamp(x+(x>width*.74?-1:1)*stride,0,width);
      act("");
    }else if(idle===1){
      idle++;
      act("sniff");
    }else if(idle===2){
      idle++;
      act("sit");
    }
  }
  function tick(now){
    frame=0;
    const dt=last?clamp((now-last)/1000,.001,.045):1/60;
    last=now;
    const gap=aim-x;
    const distance=Math.abs(gap);
    if(reduced.matches){
      x=aim;y=speed=pace=0;
      attention=Number(curious);
    }else{
      // A walk, trot and gallop have different stride lengths and speeds.
      // Accelerate toward the destination and brake before reaching it.
      const urgency=wandering?0:Math.max(clamp(distance/(unit*760)),effort);
      const limit=unit*(160+urgency*690);
      const desired=Math.sign(gap)*Math.min(limit,Math.sqrt(distance*3600*unit));
      const acceleration=unit*(Math.sign(speed)!==Math.sign(desired)?3800:1960);
      speed+=clamp(desired-speed,-acceleration*dt,acceleration*dt);
      const dx=speed*dt;
      if(distance<.6||(dx*gap>0&&Math.abs(dx)>=distance)){
        x=aim;speed=0;
      }else x=clamp(x+dx,0,width);
      if(Math.abs(speed)>1)face=Math.sign(speed);
      const gait=speed===0?0:clamp(.2+Math.abs(speed)/(unit*900));
      pace+=(gait-pace)*(1-Math.exp(-dt*16));
      phase=(phase+dt*(6+pace*21))%tau;
      if(now-scrollTime>150)effort*=Math.exp(-dt*3.6);
      // Slight depth variation so each excursion can trace a different arc.
      const lane=calledY??depth*(.5+.5*Math.sin(5*Math.PI*x/Math.max(1,width)));
      y+=(lane-y)*(1-Math.exp(-dt*6));
      attention+=(Number(curious)-attention)*(1-Math.exp(-dt*14));
      // A quick jump between distant pages deserves a little finish-line leap,
      // even if the scroll event stream ended long before Pico arrived.
      if(catching&&distance<unit*236&&now-scrollTime>120){
        catching=false;
        act("jump");
      }
    }
    bot.style.transform=`translate3d(${x}px,${-y}px,0)`;
    bot.classList.toggle("left",x>width*.5);
    const playing=draw(now);
    const moving=Math.abs(aim-x)>.6||pace>.015;
    if(!playing&&action!=="sit")action="";
    bot.dataset.state=action||(moving?(pace>.58?"run":"walk"):"rest");
    if(!reduced.matches&&(playing||moving||Math.abs(attention-Number(curious))>.01)){
      wake();
    }else{
      last=0;
      if(!reduced.matches&&!restTimer&&!curious&&idle<3&&!document.hidden&&!dialog.open){
        restTimer=setTimeout(rest,[3800,180,1900][idle]);
      }
    }
  }
  function say(message){
    clearTimeout(replyTimer);
    reply.textContent=message;
    replyTimer=setTimeout(()=>{reply.textContent=""},1550);
  }
  function greet(){
    idle=0;catching=false;
    say(["Boop!","Hi there!","Play?","Brrr!"][trick]);
    act(reduced.matches?"":tricks[trick]);
    trick=(trick+1)%tricks.length;
  }
  bot.onpointerenter=e=>{
    if(e.pointerType!=="mouse")return;
    curious=true;
    if(wandering){aim=x;speed=0}
    if(action==="sniff"||action==="sit")act("");
    else wake();
  };
  bot.onpointerleave=()=>{curious=false;idle=0;wake()};
  bot.onclick=greet;
  document.getElementById("greet").onclick=greet;
  // Calling Pico on the empty floor never steals a project or navigation click.
  bot.parentElement.onclick=e=>{
    if(e.target!==bot.parentElement)return;
    const bounds=bot.parentElement.getBoundingClientRect();
    aim=clamp(e.clientX-bounds.left-bot.offsetWidth/2,0,width);
    calledY=clamp(bounds.bottom-e.clientY-bot.offsetHeight*.35,0,depth);
    wandering=false;idle=0;effort=0;
    catching=!reduced.matches&&Math.abs(aim-x)>unit*240;
    reply.textContent="";
    act("");
  };
  rail.addEventListener("scroll",()=>{
    const now=performance.now(),delta=rail.scrollLeft-previous;
    previous=rail.scrollLeft;
    if(!delta)return;
    if(reply.textContent==="Tap me")reply.textContent="";
    const rate=Math.abs(delta)*1000/(rail.clientWidth*clamp(now-scrollTime,8,60));
    if(now-wheelTime>550)effort=Math.max(effort,clamp(rate/7));
    scrollTime=now;
    idle=0;wandering=false;calledY=null;
    aim=destination();
    if(!reduced.matches&&Math.abs(aim-x)>unit*390)catching=true;
    if(action!=="jump")act("");
    else wake();
  },{passive:true});
  addEventListener("wheel",e=>{
    if(e.ctrlKey||dialog.open)return;
    const amount=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    if(!amount)return;
    const now=performance.now();
    const perSecond=Math.abs(amount)*1000*(e.deltaMode?25:1)/clamp(now-wheelTime,8,40);
    effort=clamp(perSecond/4300,.08,1);
    wheelTime=now;
  },{passive:true});
  function place(){
    pause();
    unit=bot.offsetWidth/200;
    width=Math.max(0,bot.parentElement.clientWidth-bot.offsetWidth);
    depth=Math.min(unit*36,bot.parentElement.clientHeight*.22);
    x=aim=destination();
    previous=rail.scrollLeft;
    catching=wandering=false;calledY=null;
    speed=pace=effort=idle=0;
    action="";
    if(!dialog.open&&!document.hidden)tick(performance.now());
  }
  reduced.addEventListener("change",place);
  addEventListener("resize",place);
  document.addEventListener("visibilitychange",()=>document.hidden?pause():place());
  new MutationObserver(()=>dialog.open?pause():wake()).observe(dialog,{attributes:true,attributeFilter:["open"]});
  function blinkOnce(){
    if(!document.hidden&&!dialog.open&&!reduced.matches){
      blink=true;wake();setTimeout(()=>{blink=false;wake()},110);
    }
    setTimeout(blinkOnce,3300+Math.random()*2400);
  }
  place();setTimeout(blinkOnce,2300);
})();

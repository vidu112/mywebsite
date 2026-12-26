(() => {
  const $ = selector => document.querySelector(selector);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const rail = $("main");
  const controls = id => {
    const section = $(`#${id}`);
    return [section.querySelector(".run"), text => section.querySelector(".status").textContent = text];
  };

  // The three journeys with time-based effects can end instantly. Nothing
  // runs in the background once the visitor has moved to another stop.
  let finish;
  function animate(ms, draw, complete) {
    finish?.();
    let handle;
    const start = performance.now();
    finish = () => {
      cancelAnimationFrame(handle);
      finish = null;
      draw(1);
      complete();
    };
    function tick(now) {
      const progress = Math.max(0,(now-start)/ms);
      if (progress >= 1) return finish();
      draw(progress);
      handle = requestAnimationFrame(tick);
    }
    if (reduced.matches) finish();
    else handle=requestAnimationFrame(tick);
  }
  rail.addEventListener("stopchange",()=>finish?.());
  reduced.onchange=()=>finish?.();
  document.addEventListener("visibilitychange",()=>{ if(document.hidden) finish?.() });

  function fleet() {
    const [button,say]=controls("deeba");
    const map=$(".map"),truck=$("#idle"),path=$(".route");
    const distance=path.getTotalLength();
    function move(progress) {
      const {x,y}=path.getPointAtLength(progress*distance);
      truck.setAttribute("transform",`translate(${x} ${y})`);
    }
    move(0);
    button.onclick=()=>{
      if (map.classList.contains("assigned")) {
        map.classList.remove("assigned","connected");
        move(0);
        say("Sample fleet · 3 vehicles offline");
        button.textContent="Connect the fleet";
      } else if (!map.classList.contains("connected")) {
        map.classList.add("connected");
        say("2 on deliveries · 1 idle truck available for pickup");
        button.textContent="Dispatch idle truck";
      } else {
        map.classList.add("assigned");
        say("Following the route to the pickup…");
        button.disabled=true;
        animate(2300,move,()=>{
          button.disabled=false;
          button.textContent="Reset fleet";
          say("Pickup reached · All 3 trucks in use");
        });
      }
    };
  }

  function banking() {
    const [button,say]=controls("reconcile");
    const payments=[["P42",8900],["P43",3500],["P44",12500],["P45",9700],["P46",6800]];
    const ledger=new Map([["P45",9700],["P42",8900],["P46",6800],["P44",12550]]);
    const dollars=n=>n===undefined?"—":`$${(n/100).toFixed(2)}`;
    let settled=false;
    function render() {
      const rows=$("#payments");
      rows.replaceChildren();
      let matches=0;
      for (const [id,amount] of payments) {
        const actual=ledger.get(id);
        const match=actual===amount;
        if (match) matches++;
        const flag=settled && !match;
        const line=document.createElement(flag?"button":"div");
        const result=match?"Matched":actual===undefined?"Missing":"Mismatch";
        line.innerHTML=`<span>${dollars(amount)}<small>${id}</small></span>
          <span>${settled?dollars(actual):"—"}</span>
          <span class="${settled&&match?"passed":""}">${settled?result:"Pending"}</span>`;
        if(flag) line.onclick=()=>say(actual===undefined
          ? `${id} · No ledger entry. Check the source file.`
          : `${id} · Amounts differ by ${dollars(Math.abs(actual-amount))}. Review both entries.`);
        rows.append(line);
      }
      say(settled?`${matches} matched · Select either flagged payment to investigate`:"Sample payments · 5 to check");
      button.textContent=settled?"Reset records":"Match records";
    }
    button.onclick=()=>{settled=!settled;render()};
    render();
  }

  function appeals() {
    const [button,say]=controls("appeals");
    const canvas=$("#appeals canvas"),c=canvas.getContext("2d");
    canvas.width=1440;canvas.height=960;
    c.scale(2,2);
    const worker=new Image(),bot=new Image(),pile=new Image();
    const clamp=x=>Math.min(1,Math.max(x,0));
    const ease=x=>clamp(x)**2*(3-2*clamp(x));
    function sprite(img,x,y,height,angle=0) {
      const width=height*img.naturalWidth/img.naturalHeight;
      c.save();c.translate(x,y);c.rotate(angle);
      c.drawImage(img,-width/2,-height,width,height);c.restore();
    }
    function rect(x,y,w,h,r,color) {
      c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
    }
    function label(s,x,y,color) {
      c.font="500 23px Helvetica,Arial,sans-serif";c.textAlign="center";c.fillStyle=color;c.fillText(s,x,y);
    }
    function fly(progress,x,y,X,Y,packet) {
      if (progress<=0 || progress>=1) return;
      const p=ease(progress),arc=Math.sin(Math.PI*p);
      c.save();
      c.translate(x+(X-x)*p,y+(Y-y)*p-105*arc);
      c.scale(Math.sqrt(arc),Math.sqrt(arc));c.rotate((p-.5)*.72);
      rect(-25,-25,50,46,4,"#d6e1ed");rect(-23,-23,46,42,4,"#fff");
      for(let i=0;i<3;i++)rect(-16,-16+i*9,31,3,1,i?"#b5c5d9":"#135ed5");
      if(packet) {
        rect(-30,-9,60,33,4,"#f9ba2f");rect(-16,0,32,9,2,"#fff7ea");
      }
      c.restore();
    }
    function draw(ms,manual=false) {
      c.clearRect(0,0,720,480);
      let done=manual ? Number(ms>=1400) : 1;
      if(!manual)for(let j=0;j<11;j++)if(ms>=1600+j*310)done++;
      const team=manual?0:ease(ms/650);
      if(done<12)sprite(pile,98,271,55+144*(12-done)/12);
      sprite(worker,360,316-107*team,300-100*team);
      for(let i=0;i<done;i++) {
        const y=243-i*9;
        rect(563,y,122,15,3,"#f7b230");rect(566,y+4,116,8,2,"#fff5d9");
        rect(630,y,23,4,2,"#548abe");
      }
      rect(555,248,138,24,6,"#273a59");rect(606,257,35,5,2,"#dee7f6");
      if(manual){
        fly(ms/600,98,136,286,158,false);
        fly((ms-800)/600,421,159,624,232,true);
        label(`${12-done} waiting`,98,312,"#414f65");
        label(`${done} ready`,624,312,"#15448d");
        return;
      }
      for(let i=0;i<3;i++) {
        const entry=clamp((ms-i*145)/650);
        const stop=221+i*139;
        const x=-98+(stop+98)*(1+2.3*(entry-1)**3+1.3*(entry-1)**2);
        const base=441+(i===1?20:0);
        const y=base-6*Math.sin((ms+i*145)/295)**4*(1-ease((ms-4650)/300));
        if(entry<1)for(let k=0;k<3;k++)rect(x-90+5*k,y-28-11*k,40,3,2,"#87baf7");
        for(let j=i;j<11;j+=3) {
          const tick=ms-(800+j*310);
          fly(tick/350,98,175,stop-12,y-80,false);
          fly((tick-400)/400,stop+20,y-88,624,228-9*done,true);
        }
        sprite(bot,x,y,165,entry<1?-.12*(1-entry):0);
      }
      if(done===12) {
        for(const stop of [221,360,499]) {
          const y=stop===360?461:441;
          rect(stop+32,y-174,32,32,16,"#127453");
          label("✓",stop+48,y-150,"white");
        }
      }
      label(`${12-done} waiting`,91,313,"#414f65");
      label(`${done} ready`,636,313,done===12?"#197054":"#15448d");
    }
    let loaded=false, phase="loading";
    const stage=$(".appeal-stage");
    function reset() {
      phase="manual";
      button.textContent="Bring in the bots";
      draw(1400,true);
      say("Sample batch · 1 prepared by hand, 11 waiting");
    }
    async function load() {
      if(loaded || $("#appeals").hidden || !$("#timeline").classList.contains("current"))return;
      loaded=true;
      try {
        worker.src="img/worker.webp";bot.src="img/bot.webp";pile.src="img/pile.webp";
        await Promise.all([worker,bot,pile].map(asset=>asset.decode()));
        reset();
        button.disabled=stage.disabled=false;
        if(!$("#appeals").hidden && !$("#timeline").inert)animate(1400,p=>draw(p*1400,true),reset);
      } catch {
        say("The illustration couldn’t load. Open “What I built” for the walkthrough.");
      }
    }
    button.disabled=stage.disabled=true;
    rail.addEventListener("stopchange",load);
    load();
    button.onclick=stage.onclick=()=>{
      if(phase==="done")return reset();
      if(phase==="running")return finish?.();
      finish?.();
      phase="running";button.textContent="Skip to review";
      say("Three bots are assembling packets in parallel…");
      animate(5050,p=>draw(5050*p),()=>{
        phase="done";button.textContent="Start over";
        say("12 sample packets ready for human review");
      });
    };
  }

  function audit() {
    const [button,say]=controls("qa");
    const tabs=[...document.querySelectorAll(".tabs button")];
    let selected=0, open=false;
    function show() {
      $(".evidence strong").textContent=!open?"Hidden":selected?"REF-42":"Blank";
      $(".verdict").textContent=!open?"The report has a blank reference. What happened?":selected
        ?"The source has a value. Check whether the export mapped the right field."
        :"The input was already blank. Ask for a corrected source record.";
      button.textContent=open?"Hide evidence":"Inspect evidence";
      say(open?"Suggested next step · Reviewer decides":"Simulated investigation · No live data");
    }
    tabs.forEach((tab,i)=>tab.onclick=()=>{
      selected=i;
      tabs.forEach(t=>t.setAttribute("aria-pressed",String(t===tab)));
      show();
    });
    button.onclick=()=>{open=!open;show()};
  }

  function planner() {
    const [button,say]=controls("nudge");
    const request=$("#request");
    const plan=new Map([[9,"Read ten pages"],[13,"Team check-in"]]);
    function render(){
      $("#plan").replaceChildren();
      [...plan].sort(([a],[b])=>a-b).forEach(([hour,title])=>{
        const row=document.createElement("div");
        const time=document.createElement("time");
        time.textContent=`${hour%12||12} ${hour<12?"am":"pm"}`;
        if(hour===10||hour===14)row.classList.add("new");
        row.append(time,title);
        $("#plan").append(row);
      });
      button.textContent=plan.has(+request.value)?"Undo task":"Add to plan";
    }
    button.onclick=()=>{
      const hour=+request.value;
      if(plan.delete(hour))say("Removed from this example only");
      else{
        plan.set(hour,hour===10?"Record a demo":"Test the app");
        say(`Added to the sample plan · ${request.selectedOptions[0].text}`);
      }
      render();
    };
    request.onchange=()=>{say("Interactive mockup · Local changes only");render()};
    render();
  }

  function release() {
    const [button,say]=controls("devops"),fault=$("#fault");
    const steps=document.querySelectorAll(".pipeline li");
    function traffic(n) {
      $(".bar i").style.width=`${n}%`;
      $(".traffic span").textContent=`v1 · ${100-n}%`;
      $(".traffic span:last-child").textContent=`v2 · ${n}%`;
    }
    button.onclick=()=>{
      const fail=fault.checked;
      const messages=["Bundling static files…","Running browser tests…","Routing 5% to v2…","Checking canary health…",
        fail?"503 · Unhealthy. Restoring v1…":"200 · Healthy. Promoting v2…"];
      fault.disabled=button.disabled=true;
      say("Simulation · Release in progress");
      let last=-1;
      animate(4000,p=>{
        const stage=Math.min(4,Math.floor(p*5));
        if(last===stage)return;
        last=stage;
        traffic(stage<2?0:5);
        steps.forEach((li,i)=>li.className=stage>i?"ok":stage===i?"busy":"");
        if(stage===4&&fail)steps[3].className="fail";
        $("samp").textContent=messages[stage];
      },()=>{
        traffic(fail?0:100);
        $("samp").textContent=fail?"503 · Rolled back to v1":"200 · v2 promoted";
        say(fail?"Rollback complete · Uncheck the failure to retry":"Simulated release complete · All traffic on v2");
        button.textContent=fail?"Retry release":"Run again";
        fault.disabled=button.disabled=false;
      });
    };
  }
  function walkthrough(id, labels){
    const [button,say]=controls(id);
    const stages=[...document.querySelectorAll(`#${id} .stages li`)];
    const initial=button.textContent;
    let step=-1;
    button.onclick=()=>{
      step=step===stages.length-1?-1:step+1;
      stages.forEach((row,i)=>{
        if(i===step)row.setAttribute("aria-current","step");
        else row.removeAttribute("aria-current");
      });
      say(step<0?"Illustrated workflow · No live data":labels[step]);
      button.textContent=step<0?initial:step===stages.length-1?"Reset":"Next step";
    };
  }
  function gallery(){
    const [finishButton,material]=controls("kitchen");
    const finishes=[["Oak","#c28b5e"],["Sage","#81a48b"],["Indigo","#4157a0"]];
    let index=0;
    finishButton.onclick=()=>{
      index=(index+1)%finishes.length;
      const [name,color]=finishes[index];
      $(".cabinet").style.color=color;
      material(`Sample finish · ${name}`);
    };
    const [planButton,log]=controls("cloud");
    const initial=$(".console pre").textContent;
    planButton.onclick=()=>{
      const plan=$(".console pre");
      const show=plan.textContent===initial;
      plan.textContent=show?"terraform plan\n+ aws_instance.worker\n1 to add, 0 to change, 0 to destroy":initial;
      log(show?"Illustrative plan · No AWS resources created":"Sample configuration · No live resources");
      planButton.textContent=show?"Show configuration":"Preview a plan";
    };
    const [trace,say]=controls("chat");
    const steps=[
      ["Waiting for a request","Trace the request","Example conversation · Local only"],
      ["createTask(“Check the printer”, 16:00)","View result","1 / 2 · The model requests a tool"],
      ["Task created: Check the printer · 4 pm","Start over","2 / 2 · Sample database confirmation"]
    ];
    let step=0;
    trace.onclick=()=>{
      const [label,action,detail]=steps[step=(step+1)%steps.length];
      $(".conversation output").textContent=label;
      trace.textContent=action;
      say(detail);
    };
    const pc=$(".computer");
    pc.onclick=()=>{
      const on=pc.getAttribute("aria-pressed")!=="true";
      pc.setAttribute("aria-pressed",String(on));
      $(".computer span").textContent=on?"Desktop on · Tap to power off":"Tap to power on";
    };
  }
  walkthrough("reporting",["UiPath collects the source reports.","PowerShell moves the files for processing.","SQL loads the results for the KPI dashboard."]);
  walkthrough("eligibility",["Extract the rows needed for each lookup.","Run six portal checks in parallel.","Consolidate the results for billing."]);
  fleet();banking();appeals();audit();planner();release();gallery();
})();

(() => {
  const rail=document.querySelector("main");
  const sections=[...rail.children];
  const dialog=document.querySelector("dialog");
  const sheet=document.getElementById("sheet");
  const prev=document.getElementById("back"), next=document.getElementById("next");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const projects=[...document.querySelectorAll("[data-project]")];
  let active=-1,scrollFrame,settle,requested=null;
  let wheelTimer, wheelStart=0;

  // Move each self-contained demo into the appropriate work or timeline view.
  // Switching views keeps the local state of each example.
  function currentId(){
    const page=sections[active];
    return page?.querySelector("article:not([hidden])")?.id||page?.id;
  }
  function syncHash(){
    const id=currentId();
    if(id&&location.protocol!=="file:"&&location.hash!==`#${id}`)history.replaceState(null,"",`#${id}`);
  }
  function changed(){
    if(active>=0)rail.dispatchEvent(new CustomEvent("stopchange",{detail:currentId()}));
  }
  function choose(button) {
    const picker=button.parentElement;
    picker.nextElementSibling.value=button.dataset.project;
    const previous=button.parentElement.querySelector('[aria-pressed="true"]');
    for(const option of button.parentElement.children){
      const selected=option===button;
      option.setAttribute("aria-pressed",String(selected));
      document.getElementById(option.dataset.project).hidden=!selected;
    }
    if(previous&&previous!==button&&!reduced.matches){
      const forward=previous.compareDocumentPosition(button)&Node.DOCUMENT_POSITION_FOLLOWING;
      document.getElementById(button.dataset.project).animate(
        [{transform:`translateX(${forward?100:-100}%)`},{transform:"translateX(0)"}],
        {duration:320,easing:"cubic-bezier(.22,1,.36,1)"}
      );
    }
    if(sections[active]?.contains(button))syncHash();
    changed();
  }
  function showDetails(template){
    sheet.replaceChildren(template.content.cloneNode(true));
    sheet.querySelector("h3").id="sheet-title";
    dialog.showModal();
    dialog.scrollTop=0;
  }
  document.getElementById("employers").onclick=()=>showDetails(document.getElementById("directory"));
  // Short screens use the same project list in a native picker, keeping the
  // walkthrough and its controls together without a second scroll area.
  for(const choices of document.querySelectorAll(".choices")){
    const select=document.createElement("select");
    select.className="compact";
    select.setAttribute("aria-label",choices.getAttribute("aria-label"));
    for(const button of choices.children){
      const title=button.firstChild.textContent;
      const label=choices.closest("#timeline") ? `${button.querySelector("small").textContent} · ${title}` : title;
      select.add(new Option(label,button.dataset.project));
    }
    choices.after(select);
    select.onchange=()=>choose(choices.children[select.selectedIndex]);
  }
  for(const button of projects){
    const demo=document.getElementById(button.dataset.project);
    button.closest("section").querySelector(".preview").append(demo);
    demo.querySelector(".category").dataset.period=button.querySelector("small").textContent;
    button.setAttribute("aria-controls",demo.id);
    button.onclick=()=>choose(button);
  }
  for(const button of document.querySelectorAll(".choices button:first-child"))choose(button);
  dialog.addEventListener("click",e=>{
    const box=dialog.getBoundingClientRect();
    if(e.target===dialog&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))dialog.close();
  });

  function select(i){
    if(i===active)return;
    active=i;
    sections.forEach((page,j)=>{
      if(i!==j&&page.contains(document.activeElement))rail.focus({preventScroll:true});
      page.inert=i!==j;
      page.classList.toggle("current",i===j);
    });
    for(const a of document.querySelectorAll("header a")){
      if(a.hash===`#${sections[i].id}`)a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    }
    prev.disabled=i===0;
    next.classList.toggle("return",i===sections.length-1);
    next.setAttribute("aria-label",i===sections.length-1?"Back to start":"Next section");
    document.getElementById("position").textContent=`0${i+1} / 0${sections.length}  ·  ${sections[i].getAttribute("aria-label")}`;
    changed();
  }
  function update(){
    scrollFrame=null;
    const ratio=Math.max(0,Math.min(sections.length-1,rail.scrollLeft/rail.clientWidth));
    select(Math.round(ratio));
  }
  rail.addEventListener("scroll",()=>{
    if(!scrollFrame)scrollFrame=requestAnimationFrame(update);
    clearTimeout(settle);
    settle=setTimeout(()=>{
      if(wheelTimer)return;
      requested=null;
      rail.style.scrollSnapType="";
      syncHash();
    },150);
  },{passive:true});
  function go(i,instant=false){
    if(!sections[i])return;
    clearTimeout(wheelTimer);
    wheelTimer=null;
    const left=rail.clientWidth*i;
    const snap=instant||reduced.matches||Math.abs(left-rail.scrollLeft)<1;
    requested=snap?null:i;
    rail.scrollTo({left,behavior:snap?"instant":"smooth"});
    if(snap){
      rail.style.scrollSnapType="";
      select(i);
    }
  }
  const step=dir=>go((requested??active)+dir);
  function visit(hash,instant){
    const project=projects.find(b=>`#${b.dataset.project}`===hash);
    if(project){
      choose(project);
      project.closest("section").scrollTop=0;
    }
    const page=project?.closest("section")||sections.find(s=>`#${s.id}`===hash)||sections[0];
    go(sections.indexOf(page),instant);
  }
  prev.onclick=()=>step(-1);
  next.onclick=()=>active===sections.length-1?go(0):step(1);
  document.addEventListener("click",e=>{
    const a=e.target.closest('a[href^="#"]');
    if(!a||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return;
    e.preventDefault();
    if(dialog.open)dialog.close();
    visit(a.hash,false);
  });
  addEventListener("resize",()=>go(requested??active,true));
  addEventListener("hashchange",()=>visit(location.hash,true));
  addEventListener("keydown",e=>{
    if(dialog.open||e.metaKey||e.ctrlKey||e.altKey||e.target.matches("select,input,textarea"))return;
    const action={ArrowLeft:()=>step(-1),ArrowRight:()=>step(1),
      Home:()=>go(0),End:()=>go(sections.length-1)}[e.key];
    if(action){e.preventDefault();action()}
  });
  // Map vertical wheel distance directly to horizontal travel. Let the
  // browser handle touch and horizontal trackpad gestures natively.
  function finishWheel(){
    const travel=rail.scrollLeft-wheelStart;
    const width=rail.clientWidth;
    const nearest=Math.round(rail.scrollLeft/width);
    const from=Math.round(wheelStart/width);
    const nudge=nearest===from&&Math.abs(travel)>=Math.min(80,width*.15);
    const target=nudge?from+Math.sign(travel):nearest;
    clearTimeout(settle);
    go(Math.max(0,Math.min(sections.length-1,target)));
  }
  document.addEventListener("wheel",e=>{
    if(dialog.open||e.ctrlKey||e.shiftKey||e.target.closest("select")||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;
    const section=sections[active];
    if(section.contains(e.target)&&(e.deltaY>0?section.scrollTop+section.clientHeight<section.scrollHeight-1:section.scrollTop>1))return;
    e.preventDefault();
    if(!wheelTimer){
      wheelStart=rail.scrollLeft;
      requested=null;
      rail.style.scrollSnapType="none";
    }
    const pixels=e.deltaY*(e.deltaMode===2?rail.clientWidth:e.deltaMode===1?32:1);
    rail.scrollLeft+=pixels;
    clearTimeout(wheelTimer);
    wheelTimer=setTimeout(finishWheel,140);
  },{passive:false});
  visit(location.hash,true);
})();

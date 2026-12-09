// Ferley Surten hub — shared behaviour. No external JS dependency.
// Canvas scenes are drawn procedurally so the site works offline / on IPFS.
(function(){
"use strict";
var $=function(s,c){return (c||document).querySelector(s)};
var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
// Scroll progress
var prog=$("#progress");
function onScroll(){if(!prog)return;var h=document.documentElement;var max=h.scrollHeight-h.clientHeight;prog.style.width=(max>0?(h.scrollTop/max)*100:0)+"%";}
document.addEventListener("scroll",onScroll,{passive:true});onScroll();
// Copy buttons
$$(".copy").forEach(function(b){b.addEventListener("click",function(){var t=b.getAttribute("data-copy")||"";var done=function(){var o=b.textContent;b.textContent="Copied ✓";setTimeout(function(){b.textContent=o;},1600);};
if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done,function(){fallback();});}else{fallback();}
function fallback(){var ta=document.createElement("textarea");ta.value=t;document.body.appendChild(ta);ta.select();try{document.execCommand("copy");}catch(e){}document.body.removeChild(ta);done();}});});
// Flavours + calculator (Fridge Cigs page)
var flavours={
"Viking Berry":{c:"#7c3aed",c2:"#22d3ee",label:"VIKING BERRY"},
"Ultra Vice Guava":{c:"#ec4899",c2:"#facc15",label:"ULTRA VICE GUAVA"},
"Lando Norris Edition":{c:"#f97316",c2:"#22d3ee",label:"LANDO NORRIS"},
"Aussie Lemonade":{c:"#facc15",c2:"#22d3ee",label:"AUSSIE LEMONADE"},
"Mango Loco":{c:"#f59e0b",c2:"#ec4899",label:"MANGO LOCO"}};
var currentFlavour="Viking Berry";
$$(".chip").forEach(function(ch){ch.addEventListener("click",function(){currentFlavour=ch.getAttribute("data-flavour")||currentFlavour;
$$(".chip").forEach(function(x){x.setAttribute("aria-pressed",x===ch?"true":"false");});
var el=$("#flavour-name");if(el)el.textContent=currentFlavour;});});
var qty=3;
function renderCalc(){var q=$("#qty");if(q)q.textContent=qty;var t=$("#calc-total");if(t)t.textContent="£"+(qty*15.99).toFixed(2);
var d=qty===1?7.5:qty===2?12:qty===3?20:25;var n=$("#calc-note");if(n)n.textContent="Royal Mail Tracked 48 — £"+d.toFixed(2)+" delivery. Cases £"+(qty*15.99).toFixed(2)+" + £"+d.toFixed(2)+" delivery = £"+(qty*15.99+d).toFixed(2)+" in total.";}
var plus=$("#qty-plus"),minus=$("#qty-minus");
if(plus)plus.addEventListener("click",function(){qty=Math.min(12,qty+1);renderCalc();});
if(minus)minus.addEventListener("click",function(){qty=Math.max(1,qty-1);renderCalc();});
renderCalc();
// Canvas scenes
function fit(cv){var r=cv.getBoundingClientRect();var d=Math.min(window.devicePixelRatio||1,1.5);cv.width=Math.max(1,r.width*d);cv.height=Math.max(1,r.height*d);return {w:cv.width,h:cv.height,d:d};}
function drawCan(ctx,w,h,t,flav){var f=flavours[flav]||flavours["Viking Berry"];var cx=w/2,cy=h/2,kw=Math.min(w*.34,150),kh=Math.min(h*.62,230);
ctx.save();ctx.translate(cx,cy);ctx.rotate(Math.sin(t*.0007)*.12);ctx.scale(1+Math.sin(t*.001)*.02,1);
var g=ctx.createLinearGradient(-kw/2,0,kw/2,0);g.addColorStop(0,"#1a1a2e");g.addColorStop(.25,f.c);g.addColorStop(.55,"#e8ecff");g.addColorStop(.8,f.c2);g.addColorStop(1,"#1a1a2e");
ctx.fillStyle=g;round(ctx,-kw/2,-kh/2,kw,kh,18);ctx.fill();
ctx.fillStyle="rgba(255,255,255,.85)";ctx.beginPath();ctx.ellipse(0,-kh/2,kw/2,10,0,0,Math.PI*2);ctx.fill();
ctx.fillStyle="#0a0d20";ctx.font="bold "+Math.max(13,kw*.14)+"px Orbitron, sans-serif";ctx.textAlign="center";ctx.fillText("MONSTER",0,-kh*.18);
ctx.fillStyle=f.c;ctx.font="bold "+Math.max(11,kw*.11)+"px Orbitron, sans-serif";ctx.fillText(f.label,0,0,kw*.9);
ctx.fillStyle="rgba(10,13,32,.85)";ctx.font=Math.max(10,kw*.08)+"px sans-serif";ctx.fillText("12 × 500ml  •  SEALED CASE",0,kh*.28);
ctx.restore();}
function round(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function drawCore(ctx,w,h,t){var cx=w/2,cy=h/2;ctx.save();ctx.translate(cx,cy);
for(var i=0;i<9;i++){var a=t*.0004+i*(Math.PI*2/9);var r=Math.min(w,h)*.30;var x=Math.cos(a)*r,y=Math.sin(a)*r*.7;
ctx.strokeStyle="rgba(139,92,246,.5)";ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(x,y);ctx.stroke();
ctx.fillStyle=i%2?"#22d3ee":"#f472b6";ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();}
ctx.strokeStyle="#22d3ee";ctx.lineWidth=2;ctx.beginPath();for(var k=0;k<=24;k++){var a2=k/24*Math.PI*2;var rr=Math.min(w,h)*.18+Math.sin(t*.001+k)*6;var px=Math.cos(a2)*rr,py=Math.sin(a2)*rr*.8;if(k===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}ctx.closePath();ctx.stroke();
ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fill();ctx.restore();}
function drawPortal(ctx,w,h,t){var cx=w/2,cy=h/2;ctx.save();ctx.translate(cx,cy);
for(var i=0;i<3;i++){var r=Math.min(w,h)*(.16+i*.11);ctx.strokeStyle=i===0?"#22d3ee":i===1?"#f472b6":"#8b5cf6";ctx.lineWidth=4;ctx.globalAlpha=.85-i*.2;
ctx.beginPath();ctx.arc(0,0,r, t*.0006+i, t*.0006+i+Math.PI*1.4);ctx.stroke();}
ctx.globalAlpha=1;for(var j=0;j<5;j++){var a=t*.0005+j*(Math.PI*2/5);var x=Math.cos(a)*Math.min(w,h)*.38,y=Math.sin(a)*Math.min(w,h)*.38*.6;
ctx.fillStyle="#22d3ee";ctx.fillRect(x-5,y-5,10,10);}ctx.restore();}
function drawUniverse(ctx,w,h,t){ctx.save();ctx.translate(w*.2,h*.52);ctx.scale(.55,.55);drawCan(ctx,220,300,t,currentFlavour);ctx.restore();
ctx.save();ctx.translate(w*.52,h*.52);ctx.scale(.55,.55);drawCore(ctx,220,300,t);ctx.restore();
ctx.save();ctx.translate(w*.84,h*.52);ctx.scale(.55,.55);drawPortal(ctx,220,300,t);ctx.restore();}
function tick(){$$("canvas[data-scene]").forEach(function(cv){try{var s=fit(cv);var ctx=cv.getContext("2d");if(!ctx)return;ctx.clearRect(0,0,s.w,s.h);var now=Date.now();
var scene=cv.getAttribute("data-scene");
if(scene==="can")drawCan(ctx,s.w,s.h,now,currentFlavour);
else if(scene==="core")drawCore(ctx,s.w,s.h,now);
else if(scene==="portal")drawPortal(ctx,s.w,s.h,now);
else if(scene==="universe")drawUniverse(ctx,s.w,s.h,now);}catch(e){}});
requestAnimationFrame(tick);}
if($$("canvas[data-scene]").length)tick();
})();

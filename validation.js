'use strict';
(function(g){
function groups(values){const out=[];for(const v of values){const last=out.at(-1);if(!last||v-last.at(-1)>3)out.push([v]);else last.push(v)}return out.map(a=>Math.round(a.reduce((s,v)=>s+v,0)/a.length))}
function inspect(data,w,h){const vx=new Uint32Array(w),hy=new Uint32Array(h);let dark=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,r=data[i],gg=data[i+1],b=data[i+2];if(gg-r>12&&gg-b>2&&gg<235){vx[x]++;hy[y]++}if(Math.max(r,gg,b)<150)dark++}
const xs=groups(Array.from(vx.keys()).filter(x=>vx[x]>h*.28)),ys=groups(Array.from(hy.keys()).filter(y=>hy[y]>w*.35));
const runs=[];for(let i=0;i<ys.length-1;i++){const step=ys[i+1]-ys[i];if(step<4)continue;let j=i+1;while(j+1<ys.length&&Math.abs((ys[j+1]-ys[j])-step)<=Math.max(2,step*.15))j++;runs.push(j-i+1)}
const rows=Math.max(0,...runs);let columns=null;if(xs.length===12){const a=Array.from({length:4},(_,i)=>[xs[i*3],xs[i*3+1],xs[i*3+2]]);const widths=a.map(v=>v[2]-v[0]);if(widths.every(v=>v>w*.10&&v<w*.32)&&Math.max(...widths)/Math.min(...widths)<1.4&&a.every(v=>(v[1]-v[0])/(v[2]-v[0])>.25&&(v[1]-v[0])/(v[2]-v[0])<.75))columns=a}
return {columns,rows,recognized:!!columns&&rows>=17,blank:dark/(w*h)<.0005&&!columns};}
function inspectImage(img){const w=img.naturalWidth,h=img.naturalHeight,scale=Math.min(1,1200/Math.max(w,h));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,c.width,c.height);const result=inspect(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height);if(result.columns)result.columns=result.columns.map(v=>v.map(x=>Math.round(x*w/c.width)));return result;}
g.ESPELHO={inspect,inspectImage};
})(globalThis);
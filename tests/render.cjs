// Optional verification harness: uses @napi-rs/canvas if already installed.
// The shipped web app itself has no dependencies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {createCanvas, Image, GlobalFonts} = require('@napi-rs/canvas');
const mono = '/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf';
if (fs.existsSync(mono)) GlobalFonts.registerFromPath(mono, 'Courier New');
const root = path.resolve(__dirname, '..');
const fixture = createCanvas(600, 800), c = fixture.getContext('2d');
c.fillStyle = '#dedede'; c.fillRect(0,0,600,800);
c.fillStyle = '#162536'; c.fillRect(100,520,400,280);
c.fillStyle = '#282018'; c.beginPath(); c.ellipse(300,300,165,230,0,0,Math.PI*2); c.fill();
c.fillStyle = '#c99b7c'; c.beginPath(); c.ellipse(300,320,120,170,0,0,Math.PI*2); c.fill();
c.fillStyle = '#30251e'; c.fillRect(230,280,40,14); c.fillRect(330,280,40,14);
c.fillStyle = '#744b3d'; c.fillRect(295,310,10,65); c.fillRect(260,410,80,12);

async function harness({width=390,height=844,reduced=true,source=fixture.toDataURL(),directory=root}={}) {
  const events={}, nodes={}, windows={}, exports=[];
  const values = {zoom:'1',clarity:'0',detail:'220',exposure:'1.2',glow:'0',view:'ascii'};
  const node = id => nodes[id] ||= {id,value:values[id]||'',checked:false,hidden:true,style:{},dataset:{},textContent:'',innerHTML:'',
    addEventListener(type,fn){(events[id+':'+type] ||= []).push(fn);},getBoundingClientRect(){return {bottom:110};},click(){},matches(){return false;}};
  const main=createCanvas(width,height); main.style={}; main.setPointerCapture=()=>{}; nodes.portrait=main;
  let queued, now=0;
  const doc = {hidden:false,body:{dataset:{}},getElementById:node,querySelectorAll:()=>[],addEventListener:(k,f)=>windows[k]=f,
    createElement(tag){if(tag==='canvas'){const out=createCanvas(1,1);out.toBlob=fn=>{exports.push({width:out.width,height:out.height});fn({});};return out;}return {click(){}};}};
  const win={innerWidth:width,innerHeight:height,devicePixelRatio:2,PORTRAIT_SRC:source,PORTRAIT_SETTINGS:{},
    addEventListener:(k,f)=>{(windows[k] ||= []).push(f);},dispatchEvent:e=>windows[e.type]?.forEach(f=>f(e))};
  const context=vm.createContext({window:win,document:doc,Image,console,Math,Float32Array,Uint8Array,
    performance:{now:()=>now},matchMedia:()=>({matches:reduced,addEventListener(){}}),
    localStorage:{getItem(){throw Error('storage unavailable');},setItem(){throw Error('storage unavailable');}},
    navigator:{},setTimeout:()=>1,clearTimeout(){},URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},
    requestAnimationFrame:fn=>queued=fn, KeyboardEvent:class{constructor(type,data){this.type=type;Object.assign(this,data);}},
    FileReader:class{readAsDataURL(file){this.result=file.source;queueMicrotask(()=>this.onload());}},
  });
  let js=fs.readFileSync(path.join(directory,'animated-ascii.js'),'utf8');
  // Expose private state only inside the test VM, never in the production file.
  js=js.replace('  requestAnimationFrame(frame);\n})();', '  window.test = {loadFile, toPhoto: typeof toPhoto === "function" ? toPhoto : null, state:()=>({cols,rows,cellW,cellH,offsetX,offsetY,cells,stage,image,calib,camera: typeof camera === "object" ? camera : null,ripples})};\n  requestAnimationFrame(frame);\n})();');
  vm.runInContext(js,context);
  for(let i=0;i<50&&!win.test.state().image;i++)await new Promise(r=>setTimeout(r,10));
  assert(win.test.state().image,'image decodes');
  const tick=(ms=16.667)=>{now+=ms;const f=queued;queued=null;f(now);};
  const trigger=(id,event)=>events[id+':'+event]?.forEach(f=>f({}));
  const key=k=>win.dispatchEvent({type:'keydown',key:k});
  tick();
  return {canvas:main,nodes,node,win,tick,trigger,key,exports};
}
(async()=>{
  let count=0;
  for(const [width,height] of [[390,844],[1440,900],[844,390]]){
    const h=await harness({width,height}),s=h.win.test.state();
    assert(s.offsetX>=s.stage.x && s.offsetY>=s.stage.y,'photo origin fits stage');
    assert(s.offsetX+s.cols*s.cellW<=s.stage.x+s.stage.w+.01,'no horizontal crop');
    assert(s.offsetY+s.rows*s.cellH<=s.stage.y+s.stage.h+.01,'no vertical crop');
    assert(s.cols*s.rows<=55000,'bounded samples');assert(s.cols>=200,'fine mobile detail');
    assert(s.cells.some(k=>k.R>210&&k.G>210),'white content retained by default');
    const pure=h.canvas.toBuffer('image/png'); h.tick(1000);assert(pure.equals(h.canvas.toBuffer('image/png')),'reduced motion truly static');
    h.node('view').value='original';h.tick();assert(!pure.equals(h.canvas.toBuffer('image/png')),'original comparison changes rendering');
    h.node('view').value='ascii';h.node('zoom').value='2';h.tick();
    h.key('c');h.tick();assert.equal(h.node('zoom').value,'1','calibration resets zoom');
    const pos=h.win.test.toPhoto(s.offsetX+s.cols*s.cellW*.4,s.offsetY+s.rows*s.cellH*.35);
    assert(Math.abs(pos[0]-.4)<.001 && Math.abs(pos[1]-.35)<.001,'calibration maps displayed photo');
    h.key('escape'); h.tick();h.key('s');assert(h.exports[0].height<height*2,'export trims empty viewport');
    h.win.test.loadFile({type:'text/plain',size:1});assert.match(h.node('toast').innerHTML,/JPG/);
    h.win.test.loadFile({type:'image/png',size:16*1024*1024});assert.match(h.node('toast').innerHTML,/15 MB/);
    h.win.test.loadFile({type:'image/png',size:4,source:'data:image/png;base64,YmFk'});
    await new Promise(r=>setTimeout(r,50));assert.match(h.node('toast').innerHTML,/Unable/);assert(h.win.test.state().image,'bad replacement preserves previous photo');
    count+=11;
  }
  const moving=await harness({reduced:false});moving.key('r'); for(let i=0;i<3;i++)moving.tick();
  moving.trigger('pause','click');moving.tick();const still=moving.canvas.toBuffer('image/png');moving.tick(1000);
  assert(still.equals(moving.canvas.toBuffer('image/png')),'pause stops visible motion');count++;
  console.log(`PASS: ${count} rendering, layout, motion, calibration, export and error checks`);
  if(process.env.PORTRAIT_TEST_PHOTO){
    const source=fs.readFileSync(process.env.PORTRAIT_TEST_PHOTO);
    for(const [label,directory] of [['before',path.resolve(root,'../before-clarity-fix')],['after',root]]){
      const h=await harness({width:600,height:800,source,reduced:true,directory});
      // Old renderer uses wall time; advance beyond its reveal.
      for(let i=0;i<2;i++)h.tick(10000);
      fs.writeFileSync(path.resolve(root,`../${label}-render.png`),h.canvas.toBuffer('image/png'));
    }
  }
})().catch(e=>{console.error(e);process.exitCode=1;});

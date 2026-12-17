import {drawLegend} from './newstroke.js';
import {binaryBar,isPresetMode,paintPanel,showPresetCancel} from './panel-display.js';
const $=id=>document.getElementById(id), panel=$('panel'), art=$('panel-art');
// Keep browser editing and callout gestures off the instrument surface.
for(const type of ['contextmenu','selectstart','dragstart']){
 document.querySelector('main').addEventListener(type,event=>event.preventDefault());
}
drawLegend($('wordmark'),{x:1,y:26,text:'M0SS-201',size:24,anchor:'start'});
const params=await fetch('params.json').then(r=>r.json());
const ALT=15, ENCODER=26, PRESETS=30;
const PANEL_WIDTH=552, PANEL_HEIGHT=1024;

function svg(tag,attrs,content){
 const element=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [key,value] of Object.entries(attrs))element.setAttribute(key,value);
 if(content)element.textContent=content;
 art.append(element);
 return element;
}
function label(x,y,text,{size=16,anchor='middle',className='',rotate=0}={}){
 const path=drawLegend(art,{x,y,text,size:size*.84,anchor,style:className});
 if(rotate)path.setAttribute('transform',`rotate(${rotate},${x},${y}) `+path.getAttribute('transform'));
}
function position(element,x,y){
 element.style.left=x/PANEL_WIDTH*100+'%';
 element.style.top=y/PANEL_HEIGHT*100+'%';
 panel.append(element);
}
function rule(x1,x2,y){
 svg('path',{class:'wire',d:`M${x1} ${y}H${x2}`});
}
const secondary={size:15,className:'secondary'};
const left={anchor:'start'};
const smallLeft={...secondary,...left};

label(123,34,'OS1');rule(147,220,28);
label(273,34,'CPLX·OSC');rule(327,393,28);label(422,34,'OS2');
for(const [x,name] of [[108,'SG'],[277,'MODULATORS'],[445,'ENV']])label(x,352,name);
for(const [start,end] of [[26,86],[130,208],[346,418],[470,526]])rule(start,end,346);
for(const [x,name] of [[119,'MXR'],[276,'FOLD'],[431,'OUT']])label(x,553,name);
for(const [start,end] of [[26,95],[145,241],[311,406],[457,526]])rule(start,end,547);


// Coordinates follow the faceplate artwork in the M0SS-201 v1.2 manual.
const buttons=[
 [22,62,125,'WAV','GLD'],[16,144,88,'OCT','QTZ'],
 [23,252,88,'IDX','MOD'],[7,362,88,'DTN','WAV'],[5,449,136,'HI·LO','K·T'],
 [18,62,399,'LEN','D·MX'],[17,157,399,'SMTH','D·TM'],
 [20,62,495,'RCL','D·FB'],[21,157,495,'RATE','D·FLT'],
 [0,275,399,'GATES',''],[1,382,399,'MODE','CRV'],
 [3,494,399,'ATT','SAVE'],[4,494,495,'REL','LOAD'],
 [15,38,634,'ALT',''],[19,121,601,'OS1','SG'],[13,121,670,'OS2','ENV'],
 [6,276,601,'TIMB','CHN'],[9,276,670,'BIAS','LRN'],[2,430,601,'AMP','VOL'],
 [10,43,773,'OS2',''],[12,43,827,'SG',''],[11,43,881,'ENV',''],
];
const alternateOnRight=new Set([22,16,23,7,1,19,13,6,9,2]);
const modifierButtons=new Set([ALT,10,11,12]);
const controls={};
for(const [id,x,y,primary,alternate] of buttons){
 label(x,y-(id===ALT?27:21),primary);
 if(alternate){
  if(alternateOnRight.has(id))label(x+28,y+5,alternate,smallLeft);
  else label(x,y+32,alternate,secondary);
 }
 const button=document.createElement('button');
 button.className='hardware-button';
 button.dataset.button=id;
 button.title=primary+(alternate?' · ALT '+alternate:'');
 if(id===10||id===11||id===12)button.title+=' · Matrix source';
 button.setAttribute('aria-label',button.title);
 if(modifierButtons.has(id))button.setAttribute('aria-pressed','false');
 button.innerHTML='<span class="switch"></span>';
 position(button,x,y);
 controls[id]=button;
}
const leds=[];
function addLED(index,x,y){
 const led=document.createElement('span');
 led.className='led';
 led.dataset.led=index;
 position(led,x,y);
 leds[index]=led;
 return led;
}
for(const [x,name] of [[175,'OS2'],[252,'SG'],[327,'ENV']])label(x,262,name);
const ledDefs=[
 [42,62,164,'SIN'],[41,62,204,'TRI'],[43,144,125,'0'],[44,144,164,'−1'],[45,144,204,'−2'],
 [46,252,125,'AM'],[47,252,164,'FM'],[48,252,204,'TM'],
 [49,362,125,'TRI'],[50,362,164,'SQR'],[51,362,204,'SAW'],
 [54,175,286],[53,252,286],[52,327,286],[61,507,601],
 [62,430,637,'LPG'],[63,430,676,'VCA'],
 [58,275,435],[59,275,475],[60,275,515],
 [55,382,435,'AR'],[56,382,475,'ASR'],[57,382,515,'ARL'],
];
for(const [index,x,y,name] of ledDefs){
 addLED(index,x,y);
 if(name)label(x+23,y+6,name,left);
}
for(const [x,text,anchor] of [[253,'INT','end'],[298,'MIDI','start']]){
 label(x,441,text,{anchor});
}
label(253,481,'INT',{anchor:'end'});label(298,481,'SG',left);
label(253,521,'ENV',{anchor:'end'});label(298,521,'MIDI',left);
for(const [x,y] of [[109,88],[216,88],[327,88],[119,399],[23,495],[118,495],[458,399],[458,495],[241,601],[393,601]]){
 svg('path',{class:'wire destination-mark',d:`M${x-5} ${y-5}l8 5-8 5`});
}

const matrixColumns=[16,23,7,17,21,20,3,4,6,2];
const matrixNames=['OS1','IDX','OS2','SMTH','RATE','RCL','ATT','REL','TIMB','AMP'];
const matrixRows=[10,12,11];
const matrixSources=['OS2','SG','ENV'];
const matrixTargets=['OS1 pitch','Mod index','OS2 pitch','SG smoothing','SG rate','SG recall','Attack','Release','Timbre','Amplitude'];
const matrixPixels=[[40,39,38,37,36,35,34,33,32,31],[21,22,23,24,25,26,27,28,29,30],[20,19,18,17,16,15,14,13,12,11]];
matrixColumns.forEach((column,col)=>{
 const x=90+col*45;
 label(x-5,733,matrixNames[col],{rotate:43,size:19});
 matrixRows.forEach((row,i)=>{
  const y=773+i*54;
  addLED(matrixPixels[i][col],x,y).classList.add('matrix-led');
  const target=document.createElement('button');
  target.className='matrix-control';
  target.dataset.cc=33+i*10+col;
  target.title=matrixSources[i]+' to '+matrixTargets[col];
  target.setAttribute('aria-label',target.title);
  position(target,x,y);
  target.onclick=()=>selectRoute(row,column,+target.dataset.cc);
 });
});
rule(26,526,707);
rule(26,526,917);
for(let i=0;i<11;i++){
 const led=addLED(i,100+i*35.2,966);
 led.classList.add('led-index');
 led.textContent=i;
}

const knob=document.createElement('div');
knob.id='encoder';knob.className='encoder';
knob.tabIndex=0;knob.role='slider';
knob.setAttribute('aria-label','Panel encoder. Press or press and turn.');
knob.setAttribute('aria-orientation','vertical');
knob.setAttribute('aria-valuemin','0');
knob.setAttribute('aria-valuemax','100');
knob.setAttribute('aria-valuenow','0');
knob.innerHTML='<span class="knob-marker"></span>';
position(knob,436,279);
panel.style.setProperty('--encoder-x',knob.style.left);
panel.style.setProperty('--encoder-y',knob.style.top);
const turnTab=$('turn-tab');
let ctx,node,gain,startPromise,state,active=false,engineReady=false,angle=-115;
const heldKeys=new Map(),heldButtons=new Set(),latched=new Set();
let focusedCC=-1,altTarget=null;
const flashKey='moss-201-flash-v1';
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),3500);}
async function flashRead(){try{const s=localStorage.getItem(flashKey);if(s)return Uint8Array.from(atob(s),c=>c.charCodeAt(0));}catch(e){toast('Preset storage is unavailable in this browser.');}return null;}
function flashWrite(bytes){try{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));localStorage.setItem(flashKey,btoa(s));}catch(e){$('saved-status').textContent='STORAGE UNAVAILABLE';}}
let resumePromise;
function powerUI(){active=engineReady&&ctx?.state==='running';$('power').classList.toggle('on',active);$('power-label').textContent=active?'Audio on':'Enable audio';$('engine-status').textContent=active?'ENGINE RUNNING':'AUDIO OFF';}
function requestPlaybackAudioSession(forceCycle=false){
 try{
  if(!navigator.audioSession)return;
  if(forceCycle){
   navigator.audioSession.type='ambient';
   setTimeout(()=>{try{navigator.audioSession.type='playback';}catch{}},0);
  }else navigator.audioSession.type='playback';
 }catch{}
}
function unlockIOSAudio(context){
 const oscillator=context.createOscillator(),unlockGain=context.createGain();
 oscillator.frequency.value=20;unlockGain.gain.value=0.00001;
 oscillator.connect(unlockGain).connect(context.destination);
 oscillator.start();oscillator.stop(context.currentTime+0.05);
}
function resumeAudio(context){
 if(context.state==='running')return Promise.resolve();
 if(resumePromise)return resumePromise;
 resumePromise=new Promise((resolve,reject)=>{
  const gestures=['pointerdown','pointerup','touchend','keydown','click'];
  const options={capture:true,passive:true};
  let settled=false;
  const finish=error=>{
   if(settled)return;
   settled=true;
   clearTimeout(timer);
   for(const type of gestures)window.removeEventListener(type,tryResume,options);
   context.removeEventListener('statechange',checkState);
   if(error)reject(error);
   else resolve();
  };
  const checkState=()=>{
   if(context.state==='running')finish();
   else if(context.state==='closed')finish(new Error('Audio was interrupted. Tap Enable audio to retry.'));
  };
  const tryResume=event=>{
   if(settled||(event&&!event.isTrusted))return;
   if(context.state==='running'||context.state==='closed'){checkState();return;}
   // Touch pointerdown is too early to unlock audio. Retry within the trusted release.
   if(navigator.userActivation?.isActive===false)return;
   requestPlaybackAudioSession();
   try{
    unlockIOSAudio(context);
    context.resume().then(checkState,checkState);
   }catch(error){finish(error);}
  };
  const timer=setTimeout(()=>finish(new Error('Audio could not start. Tap Enable audio to retry.')),8000);
  for(const type of gestures)window.addEventListener(type,tryResume,options);
  context.addEventListener('statechange',checkState);
  tryResume();
 }).finally(()=>{resumePromise=null;});
 return resumePromise;
}
async function start(){
 if(engineReady){
  try{await resumeAudio(ctx);powerUI();}
  catch(error){powerUI();toast(error.message);throw error;}
  return;
 }
 if(startPromise)return startPromise;
 requestPlaybackAudioSession();
 $('power-label').textContent='Starting…';
 startPromise=(async()=>{
  const AudioContext=window.AudioContext||window.webkitAudioContext;
  try{ctx=new AudioContext({sampleRate:48000,latencyHint:'interactive'});}
  catch(error){if(error.name!=='NotSupportedError')throw error;ctx=new AudioContext({latencyHint:'interactive'});}
  await resumeAudio(ctx);
  $('sample-rate').textContent=ctx.sampleRate===48000?'48 kHz / MONO':'48 kHz DSP / '+(ctx.sampleRate/1000)+' kHz OUTPUT';
  const [wasm,flash]=await Promise.all([fetch('engine/moss.wasm').then(r=>{if(!r.ok)throw new Error('Could not load firmware.');return r.arrayBuffer();}),flashRead()]);
  await ctx.audioWorklet.addModule('engine/worklet.js');
  node=new AudioWorkletNode(ctx,'moss-201',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1],processorOptions:{wasm,flash}});
  gain=ctx.createGain();gain.gain.value=+$('monitor-volume').value/100*.5;node.connect(gain).connect(ctx.destination);
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Audio engine startup timed out.')),20000);node.port.onmessage=({data:e})=>{if(e.type==='ready'){clearTimeout(timer);resolve();}else if(e.type==='error'){clearTimeout(timer);reject(new Error(e.message));toast(e.message);}else if(e.type==='state'){state=e;render(e);}else if(e.type==='wave')drawScope(e.samples);else if(e.type==='flash')flashWrite(e.bytes);else if(e.type==='load-result')toast(e.loaded?'Loaded slot '+(e.slot+1):'This slot is empty.');else if(e.type==='save-result')toast('Saved to slot '+(e.slot+1));};node.onprocessorerror=()=>{clearTimeout(timer);reject(new Error('Audio processor stopped.'));toast('Audio processor stopped. Reload to restart.');};});
  await resumeAudio(ctx);
  engineReady=true;
  ctx.onstatechange=()=>{powerUI();if(ctx.state==='interrupted'||ctx.state==='suspended')$('param-help').textContent='Tap Enable audio to resume sound.';};
  powerUI();$('param-help').textContent='Press a panel control, then turn the encoder.';
 })();
 try{await startPromise;}catch(e){engineReady=false;node?.disconnect();node=null;ctx?.close().catch(()=>{});ctx=null;startPromise=null;powerUI();toast(e.message);throw e;}
}
function send(e){if(engineReady&&ctx?.state==='running'){node.port.postMessage(e);return Promise.resolve();}return start().then(()=>node.port.postMessage(e)).catch(()=>{});}
$('power').onclick=async()=>{try{if(active){releaseAll();await ctx.suspend();powerUI();drawScope();}else await start();}catch{}};
$('monitor-volume').oninput=e=>{if(gain)gain.gain.setTargetAtTime(+e.target.value/100*.5,ctx.currentTime,.01);};
function ccForButton(id,alt){
 const types=alt?['ALT','ALT_SEL']:['MOD','SEL'];
 for(const type of types){
  const key=Object.keys(params).find(key=>params[key].button===id&&params[key].type===type);
  if(key!==undefined)return +key;
 }
 return -1;
}
function buttonDown(id){
 if(heldButtons.has(id))return;
 const row=heldButtons.has(11)?2:heldButtons.has(12)?1:heldButtons.has(10)?0:-1;
 const col=matrixColumns.indexOf(id);
 heldButtons.add(id);
 (id===ENCODER?knob:controls[id])?.classList.add('pressed');
 if(id!==ALT&&latched.has(ALT))altTarget=id;
 const cc=heldButtons.has(22)&&id===16?66:row>=0&&col>=0?33+row*10+col:ccForButton(id,heldButtons.has(ALT));
 if(cc>=0)focusedCC=cc;
 send({type:'button',n:id,down:true});
 if(row>=0&&col>=0&&latched.has(matrixRows[row]))latch(matrixRows[row],false);
}
function buttonUp(id){
 if(!heldButtons.delete(id))return;
 (id===ENCODER?knob:controls[id])?.classList.remove('pressed');
 send({type:'button',n:id,down:false});
 if(altTarget===id&&latched.has(ALT))latch(ALT,false);
}
function latch(id,on){
 const button=controls[id];
 button.classList.toggle('alt-on',on);
 button.setAttribute('aria-pressed',String(on));
 if(on){
  latched.add(id);
  buttonDown(id);
 }else{
  if(id===ALT)altTarget=null;
  latched.delete(id);
  buttonUp(id);
 }
 updateControlHint();
}
function selectRoute(row,column,cc){
 if(state?.mode&&state.mode!==3)return;
 for(const id of [...heldButtons])if(id!==row&&id!==ENCODER)latched.has(id)?latch(id,false):buttonUp(id);
 const alreadyHeld=heldButtons.has(row);
 buttonDown(row);
 buttonDown(column);
 buttonUp(column);
 if(!alreadyHeld)buttonUp(row);
 focusedCC=cc;
}
function activatePanelButton(id){
 if(isPresetMode(state)&&id!==ALT)return;
 const isModifier=id===ALT||(matrixRows.includes(id)&&!heldButtons.has(ALT));
 if(!isModifier){
  buttonDown(id);
  return;
 }
 const wasLatched=latched.has(id);
 if(!wasLatched)for(const other of [...latched])latch(other,false);
 latch(id,!wasLatched);
}
for(const [idString,button] of Object.entries(controls)){
 const id=+idString;
 button.onpointerdown=event=>{
  if(event.button!==0)return;
  event.preventDefault();
  button.setPointerCapture(event.pointerId);
  activatePanelButton(id);
 };
 const release=()=>{if(!latched.has(id))buttonUp(id);};
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=release;
 button.onkeydown=event=>{
  if(![' ','Enter'].includes(event.key)||event.repeat)return;
  event.preventDefault();
  activatePanelButton(id);
 };
 button.onkeyup=event=>{
  if([' ','Enter'].includes(event.key)){event.preventDefault();release();}
 };
}
let encoderGesture=null;
const DRAG_THRESHOLD=5;
const PIXELS_PER_TURN=6;
function moveEncoder(event){
 const gesture=encoderGesture;
 if(gesture?.pointerId!==event.pointerId)return;
 if(!gesture.moved&&Math.hypot(event.clientX-gesture.startX,event.clientY-gesture.startY)<DRAG_THRESHOLD)return;
 gesture.moved=true;
 gesture.surface.classList.add('turning');
 const steps=Math.trunc((gesture.lastY-event.clientY)/PIXELS_PER_TURN);
 if(!steps)return;
 for(let i=0;i<Math.min(8,Math.abs(steps));i++)turn(steps>0);
 gesture.lastY-=steps*PIXELS_PER_TURN;
}
function finishEncoder(event){
 const gesture=encoderGesture;
 if(gesture?.pointerId!==event.pointerId)return;
 const released=event.type==='pointerup';
 if(released)moveEncoder(event);
 encoderGesture=null;
 gesture.surface.classList.remove('turning');
 if(gesture.surface!==knob)return;
 if(gesture.deferPress){
  knob.classList.remove('pressed');
  if(!released||gesture.moved)return;
  buttonDown(ENCODER);
 }
 buttonUp(ENCODER);
}
for(const surface of [knob,turnTab]){
 surface.onpointerdown=event=>{
  if(encoderGesture||heldButtons.has(ENCODER)||event.button!==0)return;
  event.preventDefault();
  if(event.pointerType==='mouse')surface.focus({preventScroll:true});
  surface.setPointerCapture(event.pointerId);
  // In preset modes, only a stationary tap can confirm.
  const deferPress=surface===knob&&isPresetMode(state);
  encoderGesture={surface,pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,lastY:event.clientY,deferPress,moved:false};
  if(deferPress)knob.classList.add('pressed');
  else if(surface===knob)buttonDown(ENCODER);
 };
 surface.onpointermove=moveEncoder;
 surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=finishEncoder;
 surface.addEventListener('wheel',event=>{
  if(!event.deltaY)return;
  event.preventDefault();
  turn(event.deltaY<0);
 },{passive:false});
 surface.onkeydown=event=>{
  if(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(event.key)){
   event.preventDefault();
   turn(['ArrowUp','ArrowRight'].includes(event.key));
  }else if([' ','Enter'].includes(event.key)){
   event.preventDefault();
   if(surface===knob&&!encoderGesture&&!event.repeat)buttonDown(ENCODER);
  }
 };
}
knob.onkeyup=event=>{
 if([' ','Enter'].includes(event.key)){event.preventDefault();if(!encoderGesture)buttonUp(ENCODER);}
};
knob.onblur=()=>{if(!encoderGesture)buttonUp(ENCODER);};
function turn(up){
 if(latched.has(ALT))latch(ALT,false);
 angle+=up?9:-9;
 knob.style.setProperty('--angle',angle+'deg');
 focusedCC=-1;
 send({type:'turn',up});
}
$('decrease').onclick=()=>turn(false);
$('increase').onclick=()=>turn(true);
const friendly={
 sg_len:'SG sequence length',sg_smth:'SG smoothing',sg_rate:'SG rate',sg_rcl:'SG recall',
 gate_sel:'Trigger source',env_mode:'Envelope mode',env_att:'Envelope attack',env_rel:'Envelope release',
 env_crv:'Envelope curve',legato:'Legato',dly_flt:'Delay filter',os1_dtn:'OS1 detune',
 os1_oct:'OS1 octave',os1_wave:'OS1 waveform',os1_qtz:'Scale quantizer',os1_gld:'Glide',
 os2_wave:'OS2 waveform',os2_tune:'OS2 tuning',os2_hilo:'OS2 rate range',os2_kt:'OS2 key tracking',
 os_retrig:'OS2 retrigger',bus_idx:'Modulation index',bus_sel:'Modulation mode',
 mx_os1:'Mixer · OS1',mx_os2:'Mixer · OS2',mx_sg:'Mixer · SG',mx_env:'Mixer · envelope',
 fold_timb:'Wavefolder timbre',fold_bias:'Wavefolder bias',pb_up:'Pitch bend up',
 pb_down:'Pitch bend down',amp_sel:'Amplifier mode',vol:'Output level',
 dly_tm:'Delay time',dly_mx:'Delay mix',dly_fb:'Delay feedback',midi_chan:'MIDI channel',
};
const choices={
 gate_sel:['INT + MIDI','INT + SG','ENV + MIDI'],env_mode:['AR','ASR','ARL'],
 os1_oct:['0','−1','−2'],os1_wave:['SIN','TRI','SIN + TRI'],
 os1_qtz:['Off','Chromatic','Major','Natural minor','Harmonic minor','Major pentatonic','Minor pentatonic','Blues','Whole tone','Octatonic','Just major','Slendro'],
 os2_wave:['TRI','SQR','SAW'],os2_hilo:['HI','LO'],bus_sel:['AM','FM','TM'],amp_sel:['LPG','VCA'],
};
function paramName(id,param){
 if(param.type==='MTX')return matrixSources[Math.floor((id-33)/10)]+' to '+matrixTargets[(id-33)%10];
 return friendly[param.name]||param.name;
}
function displayValue(param,value){
 if(param.name==='midi_chan')return value===17?'OMNI':String(Math.round(value));
 if(param.type==='SEL'||param.type==='ALT_SEL')return (choices[param.name]||['OFF','ON'])[Math.round(value)]||String(value);
 if(choices[param.name])return choices[param.name][Math.round(value)]||String(value);
 if(param.numeric)return String(Math.round(value));
 return +(value*100).toFixed(2)+'%';
}
const routeControls=panel.querySelectorAll('.matrix-control');
function updateControlHint(mode=state?.mode??0){
 const modes=['','TURN ENCODER · PRESS TO LOAD','TURN ENCODER · PRESS TO SAVE','MIDI LEARN · PRESS ALT TO EXIT','','RESET','FACTORY RESET'];
 const row=matrixRows.findIndex(id=>latched.has(id));
 $('selected-hint').textContent=row>=0
  ? matrixSources[row]+' · CHOOSE A DESTINATION'
  : modes[mode]||(latched.has(ALT)?'ALT':'');
}
function render(s){
 updateControlHint(s.mode);
 showPresetCancel(s);
 const id=focusedCC>=0?focusedCC:s.selected,param=params[id];
 const number=s.values[id];
 const toggle=s.mode===0&&param?.min===0&&param.max===1&&['SEL','ALT_SEL'].includes(param.type);
 paintPanel(leds,s,{
  order:'grb',
  isAnalog:i=>i<41||[52,53,54,61].includes(i),
  overlay:i=>toggle&&i<=10?binaryBar(i,param.name==='os2_hilo'?number===0:number===1):undefined,
 });
 if(param){
  const value=s.values[id],name=paramName(id,param),shown=displayValue(param,value);
  $('param-name').textContent=name;
  $('param-value').textContent=shown;
  let help=['SEL','ALT_SEL'].includes(param.type)?'Press this control to cycle its settings.':'Turn the encoder to adjust.';
  if(id===3){
   const rate=0.1+4000*value**6;
   const timing=rate<1?`one step every ${(1/rate).toFixed(1)} s`:`${rate.toLocaleString(undefined,{maximumFractionDigits:1})} steps/s`;
   help=s.values[5]===2?'ENV + MIDI mode steps the SG when the envelope starts.':`Base clock: ${timing}.`;
  }
  $('param-help').textContent=help;
  const percent=Math.max(0,Math.min(100,(value-param.min)/(param.max-param.min)*100));
  $('param-fill').style.width=percent+'%';
  for(const surface of [knob,turnTab]){
   surface.setAttribute('aria-valuenow',Math.round(percent));
   surface.setAttribute('aria-valuetext',name+' '+shown);
  }
 }
 for(const [n,button] of Object.entries(controls))button.classList.toggle('selected',params[s.selected]?.button===+n);
 for(const button of routeControls)button.classList.toggle('selected',+button.dataset.cc===s.selected);
 if(render.lastSlot!==s.slot){if(s.slot>=0)$('preset').value=s.slot;render.lastSlot=s.slot;}
}
function drawScope(samples){
 const canvas=$('scope'),c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 c.clearRect(0,0,w,h);
 c.strokeStyle=samples?'#d1e4aa':'#3c413c';
 c.lineWidth=samples?2:1;
 c.beginPath();
 if(samples){
  for(let i=0;i<samples.length;i++){
   const x=i/(samples.length-1)*w,y=h/2-samples[i]*h*.4;
   if(i)c.lineTo(x,y);else c.moveTo(x,y);
  }
 }else{c.moveTo(0,h/2);c.lineTo(w,h/2);}
 c.stroke();
}
drawScope();
let octave=3;const pitches=[0,2,4,5,7,9,11,12],letters=['a','w','s','e','d','f','t','g','y','h','u','j','k'];const keyEls={};
for(let i=0;i<8;i++){const semitone=pitches[i],b=document.createElement('button');b.className='key white';b.dataset.semitone=semitone;b.setAttribute('aria-label',['C','D','E','F','G','A','B','C'][i]+' key');b.innerHTML=`<span data-note=${['C','D','E','F','G','A','B','C'][i]}>${letters[semitone].toUpperCase()}</span>`;$('keyboard').append(b);keyEls[semitone]=b;}
for(const [semi,white]of [[1,1],[3,2],[6,4],[8,5],[10,6]]){const b=document.createElement('button');b.className='key black';b.style.left=(white/8*100)+'%';b.dataset.semitone=semi;b.setAttribute('aria-label',['C sharp','','D sharp','','','F sharp','','G sharp','','A sharp'][semi-1]+' key');b.innerHTML=`<span data-note=${['C♯','','D♯','','','F♯','','G♯','','A♯'][semi-1]}>${letters[semi].toUpperCase()}</span>`;$('keyboard').append(b);keyEls[semi]=b;}
const noteNames=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
function noteOn(semi,id){if(heldKeys.has(id))return;const pitch=(octave+1)*12+semi;heldKeys.set(id,{pitch,semi});keyEls[semi]?.classList.add('active');$('note-name').textContent=noteNames[pitch%12]+(Math.floor(pitch/12)-1);send({type:'play',down:true,pitch});}
function noteOff(id){const held=heldKeys.get(id);if(!held)return;heldKeys.delete(id);if(![...heldKeys.values()].some(n=>n.semi===held.semi))keyEls[held.semi]?.classList.remove('active');send({type:'play',down:false,pitch:held.pitch});if(!heldKeys.size)$('note-name').textContent='—';}
for(const [semi,b]of Object.entries(keyEls)){b.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);noteOn(+semi,'p'+e.pointerId);};b.onpointerup=b.onpointercancel=e=>noteOff('p'+e.pointerId);}
function releaseAll(){
 encoderGesture=null;
 knob.classList.remove('pressed','turning');
 turnTab.classList.remove('turning');
 for(const id of [...heldKeys.keys()])noteOff(id);
 for(const id of [...latched])latch(id,false);
 for(const id of [...heldButtons])buttonUp(id);
 if(startPromise){
  send({type:'button',n:ENCODER,down:false});
  send({type:'panic'});
 }
}
$('preset-cancel').onclick=()=>{
 if(latched.has(ALT))latch(ALT,false);
 buttonDown(ALT);
 buttonUp(ALT);
};
$('panic').onclick=()=>{releaseAll();toast('All notes off');};
$('oct-down').onclick=()=>{releaseAll();octave=Math.max(0,octave-1);$('oct-label').textContent='OCT '+octave;};$('oct-up').onclick=()=>{releaseAll();octave=Math.min(7,octave+1);$('oct-label').textContent='OCT '+octave;};
window.addEventListener('keydown',e=>{if($('guide-dialog').open||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if(e.key==='Escape'){releaseAll();return;}if(e.key==='Alt'){e.preventDefault();if(!e.repeat)buttonDown(ALT);return;}const semi=letters.indexOf(e.key.toLowerCase());if(semi>=0&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();noteOn(semi,'k'+e.key.toLowerCase());}});
window.addEventListener('keyup',e=>{if(e.key==='Alt'&&!latched.has(ALT))buttonUp(ALT);noteOff('k'+e.key.toLowerCase());});window.addEventListener('blur',releaseAll);document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll();else if(ctx){requestPlaybackAudioSession(true);powerUI();}});window.addEventListener('pageshow',()=>{if(ctx)requestPlaybackAudioSession(true);});
for(let i=0;i<PRESETS;i++){
 const option=document.createElement('option');
 option.value=i;
 option.textContent='Slot '+String(i+1).padStart(2,'0');
 $('preset').append(option);
}
$('save').onclick=()=>send({type:'save',slot:+$('preset').value});
$('load').onclick=()=>send({type:'load',slot:+$('preset').value});
$('midi').onclick=async()=>{if(!navigator.requestMIDIAccess){toast('Web MIDI is unavailable here. Use the on-screen keys, or try Chrome on desktop.');return;}try{await start();const access=await navigator.requestMIDIAccess({sysex:false});const connect=()=>{for(const input of access.inputs.values())input.onmidimessage=e=>{const data=[...e.data];if(data.length<3)data.push(0);send({type:'midi',data:data.slice(0,3)});};$('midi-status').textContent=access.inputs.size?`${access.inputs.size} MIDI INPUT${access.inputs.size>1?'S':''} · CH ${state?.channel===17?'OMNI':state?.channel||'OMNI'}`:'NO MIDI INPUT FOUND';};access.onstatechange=connect;connect();$('midi').textContent='MIDI connected';}catch(e){toast('MIDI could not connect: '+e.message);}};
$('guide').onclick=()=>{releaseAll();$('guide-dialog').showModal();};$('close-guide').onclick=$('start-playing').onclick=()=>$('guide-dialog').close();

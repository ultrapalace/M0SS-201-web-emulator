import createMoss from './moss.js';

class MossProcessor extends AudioWorkletProcessor {
 constructor({processorOptions:{wasm,flash}}){
  super();
  this.ticks=0;
  this.revision=0;
  this.inputRatio=48000/sampleRate;
  this.inputOffset=128;
  this.fraction=0;
  this.resampled=new Float32Array(128);
  this.pending=[];
  this.port.onmessage=({data})=>{
   if(this.engine)this.event(data);
   else this.pending.push(data);
  };
  createMoss({locateFile:path=>path,wasmBinary:wasm,print:()=>{},printErr:()=>{}}).then(engine=>{
   engine._web_init();
   if(flash?.length===engine._web_flash_size()){
    engine.HEAPU8.set(flash,engine._web_flash());
    engine._web_boot();
   }
   this.revision=engine._web_revision();
   this.engine=engine;
   for(const event of this.pending)this.event(event);
   this.pending=[];
   this.port.postMessage({type:'ready'});
   this.snapshot();
  }).catch(error=>this.port.postMessage({type:'error',message:String(error)}));
 }
 event(event){
  const m=this.engine;
  switch(event.type){
   case 'button':{
    const before=m._get_ui_mode();
    // While the preset browser is open, identify its red cursor before confirming.
    let slot=-1;
    if(event.n===26&&event.down&&(before===1||before===2)){
     const offset=m._web_leds();
     for(let i=11;i<41;i++){
      const p=offset+i*3;
      if(m.HEAPU8[p]===0&&m.HEAPU8[p+1]===1&&m.HEAPU8[p+2]===0){slot=i-11;break;}
     }
    }
    m._web_button(event.n,+event.down);
    if(slot>=0&&m._get_ui_mode()===0){
     this.port.postMessage({type:before===1?'load-result':'save-result',slot,loaded:m._web_slot()===slot});
    }
    break;
   }
   case 'turn':m._web_turn(+event.up);break;
   case 'midi':m._web_midi(...event.data);break;
   case 'play':m._web_play(+event.down,event.pitch,event.down?100:0);break;
   case 'panic':m._web_panic();break;
   case 'load':{
    const loaded=m._web_load(event.slot);
    this.port.postMessage({type:'load-result',slot:event.slot,loaded});
    break;
   }
   case 'save':
    m._web_save(event.slot);
    this.persist();
    this.port.postMessage({type:'save-result',slot:event.slot});
    break;
  }
  if(m._web_revision()!==this.revision)this.persist();
  this.snapshot();
 }
 persist(){
  const m=this.engine,offset=m._web_flash();
  this.revision=m._web_revision();
  const bytes=m.HEAPU8.slice(offset,offset+m._web_flash_size());
  this.port.postMessage({type:'flash',bytes},[bytes.buffer]);
 }
 snapshot(){
  const m=this.engine,offset=m._web_leds();
  this.port.postMessage({
   type:'state',
   leds:m.HEAPU8.slice(offset,offset+192),
   values:Array.from({length:67},(_,index)=>m._web_cc(index)),
   selected:m._web_selected(),mode:m._get_ui_mode(),slot:m._web_slot(),channel:m._web_channel(),
  });
 }
 nextSample(){
  if(this.inputOffset===128){
   const m=this.engine;
   const offset=m._web_audio()/4;
   this.input=m.HEAPF32.subarray(offset,offset+128);
   this.inputOffset=0;
  }
  return this.input[this.inputOffset++];
 }
 render(length){
  const m=this.engine;
  if(this.inputRatio===1&&length===128){
   const offset=m._web_audio()/4;
   return m.HEAPF32.subarray(offset,offset+128);
  }
  if(this.resampled.length!==length)this.resampled=new Float32Array(length);
  // Keep the firmware clock at 48 kHz even if the browser only opens at its native rate.
  if(this.previous===undefined){this.previous=this.nextSample();this.next=this.nextSample();}
  for(let i=0;i<length;i++){
   this.resampled[i]=this.previous+(this.next-this.previous)*this.fraction;
   this.fraction+=this.inputRatio;
   while(this.fraction>=1){
    this.fraction-=1;
    this.previous=this.next;
    this.next=this.nextSample();
   }
  }
  return this.resampled;
 }
 process(inputs,outputs){
  if(!this.engine||!outputs[0]?.length)return true;
  const m=this.engine,samples=this.render(outputs[0][0].length);
  for(const channel of outputs[0])channel.set(samples);
  if(++this.ticks%(m._get_ui_mode()===0?8:16)===0){
   this.snapshot();
   this.port.postMessage({type:'wave',samples:new Float32Array(samples)});
  }
  if(m._web_revision()!==this.revision)this.persist();
  return true;
 }
}
registerProcessor('moss-201',MossProcessor);

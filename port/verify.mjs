import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import createMoss from '../dist/engine/moss.js';

const wasmBinary=await readFile(new URL('../dist/engine/moss.wasm',import.meta.url));
const engine=await createMoss({wasmBinary});
engine._web_init();
assert.equal(engine._web_slot(),-1);
assert.equal(engine._web_load(29),0);
assert.equal(engine._web_channel(),17);
const render=blocks=>{
 let peak=0;
 for(let block=0;block<blocks;block++){
  const offset=engine._web_audio()/4;
  for(const sample of engine.HEAPF32.subarray(offset,offset+128)){
   assert(Number.isFinite(sample));
   assert.equal(Math.round(sample*32768),sample*32768);
   peak=Math.max(peak,Math.abs(sample));
  }
 }
 return peak;
};
assert(render(30)<0.01);
engine._web_play(1,60,100);
assert(render(120)>0.02);
engine._web_play(0,60,0);
assert(render(120)>0);
assert(render(100)<0.02);

const press=id=>{engine._web_button(id,1);engine._web_button(id,0);};
press(6);
assert.equal(engine._web_selected(),24);
engine._web_turn(1);
assert(engine._web_cc(24)>0);

engine._web_button(15,1);
press(23);
engine._web_button(15,0);
assert.equal(engine._web_cc(19),1);

engine._web_button(12,1);
press(6);
engine._web_button(12,0);
assert.equal(engine._web_selected(),51);
engine._web_turn(1);
assert(engine._web_cc(51)>0);
const pixels=engine._web_leds();
assert(engine.HEAPU8.subarray(pixels+29*3,pixels+29*3+3).some(Boolean));

const timbre=engine._web_cc(24);
engine._web_save(29);
press(6);
engine._web_turn(0);
assert.notEqual(engine._web_cc(24),timbre);
assert.equal(engine._web_load(29),1);
assert.equal(engine._web_cc(24),timbre);

const flash=engine.HEAPU8.slice(engine._web_flash(),engine._web_flash()+engine._web_flash_size());
const reopened=await createMoss({wasmBinary});
reopened._web_init();
reopened.HEAPU8.set(flash,reopened._web_flash());
reopened._web_boot();
assert.equal(reopened._web_load(29),1);
assert.equal(reopened._web_cc(24),timbre);
console.log('Firmware audio, panel, modulation, LEDs and preset round-trip passed');

const sgEngine=await createMoss({wasmBinary});
sgEngine._web_init();
const sgPress=id=>{sgEngine._web_button(id,1);sgEngine._web_button(id,0);};
const sgTurn=count=>{for(let i=0;i<Math.abs(count);i++)sgEngine._web_turn(count>0);};
function sgRender(blocks){
 let peak=0;
 for(let i=0;i<blocks;i++){
  const offset=sgEngine._web_audio()/4;
  for(const sample of sgEngine.HEAPF32.subarray(offset,offset+128))peak=Math.max(peak,Math.abs(sample));
 }
 return peak;
}
function storedSequence(){
 // The firmware writes the 32 SG cells after the parameter and MIDI tables.
 sgEngine._web_save(0);
 const offset=sgEngine._web_flash()+(67+5*27+131)*4;
 return Array.from(new Float32Array(sgEngine.HEAPU8.buffer,offset,32));
}

const defaultSequence=storedSequence();
sgRender(375);
assert.deepEqual(storedSequence(),defaultSequence,'The default internal clock is slower than one step per second');
sgRender(3750);
assert.notDeepEqual(storedSequence(),defaultSequence,'The default internal clock steps with no MIDI notes');

sgPress(0); // INT + SG clocks the envelope without MIDI input.
assert.equal(sgEngine._web_cc(5),1);
sgPress(21);
sgTurn(3);
assert(sgRender(500)>0.02,'The SG clock triggers audible notes in INT + SG mode');
sgPress(21);
sgTurn(8);
assert.equal(sgEngine._web_cc(3),1);
const randomStart=storedSequence();
sgRender(200);
assert.notDeepEqual(storedSequence(),randomStart,'Zero recall generates new values');
sgPress(20);
sgTurn(8);
assert.equal(sgEngine._web_cc(4),1);
sgRender(300); // Give the firmware control smoothing time to settle.
const recalled=storedSequence();
sgRender(20_000);
assert.deepEqual(storedSequence(),recalled,'Full recall holds all SG values indefinitely');
sgPress(20);
sgTurn(-8);
sgPress(0);
assert.equal(sgEngine._web_cc(5),2);
const whileIdle=storedSequence();
sgRender(500);
assert.deepEqual(storedSequence(),whileIdle,'ENV + MIDI waits for an envelope trigger');
sgEngine._web_play(1,60,100);
sgRender(50);
assert.notDeepEqual(storedSequence(),whileIdle,'An envelope trigger advances the SG');
console.log('SG clock, envelope triggering, random steps and full recall passed');

const beforeWave=engine._web_cc(11);
engine._web_button(15,1);
press(22);
engine._web_button(15,0);
assert.equal(engine._web_selected(),13,'ALT + WAV selects glide');
assert.equal(engine._web_cc(11),beforeWave,'Selecting glide preserves the waveform');
engine._web_turn(1);
assert(engine._web_cc(13)>0,'The encoder adjusts glide after ALT is released');
engine._web_button(15,1);
press(26);
engine._web_button(15,0);
assert.equal(engine._web_cc(13),0,'An intentional ALT + encoder press resets the value');
engine._web_button(15,1);
press(12);
engine._web_button(15,0);
assert.equal(engine._web_selected(),27,'ALT + SG selects the negative pitch-bend range');
engine._web_turn(1);
assert.equal(engine._web_cc(27),3);
console.log('ALT parameter selection, adjustment and intentional reset passed');

engine._web_button(15,1);
press(22);
engine._web_button(15,0);
const glideBeforeHold=engine._web_cc(13);
engine._web_button(26,1);
assert(render(120)>0.02,'The encoder starts a note while held');
engine._web_turn(1);
assert(engine._web_cc(13)>glideBeforeHold,'Turning the pressed encoder adjusts the selected ALT value');
assert(render(120)>0.02,'The note continues while adjusting the parameter');
engine._web_button(26,0);
render(120);
assert(render(100)<0.02,'Releasing the encoder releases the note');
console.log('Encoder audition remains held while turning an ALT parameter');

const assert=require('node:assert/strict');
const {layers}=require('../..//bloom-motion.js');
assert.deepEqual(layers(0),{opening:0,bloom:0,progress:0,scale:1});
assert.equal(layers(1).opening,1);
assert.equal(layers(1).bloom,1);
assert.equal(layers(.5).bloom>0,true);
assert.equal(layers(-1).progress,0);
assert.equal(layers(2).progress,1);
let last=layers(0);
for(let i=1;i<=100;i++){const next=layers(i/100);assert.ok(next.opening>=last.opening&&next.bloom>=last.bloom);last=next;}
console.log('Bloom motion endpoints and monotonic overlay opacity passed');

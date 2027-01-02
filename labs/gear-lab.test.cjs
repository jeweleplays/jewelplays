const test = require('node:test');
const assert = require('node:assert/strict');
const {tools,quiz,gripName} = require('./gear-data.js');
const models = require('./gear-models.js');
const counts = [
  {seam:2}, {vane:16, quill:16, binding:2},
  {main:16,cross:19,bevel:8,grip:8,spiral:1,throat:2},
  {'t-bar':1,'t-joint':1,shaft:1,spiral:1}
];
models.forEach((build,i)=>test('Geometry and interactive components '+(i+1),()=>{
  const {chunks,anchors}=build();
  assert.equal(anchors.length,tools[i].parts.length);
  for(const [tag,num] of Object.entries(counts[i]))assert.equal(chunks.filter(x=>x.tag===tag).length,num,tag);
  for(const c of chunks){
    assert.ok(anchors[c.part]);
    assert.ok(c.points.every(Number.isFinite));
    assert.ok(c.tri.every(n=>n>=0 && n<c.points.length/6));
  }
  const [,options,answer]=quiz[i];
  assert.ok(options.includes(answer));
  assert.ok(options.every(k=>tools[i].parts[k]));
}));
test('Mirror both hands around bevel 1',()=>{
  for(let i=1;i<=8;i++)assert.deepEqual(gripName(i,false),gripName((9-i)%8+1,true));
});

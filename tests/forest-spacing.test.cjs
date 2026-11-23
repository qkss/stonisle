const assert=require('node:assert/strict'),Core=require('../src/client/core/core');
const points=[];
for(let z=-96;z<96;z++)for(let x=-96;x<96;x++)if(Core.treeAt(x,z))points.push([x,z]);
assert(points.length>20);
for(let i=0;i<points.length;i++)for(let j=0;j<i;j++)assert(Math.hypot(points[i][0]-points[j][0],points[i][1]-points[j][1])>=8,'Tree roots must remain separated across chunk borders');
const reversed=[...points].reverse().map(([x,z])=>Core.treeAt(x,z));assert(reversed.every(Boolean),'Generation order does not change trees');
let same=0,total=0;
for(let z=-128;z<128;z+=4)for(let x=-128;x<128;x+=4){const a=Core.forestAt(x,z),b=Core.forestAt(x+1,z);same+=a.log===b.log&&a.leaf===b.leaf;total++;}
assert(same/total>.75,'Nearby positions share a forest species instead of independent random wood');
console.log(`${points.length} trees checked: 8-block spacing, deterministic generation, ${(100*same/total).toFixed(1)}% adjacent species agreement.`);

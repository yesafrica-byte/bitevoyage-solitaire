/* BiteVoyage Solitaire Royal Collection — original rules, no dependencies */
(function(g){'use strict';
const MODES=['klondike','spider','freecell','pyramid','tripeaks'];
const SUITS=['♠','♥','♣','♦'];
const clone=x=>JSON.parse(JSON.stringify(x));
const color=c=>c.s%2;
function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function shuffle(a,seed){let x=hash(seed)||1;for(let i=a.length-1;i>0;i--){x^=x<<13;x^=x>>>17;x^=x<<5;let j=(x>>>0)%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function deck(n=1,suits=4){return Array.from({length:52*n},(_,id)=>({id,r:id%13+1,s:suits===1?0:suits===2?Math.floor(id/13)%2:Math.floor(id/13)%4,up:true}));}
const top=a=>a[a.length-1];
function newGame(mode,seed,option){if(!MODES.includes(mode))throw Error('Unknown mode');const o=mode==='spider'?([1,2,4].includes(+option)?+option:1):mode==='klondike'?(+option===3?3:1):0;
const d=shuffle(deck(mode==='spider'?2:1,mode==='spider'?o:4),mode+'|'+seed+'|'+o);const s={version:1,mode,seed:String(seed),option:o,cols:[],stock:[],waste:[],found:[[],[],[],[]],cells:[null,null,null,null],layout:[],removed:[],completed:[],moves:0,score:0,combo:0,redeals:0};
if(mode==='klondike'){s.cols=Array.from({length:7},(_,i)=>Array.from({length:i+1},(_,j)=>({...d.pop(),up:j===i})));s.stock=d;}
if(mode==='spider'){s.cols=Array.from({length:10},(_,i)=>Array.from({length:i<4?6:5},(_,j)=>({...d.pop(),up:j===(i<4?5:4)})));s.stock=d;}
if(mode==='freecell'){s.cols=Array.from({length:8},()=>[]);d.forEach((c,i)=>s.cols[i%8].push(c));}
if(mode==='pyramid'){for(let r=0;r<7;r++)for(let i=0;i<=r;i++)s.layout.push({...d.pop(),row:r,x:i+(6-r)/2});s.stock=d;}
if(mode==='tripeaks'){[[1.5,4.5,7.5],[1,2,4,5,7,8],[.5,1.5,2.5,3.5,4.5,5.5,6.5,7.5,8.5],[0,1,2,3,4,5,6,7,8,9]].forEach((row,r)=>row.forEach(x=>s.layout.push({...d.pop(),row:r,x})));s.waste.push(d.pop());s.stock=d;}
return s;}
function exposed(s,i){const c=s.layout[i];return !!c&&!s.layout.some(d=>d&&d.row===c.row+1&&Math.abs(d.x-c.x)<.51);}
function run(cards,same){return !!cards.length&&cards.every((c,i)=>c.up&&(!i||(cards[i-1].r===c.r+1&&(same?cards[i-1].s===c.s:color(cards[i-1])!==color(c)))));}
function source(s,a){if(!a)return [];if(a.k==='col'){const c=s.cols[a.i];return c&&Number.isInteger(a.j)&&a.j>=0&&a.j<c.length?c.slice(a.j):[];}if(a.k==='waste')return s.waste.length?[top(s.waste)]:[];if(a.k==='cell')return s.cells[a.i]?[s.cells[a.i]]:[];if(a.k==='layout')return exposed(s,a.i)?[s.layout[a.i]]:[];if(a.k==='found'&&s.mode==='klondike')return s.found[a.i]?.length?[top(s.found[a.i])]:[];return [];}
function selectable(s,a){const c=source(s,a);if(!c.length)return false;if(s.mode==='spider')return a.k==='col'&&run(c,true);if(s.mode==='klondike'||s.mode==='freecell')return run(c,false);return c.length===1;}
function same(a,b){return a.k===b.k&&a.i===b.i;}
function canMove(s,a,b){if(!a||!b||!selectable(s,a)||same(a,b))return false;const c=source(s,a),f=c[0],m=s.mode;
if(m==='pyramid'){const d=source(s,b);return ['layout','waste'].includes(b.k)&&d.length===1&&f.r+d[0].r===13;}
if(m==='tripeaks')return a.k==='layout'&&b.k==='waste'&&!!top(s.waste)&&[1,12].includes(Math.abs(f.r-top(s.waste).r));
if(b.k==='found'&&m!=='spider')return (m==='klondike'||m==='freecell')&&c.length===1&&b.i===f.s&&s.found[b.i].length+1===f.r;
if(b.k==='cell')return m==='freecell'&&b.i>=0&&b.i<4&&!s.cells[b.i]&&c.length===1;
if(b.k!=='col'||!s.cols[b.i])return false;
const t=top(s.cols[b.i]);if(m==='spider')return !t||t.r===f.r+1;
if(m==='klondike')return t?t.up&&t.r===f.r+1&&color(t)!==color(f):f.r===13;
if(m==='freecell'){const empty=s.cols.filter((p,i)=>!p.length&&i!==b.i).length;const cap=(s.cells.filter(c=>!c).length+1)*2**empty;return c.length<=cap&&(!t||(t.r===f.r+1&&color(t)!==color(f)));}return false;}
function take(s,a){if(a.k==='col'){const p=s.cols[a.i],c=p.splice(a.j);if(p.length)top(p).up=true;return c;}if(a.k==='cell'){const c=s.cells[a.i];s.cells[a.i]=null;return[c];}if(a.k==='layout'){const c=s.layout[a.i];s.layout[a.i]=null;return[c];}if(a.k==='waste')return[s.waste.pop()];if(a.k==='found')return[s.found[a.i].pop()];return [];}
function finishSpider(s){for(const p of s.cols){while(p.length>=13){const c=p.slice(-13);if(c[0].r!==13||!run(c,true))break;s.completed.push(p.splice(-13));s.score+=100;if(p.length)top(p).up=true;}}}
function win(s){return s.mode==='spider'?s.completed.length===8:s.mode==='pyramid'||s.mode==='tripeaks'?s.layout.every(c=>!c):s.found.every(p=>p.length===13);}
function stockOK(s){if(s.mode==='klondike')return s.stock.length>0||s.waste.length>0;if(s.mode==='spider')return s.stock.length>=10&&s.cols.every(p=>p.length);return (s.mode==='pyramid'||s.mode==='tripeaks')&&s.stock.length>0;}
function action(s,a,b){if(win(s))return null;let n=clone(s);if(a.k==='deal'){if(!stockOK(s))return null;
if(s.mode==='klondike'){if(!n.stock.length){n.stock=n.waste.reverse();n.waste=[];n.redeals++;}else for(let i=0;i<n.option&&n.stock.length;i++)n.waste.push(n.stock.pop());}
else if(s.mode==='spider'){n.cols.forEach(p=>p.push(n.stock.pop()));finishSpider(n);}else{n.waste.push(n.stock.pop());n.combo=0;}
}else if(a.k==='king'){const c=source(s,a.a);if(s.mode!=='pyramid'||c.length!==1||c[0].r!==13)return null;n.removed.push(...take(n,a.a));n.score+=10;
}else {if(!canMove(s,a,b))return null;if(s.mode==='pyramid'){n.removed.push(...take(n,a),...take(n,b));n.score+=20;}
else if(s.mode==='tripeaks'){n.waste.push(...take(n,a));n.combo++;n.score+=10*n.combo;}
else {const c=take(n,a);if(a.k==='found')n.score=Math.max(0,n.score-10);if(b.k==='col')n.cols[b.i].push(...c);else if(b.k==='cell')n.cells[b.i]=c[0];else if(b.k==='found'){n.found[b.i].push(...c);n.score+=10;}if(s.mode==='spider')finishSpider(n);}}
n.moves++;return n;}
function sources(s){let a=[];s.cols.forEach((p,i)=>p.forEach((c,j)=>a.push({k:'col',i,j})));if(s.mode==='freecell')s.cells.forEach((_,i)=>a.push({k:'cell',i}));if(['klondike','pyramid'].includes(s.mode))a.push({k:'waste'});s.layout.forEach((_,i)=>a.push({k:'layout',i}));return a.filter(x=>selectable(s,x));}
function hints(s){if(win(s))return [];const a=sources(s),out=[];const m=s.mode;for(const x of a){const c=source(s,x),f=c[0];if(m==='pyramid'){if(f.r===13)out.push({a:{k:'king',a:x},p:100});for(const y of a)if(canMove(s,x,y))out.push({a:x,b:y,p:80+(x.k==='layout'?10:0)+(y.k==='layout'?10:0)});continue;}if(m==='tripeaks'){const b={k:'waste'};if(canMove(s,x,b))out.push({a:x,b,p:100});continue;}
const dest=s.cols.map((_,i)=>({k:'col',i}));if(m!=='spider')dest.push({k:'found',i:f.s});if(m==='freecell')s.cells.forEach((_,i)=>dest.push({k:'cell',i}));for(const b of dest){if(!canMove(s,x,b))continue;const reveal=x.k==='col'&&x.j>0&&!s.cols[x.i][x.j-1].up;const empty=b.k==='col'&&!s.cols[b.i].length;const trivial=empty&&x.k==='col'&&x.j===0; if(trivial)continue;out.push({a:x,b,p:b.k==='found'?100:reveal?85:b.k==='cell'?15:empty?25:60+(m==='spider'&&top(s.cols[b.i]).s===f.s?15:0)});}}
if(stockOK(s))out.push({a:{k:'deal'},p:10});return out.sort((a,b)=>b.p-a.p);}
function safeFoundation(s){if(!['klondike','freecell'].includes(s.mode))return null;return hints(s).find(h=>{if(h.b?.k!=='found')return false;const c=source(s,h.a)[0];return c.r<=2||s.found.every((p,i)=>i===c.s||p.length>=(i%2===c.s%2?c.r-2:c.r-1));})||null;}
function validate(s){if(!s||s.version!==1||!MODES.includes(s.mode))return false;try{const all=[...s.cols.flat(),...s.stock,...s.waste,...s.found.flat(),...s.cells.filter(Boolean),...s.layout.filter(Boolean),...s.removed,...s.completed.flat()];return all.length===(s.mode==='spider'?104:52)&&new Set(all.map(c=>c.id)).size===all.length&&all.every(c=>Number.isInteger(c.id)&&Number.isInteger(c.r)&&c.r>=1&&c.r<=13&&Number.isInteger(c.s)&&c.s>=0&&c.s<=3);}catch(e){return false;}}
const api={MODES,SUITS,clone,newGame,exposed,source,selectable,canMove,action,stockOK,win,hints,safeFoundation,validate};if(typeof module!=='undefined')module.exports=api;else g.BVSolRules=api;
})(typeof globalThis!=='undefined'?globalThis:this);

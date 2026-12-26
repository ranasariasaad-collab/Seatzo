'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=name=>fs.readFileSync(path.join(__dirname,'../frontend/public',name+'.js'),'utf8');
const section=(file,start,end)=>file.slice(file.indexOf(start),file.indexOf(end,file.indexOf(start)+start.length));
test('group recommendations never retain an actionable result after invalid inputs',()=>{
 const choices={innerHTML:'',replaceChildren(){this.innerHTML=''}},notes=[];
 const context=vm.createContext({$:()=>choices,note:t=>notes.push(t),busy:()=>new Set(),e:{stands:[{i:0,t:0,z:0,rowPrices:[1178],guide:{}}]},standInfo:()=>'',label:k=>k,rs:n=>'₹'+n,btn:(action,title,value)=>'<button data-a="'+action+'" data-v="'+value+'">'+title+'</button>',view:()=>''});
 vm.runInContext(section(source('demo-ui'),'function clearRecommendation()','function book()'),context);
 const valid=()=>context.recommend({count:'2',max:'3000',pref:'Value'});
 valid();assert.match(choices.innerHTML,/data-a="hold"/);
 for(const [count,max] of [['0','3000'],['-1','3000'],['9','3000'],['1.5','3000'],['2','-1'],['2',''],['','3000'],['2','0'],['2','NaN']]){
  valid();context.recommend({count,max,pref:'Value'});assert.equal(choices.innerHTML,'',`count=${count}, max=${max}`)
 }
 valid();context.clearRecommendation();assert.equal(choices.innerHTML,'')
});
test('split estimate uses the selected people and distributes odd rupees exactly',()=>{
 let detail,picker,output;const root={querySelector:s=>s==='.szSplit'?detail:null,append:el=>{detail=el;el.parentElement=root}};
 const ctx=vm.createContext({rs:n=>'₹'+n,motion:()=>false,Option:class{constructor(text,value){this.text=text;this.value=value}},document:{createElement:()=>{
  picker={value:'',add(){}};output={textContent:''};return {dataset:{},querySelector:s=>s==='select'?picker:output}
 }}});
 vm.runInContext(section(source('match-tools'),' function split(',' function route('),ctx);
 ctx.split(root,2356,1);assert.equal(output.textContent,'2 × ₹1178');
 picker.value='3';ctx.split(root,2356,1);assert.equal(output.textContent,'1 × ₹786 + 2 × ₹785');
 picker.value='1';ctx.split(root,2356,1);assert.equal(output.textContent,'1 × ₹2356');
 ctx.split(root,0,1);assert.equal(output.textContent,'1 × ₹0');
});

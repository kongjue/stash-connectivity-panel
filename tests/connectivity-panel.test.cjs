'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const {scriptFor,buildPanel,targets,services}=require('../scripts/build-connectivity-panel.cjs');
const root=path.resolve(__dirname,'..');
function run(source,mode='normal') {
    const calls=[], heads=[];
    return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(new Error('script did not finish')),2000);
        function req(method,options,cb) { calls.push([method,typeof options==='string'?options:options.url]); queueMicrotask(()=>mode==='both-timeout'?cb('timed out',null):cb(null,{status:403,headers:{}},'US')); }
        const $httpClient={get:(o,c)=>req('GET',o,c),post:(o,c)=>req('POST',o,c),head(o,c){heads.push(o);queueMicrotask(()=>(mode==='timeout'||mode==='both-timeout')?c('timed out',null):c(null,{status:mode==='http-error'?404:200}));}};
        const $done=result=>{clearTimeout(timer);resolve({result,calls,heads});};
        try{vm.runInNewContext(source,{$httpClient,$done,setTimeout,clearTimeout,console:{log(){}},Date});}catch(e){clearTimeout(timer);reject(e);}
    });
}
for(const s of services){
    test(`${s.id}: original detection preserved, one compact measurement`,async()=>{
        const original=fs.readFileSync(path.join(root,'unlock-checker/vendor/src/checks',s.id+'.js'),'utf8');
        const baseline=await run(original); const actual=await run(scriptFor(s.id));
        assert.deepEqual(actual.calls,baseline.calls);
        assert.match(actual.result.content,/^\d+ms \S+$/u);
        assert.ok(Array.from(actual.result.content).length<=16);
        assert.equal(actual.heads.length,1);
        assert.equal(actual.heads[0].url,targets[s.id][0][0]);
        assert.equal(actual.heads[0]['auto-cookie'],false);assert.equal(actual.heads[0]['auto-redirect'],false);assert.equal(actual.heads[0].timeout,s.id==='gemini'?8:4);
    });
}
test('country from flag, unknown not invented, bilingual region compact',()=>{
    const helper=fs.readFileSync(path.join(root,'unlock-checker/latency.js'),'utf8');
    const region=vm.runInNewContext(helper+'\nkkRegion');
    assert.equal(region('已完整解锁，🇺🇸US'),'🇺🇸US');
    assert.equal(region('Web + iOS 已解锁，🇯🇵JP'),'🇯🇵JP');
    assert.equal(region('🇺🇸USA'),'🇺🇸US');
    assert.equal(region('港澳台 已解锁 · 大陆 已解锁'),'双区');
    assert.equal(region('港澳台 不可用 · 大陆 已解锁'),'大陆');
    assert.equal(region('连接失败（区域状态未知：JP）'),'JP');
    assert.equal(region('不可用'),'未知');
});
test('latency shown before region even HTTP 404, no claim of availability',async()=>{let r=await run(scriptFor('apple'),'http-error');assert.match(r.result.content,/^\d+ms 🇺🇸US$/u);});
test('timeout still shows region',async()=>{let r=await run(scriptFor('apple'),'timeout');assert.equal(r.result.content,'超时 🇺🇸US');});
test('reproducible standalone override without proxy, rewrite or MITM',()=>{let p=buildPanel();assert.equal(p,fs.readFileSync(path.join(root,'Connectivity-Latency.stoverride'),'utf8'));assert.doesNotMatch(p,/^(http|rules|proxy-groups|mitm):/m);for(const s of services)assert.ok(p.includes(`kk-latency-${s.id}:\n    payload: |`));});

test('override uses 空空 category',()=>{assert.match(buildPanel(),/^category: 空空$/m);});

test('Gemini HEAD timeout falls back to measured GET response',async()=>{let r=await run(scriptFor('gemini'),'timeout');assert.match(r.result.content,/^~\d+ms 未知$/u);assert.equal(r.calls.length,1);});
test('Gemini both requests timeout is not falsely reported reachable',async()=>{let r=await run(scriptFor('gemini'),'both-timeout');assert.equal(r.result.content,'超时 未知');});

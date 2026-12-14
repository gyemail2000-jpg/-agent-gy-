import {test} from 'node:test';
import http from 'node:http';
import assert from 'node:assert/strict';
import {startLocalAgent} from '../scripts/local-agent-server.mjs';

test('Knot mode needs no HY token and never falls back to a different provider',async()=>{
  let called=0;
  const {server,origin}=await startLocalAgent({provider:'knot',knot:{agentId:'test-agent',webKey:'test-web-key'},port:0,databasePath:':memory:',fetcher:async()=>{called++;throw new Error('must not call HY');}});
  try{
    const config=await (await fetch(origin+'/api/knot')).json();
    assert.deepEqual(config,{enabled:true,agentId:'test-agent',webKey:'test-web-key'});
    assert.equal((await fetch(origin+'/api/knot',{method:'POST',body:'{}'})).status,405);
    assert.equal((await fetch(origin+'/api/agent',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:'{}'})).status,409);
    assert.equal(called,0);
    for(const route of ['/knot-agent-frame.html','/knot-agent-frame.js','/knot-agent.js'])assert.equal((await fetch(origin+route)).status,200);
  }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});

test('Dify mode needs no HY token, keeps Knot off and routes /api/agent to Dify',async()=>{
  let seen=null;
  const fetcher=async(url,options)=>{
    seen={url,body:JSON.parse(options.body)};
    return new Response('data: '+JSON.stringify({event:'message',answer:'Dify 本机连接成功',conversation_id:'conv-local'})+'\n\n',{status:200,headers:{'Content-Type':'text/event-stream'}});
  };
  const {server,origin}=await startLocalAgent({provider:'dify',dify:{apiKey:'app-test-key',baseUrl:'http://dify.test/v1'},port:0,databasePath:':memory:',fetcher});
  try{
    assert.deepEqual(await (await fetch(origin+'/api/knot')).json(),{enabled:false,agentId:'',webKey:''});
    const state=await (await fetch(origin+'/api/agent')).json();
    assert.equal(state.provider,'dify');
    assert.equal(state.configured,true);
    const body=JSON.stringify({sessionId:'11111111-2222-3333-4444-555555555555',query:'你好'});
    const post=extra=>fetch(origin+'/api/agent',{method:'POST',headers:{'Content-Type':'application/json',...extra},body});
    assert.equal((await post({origin:'https://attacker.example'})).status,403);
    assert.equal(seen,null);
    const ok=await post({origin});
    assert.equal(ok.status,200);
    assert.equal((await ok.json()).reply,'Dify 本机连接成功');
    assert.equal(seen.url,'http://dify.test/v1/chat-messages');
    assert.equal(seen.body.query,'你好');
    assert.equal((await post({origin})).status,429);
  }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});

test('Dify mode refuses to start without a key and rejects malformed configuration',async()=>{
  await assert.rejects(()=>startLocalAgent({provider:'dify',port:0,databasePath:':memory:'}),/Dify API Key/);
  await assert.rejects(()=>startLocalAgent({provider:'dify',dify:{apiKey:'app key with space'},port:0,databasePath:':memory:'}),/格式无效/);
  await assert.rejects(()=>startLocalAgent({provider:'dify',dify:{apiKey:'app-test-key',baseUrl:'not-a-url'},port:0,databasePath:':memory:'}),/接口地址无效/);
});

test('local server preserves routes and blocks cross-origin requests before model calls',async()=>{
  let called=0;
  const {server,origin}=await startLocalAgent({key:'test-only',port:0,databasePath:':memory:',fetcher:async()=>{called++;return Response.json({choices:[{message:{content:'本机连接成功'},finish_reason:'stop'}]});}});
  try{
    for(const route of ['/schemes/','/homepage/','/integrated/','/analysis/video/demo-1']){
      const r=await fetch(origin+route);assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/text\/html/);
    }
    assert.equal((await fetch(origin+'/missing-file.png')).status,404);
    assert.equal((await fetch(origin+'/api/unknown')).status,404);
    const badHost=await new Promise((resolve,reject)=>{http.get(origin+'/homepage/',{headers:{host:'attacker.example'}},r=>{r.resume();resolve(r.statusCode);}).on('error',reject);});
    assert.equal(badHost,403);
    const body=JSON.stringify({model:'hy3',messages:[{role:'user',content:'你好'}]});
    const post=extra=>fetch(origin+'/api/agent',{method:'POST',headers:{'Content-Type':'application/json',...extra},body});
    assert.equal((await post({origin:'https://attacker.example'})).status,403);
    assert.equal((await post({})).status,403);
    assert.equal(called,0);
    const ok=await post({origin});assert.equal(ok.status,200);assert.equal((await ok.json()).reply,'本机连接成功');
    assert.equal((await post({origin})).status,429);assert.equal(called,1);
  }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});

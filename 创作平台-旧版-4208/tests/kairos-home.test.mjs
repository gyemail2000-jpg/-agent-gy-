import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';

const root=new URL('../',import.meta.url);
function context(){
  const c=vm.createContext({URLSearchParams,Date,Set,structuredClone,location:{search:''},document:{addEventListener(){}},homePage(){return '';},adminPage(){return '';},uploadNav(){return '';},uploadContext(){return {key:'kairos',values:{title:'普通草稿'},files:{}};},uploadSession:{drafts:{}},uploadFieldList(){return [{key:'cooperation',default:'非独家播放'},{key:'cast',type:'repeat',minItems:1}];},UploadCatalog:{kairos:{}},demo:{albums:[]},esc:s=>String(s),ico:()=>''});
  vm.runInContext(readFileSync(new URL('public/kairos-home-data.js',root),'utf8'),c);
  vm.runInContext(readFileSync(new URL('public/kairos-home.js',root),'utf8'),c);
  return c;
}
test('all five activities have local images, specific rules and unique submission IDs',()=>{
  const c=context(),items=vm.runInContext('KAIROS_HOME_DATA.activities',c);
  assert.equal(items.length,5);assert.equal(new Set(items.map(a=>a.id)).size,5);
  for(const a of items){assert.equal(a.sections.length,3);assert.ok(a.sections[0].paragraphs.length>10);for(const key of ['image','banner'])assert.ok(existsSync(new URL('public'+a[key],root)));}
});
// Activity order is data-driven; never hardcode a challenge name in an assertion.
const escapeRe=value=>String(value).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const activityName=(c,index)=>vm.runInContext(`KAIROS_HOME_DATA.activities[${index}].name`,c);

test('challenge drafts retain their own fields when switching between challenges',()=>{
  const c=context();
  vm.runInContext(`location.search='?stageId='+KAIROS_HOME_DATA.activities[0].id;uploadContext('kairos').values.title='挑战草稿';`,c);
  vm.runInContext(`location.search='?stageId='+KAIROS_HOME_DATA.activities[1].id;`,c);
  assert.equal(vm.runInContext(`uploadContext('kairos').values.title`,c),undefined);
  assert.equal(vm.runInContext(`uploadContext('kairos').values.cooperation`,c),'非独家播放');
  vm.runInContext(`location.search='?stageId='+KAIROS_HOME_DATA.activities[0].id;`,c);
  assert.equal(vm.runInContext(`uploadContext('kairos').values.title`,c),'挑战草稿');
  assert.match(vm.runInContext(`uploadNav(uploadContext('kairos'))`,c),new RegExp(escapeRe(activityName(c,0))));
});
test('joined filter excludes draft-only and unrelated albums',()=>{
  const c=context();
  vm.runInContext(`kairosHomeState.joinedOnly=true;demo.albums=[{status:'草稿',fields:{stageId:KAIROS_HOME_DATA.activities[0].id}}];`,c);
  assert.match(vm.runInContext('kairosChallengeCards()',c),/暂无参与/);
  vm.runInContext(`demo.albums.push({status:'审核中',fields:{stageId:KAIROS_HOME_DATA.activities[0].id}})`,c);
  assert.match(vm.runInContext('kairosChallengeCards()',c),new RegExp(escapeRe(activityName(c,0))));
  assert.doesNotMatch(vm.runInContext('kairosChallengeCards()',c),new RegExp(escapeRe(activityName(c,1))));
});

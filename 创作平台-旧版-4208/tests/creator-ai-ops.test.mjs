import {beforeEach, test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {albums, currentAlbum, introOf, applyIntro, operate} from '../public/creator-ai-ops.js';

const ctx = vm.createContext({document:{addEventListener(){}},adminPage(){},wireSpacePage(){}});
for(const file of ['upload-catalog.js','upload-forms.js']) {
  vm.runInContext(readFileSync(new URL('../public/'+file,import.meta.url),'utf8'),ctx);
}
Object.assign(globalThis,vm.runInContext('({UploadCatalog,uploadFieldList,uploadValidate})',ctx));

let draft, published, state;
beforeEach(()=>{
  draft={id:'a',title:'水浒故事',status:'草稿',fields:{intro:'旧简介'}};
  published={id:'b',title:'另一部',status:'已上架',plays:37,review:'待签署合同'};
  state={key:'kairos',record:draft,values:{intro:'未保存的简介',subtitle:'手写副标题'},dirty:true};
  Object.assign(globalThis,{
    currentMode:'kairos',location:new URL('http://127.0.0.1/kairos/list/edit?cid=a'),
    document:{querySelector:()=>null},uploadSession:{active:state,drafts:{'kairos:a':state}},
    kmRecords:()=>[draft,published],
  });
});
test('only matches a current album in the current space',()=>{
  assert.deepEqual(currentAlbum(),{id:'a',title:'水浒故事',status:'草稿'});
  location.pathname='/kairos/analysis/cid/b';
  assert.equal(currentAlbum().id,'b');
  location.pathname='/homepage';
  assert.equal(currentAlbum(),null);
  globalThis.currentMode='self';
  assert.deepEqual(albums(),[]);
  assert.throws(()=>applyIntro('a','未保存的简介','改动'));
});
test('confirmation respects live edits, status and catalog limit; only intro changes',()=>{
  assert.equal(introOf('a'),'未保存的简介');
  assert.throws(()=>applyIntro('a','旧简介','改动'));
  assert.throws(()=>applyIntro('a',introOf('a'),'文'.repeat(151)));
  assert.throws(()=>applyIntro('b','','改动'));
  assert.equal(draft.fields.intro,'旧简介');
  location.pathname='/homepage';
  assert.match(applyIntro('a',introOf('a'),'新简介').text,/刷新/);
  assert.deepEqual(draft.fields,{intro:'新简介'});
  assert.deepEqual(state.values,{intro:'新简介',subtitle:'手写副标题'});
  assert.equal(draft.status,'草稿');
});
test('checks cached fields and reports only available demo statistics',()=>{
  assert.match(operate('review','a').text,/待完善/);
  assert.doesNotMatch(operate('review','a').text,/副标题|内容简介/);
  assert.match(operate('review').text,/待签约/);
  assert.match(operate('insights').text,/累计播放 37 次/);
  assert.doesNotMatch(operate('insights','a').text,/37/);
});
test('filters challenges by dates and theme and never hardcodes a signed customer URL',()=>{
  const active={start:'2020-01-01',end:'2099-01-01'};
  globalThis.KAIROS_HOME_DATA={activities:[
    {...active,id:'expired',title:'水浒',end:'2021-01-01'},
    {...active,id:'active',title:'水浒'},
    {...active,id:'unrelated',title:'红楼梦'}
  ]};
  assert.deepEqual(operate('activities','a').links.map(l=>l.href),['/kairos/challenge?stageId=active']);
  assert.equal(operate('human').links[0].href,'https://mp.v.qq.com/homepage?space=kairos');
});

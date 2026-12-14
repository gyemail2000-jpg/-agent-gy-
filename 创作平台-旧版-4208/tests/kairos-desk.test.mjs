import {test} from 'node:test';
import assert from 'node:assert/strict';

globalThis.document={addEventListener(){}};
globalThis.window={centerInsights:()=>''};
globalThis.esc=x=>String(x).replaceAll('<','&lt;');
globalThis.UploadCatalog={kairos:{}};
globalThis.uploadFieldList=()=>[];
globalThis.uploadValidate=()=>[];
const {kairosDesk}=await import('../public/center-kairos-desk.js');
const feature=list=>kairosDesk(list,'',{querySelector:()=>null}).split('</section>')[0];

test('no draft offers a new album and no draft navigation',()=>{
  const view=feature([{status:'已上架',title:'旧作品',id:'old'}]);
  assert.match(view,/新建专辑/);
  assert.doesNotMatch(view,/data-kd-step|data-ai-album|旧作品/);
});
test('latest draft links to its own editor and AI without changing the album',()=>{
  const list=Object.freeze([
    Object.freeze({id:'older',status:'草稿',title:'旧稿',updated:'2026-09-10'}),
    Object.freeze({id:'kairos-demo-0',status:'草稿',title:'山野来信',updated:'2026-09-11',image:'original.jpg',intro:'自定义简介'})
  ]);
  const view=feature(list);
  assert.match(view,/cid=kairos-demo-0/);
  assert.match(view,/data-ai-album="kairos-demo-0"/);
  assert.match(view,/mountain-letter.webp/);
  assert.match(view,/自定义简介/);
  assert.match(view,/下一部草稿/);
  assert.equal(list[1].image,'original.jpg');
});
test('a user album with the same title keeps its own cover and gets no invented synopsis',()=>{
  const view=feature([{id:'own',status:'草稿',title:'山野来信',image:'my-cover.jpg'}]);
  assert.match(view,/my-cover.jpg/);
  assert.doesNotMatch(view,/mountain-letter|林夏|data-kd-step/);
});

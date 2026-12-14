import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rankingContext,rankingPage} from '../public/center-ranking.js';

const route = query=>({pathname:'/homepage',search:'?space=kairos&tool=hot'+query});

test('题材榜数据包含当前名次、核心创意和代表作，离开榜单即清空',()=>{
  const {label,text}=rankingContext(route(''));
  assert.equal(label,'火龙题材综合榜');
  assert.match(text,/第1名.*玄幻修仙.*6,850.*新上34部.*师徒反差.*原来我早就无敌了/);
  assert.match(text,/第2名.*穿越重生.*6,240/);
  assert.equal(rankingContext({pathname:'/homepage',search:'?space=kairos&tool=assistant'}),null);
  assert.equal(rankingContext({...route(''),pathname:'/kairos/list'}),null);
});

test('切换榜单和题材时，助手的数据顺序、指标及数量与表格一致',t=>{
  globalThis.document={body:{dataset:{space:'kairos'}}};
  t.after(()=>{delete globalThis.document;delete globalThis.location;});
  for(let board=0;board<8;board++) {
    const filters=board>=3&&board<=6 ? [0,1,2,3,4] : [0];
    for (const genre of filters) {
      globalThis.location=route('&board='+board+'&genre='+genre);
      const {text}=rankingContext();
      const rows=text.split('\n').slice(2);
      const table=rankingPage().split(/class="rk-row rk-(?:theme|work|ip)"/).slice(1);
      assert.ok(table.length);
      assert.equal(rows.length,table.length);
      table.forEach((row,index)=>{
        const [,name]=row.match(/class="rk-info"><strong>([^<]+)/);
        const [,metric]=row.match(/class="rk-num"><strong>([^<]+)/);
        assert.ok(rows[index].startsWith('第'+(index+1)+'名'));
        assert.ok(rows[index].includes(name));
        assert.ok(rows[index].includes(metric));
      });
    }
  }
});

test('详情只引用当前标签页的分析，不推测示意曲线中的数值',()=>{
  const detail=view=>rankingContext(route('&topic=6&view='+view));
  assert.match(detail(0).text,/无逐日数值/);
  assert.match(detail(2).label,/玄幻修仙.*观众分析/);
  assert.match(detail(2).text,/25–34 岁 33%/);
  assert.doesNotMatch(detail(3).text,/观众年龄分布/);
  assert.match(detail(3).text,/师徒反差 41%/);
});

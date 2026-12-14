import {themes} from './center-ranking.js';

const questions = {
  历史古代: ['让小吏卷入朝堂争斗，从哪桩小事开场？', '穿越者的现代常识，何时会害了他？'],
  古风爱情: ['替嫁第一夜，要让两人都知道真相吗？', '一对冤家会为谁第一次并肩而战？'],
  宫斗宅斗: ['重生复仇的女主，为什么要救仇人？', '争家产的姐妹，怎样让观众两边都心疼？'],
  先婚后爱: ['契约到期，谁先开口挽留更动人？', '哪条婚约最容易暴露一方的暗恋？'],
  家庭温情: ['母女和解，能从一件旧物写起吗？', '一家人都在隐瞒的好消息，会是什么？'],
  都市世情: ['前任成了同事，重逢那场戏怎么写？', '升职机会只有一个，好友之间怎么选？'],
  玄幻修仙: ['每次突破都失去一段记忆，主角还练吗？', '师父失去修为，徒弟会接手宗门吗？'],
  穿越重生: ['穿书后救了反派，谁的命运先改变？', '回到创业前夜，主角还会选原来的搭档吗？']
};

function themeDiscussion([tag], offset) {
  const choices = questions[tag] || ['怎样开场能让观众记住主角？'];
  const title = choices[offset % choices.length];
  return {tag, title, prompt: `讨论一下「${tag}」题材。${title}`};
}

export function discussions(ctx, offset = 0) {
  const result = [];
  const topic = themes[ctx?.topic];
  if (topic) result.push(themeDiscussion(topic, offset));
  else if (ctx?.book || ctx?.album) {
    const choices = ctx.book
      ? ['主角最信任的人，为什么会站到对面？', '打破这个世界的规则，要付出什么代价？', '谁来讲这个故事，能把秘密留到最后？']
      : ['简介里该先点出冲突，还是藏个悬念？', '第一场戏先给出结局，会更吸引人吗？', '哪种场景最适合做这部作品的封面？'];
    const title = choices[offset % choices.length];
    result.push({tag: ctx.book ? '世界书' : '我的专辑', title,
      prompt: `讨论一下「${ctx.label}」的创作方向。${title}`});
  }
  // Follow the demo's rising themes board after the contextual question.
  const pool = themes.filter(theme => theme !== topic).sort((a, b) => b[3] - a[3]);
  const count = Math.min(3 - result.length, pool.length);
  for (let i = 0; i < count; i++) {
    const index = offset * count + i;
    result.push(themeDiscussion(pool[index % pool.length], Math.floor(index / pool.length)));
  }
  return result;
}

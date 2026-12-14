// Read the local editor's rules without opening it or changing its active draft.
export function draftErrors(album) {
  const values = {...album, ...album.fields};
  for (const field of uploadFieldList(UploadCatalog.kairos)) {
    if (values[field.key] === undefined && field.default !== undefined) {
      values[field.key] = field.default;
    }
    if (field.type === 'repeat' && !Array.isArray(values[field.key])) {
      values[field.key] = Array.from({length: field.minItems ?? 1}, () => ({}));
    }
  }
  const files = Object.fromEntries(Object.entries(album.files || {}).map(
    ([key, value]) => [key, Array.isArray(value) ? value : [value]]
  ));
  return uploadValidate({key:'kairos', values, files});
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
}

function nextStep(album) {
  const id = encodeURIComponent(album.id);
  const edit = label => `<a href="/kairos/list/edit?cid=${id}">${label}</a>`;
  if (album.review === '未通过') {
    return {order:0, message:'资料审核未通过。当前记录没有具体原因，请核对专辑资料。', action:edit('核对资料')};
  }
  if (album.review === '待签署合同') {
    return {
      order:1, message:'待签署合同。签署前暂不能上传正片。',
      action:`<button type="button" data-km="contract" data-id="${escapeHTML(album.id)}">查看签约状态</button>`
    };
  }
  if (album.status !== '草稿') return;
  const errors = draftErrors(album);
  if (!errors.length) {
    return {order:2, message:'草稿已通过本机表单检查，可以复核后提交。', action:edit('复核草稿')};
  }
  const items = errors.map(e => `<li>${escapeHTML(e.message)}</li>`).join('');
  return {
    order:3, message:`草稿待完善。先检查${errors[0].message}。`, action:edit('完善草稿'),
    details:`<details><summary>查看全部 ${errors.length} 项</summary><ul>${items}</ul></details>`
  };
}

export function reviewAlbums() {
  if (typeof currentMode === 'undefined' || currentMode !== 'kairos') {
    return '<section class="ar-review"><p>请先切换到火龙漫剧空间。</p></section>';
  }
  const albums = kmRecords();
  if (!albums.length) {
    return '<section class="ar-review"><p>还没有漫剧专辑。保存草稿后，可以在这里检查待补资料。</p><a href="/kairos/album/create">新建专辑</a></section>';
  }
  const rows = albums.map(album => ({title:album.title, step:nextStep(album)}))
    .filter(row => row.step).sort((a,b) => a.step.order - b.step.order);
  const list = rows.map(({title, step}) =>
    `<li><div><strong>${escapeHTML(title)}</strong><p>${escapeHTML(step.message)}</p>${step.details || ''}</div>${step.action}</li>`).join('');
  return `<section class="ar-review" aria-label="专辑待办">
    <p>已检查 ${albums.length} 个专辑，${rows.length ? `${rows.length} 个需要处理` : '暂无待办'}。仅检查本机演示记录，未上传资料。</p>
    ${rows.length ? `<ul>${list}</ul>` : '<a href="/kairos/list">查看全部专辑</a>'}
  </section>`;
}

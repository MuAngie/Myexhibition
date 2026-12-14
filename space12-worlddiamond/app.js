const $ = selector => document.querySelector(selector);
const ids = Object.keys(photos).map(Number);
const unitOf = id => units.findLastIndex(unit => id >= unit.start);
const padded = n => String(n).padStart(2, '0');
const thumb = id => `<img src="assets/s${id}.webp" loading="lazy" alt="${photos[id]}">`;

function arrows(parent, move) {
  $(parent + ' .prev').onclick = () => move(-1);
  $(parent + ' .next').onclick = () => move(1);
}

const sections = [...document.querySelectorAll('main section')];
function highlight() {
  const edge = $('.mast').offsetHeight + 90;
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const current = atEnd ? sections.at(-1) : sections.findLast(section => section.getBoundingClientRect().top <= edge);
  document.querySelectorAll('nav a').forEach(a => {
    if (a.hash === '#' + current?.id) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', highlight, { passive:true });
highlight();

// 封面可手动换件，点展品直达它的故事。
const covers = [
  [7188, '明', '镶宝石金带饰'],
  [7152, '2009', '章鱼银手镯'],
  [7182, '尼泊尔', '供盘'],
  [7125, '约 1946', '熔岩手镯']
];
let cover = 0;
function showCover(step) {
  cover = (cover + step + covers.length) % covers.length;
  const [id, date, name] = covers[cover];
  $('.jewel').dataset.piece = id;
  $('.jewel').setAttribute('aria-label', '读' + name + '的故事');
  $('.jewel img').src = `assets/${id}.webp`;
  $('.jewel img').alt = name;
  $('#caption').innerHTML = `<small>${date} ·</small>${name}`;
}
arrows('.showcase', showCover);
showCover(0);
$('.jewel').onclick = $('#caption').onclick = () => read(stories.find(s => s.photo === covers[cover][0]));

const dust = $('.dust');
for (let i = 0; i < 165; i++) {
  const speck = document.createElement('i');
  const size = .5 + Math.random() * 1.4;
  speck.style.cssText = `width:${size}px;height:${size}px;left:${Math.random()*100}%;top:${Math.random()*100}%;opacity:${Math.random()*.5}`;
  dust.append(speck);
}

// 单元、展签与延伸阅读。
units.forEach(({ name, line, cover }, i) => {
  $('#filter').add(new Option(i ? padded(i) + ' ' + name : name, i));
  if (!i) return;
  const button = document.createElement('button');
  button.innerHTML = `<img src="assets/${cover}.webp" alt=""><span><i>${padded(i)}</i>${name}</span>`;
  button.setAttribute('aria-label', name + '，' + line);
  button.onclick = () => read(stories.find(s => unitOf(s.photo) === i));
  $('.units').append(button);
});

let currentStory;
function read(story, scroll = true) {
  currentStory = story;
  const { photo, title, piece, date, text, question, answer, source, extra, label, zoom } = story;
  const unit = unitOf(photo);
  const chapters = stories.filter(s => unitOf(s.photo) === unit);
  const related = [];
  if (label) related.push(`<button data-photo="${label}">看现场展签</button>`);
  if (source) {
    const met = typeof source === 'number';
    const url = met ? 'https://www.metmuseum.org/art/collection/search/' + source : source;
    const title = met ? '大都会馆藏' : photo === 7188 ? '上博资料' : '艺术家访谈';
    related.push(`<a href="${url}" target="_blank" rel="noopener">${title} ↗</a>`);
  }
  if (extra) related.push(`<a href="${extra[1]}" target="_blank" rel="noopener">${extra[0]} ↗</a>`);
  $('#reading').innerHTML = `
    <button class="detail" data-photo="${photo}" aria-label="查看${piece}大图">
      <img src="assets/${photo}.webp" style="--zoom:${zoom || 1}" alt="${photos[photo]}">
      <svg><use href="#zoom"/></svg>
    </button>
    <div>
      <p class="kicker">${padded(unit)}　${units[unit].name} · ${units[unit].line} <span lang="en">${units[unit].english}</span></p>
      <h3>${title}</h3>
      <p class="piece">${piece}</p>
      <p class="date">${date}</p>
      <p class="prose">${text}</p>
      <details><summary>${question}</summary><p>${answer}</p></details>
      <div class="links">${related.join('')}</div>
    </div>`;
  document.querySelectorAll('.units button').forEach((el, i) => el.setAttribute('aria-pressed', i+1 === unit));
  $('.story-nav .next span').textContent = story === stories.at(-1) ? '展后回望' : '下一篇';
  $('#sequence').innerHTML = chapters.map(s => `<button aria-pressed="${s === story}" aria-label="${s.title}" title="${s.title}">${thumb(s.photo)}</button>`).join('');
  [...$('#sequence').children].forEach((button,i) => button.onclick = () => {
    read(chapters[i]);
    $('#sequence').children[i].focus({ preventScroll:true });
  });
  if (scroll) $('#reading').scrollIntoView();
}
arrows('.story-nav', step => {
  const next = stories.at(stories.indexOf(currentStory) + step);
  if (next) read(next);
  else $('#echoes').scrollIntoView();
});
read(stories[0], false);

$('#shadow-view').onclick = e => {
  const isolated = $('#shadow-photos').classList.toggle('isolated');
  e.currentTarget.setAttribute('aria-pressed', isolated);
  e.currentTarget.textContent = isolated ? '看完整照片' : '只看影子';
};

// 按拍摄顺序浏览。翻到大图后仍沿用筛选结果。
const pageSize = 24;
const storyFor = id => currentStory.label === id ? currentStory : stories.find(s => s.photo === id || s.label === id);
let matches = ids;
let page = 0;
function showPage(number) {
  page = number;
  const visible = matches.slice(page * pageSize, (page + 1) * pageSize);
  $('.gallery').innerHTML = visible.map(id => {
    const mark = storyFor(id) ? '<svg aria-label="有展品故事"><use href="#star"/></svg>' : '';
    return `<button data-photo="${id}">${thumb(id)}${mark}<span aria-hidden="true">${photos[id]}</span></button>`;
  }).join('')
    || '<p>没有匹配的照片，换个关键词或单元试试。</p>';
  $('#total').textContent = matches.length + ' 张照片';
  $('.pages').hidden = matches.length <= pageSize;
  $('.pages .prev').disabled = page === 0;
  $('.pages .next').disabled = (page + 1) * pageSize >= matches.length;
  $('#page').textContent = padded(page+1) + ' / ' + padded(Math.ceil(matches.length / pageSize));
}
function filterPhotos() {
  const filter = Number($('#filter').value);
  const term = $('#search').value.trim().toLowerCase();
  matches = ids.filter(id => {
    const story = storyFor(id);
    const caption = `img_${id}.jpg ${photos[id]} ${story?.piece || ''} ${story?.title || ''}`;
    return (filter < 0 || unitOf(id) === filter) && caption.includes(term);
  });
  showPage(0);
}
$('#filter').onchange = $('#search').oninput = filterPhotos;
arrows('.pages', step => {
  showPage(page + step);
  $('#album').scrollIntoView();
});
filterPhotos();

const viewer = $('#viewer');
const stage = $('.stage');
const full = $('.stage img');
let group, index;
function showPhoto(step) {
  index = (index + step + group.length) % group.length;
  const id = group[index];
  stage.classList.remove('large');
  $('#magnify').textContent = '放大';
  $('#original').href = `reference/IMG_${id}.JPG`;
  $('#read-photo').hidden = !storyFor(id);
  $('#position').textContent = `${index+1} / ${group.length}　IMG_${id}`;
  $('#description').textContent = full.alt = photos[id];
  full.src = `assets/${id}.webp`;
  $('#viewer .turn').querySelectorAll('button').forEach(b => b.disabled = group.length === 1);
}
document.addEventListener('click', e => {
  const button = e.target.closest('[data-photo]');
  if (!button) return;
  const trio = button.closest('.triptych');
  group = trio ? [...trio.querySelectorAll('button')].map(b => Number(b.dataset.photo))
    : button.closest('.gallery') ? matches : ids;
  index = group.indexOf(Number(button.dataset.photo));
  showPhoto(0);
  viewer.showModal();
});
arrows('#viewer', showPhoto);
$('#read-photo').onclick = () => {
  viewer.close();
  read(storyFor(group[index]));
};
viewer.onkeydown = e => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    showPhoto(e.key === 'ArrowRight' ? 1 : -1);
  }
};
function zoom(x = .5, y = .5) {
  const large = stage.classList.toggle('large');
  $('#magnify').textContent = large ? '适应屏幕' : '放大';
  stage.scrollLeft = x * stage.scrollWidth - stage.clientWidth / 2;
  stage.scrollTop = y * stage.scrollHeight - stage.clientHeight / 2;
}
$('#magnify').onclick = () => zoom();
stage.onclick = e => {
  const rect = stage.getBoundingClientRect();
  const ratio = Math.min(rect.width / full.naturalWidth, rect.height / full.naturalHeight);
  zoom(.5 + (e.clientX - rect.left - rect.width/2) / (full.naturalWidth*ratio),
       .5 + (e.clientY - rect.top - rect.height/2) / (full.naturalHeight*ratio));
};
let startX;
stage.ontouchstart = e => startX = e.touches.length === 1 ? e.touches[0].clientX : null;
stage.ontouchend = e => {
  if (startX == null || stage.classList.contains('large')) return;
  const dx = e.changedTouches[0].clientX - startX;
  if (Math.abs(dx) > 55) showPhoto(dx < 0 ? 1 : -1);
};
document.querySelectorAll('.dismiss').forEach(button => button.onclick = () => button.closest('dialog').close());

// 沿用展览墙的手记格式，单独复制本目录时也可离线使用。
const key = 'exhibition-experience-feelings-v1';
const note = $('#note');
const saved = $('#saved');
const getStore = () => JSON.parse(localStorage.getItem(key) || '{}');
$('#write').onclick = $('#reflect').onclick = () => {
  try {
    note.value = getStore().worlddiamond?.text || '';
  } catch {
    saved.textContent = '浏览器未开放本地存储，请自行复制留存';
  }
  $('#notes').showModal();
  note.focus();
};
note.oninput = () => {
  try {
    const store = getStore();
    store.worlddiamond = { text:note.value, updatedAt:new Date().toISOString() };
    localStorage.setItem(key, JSON.stringify(store));
    saved.textContent = '已保存在当前浏览器';
  } catch {
    saved.textContent = '保存失败，请自行复制留存';
  }
};

(async function () {
  let data = null;

  try {
    const res = await fetch('./characters/data.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    data = await res.json();
  } catch (err) {
    // 本地直接双击打开 index.html 时，回退使用内置数据
    data = window.FALLBACK_WUXIA_DATA;
  }

  if (!data) return;

  // Populate header metadata
  document.getElementById('site-title').textContent = data.meta.title;
  document.getElementById('site-subtitle').textContent = data.meta.subtitle;
  document.getElementById('site-tagline').textContent = data.meta.tagline;
  document.getElementById('site-meta-version').textContent = `${data.meta.version} · 更新于 ${data.meta.updatedAt}`;

  // Tab switching
  const navBtns = document.querySelectorAll('.nav-btn');
  const panels = document.querySelectorAll('.tab-panel');
  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      navBtns.forEach(b => b.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    });
  });

  // Render Characters
  const charGrid = document.getElementById('character-grid');
  const filterBtns = document.querySelectorAll('.filter-btn');

  function renderCharacters(filter) {
    const list = filter === 'all'
      ? data.characters
      : data.characters.filter(c => c.category === filter);

    charGrid.innerHTML = list.map(c => `
      <article class="char-card" data-id="${c.id}">
        <div class="char-banner">
          <img src="${c.image}" alt="${c.name}" loading="lazy" />
          <span class="char-role-badge" style="border-left: 3px solid ${c.themeColor || '#9b2c2c'}">${c.role}</span>
        </div>
        <div class="char-body">
          <div class="char-title-row">
            <h3 class="char-name">${c.name}</h3>
            <span class="char-epithet">${c.epithet} · ${c.age}</span>
          </div>
          <div class="char-meta">${c.sect} ｜ ${c.weapon}</div>
          <p class="char-summary">${c.summary}</p>
          <div class="tag-list">
            ${c.tags.map(t => `<span class="tag">${t}</span>`).join('')}
          </div>
        </div>
      </article>
    `).join('');

    charGrid.querySelectorAll('.char-card').forEach(card => {
      card.addEventListener('click', () => {
        const charObj = data.characters.find(x => x.id === card.dataset.id);
        if (charObj) openModal(charObj);
      });
    });
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderCharacters(btn.dataset.filter);
    });
  });
  renderCharacters('all');

  // Character Modal
  const modal = document.getElementById('char-modal');
  const modalBody = document.getElementById('modal-body');
  const modalClose = document.getElementById('modal-close');

  function openModal(c) {
    modalBody.innerHTML = `
      <img class="modal-hero-img" src="${c.image}" alt="${c.name}" />
      <div class="modal-content">
        <div class="modal-header">
          <h3>${c.name}</h3>
          <span class="char-epithet">${c.epithet} · ${c.age}</span>
          <span class="tag">${c.role}</span>
        </div>
        <div class="modal-grid">
          <div><strong>所属势力：</strong>${c.sect}</div>
          <div><strong>随身兵器：</strong>${c.weapon}</div>
        </div>
        <div class="modal-section">
          <h4>人物剪影</h4>
          <p>${c.summary}</p>
        </div>
        <div class="modal-section">
          <h4>身世背景</h4>
          <p>${c.background}</p>
        </div>
        <div class="modal-section">
          <h4>武学特色</h4>
          <p>${c.martialArts}</p>
        </div>
        <div class="modal-section">
          <h4>宿命与弧光</h4>
          <p>${c.arc}</p>
        </div>
      </div>
    `;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  // Render Factions
  const factionGrid = document.getElementById('faction-grid');
  factionGrid.innerHTML = data.factions.map(f => `
    <article class="faction-card">
      <h3>${f.name}</h3>
      <div class="faction-meta">${f.location} · ${f.leader} · ${f.style}</div>
      <p class="faction-desc">${f.desc}</p>
    </article>
  `).join('');

  // Render Chapters
  const chapterList = document.getElementById('chapter-list');
  const chapterReader = document.getElementById('chapter-reader');

  function renderChapter(ch) {
    const paragraphs = ch.content.split(/\n+/).filter(Boolean).map(p => `<p>${p}</p>`).join('');
    chapterReader.innerHTML = `
      <h3 class="reader-title">${ch.title}</h3>
      <div class="reader-meta">${ch.stage} ｜ ${ch.characters} ｜ ${ch.summary}</div>
      <div class="reader-content">${paragraphs}</div>
    `;
  }

  chapterList.innerHTML = data.chapters.map((ch, idx) => `
    <button class="chapter-item ${idx === 0 ? 'active' : ''}" data-id="${ch.id}">
      <span class="chapter-item-title">${ch.title}</span>
      <span class="chapter-item-meta">${ch.stage} · ${ch.characters}</span>
    </button>
  `).join('');

  chapterList.querySelectorAll('.chapter-item').forEach(btn => {
    btn.addEventListener('click', () => {
      chapterList.querySelectorAll('.chapter-item').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const ch = data.chapters.find(x => x.id === btn.dataset.id);
      if (ch) renderChapter(ch);
    });
  });

  if (data.chapters.length > 0) {
    renderChapter(data.chapters[0]);
  }
})();

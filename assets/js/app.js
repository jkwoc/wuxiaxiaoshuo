(async function () {
  async function fetchJSON(url) {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
    return res.json();
  }

  async function fetchText(url) {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
    return res.text();
  }

  // 1. Tab switching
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

  // 2. Load site metadata
  try {
    const meta = await fetchJSON('./meta.json');
    document.getElementById('site-title').textContent = meta.title;
    document.getElementById('site-subtitle').textContent = meta.subtitle;
    document.getElementById('site-tagline').textContent = meta.tagline;
    document.getElementById('site-meta-version').textContent = `${meta.version} · 更新于 ${meta.updatedAt}`;
  } catch (e) {
    console.warn('meta.json load skipped:', e);
  }

  // 3. 正文连载（纲举目张）
  const novelTocEl = document.getElementById('novel-toc');
  const novelReaderEl = document.getElementById('novel-reader');
  const novelStatsEl = document.getElementById('novel-stats');
  const flatSections = [];
  const novelTextCache = {};

  try {
    const novelIndex = await fetchJSON('./novel/index.json');
    if (novelIndex && Array.isArray(novelIndex.volumes)) {
      novelStatsEl.textContent = `共 ${novelIndex.totalChapters} 章 · ${novelIndex.totalSections} 节`;

      novelTocEl.innerHTML = novelIndex.volumes.map(vol => `
        <div class="toc-volume">
          <div class="toc-vol-header">${vol.title}</div>
          <p class="toc-vol-outline">${vol.outline || ''}</p>
          ${vol.chapters.map(ch => {
            const secHtml = ch.sections.map(sec => {
              flatSections.push({ volTitle: vol.title, chTitle: ch.title, ...sec });
              return `
                <button class="toc-sec-btn" data-sec-id="${sec.id}">
                  <span class="toc-sec-title">${sec.title}</span>
                  <span class="toc-sec-meta">${sec.wordCount ? sec.wordCount + ' 字' : ''}</span>
                </button>
              `;
            }).join('');
            return `
              <div class="toc-chapter">
                <button class="toc-chapter-toggle" type="button">
                  <span>${ch.title}</span>
                  <span>▾</span>
                </button>
                ${ch.outline ? `<div class="toc-chapter-outline">${ch.outline}</div>` : ''}
                <div class="toc-sections">${secHtml}</div>
              </div>
            `;
          }).join('')}
        </div>
      `).join('');

      novelTocEl.querySelectorAll('.toc-chapter-toggle').forEach(btn => {
        btn.addEventListener('click', () => btn.parentElement.classList.toggle('collapsed'));
      });

      async function loadSectionByIndex(idx) {
        if (idx < 0 || idx >= flatSections.length) return;
        const sec = flatSections[idx];

        novelTocEl.querySelectorAll('.toc-sec-btn').forEach(b => {
          b.classList.toggle('active', b.dataset.secId === sec.id);
        });

        novelReaderEl.innerHTML = '<div class="reader-loading">正在展开卷轴……</div>';

        let rawText = novelTextCache[sec.file];
        if (!rawText) {
          try {
            rawText = await fetchText(`./novel/${sec.file}`);
          } catch (err) {
            rawText = '正文加载失败，请确认文件已上传至 novel/ 文件夹。';
          }
          novelTextCache[sec.file] = rawText;
        }

        const paragraphs = rawText
          .split(/\r?\n+/)
          .map(line => line.trim())
          .filter(Boolean)
          .map(line => `<p>${line}</p>`)
          .join('');

        const charsHtml = (sec.characters || []).map(name => `<span class="tag">${name}</span>`).join('');

        novelReaderEl.innerHTML = `
          <div class="novel-breadcrumb">${sec.volTitle} ／ ${sec.chTitle}</div>
          <h3 class="novel-section-title">${sec.title}</h3>
          <div class="novel-summary-box">
            <div><strong>本节提要：</strong>${sec.summary || ''}</div>
            ${charsHtml ? `<div class="novel-chars-row"><strong>出场人物：</strong>${charsHtml}</div>` : ''}
          </div>
          <div class="novel-body">${paragraphs}</div>
          <div class="novel-nav-footer">
            <button class="pager-btn" id="prev-sec-btn" ${idx === 0 ? 'disabled' : ''}>← 上一节</button>
            <button class="pager-btn" id="next-sec-btn" ${idx === flatSections.length - 1 ? 'disabled' : ''}>下一节 →</button>
          </div>
        `;

        const prevBtn = document.getElementById('prev-sec-btn');
        const nextBtn = document.getElementById('next-sec-btn');
        if (prevBtn) prevBtn.addEventListener('click', () => { loadSectionByIndex(idx - 1); window.scrollTo({ top: 180, behavior: 'smooth' }); });
        if (nextBtn) nextBtn.addEventListener('click', () => { loadSectionByIndex(idx + 1); window.scrollTo({ top: 180, behavior: 'smooth' }); });
      }

      novelTocEl.querySelectorAll('.toc-sec-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = flatSections.findIndex(s => s.id === btn.dataset.secId);
          if (idx !== -1) loadSectionByIndex(idx);
        });
      });

      if (flatSections.length > 0) loadSectionByIndex(0);
    }
  } catch (e) {
    novelReaderEl.innerHTML = '<div class="reader-loading">请通过 GitHub Pages 网址浏览，或确认 novel/index.json 已上传。</div>';
  }

  // Font size controls
  document.querySelectorAll('.size-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      novelReaderEl.classList.remove('font-sm', 'font-md', 'font-lg');
      novelReaderEl.classList.add('font-' + btn.dataset.size);
    });
  });

  // 4. 人物志（一人一档：读取 characters/index.json + 并行拉取 profiles/*.json）
  const charGrid = document.getElementById('character-grid');
  const filterBtns = document.querySelectorAll('.filter-btn');
  let characters = [];

  function renderBanner(c) {
    if (c.image) {
      return `
        <div class="char-banner">
          <img src="${c.image}" alt="${c.name}" loading="lazy" />
          <span class="char-role-badge" style="border-left: 3px solid ${c.themeColor || '#9b2c2c'}">${c.role}</span>
        </div>
      `;
    }
    return `
      <div class="char-banner no-portrait" style="background: linear-gradient(135deg, ${c.themeColor || '#3a3530'} 0%, #1e1c1a 100%);">
        <div class="ink-nameplate">
          <div class="ink-nameplate-main">${c.name}</div>
          <div class="ink-nameplate-sub">${c.epithet} · 暂未绘像</div>
        </div>
        <span class="char-role-badge" style="border-left: 3px solid ${c.themeColor || '#a88443'}">${c.role}</span>
      </div>
    `;
  }

  function renderCharacters(filter) {
    const list = filter === 'all' ? characters : characters.filter(c => c.category === filter);
    charGrid.innerHTML = list.map(c => `
      <article class="char-card" data-id="${c.id}">
        ${renderBanner(c)}
        <div class="char-body">
          <div class="char-title-row">
            <h3 class="char-name">${c.name}</h3>
            <span class="char-epithet">${c.epithet} · ${c.age}</span>
          </div>
          <div class="char-meta">${c.sect} ｜ ${c.weapon}</div>
          <p class="char-summary">${c.summary}</p>
          <div class="tag-list">
            ${(c.tags || []).map(t => `<span class="tag">${t}</span>`).join('')}
          </div>
        </div>
      </article>
    `).join('');

    charGrid.querySelectorAll('.char-card').forEach(card => {
      card.addEventListener('click', () => {
        const charObj = characters.find(x => x.id === card.dataset.id);
        if (charObj) openModal(charObj);
      });
    });
  }

  // Character Modal
  const modal = document.getElementById('char-modal');
  const modalBody = document.getElementById('modal-body');
  const modalClose = document.getElementById('modal-close');

  function openModal(c) {
    const heroHtml = c.image
      ? `<img class="modal-hero-img" src="${c.image}" alt="${c.name}" />`
      : `<div class="modal-hero-banner" style="background: linear-gradient(135deg, ${c.themeColor || '#3a3530'} 0%, #1e1c1a 100%);">
           <div class="ink-nameplate">
             <div class="ink-nameplate-main">${c.name}</div>
             <div class="ink-nameplate-sub">${c.epithet} · 江湖配角档案</div>
           </div>
         </div>`;

    modalBody.innerHTML = `
      ${heroHtml}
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
        <div class="modal-section"><h4>人物剪影</h4><p>${c.summary}</p></div>
        <div class="modal-section"><h4>身世背景</h4><p>${c.background}</p></div>
        <div class="modal-section"><h4>武学特色</h4><p>${c.martialArts}</p></div>
        <div class="modal-section"><h4>宿命与弧光</h4><p>${c.arc}</p></div>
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
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  try {
    const charIdx = await fetchJSON('./characters/index.json');
    const results = await Promise.all(
      (charIdx.profiles || []).map(f => fetchJSON(`./characters/profiles/${f}`).catch(() => null))
    );
    characters = results.filter(Boolean);
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderCharacters(btn.dataset.filter);
      });
    });
    renderCharacters('all');
  } catch (e) {
    charGrid.innerHTML = '<p>人物档案加载失败，请确认 characters/index.json 与 profiles 文件夹已上传。</p>';
  }

  // 5. 江湖势力（独立读取 worldbuilding/factions.json）
  const factionGrid = document.getElementById('faction-grid');
  try {
    const facData = await fetchJSON('./worldbuilding/factions.json');
    factionGrid.innerHTML = (facData.factions || []).map(f => `
      <article class="faction-card">
        <h3>${f.name}</h3>
        <div class="faction-meta">${f.location} · ${f.leader} · ${f.style}</div>
        <p class="faction-desc">${f.desc}</p>
      </article>
    `).join('');
  } catch (e) {
    factionGrid.innerHTML = '<p>势力档案加载失败，请确认 worldbuilding/factions.json 已上传。</p>';
  }

  // 6. 试写选段（读取 chapters/index.json + 按需加载现有 chapters/*.md）
  const chapterList = document.getElementById('chapter-list');
  const chapterReader = document.getElementById('chapter-reader');
  const previewCache = {};

  try {
    const prevIdx = await fetchJSON('./chapters/index.json');
    const items = prevIdx.items || [];

    async function renderPreview(ch) {
      chapterReader.innerHTML = '<div class="reader-loading">正在展开选段……</div>';
      let raw = previewCache[ch.file];
      if (!raw) {
        try {
          raw = await fetchText(`./chapters/${ch.file}`);
          // 去掉 Markdown 顶部的标题/引用元信息与分隔线，只保留正文
          const parts = raw.split(/\r?\n---\r?\n/);
          raw = parts.length > 1 ? parts.slice(1).join('\n') : raw;
        } catch (err) {
          raw = '选段正文加载失败，请确认该文件存在于 chapters/ 文件夹中。';
        }
        previewCache[ch.file] = raw;
      }
      const paragraphs = raw.split(/\r?\n+/).map(p => p.trim()).filter(Boolean).map(p => `<p>${p}</p>`).join('');
      chapterReader.innerHTML = `
        <h3 class="reader-title">${ch.title}</h3>
        <div class="reader-meta">${ch.stage} ｜ ${ch.characters} ｜ ${ch.summary}</div>
        <div class="reader-content">${paragraphs}</div>
      `;
    }

    chapterList.innerHTML = items.map((ch, idx) => `
      <button class="chapter-item ${idx === 0 ? 'active' : ''}" data-id="${ch.id}">
        <span class="chapter-item-title">${ch.title}</span>
        <span class="chapter-item-meta">${ch.stage} · ${ch.characters}</span>
      </button>
    `).join('');

    chapterList.querySelectorAll('.chapter-item').forEach(btn => {
      btn.addEventListener('click', () => {
        chapterList.querySelectorAll('.chapter-item').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const ch = items.find(x => x.id === btn.dataset.id);
        if (ch) renderPreview(ch);
      });
    });

    if (items.length > 0) renderPreview(items[0]);
  } catch (e) {
    chapterReader.innerHTML = '<p>试写选段加载失败，请确认 chapters/index.json 已上传。</p>';
  }
})();

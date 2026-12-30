(() => {
  const data = window.PORTFOLIO_DATA;
  if (!data) return;

  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // 1. Profile & Hero
  const p = data.profile;
  $("profile-name").textContent = p.name;
  $("profile-en").textContent = p.englishName;
  $("profile-role").textContent = p.role;
  $("profile-bio").textContent = p.bio;

  const links = [];
  links.push(`<a class="pill-link primary" id="view-all" href="#publications">查看全部成果 ↓</a>`);
  links.push(`<a class="pill-link" href="#games">试玩小游戏 →</a>`);
  if (p.github) {
    links.push(
      `<a class="pill-link" href="${escapeHtml(p.github)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`
    );
  }
  if (p.email) {
    links.push(`<a class="pill-link" href="mailto:${escapeHtml(p.email)}">${escapeHtml(p.email)}</a>`);
  }
  $("hero-links").innerHTML = links.join("");

  // 2. Metrics (with soft pastel tones & clean icons)
  const metricStyles = [
    { tone: "tone-blue", icon: "📄" },
    { tone: "tone-indigo", icon: "🏆" },
    { tone: "tone-emerald", icon: "🔬" },
    { tone: "tone-amber", icon: "📜" },
  ];

  $("metrics-grid").innerHTML = data.metrics
    .map((m, idx) => {
      const st = metricStyles[idx % metricStyles.length];
      return `
      <div class="metric-tile ${st.tone}">
        <div class="metric-head">
          <div class="metric-num">${escapeHtml(m.value)}<small>${escapeHtml(m.unit)}</small></div>
          <span class="metric-icon" aria-hidden="true">${st.icon}</span>
        </div>
        <div>
          <div class="metric-label">${escapeHtml(m.label)}</div>
          <div class="metric-sub">${escapeHtml(m.sub)}</div>
        </div>
      </div>`;
    })
    .join("");

  // 3. Education & Skills
  const edu = data.education;
  $("edu-school").textContent = edu.school;
  $("edu-college").textContent = edu.college;
  $("edu-degree").textContent = `${edu.schoolEn} · ${edu.degree}`;
  $("edu-highlights").innerHTML = edu.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("");

  $("experiences").innerHTML = data.experiences.map((job) => `
    <div class="experience-item">
      <h4>${escapeHtml(job.company)}</h4>
      <div class="job-meta"><span>${escapeHtml(job.role)}</span><span>${escapeHtml(job.period)}</span></div>
      <p>${escapeHtml(job.desc)}</p>
    </div>`).join("");

  $("interests-row").innerHTML = p.interests
    .map((item) => `<span class="interest-tag">${escapeHtml(item)}</span>`)
    .join("");

  $("skills-groups").innerHTML = data.skills
    .map(
      (g) => `
      <div class="skill-group-row">
        <span class="skill-group-name">${escapeHtml(g.group)}</span>
        <div>
          <p class="skill-desc">${escapeHtml(g.desc)}</p>
          <div class="skill-chips">
            ${g.items.map((item) => `<span class="chip">${escapeHtml(item)}</span>`).join("")}
          </div>
        </div>
      </div>`
    )
    .join("");

  // 4. Publications
  $("publications-list").innerHTML = data.publications
    .map((pub) => {
      const authorsHtml = pub.authors
        .map((a) => (a.self ? `<strong>${escapeHtml(a.name)}</strong>` : escapeHtml(a.name)))
        .join(", ");
      const kpisHtml = pub.kpis
        .map(
          (k) => `
          <div class="kpi-box">
            <span>${escapeHtml(k.label)}</span>
            <strong>${escapeHtml(k.value)}</strong>
          </div>`
        )
        .join("");
      const tagsHtml = pub.tags.map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join("");

      return `
      <article class="pub-card">
        <div class="pub-meta">
          <span class="badge blue">${escapeHtml(pub.venue)}</span>
          <span class="pub-date">${escapeHtml(pub.date)}</span>
        </div>
        <h3 class="pub-title">${escapeHtml(pub.title)}</h3>
        <p class="pub-authors">${authorsHtml}</p>
        <p class="pub-note">${escapeHtml(pub.note)}</p>
        <p class="pub-summary">${escapeHtml(pub.summary)}</p>
        <div class="pub-kpis">${kpisHtml}</div>
        <div class="pub-tags">${tagsHtml}</div>
      </article>`;
    })
    .join("");

  // 5. Achievements with Category Filter
  const categories = [
    { key: "all", label: "全部" },
    { key: "competition", label: "学科竞赛" },
    { key: "grant", label: "科研立项" },
    { key: "copyright", label: "软件著作权" },
  ];

  const catIcons = {
    competition: "🏆",
    grant: "🔬",
    copyright: "📜",
  };

  let activeCat = "all";

  function renderFilters() {
    $("achievement-filters").innerHTML = categories
      .map((cat) => {
        const count =
          cat.key === "all"
            ? data.achievements.length
            : data.achievements.filter((a) => a.category === cat.key).length;
        return `<button type="button" class="filter-btn" data-cat="${cat.key}" aria-pressed="${activeCat === cat.key}">${escapeHtml(cat.label)} (${count})</button>`;
      })
      .join("");
  }

  function renderAchievements() {
    $("achievements-grid").innerHTML = data.achievements
      .map(
        (item) => `
        <article class="ach-card" data-cat="${escapeHtml(item.category)}">
          <div class="ach-top">
            <div class="ach-badges">
              <span class="ach-icon" aria-hidden="true">${catIcons[item.category] || "✦"}</span>
              <span class="badge ${escapeHtml(item.levelTone)}">${escapeHtml(item.level)}</span>
              <span class="ach-cat">${escapeHtml(item.categoryLabel)}</span>
            </div>
            <span class="ach-date">${escapeHtml(item.date)}</span>
          </div>
          <h3 class="ach-title">${escapeHtml(item.title)}</h3>
          <div class="ach-meta">
            <span>${escapeHtml(item.issuer)}</span>
            <span>· ${escapeHtml(item.role)}</span>
          </div>
          <p class="ach-desc">${escapeHtml(item.desc)}</p>
        </article>`
      )
      .join("");
  }

  function selectCategory(category) {
    activeCat = category;
    for (const button of $("achievement-filters").children) {
      button.setAttribute("aria-pressed", button.dataset.cat === category);
    }
    for (const card of $("achievements-grid").children) {
      card.hidden = category !== "all" && card.dataset.cat !== category;
    }
  }

  $("achievement-filters").addEventListener("click", (e) => {
    const button = e.target.closest(".filter-btn");
    if (button) selectCategory(button.dataset.cat);
  });
  $("view-all").addEventListener("click", () => selectCategory("all"));

  renderFilters();
  renderAchievements();

  // 6. Playable Games
  function buildPreviewHtml(game) {
    if (game.previewType === "defense") {
      return `<div class="game-preview" style="background: #14585b url('./games/infinite-defense/cover.svg') center / cover">
        <span class="preview-badge">${escapeHtml(game.badge)}</span>
      </div>`;
    }
    if (game.previewType === "dinner") {
      return `<div class="game-preview" style="background: #0b0f10 url('./games/home-for-dinner/cover.jpg') 30% 40% / cover">
        <span class="preview-badge">${escapeHtml(game.badge)}</span>
      </div>`;
    }
    if (game.previewType === "catch") {
      return `<div class="game-preview" style="background: #1d6d8f url('./games/big-catch/cover.jpg') center 42% / cover">
        <span class="preview-badge">${escapeHtml(game.badge)}</span>
      </div>`;
    }
    if (game.previewType === "dango") {
      return `<div class="game-preview" style="background: #1c5a63 url('./games/dango-60/cover.jpg') center 45% / cover">
        <span class="preview-badge">${escapeHtml(game.badge)}</span>
      </div>`;
    }
    if (game.previewType === "dive") {
      return `<div class="game-preview" style="background: #2f97c0 url('./games/deep-dive/cover.svg') center / cover">
        <span class="preview-badge">${escapeHtml(game.badge)}</span>
      </div>`;
    }
    if (game.previewType === "kernel") {
      return `<div class="game-preview" style="background: #0b7272 url('./games/kernel-panic/cover.svg') center / cover">
        <span class="preview-badge">${escapeHtml(game.badge)}</span>
      </div>`;
    }
    if (game.previewType === "alibi") {
      return `
        <div class="game-preview preview-alibi">
          <span class="preview-badge">${escapeHtml(game.badge)}</span>
          <div class="preview-graphic alibi-emblem">
            <div class="alibi-clock">21:25 — 21:40</div>
            <div class="alibi-sub">CASE 001 · MUSEUM BLACKOUT</div>
          </div>
        </div>`;
    }
    if (game.previewType === "xiangqi") {
      return `
        <div class="game-preview preview-xiangqi">
          <span class="preview-badge">${escapeHtml(game.badge)}</span>
          <div class="preview-graphic xiangqi-emblem">
            <span class="chess-piece">帥</span>
            <span class="xiangqi-river">楚河 · 汉界</span>
            <span class="chess-piece black">將</span>
          </div>
        </div>`;
    }
    return `
      <div class="game-preview preview-zvp" style="background-image:url('${escapeHtml(game.previewImage)}')">
        <span class="preview-badge">${escapeHtml(game.badge)}</span>
        <div class="preview-graphic zvp-sprites">
          <img src="./games/zombie-vs-plant/assets/sunflower/SunFlower_0.png" alt="太阳花" />
          <img src="./games/zombie-vs-plant/assets/peashooter/Peashooter_0.png" alt="豌豆射手" />
          <img class="sprite-zombie" src="./games/zombie-vs-plant/assets/zombie/Zombie-0.png" alt="僵尸" />
        </div>
      </div>`;
  }

  $("games-grid").innerHTML = data.games
    .map(
      (g) => `
      <article class="game-card${g.featured ? " featured" : ""}">
        ${buildPreviewHtml(g)}
        <div class="game-body">
          <span class="game-sub">${escapeHtml(g.subtitle)}</span>
          <h3 class="game-title">${escapeHtml(g.title)}</h3>
          <p class="game-desc">${escapeHtml(g.desc)}</p>
          <div class="game-tech">
            ${g.tech.map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join("")}
          </div>
          <div class="game-devices" aria-label="手机游玩建议">
            <span><i class="phone-icon ${g.orientation === '横屏' ? 'wide' : ''}" aria-hidden="true"></i>推荐${escapeHtml(g.orientation)}</span>
            ${g.controls ? `<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h8q4 0 5 6l1 5q-1 5-6-1H8q-5 6-6 1l1-5q1-6 5-6ZM6 11h4m-2-2v4m7-1h.1M18 10h.1"/></svg>支持${escapeHtml(g.controls)}</span>` : ""}
            <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/></svg>支持全屏</span>
          </div>
          <div class="game-actions">
            <a class="play-btn" href="${escapeHtml(g.href)}">立即在线游玩 →</a>
            <a class="ext-btn" href="${escapeHtml(g.href)}" target="_blank" rel="noopener noreferrer" title="在新标签页打开" aria-label="在新标签页打开 ${escapeHtml(g.title)}">↗</a>
          </div>
        </div>
      </article>`
    )
    .join("");

  // 7. Theme Toggle
  $("btn-theme").addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("yk_theme_v2", next);
  });

  $("footer-year").textContent = String(new Date().getFullYear());
})();

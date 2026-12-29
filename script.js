const STORAGE_KEY = "nye_2026_gacha_state_v2";
const COOLDOWN_MS = 4 * 60 * 60 * 1000; // 4 小時
const RECAP_TIME = new Date("2026-12-31T23:50:00+08:00").getTime();
const NEW_YEAR_TIME = new Date("2027-01-01T00:00:00+08:00").getTime();

// ★ 在這裡貼上你的 Google Apps Script 或 n8n Webhook 網址，就能直接收到願望！
const WISH_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbxNJi7mxtALfg4NxLvAtbva0CASsW6qBt_BIwZ4zeYzYjprcLEWkFCJX09uM8wiu_ww/exec";

// 6 個歲末小任務（給在異國工作的家人，包含專屬回饋與名言佳句）
const TASKS = [
  {
    id: "home_photo",
    category: "異國視角",
    icon: "📸",
    title: "拍一張今天所在城市的風景",
    desc: "拍一張你窗外的天空、街角、或是此刻正在喝的飲料傳給家人，讓遠方的我們也看看你那邊的年末風景。",
    feedback: "雖然我們不在同一個時區，但看到你眼前的風景，距離好像一下子就縮短了一點。",
    quote: "「距離從來不能分開兩顆真正相愛的心，它只會讓每次相聚變得更珍貴。」"
  },
  {
    id: "call_family",
    category: "跨越時差",
    icon: "📞",
    title: "跟家人來一通 5 分鐘的報平安視訊",
    desc: "找一個雙方都不趕時間的空檔，打個電話或傳一段語音給家人，聊聊這週最開心或最想念的一件小事。",
    feedback: "聽到你的聲音，永遠是我們最安心的時刻。不管飛得多遠，家裡的門和燈一直都為你留著。",
    quote: "「家不在於地圖上的座標，而在於那些永遠惦記著你的人。」"
  },
  {
    id: "good_meal",
    category: "好好吃飯",
    icon: "🍲",
    title: "為自己吃一頓溫暖的好料",
    desc: "一個人打拼最容易隨便吃，今天刻意去吃一家你想吃的餐廳，或是煮一碗熱呼呼的湯，好好犒賞自己的胃。",
    feedback: "工作再忙，身體永遠是第一位的。你在外面好好照顧自己，就是給家人最棒的新年禮物。",
    quote: "「好好吃飯，好好睡覺，世界再大，也沒有照顧好自己來得重要。」"
  },
  {
    id: "city_walk",
    category: "散步放空",
    icon: "🚶",
    title: "下班後散步放空 10 分鐘",
    desc: "暫時放下工作訊息與待辦事項，在異國的街道上慢慢走 10 分鐘，感受一下空氣的溫度，把一整年的疲憊呼出來。",
    feedback: "在陌生的環境裡努力生活真的很不容易，謝謝你這麼堅強又認真地走完了 2026。",
    quote: "「慢下來，不是為了停滯不前，而是為了讓靈魂跟上腳步。」"
  },
  {
    id: "friend_connect",
    category: "温暖連結",
    icon: "🥂",
    title: "傳一則年末小祝福給當地或台灣的朋友",
    desc: "挑一位今年很感謝的人（無論是異國並肩的同事，或是在台灣惦記你的老朋友），傳訊跟他說聲新年快樂、謝謝照顧。",
    feedback: "無論身在何處，有人願意一起分享生活與笑聲，異鄉也會慢慢變成有溫度的地方。",
    quote: "「真正的情誼，不會因為時差和距離而褪色。」"
  },
  {
    id: "self_pride",
    category: "自我肯定",
    icon: "🍵",
    title: "留 15 分鐘寫下 3 件今年為自己驕傲的事",
    desc: "泡一杯喜歡的熱飲或聽首喜歡的歌，不滑手機，靜靜回想今年在異國獨立解決了哪些難題，好好誇獎自己一下。",
    feedback: "一個人在海外打拼的每一步都算數，你比自己想像中更勇敢、更耀眼。2026 真的辛苦你了！",
    quote: "「所有獨自走過的路，都會在未來的某一天開出花來。」"
  }
];
const defaultState = {
  nickname: "",
  introPage: 0,
  points: 0,
  currentTaskId: null,
  lastSpinTime: null,
  completedTasks: [],
  wish: "",
  recapShown: false
};

let state = loadState();

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? { ...defaultState, ...JSON.parse(saved) } : { ...defaultState };
  } catch {
    return { ...defaultState };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function showView(viewId) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(viewId).classList.add("active");
}

function getIntroPages(name) {
  return [
    `親愛的 ${name}：\n\n轉眼間，2026 年已經來到最後兩天了。\n這一年或許有忙碌、有驚喜，也有一些悄悄累積的疲憊與成長。\n\n在跨入 2027 年之前，我想寄給你這封微黃的舊信紙，邀請你先放慢腳步。`,
    `我準備了一台小小的「歲末扭蛋機」，\n裡面裝著 6 顆收束 2026 的溫柔小任務。\n\n接下來的兩天，一天抽 3 顆，\n每 4 小時可以轉動一次，並且必須先完成手上的任務、寫下約 20 字的心得，才能再轉下一顆喔！`,
    `每完成一個任務，就能集到 1 點。\n集滿 6 點之後，你可以許下一個 2027 年想要的禮物——\n送出後信封會為你封存，而我會直接收到。\n\n在 12 月 31 日的 23:50，\n這 6 段回憶會被夾在麻繩上，等待你親自點開回顧。`
  ];
}

function updateHeader() {
  const greet = document.getElementById("user-greeting");
  const ptsBox = document.getElementById("points-display");
  const ptsCount = document.getElementById("points-count");
  if (state.nickname) {
    greet.textContent = `你好，${state.nickname}`;
    greet.classList.remove("hidden");
    ptsBox.classList.remove("hidden");
    ptsCount.textContent = state.points;
  } else {
    greet.classList.add("hidden");
    ptsBox.classList.add("hidden");
  }
}

function renderStamps() {
  const row = document.getElementById("stamps-row");
  row.innerHTML = "";
  for (let i = 1; i <= 6; i++) {
    const dot = document.createElement("div");
    dot.className = "stamp-dot" + (i <= state.points ? " filled" : "");
    dot.textContent = i <= state.points ? "福" : i;
    row.appendChild(dot);
  }
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function updateGachaUI() {
  renderStamps();
  updateHeader();
  const btnSpin = document.getElementById("btn-spin");
  const btnGotoTask = document.getElementById("btn-goto-task");
  const btnGotoWish = document.getElementById("btn-goto-wish");
  const statusText = document.getElementById("gacha-status-text");
  const cdText = document.getElementById("cooldown-timer");

  btnGotoTask.classList.add("hidden");
  btnGotoWish.classList.add("hidden");
  cdText.classList.add("hidden");

  if (state.points >= 6) {
    btnSpin.disabled = true;
    btnSpin.textContent = "已全部抽完啦";
    statusText.textContent = "太棒了！你已經完成 6 個 2026 歲末任務！";
    btnGotoWish.classList.remove("hidden");
    return;
  }

  if (state.currentTaskId) {
    btnSpin.disabled = true;
    btnSpin.textContent = "請先完成目前的任務";
    statusText.textContent = "你有一個正在進行中的小任務喔！";
    btnGotoTask.classList.remove("hidden");
    return;
  }

  if (state.lastSpinTime) {
    const remain = COOLDOWN_MS - (Date.now() - state.lastSpinTime);
    if (remain > 0) {
      btnSpin.disabled = true;
      btnSpin.textContent = "扭蛋機休息中";
      statusText.textContent = "提早完成也很棒！等冷卻結束再轉下一顆：";
      cdText.classList.remove("hidden");
      const h = Math.floor(remain / 3600000);
      const m = Math.floor((remain % 3600000) / 60000);
      const s = Math.floor((remain % 60000) / 1000);
      cdText.textContent = `下次可轉倒數：${pad(h)}:${pad(m)}:${pad(s)}`;
      return;
    }
  }

  btnSpin.disabled = false;
  btnSpin.textContent = "轉動扭蛋機";
  statusText.textContent = `還有 ${6 - state.points} 顆扭蛋等著你開啟！`;
}

function tickClock() {
  const now = Date.now();
  const diff = NEW_YEAR_TIME - now;
  const cdEl = document.getElementById("ny-countdown");

  if (diff <= 0) {
    cdEl.textContent = "2027 新年快樂 🎆";
  } else {
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    cdEl.textContent = `${d}天 ${pad(h)}:${pad(m)}:${pad(s)}`;
  }

  if (now >= RECAP_TIME && !state.recapShown && state.nickname) {
    state.recapShown = true;
    saveState();
    openRecapGallery();
  }

  if (document.getElementById("view-gacha").classList.contains("active")) {
    updateGachaUI();
  }
}

function openTaskPage() {
  const task = TASKS.find(t => t.id === state.currentTaskId);
  if (!task) return;
  document.getElementById("task-badge").textContent = task.category;
  document.getElementById("task-icon").textContent = task.icon;
  document.getElementById("task-title").textContent = task.title;
  document.getElementById("task-desc").textContent = task.desc;
  document.getElementById("reflection-input").value = "";
  document.getElementById("char-count").textContent = "0";
  showView("view-task");
}

// 送出願望到你的 Webhook（無需複製）
async function sendWishToOwner(payload) {
  if (!WISH_WEBHOOK_URL) {
    // 尚未設定網址時，先在 Console 印出方便測試
    console.log("願望與回顧資料（貼上 WISH_WEBHOOK_URL 後即可自動送出）：", payload);
    return;
  }
  try {
    await fetch(WISH_WEBHOOK_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  } catch (err) {
    console.error("傳送失敗：", err);
  }
}

// 開啟「一條線上夾著六張紙」的回顧長廊
function openRecapGallery() {
  const container = document.getElementById("clothesline-papers");
  const blessingCard = document.getElementById("blessing-card");
  const blessingPreview = document.getElementById("blessing-preview-text");
  const blessingHint = document.getElementById("blessing-status-hint");
  const blessingModal = document.getElementById("blessing-modal");
  const blessingModalText = document.getElementById("blessing-modal-text");

  container.innerHTML = "";

  const name = state.nickname || "你";
  // 2027 新年祝福完整內容（含原本預設 + 你的專屬祝福）
  const fullBlessing =
    `祝 ${name} 新的一年：\n` +
    `平安健康、順心如意、財源滾滾賺大錢！\n` +
    `${state.wish ? `你許下的願望「${state.wish}」也已經收進信封囉，2027 一起閃閃發光！\n\n` : "2027 我們繼續一起創造美好的回憶！\n\n"}` +
    `祝 ${name} 生活一切順利！\n` +
    `彈更多曲子療癒開發商！\n` +
    `還有謝謝妳一直以來的陪伴 💛`;

  blessingPreview.textContent = fullBlessing;
  blessingModalText.textContent = fullBlessing;

  // 記錄這回合哪些紙片已經被點開過
  const viewedIds = new Set();
  const completedCount = state.completedTasks.length;

  function checkUnlockBlessing() {
    if (completedCount === 0) return;
    if (viewedIds.size >= completedCount && completedCount >= TASKS.length) {
      blessingCard.classList.remove("locked");
      if (!blessingCard.classList.contains("revealed")) {
        blessingCard.classList.add("mystery");
      }
      blessingHint.textContent = "✨ 全部回憶都看完囉！點擊揭曉這封 2027 祝福信";
    } else {
      blessingCard.classList.add("locked");
      blessingCard.classList.remove("mystery", "revealed");
      const remain = Math.max(TASKS.length - viewedIds.size, 0);
      blessingHint.textContent = `🔒 還有 ${remain} 張紙片沒點開，全部看完就能解鎖喔`;
    }
  }

  // 初始化鎖定狀態
  blessingCard.className = "paper-card blessing-card locked";
  checkUnlockBlessing();

  // 點擊祝福卡片放大檢視
  blessingCard.onclick = (e) => {
    // 避免點到「回到封存信封」按鈕時觸發放大
    if (e.target.closest("button")) return;
    if (blessingCard.classList.contains("locked")) return;

    blessingCard.classList.remove("mystery");
    blessingCard.classList.add("revealed");
    blessingHint.textContent = "點開再看一次";
    blessingModal.classList.remove("hidden");
  };

  TASKS.forEach((task, index) => {
    const record = state.completedTasks.find(c => c.id === task.id);
    const card = document.createElement("div");
    card.style.animationDelay = `${index * 0.35}s`;

    if (!record) {
      card.className = "hanging-paper locked";
      card.innerHTML = `
        <div class="hp-icon">🔒</div>
        <div class="hp-title">${task.title}</div>
        <div class="hp-hint">尚未完成</div>
      `;
    } else {
      card.className = "hanging-paper mystery";
      card.innerHTML = `
        <div class="hp-icon">${task.icon}</div>
        <div class="hp-title">${task.title}</div>
        <div class="hp-hint">✨ 點擊揭曉這段回憶</div>
      `;

      card.addEventListener("click", () => {
        card.classList.remove("mystery");
        card.classList.add("revealed");
        const hint = card.querySelector(".hp-hint");
        if (hint) hint.textContent = "點開再看一次";

        viewedIds.add(task.id);
        checkUnlockBlessing();

        document.getElementById("mem-badge").textContent = `回憶 ${index + 1}｜${task.category}`;
        document.getElementById("mem-icon").textContent = task.icon;
        document.getElementById("mem-title").textContent = task.title;
        document.getElementById("mem-reflection").textContent = record.reflection;
        document.getElementById("mem-feedback").textContent = task.feedback;
        document.getElementById("mem-quote").textContent = task.quote;
        document.getElementById("memory-modal").classList.remove("hidden");
      });
    }

    container.appendChild(card);
  });

  showView("view-recap");
}
document.addEventListener("DOMContentLoaded", () => {
  updateHeader();
  if (!state.nickname) {
    showView("view-name");
  } else if (state.introPage < 3) {
    renderIntro();
    showView("view-intro");
  } else if (state.points >= 6 && state.wish) {
    showView("view-envelope");
  } else {
    updateGachaUI();
    showView("view-gacha");
  }

  document.getElementById("btn-start-name").addEventListener("click", () => {
    const name = document.getElementById("nickname-input").value.trim();
    if (!name) return alert("請先輸入想被稱呼的匿名喔！");
    state.nickname = name;
    state.introPage = 0;
    saveState();
    updateHeader();
    renderIntro();
    showView("view-intro");
  });

  function renderIntro() {
    const pages = getIntroPages(state.nickname);
    document.getElementById("intro-step").textContent = state.introPage + 1;
    document.getElementById("intro-content").textContent = pages[state.introPage];
    document.getElementById("btn-intro-prev").classList.toggle("hidden", state.introPage === 0);
    document.getElementById("btn-intro-next").textContent =
      state.introPage === 2 ? "進入扭蛋機" : "下一頁";
  }

  document.getElementById("btn-intro-prev").addEventListener("click", () => {
    if (state.introPage > 0) {
      state.introPage--;
      saveState();
      renderIntro();
    }
  });

  document.getElementById("btn-intro-next").addEventListener("click", () => {
    if (state.introPage < 2) {
      state.introPage++;
      saveState();
      renderIntro();
    } else {
      state.introPage = 3;
      saveState();
      updateGachaUI();
      showView("view-gacha");
    }
  });

  document.getElementById("btn-spin").addEventListener("click", () => {
    const remaining = TASKS.filter(t => !state.completedTasks.some(c => c.id === t.id));
    if (!remaining.length) return;
    document.getElementById("btn-spin").disabled = true;

    const dome = document.querySelector(".gacha-dome");
    const knob = document.getElementById("gacha-knob");
    const dropped = document.getElementById("dropped-capsule");
    dropped.classList.add("hidden");
    knob.classList.add("turning");
    dome.classList.add("shaking");

    setTimeout(() => {
      knob.classList.remove("turning");
      dome.classList.remove("shaking");
      dropped.classList.remove("hidden");

      const picked = remaining[Math.floor(Math.random() * remaining.length)];
      state.currentTaskId = picked.id;
      state.lastSpinTime = Date.now();
      saveState();

      document.getElementById("modal-capsule-icon").textContent = picked.icon;
      document.getElementById("modal-title").textContent = `抽到：${picked.title}`;
      document.getElementById("modal-desc").textContent = picked.desc;
      document.getElementById("capsule-modal").classList.remove("hidden");
    }, 1200);
  });

  document.getElementById("btn-accept-task").addEventListener("click", () => {
    document.getElementById("capsule-modal").classList.add("hidden");
    openTaskPage();
  });

  document.getElementById("btn-goto-task").addEventListener("click", openTaskPage);
  document.getElementById("btn-back-gacha").addEventListener("click", () => {
    updateGachaUI();
    showView("view-gacha");
  });

  document.getElementById("reflection-input").addEventListener("input", (e) => {
    document.getElementById("char-count").textContent = e.target.value.trim().length;
  });

  document.getElementById("btn-submit-task").addEventListener("click", () => {
    const text = document.getElementById("reflection-input").value.trim();
    if (text.length < 20) {
      return alert(`目前寫了 ${text.length} 字，再多寫一點點，滿 20 字才能繳交喔！`);
    }
    const task = TASKS.find(t => t.id === state.currentTaskId);
    if (!task) return;
    state.completedTasks.push({
      id: task.id,
      title: task.title,
      icon: task.icon,
      reflection: text,
      completedAt: new Date().toLocaleString("zh-TW")
    });
    state.points = state.completedTasks.length;
    state.currentTaskId = null;
    saveState();
    updateGachaUI();
    showView("view-gacha");
  });

  // 送出願望 → 自動推播 → 進入信封封起來畫面
  document.getElementById("btn-goto-wish").addEventListener("click", () => showView("view-wish"));

  document.getElementById("btn-submit-wish").addEventListener("click", async () => {
    const wish = document.getElementById("wish-input").value.trim();
    if (!wish) return alert("寫下你最想要的禮物吧！");

    const btn = document.getElementById("btn-submit-wish");
    const hint = document.getElementById("wish-sending-hint");
    btn.disabled = true;
    hint.classList.remove("hidden");

    state.wish = wish;
    saveState();

    await sendWishToOwner({
      nickname: state.nickname,
      wish: state.wish,
      completedTasks: state.completedTasks,
      submittedAt: new Date().toLocaleString("zh-TW")
    });

    setTimeout(() => {
      btn.disabled = false;
      hint.classList.add("hidden");
      showView("view-envelope");
    }, 600);
  });

  // 信封 ↔ 回顧長廊
  document.getElementById("btn-recap-to-envelope").addEventListener("click", () => showView("view-envelope"));
  document.getElementById("btn-close-memory").addEventListener("click", () => {
    document.getElementById("memory-modal").classList.add("hidden");
  });

  document.getElementById("btn-close-memory").addEventListener("click", () => {
    document.getElementById("memory-modal").classList.add("hidden");
  });

  // 貼在這裡：關閉 2027 新年祝福彈窗
  document.getElementById("btn-close-blessing").addEventListener("click", () => {
    document.getElementById("blessing-modal").classList.add("hidden");
  });


  tickClock();
  setInterval(tickClock, 1000);
});
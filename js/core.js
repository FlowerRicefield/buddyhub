// --- ページ（タブ）切り替えロジック ---
// 順序: チャット -> タスク -> ファイル -> Wiki
const PAGE_ORDER = ['chat', 'board', 'files', 'wiki'];
const PAGE_NAMES = { chat: 'チャット', board: 'タスク', files: 'ファイル', wiki: 'Wiki' };
const PAGE_ICONS = { chat: 'message-square', board: 'kanban', files: 'git-branch', wiki: 'book-open' };
let currentPageIndex = 0; // 初期表示はチャット

function switchPage(index) {
    if (index < 0) index = PAGE_ORDER.length - 1;
    if (index >= PAGE_ORDER.length) index = 0;
    currentPageIndex = index;
    const tabId = PAGE_ORDER[currentPageIndex];

    // すべて隠す
    PAGE_ORDER.forEach((t) => {
        const el = document.getElementById(`content-${t}`);
        if (el) {
            el.classList.add('hidden');
            el.classList.remove('flex');
        }
    });

    // 選択したページを表示
    const activeEl = document.getElementById(`content-${tabId}`);
    if (activeEl) {
        if (tabId === 'wiki') {
            activeEl.classList.remove('hidden');
            activeEl.classList.add('flex'); // wiki用
        } else {
            activeEl.classList.remove('hidden');
            activeEl.classList.add('flex'); // chat, files用にもflexを付与
        }
        if (tabId === 'board') activeEl.classList.remove('flex'); // boardはflex不要(block)
    }

    renderPageTabsUI();

    // チャットタブの場合は最下部へスクロール＆既読化
    if (tabId === 'chat') {
        if (appState.projects[appState.currentProjectId]) markChatRead(appState.projects[appState.currentProjectId]);
        setTimeout(() => {
            const timeline = document.getElementById('chat-timeline');
            if (timeline) timeline.scrollTop = timeline.scrollHeight;
        }, 50);
    }
    setTimeout(() => {
        lucide.createIcons();
    }, 10);
}

function prevPage() {
    switchPage(currentPageIndex - 1);
}
function nextPage() {
    switchPage(currentPageIndex + 1);
}

function renderPageTabsUI() {
    const container = document.getElementById('page-tabs');
    container.innerHTML = PAGE_ORDER.map((page, index) => {
        const isActive = index === currentPageIndex;
        return `
                    <button onclick="switchPage(${index})" class="flex items-center space-x-1.5 px-3 sm:px-4 py-1.5 rounded-md text-sm font-medium transition-all ${isActive ? 'bg-slate-700 text-indigo-300 shadow-sm border border-slate-600/50' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'}">
                        <i data-lucide="${PAGE_ICONS[page]}" class="w-4 h-4 ${isActive ? 'text-indigo-400' : ''}"></i>
                        <span class="${isActive ? 'block' : 'hidden sm:block'}">${PAGE_NAMES[page]}</span>
                    </button>
                `;
    }).join('');
}

// --- アプリステートとモックデータ ---
let appState = {
    currentProjectId: 'prj_alpha_7721',
    currentUser: '自分',
    projects: {
        prj_alpha_7721: { name: 'メインゲーム開発', tasks: [], chats: [], files: {}, wikis: {} },
        prj_beta_0984: { name: '自動化ツールプラグイン', tasks: [], chats: [], files: {}, wikis: {} },
        prj_gamma_1122: { name: '週末の旅行計画', tasks: [], chats: [], files: {}, wikis: {} }
    }
};

function injectSampleData() {
    const p1 = appState.projects['prj_alpha_7721'];
    p1.tasks = [
        {
            id: 1,
            title: 'ダウジングロジックの修正',
            desc: '2D Canvas上での当たり判定を最適化する',
            status: 'todo',
            priority: 'high',
            assignee: 'たろう',
            due: '',
            labels: ['canvas', 'バグ']
        },
        {
            id: 2,
            title: 'UIアセットのインポート',
            status: 'progress',
            priority: 'medium',
            assignee: 'じろう',
            due: '',
            labels: ['UI']
        },
        {
            id: 3,
            title: 'ティッシュを引くアニメーションの実装',
            status: 'done',
            priority: 'low',
            assignee: '自分',
            due: '',
            labels: []
        }
    ];
    p1.chats = [
        {
            id: 101,
            user: 'たろう',
            text: 'お疲れ様です！例のゲームのモック動くようになりました！',
            time: '18:24',
            type: 'text',
            ts: new Date(Date.now() - 2 * 86400000).toISOString()
        },
        {
            id: 102,
            user: 'じろう',
            text: '修正した設定ファイルを共有しておきます。',
            time: '18:40',
            type: 'file',
            filename: 'game_config.json',
            ts: new Date(Date.now() - 86400000).toISOString()
        },
        {
            id: 103,
            user: 'たろう',
            text: 'ありがとうございます！Wikiの方にも環境構築の手順をまとめておきました。',
            time: '19:05',
            type: 'text',
            ts: new Date().toISOString()
        }
    ];
    p1.files['game_config.json'] = [
        {
            version: 1,
            content: '{\n  "debug_mode": true,\n  "player_speed": 4.5\n}',
            author: 'じろう',
            time: '18:40',
            kind: 'text'
        },
        {
            version: 2,
            content: '{\n  "debug_mode": false,\n  "player_speed": 5.0,\n  "theme": "dark"\n}',
            author: '自分',
            time: '20:15',
            kind: 'text'
        }
    ];
    p1.wikis = {
        page_1: {
            id: 'page_1',
            title: '開発環境セットアップ手順',
            body: '# 開発環境\n\nフロントエンドの構築手順です。\n\n## 必要なツール\n- Node.js v20系\n- VSCode\n\n## 起動コマンド\n```bash\nnpm install\nnpm run dev\n```\n\n環境変数は `.env.local` にコピーして使ってください。',
            history: [
                {
                    version: 1,
                    title: '開発環境セットアップ手順',
                    body: '# 開発環境\n\nフロントエンドの構築手順です。\n\n## 必要なツール\n- Node.js v20系\n- VSCode\n\n## 起動コマンド\n```bash\nnpm install\nnpm run dev\n```\n\n環境変数は `.env.local` にコピーして使ってください。',
                    time: '09:00',
                    author: 'たろう'
                }
            ]
        },
        page_2: {
            id: 'page_2',
            title: 'Gitブランチ運用ルール',
            body: '# Git運用\n\n基本はGitHub Flowを採用します。\n\n- `main`: 常にデプロイ可能な状態\n- `feature/xxx`: 機能開発\n- `fix/xxx`: バグ修正\n\nPRは最低1名のApproveが必要です。',
            history: [
                {
                    version: 1,
                    title: 'Gitブランチ運用ルール',
                    body: '# Git運用\n\n基本はGitHub Flowを採用します。\n\n- `main`: 常にデプロイ可能な状態\n- `feature/xxx`: 機能開発\n- `fix/xxx`: バグ修正\n\nPRは最低1名のApproveが必要です。',
                    time: '10:00',
                    author: 'じろう'
                }
            ]
        }
    };
}

// --- 永続化レイヤー (localStorage) ---
// 今後のスキーマ変更時は STORAGE_KEY を v2 などに上げ、normalizeState で移行を吸収する
const STORAGE_KEY = 'buddyhub.appstate.v1';
const Storage = {
    save() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
            return true;
        } catch (e) {
            console.warn('状態の保存に失敗しました:', e);
            return false;
        }
    },
    load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            console.warn('状態の読み込みに失敗しました:', e);
            return null;
        }
    },
    clear() {
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch (e) {
            /* noop */
        }
    }
};

// 読み込んだ状態の欠損フィールドを補正する
function normalizeState(saved) {
    if (!saved || typeof saved !== 'object' || !saved.projects || typeof saved.projects !== 'object') return null;
    Object.values(saved.projects).forEach((p) => {
        if (!Array.isArray(p.tasks)) p.tasks = [];
        else
            p.tasks.forEach((t) => {
                if (!t || typeof t !== 'object') return;
                if (typeof t.desc !== 'string') t.desc = '';
                if (typeof t.assignee !== 'string') t.assignee = '';
                if (typeof t.due !== 'string') t.due = '';
                if (typeof t.priority !== 'string') t.priority = '';
                if (!Array.isArray(t.labels)) t.labels = [];
            });
        if (!Array.isArray(p.chats)) p.chats = [];
        else
            p.chats.forEach((c) => {
                if (!c || typeof c !== 'object') return;
                if (typeof c.time !== 'string') c.time = '';
                if (typeof c.ts !== 'string') c.ts = new Date().toISOString();
            });
        if (typeof p.chatReadUntil !== 'number') p.chatReadUntil = Date.now();
        if (!p.files || typeof p.files !== 'object') p.files = {};
        else
            Object.values(p.files).forEach((history) => {
                if (!Array.isArray(history)) return;
                history.forEach((fv) => {
                    if (!fv || typeof fv !== 'object') return;
                    if (typeof fv.kind !== 'string') fv.kind = 'text';
                    if (typeof fv.mime !== 'string') fv.mime = '';
                    if (typeof fv.size !== 'number') fv.size = 0;
                });
            });
        if (!p.wikis || typeof p.wikis !== 'object') p.wikis = {};
        else
            Object.values(p.wikis).forEach((w) => {
                if (!w || typeof w !== 'object') return;
                if (typeof w.title !== 'string') w.title = '';
                if (typeof w.body !== 'string') w.body = '';
                if (!Array.isArray(w.history) || w.history.length === 0) {
                    w.history = [{ version: 1, title: w.title, body: w.body, time: '', author: '' }];
                }
            });
    });
    if (!saved.currentProjectId || !saved.projects[saved.currentProjectId]) {
        saved.currentProjectId = Object.keys(saved.projects)[0] || null;
    }
    if (!saved.currentUser) saved.currentUser = '自分';
    return saved;
}

// 状態を変更したあとに必ず呼ぶ
function commit() {
    Storage.save();
}

// --- 安全なイベントハンドラ用レジストリ ---
// ファイル名を onclick 内に直接埋め込むと引用符で壊れるため、
// レジストリ経由の参照キーに変換して渡す
const fileRefRegistry = new Map();
let fileRefSeq = 0;
function fileRef(name) {
    const key = 'f' + ++fileRefSeq;
    fileRefRegistry.set(key, name);
    return key;
}
function previewFileRef(key) {
    const name = fileRefRegistry.get(key);
    if (name) previewFile(name);
}

// --- テキスト差分ユーティリティ（Wiki 履歴・ファイルバージョン共通） ---
// 行単位の LCS ベース diff。各要素は { type: 'same'|'add'|'del', text }
function diffLines(oldText, newText) {
    const a = oldText === '' || oldText == null ? [] : oldText.split('\n');
    const b = newText === '' || newText == null ? [] : newText.split('\n');
    const n = a.length,
        m = b.length;
    const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) {
        for (let j = m - 1; j >= 0; j--) {
            dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
    }
    const result = [];
    let i = 0,
        j = 0;
    while (i < n && j < m) {
        if (a[i] === b[j]) {
            result.push({ type: 'same', text: a[i] });
            i++;
            j++;
        } else if (dp[i + 1][j] >= dp[i][j + 1]) {
            result.push({ type: 'del', text: a[i] });
            i++;
        } else {
            result.push({ type: 'add', text: b[j] });
            j++;
        }
    }
    while (i < n) {
        result.push({ type: 'del', text: a[i] });
        i++;
    }
    while (j < m) {
        result.push({ type: 'add', text: b[j] });
        j++;
    }
    return result;
}

// --- 初期化 ---
let selectedFile = null;
let selectedWikiId = null;
let isSidebarOpen = false;
let wikiMode = 'preview';
let fileDiffMode = false;

// --- タスクの編集・フィルタ・ドラッグ&ドロップ状態 ---
let editingTaskId = null;
let taskSearchQuery = '';
let taskPriorityFilter = '';
let dragTaskId = null;
let taskEditMode = false;

// --- スワイプ（タブ切替）状態 ---
const SWIPE_THRESHOLD = 60;
let swipeStartX = 0;
let swipeStartY = 0;

function isTouchDevice() {
    return (
        typeof window !== 'undefined' &&
        ('ontouchstart' in window || (window.navigator && window.navigator.maxTouchPoints && window.navigator.maxTouchPoints > 0))
    );
}

// 横スクロール領域（ファイルビューア等）内でのスワイプはタブ切替しない
function isInHorizontalScrollArea(target) {
    while (target && target !== document) {
        if (target.classList && target.classList.contains('overflow-x-auto')) return true;
        target = target.parentNode;
    }
    return false;
}

function handleTouchStart(e) {
    if (!isTouchDevice() || window.innerWidth >= 768) return;
    const t = e.touches && e.touches[0];
    if (!t) return;
    swipeStartX = t.clientX;
    swipeStartY = t.clientY;
}

function handleTouchEnd(e) {
    if (!isTouchDevice() || window.innerWidth >= 768) return;
    if (swipeStartX === 0 && swipeStartY === 0) return;
    const t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    if (isInHorizontalScrollArea(e.target)) {
        swipeStartX = swipeStartY = 0;
        return;
    }
    const dx = t.clientX - swipeStartX;
    const dy = t.clientY - swipeStartY;
    swipeStartX = swipeStartY = 0;
    if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) nextPage();
    else prevPage();
}

window.addEventListener('DOMContentLoaded', () => {
    const saved = normalizeState(Storage.load());
    if (saved && saved.currentProjectId) {
        appState = saved; // 保存済みデータがあれば復元
    } else {
        injectSampleData(); // 初回のみサンプルデータを投入
        Storage.save();
    }
    renderSidebarProjectList();
    updateUI();
    switchPage(0); // 初期ページ（チャット）をレンダリング

    // モバイルスワイプでタブ切替
    const mainEl = document.getElementById('main-content');
    if (mainEl) {
        mainEl.addEventListener('touchstart', handleTouchStart, { passive: true });
        mainEl.addEventListener('touchend', handleTouchEnd, { passive: true });
    }
});
function escapeHtml(str) {
    return !str
        ? ''
        : str
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#039;');
}

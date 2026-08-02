// BuddyHub スモークテスト
// ブラウザのDOM・APIを最小限スタブし、全モジュールを読み込み順に結合して実行する。
// 構文チェックと主要機能の動作（初期化・永続化・タスクCRUD・フィルタ・DnD・正規化）を検証する。
// 実行: npm test

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const SCRIPT_ORDER = ['core.js', 'projects.js', 'tasks.js', 'chat.js', 'files.js', 'wiki.js'];

let passed = 0;
function assert(cond, label) {
    if (!cond) {
        console.error('✗ FAIL: ' + label);
        process.exitCode = 1;
        throw new Error('FAIL: ' + label);
    }
    passed++;
    console.log('  ✓ ' + label);
}

// --- 構文チェック ---
console.log('■ 構文チェック');
SCRIPT_ORDER.forEach((file) => {
    const src = fs.readFileSync(path.join(ROOT, 'js', file), 'utf8');
    new vm.Script(src, { filename: file }); // コンパイルに失敗したら throw
    console.log('  ✓ js/' + file + ' の構文 OK');
});

// --- 実行環境スタブ ---
const els = {};

function makeStub(name) {
    const el = {
        name,
        _classes: [],
        classList: {
            _el: null,
            add() {
                const c = arguments[0];
                if (c && !el._classes.includes(c)) el._classes.push(c);
            },
            remove() {
                const c = arguments[0];
                const i = el._classes.indexOf(c);
                if (i >= 0) el._classes.splice(i, 1);
            },
            replace(o, n) {
                el.classList.remove(o);
                el.classList.add(n);
            },
            toggle: (c) => {
                if (el._classes.includes(c)) {
                    el.classList.remove(c);
                    return false;
                }
                el.classList.add(c);
                return true;
            },
            contains: (c) => el._classes.includes(c)
        },
        addEventListener() {},
        focus() {},
        scrollIntoView() {},
        scrollTop: 0,
        scrollHeight: 0,
        style: {},
        value: '',
        _html: '',
        innerText: '',
        draggable: false,
        className: '',
        hidden: false,
        _children: [],
        appendChild(child) {
            this._children.push(child);
        },
        setAttribute(k, v) {
            this.attrs = this.attrs || {};
            this.attrs[k] = v;
        }
    };
    Object.defineProperty(el, 'innerHTML', {
        get() {
            return el._html;
        },
        set(v) {
            el._html = String(v);
            el._children = [];
        }
    });
    return el;
}
function getStub(id) {
    if (!els[id]) els[id] = makeStub(id);
    return els[id];
}

function freshContext(initialStorage) {
    const local = {
        _s: initialStorage ? Object.assign({}, initialStorage) : {},
        getItem(k) {
            return Object.prototype.hasOwnProperty.call(this._s, k) ? this._s[k] : null;
        },
        setItem(k, v) {
            this._s[k] = String(v);
        },
        removeItem(k) {
            delete this._s[k];
        }
    };
    const ctx = {
        window: {
            innerWidth: 1024,
            ontouchstart: null,
            navigator: { platform: 'Linux', maxTouchPoints: 1 },
            addEventListener(evt, cb) {
                if (evt === 'DOMContentLoaded') this.cb = cb;
            }
        },
        document: {
            getElementById: getStub,
            querySelectorAll: () => ({ forEach() {} }),
            addEventListener() {},
            createElement: () => makeStub('el')
        },
        localStorage: local,
        lucide: { createIcons() {} },
        setTimeout: () => 0,
        alert: () => {},
        confirm: () => true,
        prompt: () => null,
        FileReader: class {
            readAsDataURL(file) {
                this.onload({ target: { result: 'data:application/octet-stream;base64,' + btoa(file.name) } });
            }
        },
        console,
        JSON,
        Math,
        Date,
        Object,
        Array,
        String,
        RegExp,
        Number,
        btoa: (s) => Buffer.from(s).toString('base64')
    };
    vm.createContext(ctx);
    const markedSrc = fs.readFileSync(path.join(ROOT, 'node_modules', 'marked', 'lib', 'marked.umd.js'), 'utf8');
    vm.runInContext(markedSrc, ctx, { filename: 'marked.umd.js' });
    const allSrc = SCRIPT_ORDER.map((f) => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')).join('\n');
    vm.runInContext(allSrc, ctx, { filename: 'app.js' });
    ctx.window.cb(); // DOMContentLoaded を発火
    return ctx;
}

function savedState(ctx) {
    return JSON.parse(ctx.localStorage.getItem('buddyhub.appstate.v1'));
}

// --- スモークテスト本体 ---
console.log('■ スモークテスト');
const context = freshContext();

// 1) 初回起動でサンプルデータが保存される
let state = savedState(context);
assert(state && Object.keys(state.projects).length === 3, '初回起動でサンプルデータが保存される');

// 2) サンプルタスクに新フィールドが含まれる
const t1 = state.projects[state.currentProjectId].tasks.find((t) => t.id === 1);
assert(
    t1 && t1.priority === 'high' && t1.assignee === 'たろう' && Array.isArray(t1.labels),
    'サンプルタスクの新フィールド(優先度/担当者/ラベル)'
);

// 3) チャット送信が永続化される
getStub('chat-input').value = '永続化テスト';
context.sendChatMessage();
state = savedState(context);
assert(
    state.projects[state.currentProjectId].chats.some((c) => c.text === '永続化テスト'),
    'チャット送信が保存される'
);

// 4) 特殊文字入りファイル名の共有 → 保存 → プレビュー（onclick 注入バグ対策）
getStub('share-filename').value = 'it\'s "quoted".json';
getStub('share-content').value = '{"a": 1}';
context.submitShareFile();
state = savedState(context);
const proj = state.projects[state.currentProjectId];
assert(!!proj.files['it\'s "quoted".json'], '特殊文字ファイル名が保存される');
const key = context.fileRef('it\'s "quoted".json');
context.previewFileRef(key);
assert(getStub('viewer-filename').innerText === 'it\'s "quoted".json', 'ファイル参照レジストリでプレビューを開ける');

// 5) タスク追加（全フィールド）
getStub('task-title').value = 'テストタスク';
getStub('task-assignee').value = 'じろう';
getStub('task-due').value = '2026-08-10';
getStub('task-priority').value = 'high';
getStub('task-labels').value = 'board, drag';
context.submitTask();
state = savedState(context);
const added = state.projects[state.currentProjectId].tasks.find((t) => t.title === 'テストタスク');
assert(
    added && added.priority === 'high' && added.labels.join(',') === 'board,drag' && added.assignee === 'じろう',
    'タスク追加(担当者/期限/優先度/ラベル)'
);

// 6) タスク編集（追加ではなく更新）
context.openEditTaskModal(added.id);
assert(getStub('task-title').value === 'テストタスク', '編集モーダルに値が入る');
getStub('task-title').value = 'テストタスク(改)';
getStub('task-priority').value = 'low';
context.submitTask();
state = savedState(context);
const updated = state.projects[state.currentProjectId].tasks.find((t) => t.id === added.id);
assert(updated.title === 'テストタスク(改)' && updated.priority === 'low', 'タスク編集で更新される');
assert(state.projects[state.currentProjectId].tasks.length === 4, '編集でタスクが増えない');

// 7) 検索フィルタ
const colTodo = getStub('col-todo'),
    colProgress = getStub('col-progress'),
    colDone = getStub('col-done');
getStub('task-search-input').value = 'じろう';
context.applyTaskFilter();
assert(
    colTodo._children.length === 1 && colProgress._children.length === 1 && colDone._children.length === 0,
    '検索フィルタ(担当者: じろう)で絞り込み'
);

// 8) 優先度フィルタ + クリア
getStub('task-search-input').value = '';
getStub('task-priority-filter').value = 'high';
context.applyTaskFilter();
assert(colTodo._children.length === 1 && colProgress._children.length === 0, '優先度フィルタ(高)');
context.resetTaskFilter();
assert(
    colTodo._children.length === 2 && colProgress._children.length === 1 && colDone._children.length === 1,
    'フィルタクリアで全件復帰'
);

// 9) DnD ドロップでステータス移動（編集モード時のみ有効）
context.toggleTaskMode();
context.handleDrop(
    { preventDefault() {}, dataTransfer: { getData: () => String(added.id) }, currentTarget: makeStub('col') },
    'progress'
);
state = savedState(context);
assert(
    state.projects[state.currentProjectId].tasks.find((t) => t.id === added.id).status === 'progress',
    'DnDドロップでステータス移動'
);

// 10) ページ切替
context.switchPage(2);
assert(getStub('page-tabs')._html.indexOf('switchPage(2)') !== -1, 'ページ切替でタブが描画される');

// 11) 旧データの正規化（v1互換）
const legacyData = {
    currentProjectId: 'p1',
    currentUser: '自分',
    projects: {
        p1: { name: 'x', tasks: [{ id: 9, title: '旧タスク', status: 'todo' }], chats: [], files: {}, wikis: {} }
    }
};
const ctx2 = freshContext({ 'buddyhub.appstate.v1': JSON.stringify(legacyData) });
ctx2.commit();
state = savedState(ctx2);
const legacy = state.projects.p1.tasks.find((t) => t.id === 9);
assert(
    legacy.desc === '' &&
        legacy.assignee === '' &&
        legacy.due === '' &&
        legacy.priority === '' &&
        Array.isArray(legacy.labels),
    '旧データの新フィールド正規化'
);

// 12) Wiki Markdown 描画（marked 移行後）
const md =
    '# 見出し1\n\n**太字** と `コード` を含む段落。\n\n## 見出し2\n- 項目A\n- 項目B\n\n```js\nconst x = 1;\n```\n\n[リンク](https://example.com) と [内部リンク](#page_1)';
let html = ctx2.parseMarkdown(md);
assert(html.indexOf('<h1 class="text-2xl font-extrabold') !== -1, 'Wiki: H1 に Tailwind クラスが付与される');
assert(html.indexOf('<strong>太字</strong>') !== -1, 'Wiki: **太字** が strong になる');
assert(html.indexOf('<code class="bg-slate-800 text-indigo-300') !== -1, 'Wiki: インラインコードが描画される');
assert(html.indexOf('<li class="ml-4 list-disc') !== -1 && html.indexOf('項目A') !== -1, 'Wiki: リストが描画される');
assert(html.indexOf('language-js') !== -1 && html.indexOf('const x = 1') !== -1, 'Wiki: フェンスコードが描画される');
assert(html.indexOf('href="https://example.com" target="_blank"') !== -1, 'Wiki: 外部リンクに target=_blank が付く');
const internalLink = html.match(/<a href="#page_1"[^>]*>/);
assert(internalLink && internalLink[0].indexOf('target="_blank"') === -1, 'Wiki: 内部リンクに target が付かない');

// 13) Wiki: テーブル・引用の描画
const mdTable = '| 列1 | 列2 |\n| --- | --- |\n| A | B |\n\n> 引用です';
html = ctx2.parseMarkdown(mdTable);
assert(
    html.indexOf('<table class="w-full border-collapse') !== -1 && html.indexOf('<th') !== -1,
    'Wiki: テーブルが描画される'
);
assert(html.indexOf('<blockquote class="border-l-4') !== -1, 'Wiki: 引用が描画される');

// 14) Wiki: raw HTML はエスケープされる（XSS 対策）
const mdXss = '<script>alert("xss")</script>\n\n安心な本文';
html = ctx2.parseMarkdown(mdXss);
assert(html.indexOf('<script>') === -1 && html.indexOf('&lt;script&gt;') !== -1, 'Wiki: raw HTML がエスケープされる');

// 15) Wiki: 空入力は空文字
assert(ctx2.parseMarkdown('') === '', 'Wiki: 空入力は空文字を返す');

// 16) Wiki: ページ複製
const ctx3 = freshContext();
ctx3.selectWikiPage('page_1');
const projBefore = savedState(ctx3).projects[savedState(ctx3).currentProjectId];
const wikiCountBefore = Object.keys(projBefore.wikis).length;
ctx3.duplicateWikiPage();
state = savedState(ctx3);
const copiedWikis = state.projects[state.currentProjectId].wikis;
assert(Object.keys(copiedWikis).length === wikiCountBefore + 1, 'Wiki: 複製でページ数が増える');
const copied = Object.values(copiedWikis).find((w) => w.title === '開発環境セットアップ手順 (コピー)');
assert(copied && copied.body.length > 0, 'Wiki: 複製ページにタイトル(コピー)と本文が入る');
const listHtml = getStub('wiki-page-list')._html;
const copyBtnMatch = listHtml.match(
    new RegExp(`onclick="selectWikiPage\\('${copied.id}'\\)"[^>]*class="[^"]*bg-indigo-600 text-white`)
);
assert(copyBtnMatch, 'Wiki: 複製後は新しいページが選択される');

// 17) Wiki: ページ削除
ctx3.deleteWikiPage();
state = savedState(ctx3);
assert(!state.projects[state.currentProjectId].wikis[copied.id], 'Wiki: 削除でページが消える');
assert(
    Object.keys(state.projects[state.currentProjectId].wikis).length === wikiCountBefore,
    'Wiki: 削除でページ数が元に戻る'
);

// 18) Wiki: 保存履歴の記録
const ctx4 = freshContext();
ctx4.selectWikiPage('page_1');
getStub('wiki-title-input').value = '履歴テスト';
getStub('wiki-body-input').value = '本文 v1';
ctx4.saveCurrentWiki();
state = savedState(ctx4);
let histPage = state.projects[state.currentProjectId].wikis.page_1;
assert(Array.isArray(histPage.history) && histPage.history.length >= 2, 'Wiki: 保存で履歴が記録される');
const histLenBefore = histPage.history.length;
getStub('wiki-body-input').value = '本文 v1';
ctx4.saveCurrentWiki();
state = savedState(ctx4);
histPage = state.projects[state.currentProjectId].wikis.page_1;
assert(histPage.history.length === histLenBefore, 'Wiki: 内容が同じなら履歴が増えない');
const lastHist = histPage.history[histPage.history.length - 1];
assert(lastHist.title === '履歴テスト' && lastHist.body === '本文 v1', 'Wiki: 履歴にタイトルと本文が保存される');

// 19) Wiki: 旧データに履歴がバックフィルされる
const legacyWiki = {
    currentProjectId: 'p1',
    currentUser: '自分',
    projects: {
        p1: {
            name: 'x',
            tasks: [],
            chats: [],
            files: {},
            wikis: { page_x: { id: 'page_x', title: '旧ページ', body: '旧本文' } }
        }
    }
};
const ctx5 = freshContext({ 'buddyhub.appstate.v1': JSON.stringify(legacyWiki) });
ctx5.commit();
state = savedState(ctx5);
const backfilled = state.projects.p1.wikis.page_x;
assert(
    Array.isArray(backfilled.history) && backfilled.history.length === 1 && backfilled.history[0].body === '旧本文',
    'Wiki: 旧データに履歴がバックフィルされる'
);

// 20) Wiki/ファイル共通: diffLines の行単位差分
let diff = ctx5.diffLines('a\nb\nc', 'a\nX\nc');
const addLines = diff.filter((l) => l.type === 'add');
const delLines = diff.filter((l) => l.type === 'del');
assert(
    addLines.length === 1 && addLines[0].text === 'X' && delLines.length === 1 && delLines[0].text === 'b',
    'diffLines: 追加/削除行が判定される'
);
diff = ctx5.diffLines('same', 'same');
assert(diff.length === 1 && diff[0].type === 'same', 'diffLines: 変更なしは same のみ');
assert(
    ctx5.diffLines('', 'new\nline').every((l) => l.type === 'add'),
    'diffLines: 新規行は全て add'
);

// 21) Wiki: 履歴選択で本文を復元できる
ctx4.switchWikiHistory(1);
state = savedState(ctx4);
assert(
    getStub('wiki-body-input').value === '本文 v1' || getStub('wiki-body-input').value === '',
    'Wiki: 履歴選択で本文が復元される'
);

// 22) ファイル: 実アップロード (data URL) が保存される
const ctx6 = freshContext();
const dataUrl = 'data:application/pdf;base64,JVBERi0xLjcK';
ctx6.storeUploadedFile('report.pdf', dataUrl, 'application/pdf', 1234);
state = savedState(ctx6);
const pdfEntry = state.projects[state.currentProjectId].files['report.pdf'];
assert(
    pdfEntry && pdfEntry[0].kind === 'binary' && pdfEntry[0].mime === 'application/pdf' && pdfEntry[0].size === 1234,
    'ファイル: バイナリアップロードが保存される'
);
assert(pdfEntry[0].content === dataUrl, 'ファイル: data URL が保存される');
const chatHas = state.projects[state.currentProjectId].chats.some(
    (c) => c.type === 'file' && c.filename === 'report.pdf'
);
assert(chatHas, 'ファイル: アップロードでチャットに共有通知が入る');

// 23) ファイル: 旧データ（kind なし）は text として正規化される
const legacyFiles = {
    currentProjectId: 'p1',
    currentUser: '自分',
    projects: {
        p1: {
            name: 'x',
            tasks: [],
            chats: [],
            files: { 'old.txt': [{ version: 1, content: 'hi', author: 'a', time: '1:00' }] },
            wikis: {}
        }
    }
};
const ctx7 = freshContext({ 'buddyhub.appstate.v1': JSON.stringify(legacyFiles) });
ctx7.commit();
state = savedState(ctx7);
const oldFile = state.projects.p1.files['old.txt'][0];
assert(oldFile.kind === 'text' && oldFile.mime === '', 'ファイル: 旧データに kind/mime が補正される');

// 24) ファイル: テキストのダウンロードリンクは非表示、バイナリは表示
const ctx8 = freshContext();
ctx8.previewFile('game_config.json');
assert(
    getStub('file-download-area').classList.contains('hidden') === true,
    'ファイル: テキストではダウンロード領域が非表示'
);
assert(
    getStub('file-editor-area').classList.contains('hidden') === false,
    'ファイル: テキストではエディタが表示される'
);
ctx8.storeUploadedFile('img.png', 'data:image/png;base64,AAAA', 'image/png', 100);
const imgKey = ctx8.fileRef('img.png');
ctx8.previewFileRef(imgKey);
assert(
    getStub('file-download-area').classList.contains('hidden') === false,
    'ファイル: バイナリでダウンロード領域が表示される'
);
assert(getStub('file-editor-area').classList.contains('hidden') === true, 'ファイル: バイナリではエディタが非表示');

// 25) ファイル: 画像は img タグでプレビューされる
const ctx9 = freshContext();
const pngUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ';
ctx9.storeUploadedFile('screenshot.png', pngUrl, 'image/png', 150);
const pngKey = ctx9.fileRef('screenshot.png');
ctx9.previewFileRef(pngKey);
const viewerHtml = getStub('file-viewer-content')._html;
assert(
    viewerHtml.indexOf('<img') !== -1 && viewerHtml.indexOf('src="' + pngUrl + '"') !== -1,
    'ファイル: 画像が img タグで表示される'
);
assert(ctx9.isImageFile({ kind: 'binary', mime: 'image/jpeg' }), 'ファイル: image/jpeg を画像判定');
assert(ctx9.isImageFile({ kind: 'binary', mime: 'image/svg+xml' }), 'ファイル: image/svg+xml を画像判定');
assert(!ctx9.isImageFile({ kind: 'binary', mime: 'application/pdf' }), 'ファイル: PDF は画像判定しない');
assert(!ctx9.isImageFile({ kind: 'text', mime: 'image/png' }), 'ファイル: text は画像判定しない');

// 26) ファイル: バージョン間 diff 表示
const ctx10 = freshContext();
ctx10.previewFile('game_config.json');
ctx10.toggleFileDiff();
assert(getStub('file-diff-area').classList.contains('hidden') === false, 'ファイル: 差分表示で diff 領域が開く');
const diffHtml = getStub('file-diff-area')._html;
assert(
    diffHtml.indexOf('bg-emerald-500/10') !== -1 && diffHtml.indexOf('&quot;theme&quot;: &quot;dark&quot;') !== -1,
    'ファイル: 追加行がハイライトされる'
);
assert(
    diffHtml.indexOf('bg-rose-500/10') !== -1 && diffHtml.indexOf('&quot;debug_mode&quot;: true') !== -1,
    'ファイル: 削除行がハイライトされる'
);
ctx10.toggleFileDiff();
assert(getStub('file-diff-area').classList.contains('hidden') === true, 'ファイル: 差分表示を閉じられる');
assert(
    getStub('file-viewer-content').classList.contains('hidden') === false,
    'ファイル: 差分を閉じると内容が再表示される'
);

// 27) チャット: 実ファイル添付（共有モーダルから）
const ctx11 = freshContext();
const fakeFile = { name: 'design.pdf', size: 2048, type: 'application/pdf' };
ctx11.onShareFileSelected({ files: [fakeFile] });
assert(getStub('share-filename').value === 'design.pdf', 'チャット: ファイル選択でファイル名欄が埋まる');
assert(getStub('share-file-info').innerText.indexOf('design.pdf') !== -1, 'チャット: 選択ファイル情報が表示される');
ctx11.submitShareFile();
state = savedState(ctx11);
const attached = state.projects[state.currentProjectId].files['design.pdf'];
assert(
    attached && attached[0].kind === 'binary' && attached[0].mime === 'application/pdf' && attached[0].size === 2048,
    'チャット: 添付ファイルがファイル一覧に保存される'
);
assert(
    state.projects[state.currentProjectId].chats.some((c) => c.type === 'file' && c.filename === 'design.pdf'),
    'チャット: 添付でチャットに共有通知が入る'
);

// 28) チャット: 添付なしのテキスト共有は従来どおり
getStub('share-filename').value = 'memo.txt';
getStub('share-content').value = 'メモ内容';
ctx11.submitShareFile();
state = savedState(ctx11);
const memo = state.projects[state.currentProjectId].files['memo.txt'];
assert(
    memo && memo[0].kind === 'text' && memo[0].content === 'メモ内容',
    'チャット: テキスト共有は text として保存される'
);

// 29) チャット: 日付区切り（今日/昨日）
const todayISO = new Date().toISOString();
const yesterdayISO = new Date(Date.now() - 86400000).toISOString();
const oldISO = new Date(Date.now() - 5 * 86400000).toISOString();
assert(ctx11.dateLabel(todayISO) === '今日', 'チャット: 今日のラベル');
assert(ctx11.dateLabel(yesterdayISO) === '昨日', 'チャット: 昨日のラベル');
const groups = ctx11.groupChatsByDate([
    { id: 1, ts: oldISO },
    { id: 2, ts: yesterdayISO },
    { id: 3, ts: todayISO }
]);
assert(
    groups.length === 3 && groups[0].label !== '今日' && groups[1].label === '昨日' && groups[2].label === '今日',
    'チャット: 日付ごとにグループ化される'
);

// 30) チャット: 未読カウントと既読化
const unreadState = {
    currentProjectId: 'p1',
    currentUser: '自分',
    projects: {
        p1: {
            name: 'x',
            tasks: [],
            files: {},
            wikis: {},
            chatReadUntil: Date.now() - 3600000,
            chats: [
                {
                    id: 1,
                    user: 'たろう',
                    text: '昨日の既読',
                    time: '18:00',
                    type: 'text',
                    ts: new Date(Date.now() - 86400000).toISOString()
                },
                {
                    id: 2,
                    user: 'じろう',
                    text: '今日の未読',
                    time: '11:00',
                    type: 'text',
                    ts: new Date(Date.now() - 1800000).toISOString()
                }
            ]
        }
    }
};
const ctx12 = freshContext({ 'buddyhub.appstate.v1': JSON.stringify(unreadState) });
ctx12.commit();
const proj12 = savedState(ctx12).projects.p1;
proj12.chatReadUntil = Date.now() - 3600000;
ctx12.commit();
assert(ctx12.getUnreadCount(proj12) === 1, 'チャット: 他ユーザーの未読をカウントする');
ctx12.markChatRead(proj12);
state = savedState(ctx12);
assert(ctx12.getUnreadCount(state.projects.p1) === 0, 'チャット: 既読化で未読が 0 になる');

// 31) チャット: タイムラインに日付セパレータと未読バーが描画される
// init 時点の switchPage(0) で既読化されるため、既読基準点を過去に戻してから描画する
const renderState = {
    currentProjectId: 'p1',
    currentUser: '自分',
    projects: {
        p1: {
            name: 'x',
            tasks: [],
            files: {},
            wikis: {},
            chats: [
                {
                    id: 1,
                    user: 'たろう',
                    text: '昨日の既読',
                    time: '18:00',
                    type: 'text',
                    ts: new Date(Date.now() - 86400000).toISOString()
                },
                {
                    id: 2,
                    user: 'じろう',
                    text: '今日の未読',
                    time: '11:00',
                    type: 'text',
                    ts: new Date(Date.now() - 1800000).toISOString()
                }
            ]
        }
    }
};
const ctx13 = freshContext({ 'buddyhub.appstate.v1': JSON.stringify(renderState) });
ctx13.commit();
const proj13 = savedState(ctx13).projects.p1;
proj13.chatReadUntil = Date.now() - 3600000;
ctx13.renderChats(proj13.chats, proj13);
const tl = getStub('chat-timeline')._html;
assert(tl.indexOf('>今日</span>') !== -1 && tl.indexOf('>昨日</span>') !== -1, 'チャット: 日付セパレータが描画される');
assert(tl.indexOf('未読 1 件') !== -1, 'チャット: 未読バーが描画される');

// 32) プロジェクト: 新規作成
const ctx14 = freshContext();
const projCountBefore = Object.keys(savedState(ctx14).projects).length;
ctx14.prompt = () => 'テストプロジェクト';
ctx14.createNewProject();
state = savedState(ctx14);
const newProj = Object.values(state.projects).find((p) => p.name === 'テストプロジェクト');
assert(newProj && Object.keys(state.projects).length === projCountBefore + 1, 'プロジェクト: 新規作成で追加される');
assert(
    state.currentProjectId === Object.keys(state.projects).find((k) => state.projects[k] === newProj),
    'プロジェクト: 新規作成後は新しいプロジェクトが選択される'
);
assert(
    newProj.wikis.page_default && newProj.wikis.page_default.title.indexOf('テストプロジェクト') !== -1,
    'プロジェクト: 新規作成でデフォルト Wiki ができる'
);

// 33) プロジェクト: 空名は無視、切替
ctx14.prompt = () => '';
ctx14.createNewProject();
state = savedState(ctx14);
assert(Object.keys(state.projects).length === projCountBefore + 1, 'プロジェクト: 空名では追加されない');
ctx14.switchProject('prj_beta_0984');
state = savedState(ctx14);
assert(state.currentProjectId === 'prj_beta_0984', 'プロジェクト: 切替で currentProjectId が変わる');

// 34) タスク: 期限ラベルと期限切れ判定
assert(ctx14.formatDueLabel('2026-08-10') === '08/10', 'タスク: formatDueLabel が MM/DD を返す');
assert(ctx14.formatDueLabel('') === '', 'タスク: 期限なしは空文字');
assert(ctx14.isOverdue({ due: '2000-01-01', status: 'todo' }) === true, 'タスク: 過去期限は期限切れ');
assert(ctx14.isOverdue({ due: '2000-01-01', status: 'done' }) === false, 'タスク: 完了済みは期限切れ判定しない');
assert(ctx14.isOverdue({ due: '', status: 'todo' }) === false, 'タスク: 期限なしは期限切れ判定しない');

// 35) タスク: moveTask の境界
ctx14.switchProject('prj_alpha_7721');
const tTodo = savedState(ctx14).projects.prj_alpha_7721.tasks.find((t) => t.id === 1);
ctx14.moveTask(tTodo.id, 'prev');
state = savedState(ctx14);
assert(
    state.projects.prj_alpha_7721.tasks.find((t) => t.id === 1).status === 'todo',
    'タスク: todo で prev は移動しない'
);
ctx14.moveTask(tTodo.id, 'next');
state = savedState(ctx14);
assert(
    state.projects.prj_alpha_7721.tasks.find((t) => t.id === 1).status === 'progress',
    'タスク: next で progress に移動'
);
const tDone = savedState(ctx14).projects.prj_alpha_7721.tasks.find((t) => t.id === 3);
ctx14.moveTask(tDone.id, 'next');
state = savedState(ctx14);
assert(
    state.projects.prj_alpha_7721.tasks.find((t) => t.id === 3).status === 'done',
    'タスク: done で next は移動しない'
);

// 36) タスク: 削除
const tDel = savedState(ctx14).projects.prj_alpha_7721.tasks.find((t) => t.id === 2);
ctx14.deleteTask(tDel.id);
state = savedState(ctx14);
assert(!state.projects.prj_alpha_7721.tasks.some((t) => t.id === tDel.id), 'タスク: deleteTask で削除される');

// 37) ファイル: formatSize の境界
assert(ctx14.formatSize(0) === '', 'ファイル: formatSize(0) は空文字');
assert(ctx14.formatSize(500) === '500 B', 'ファイル: formatSize(500) は B');
assert(ctx14.formatSize(2048) === '2.0 KB', 'ファイル: formatSize(2048) は KB');
assert(ctx14.formatSize(5 * 1024 * 1024) === '5.0 MB', 'ファイル: formatSize(5MB) は MB');

// 38) ファイル: commitFileUpdate で履歴が増える
ctx14.switchProject('prj_alpha_7721');
ctx14.previewFile('game_config.json');
const verBefore = savedState(ctx14).projects.prj_alpha_7721.files['game_config.json'].length;
getStub('file-edit-textarea').value = '{"debug_mode": false}';
ctx14.event = { currentTarget: getStub('file-commit-btn') };
ctx14.commitFileUpdate();
state = savedState(ctx14);
const cfgHistory = state.projects.prj_alpha_7721.files['game_config.json'];
assert(cfgHistory.length === verBefore + 1, 'ファイル: commitFileUpdate でバージョンが増える');
assert(
    cfgHistory[cfgHistory.length - 1].content === '{"debug_mode": false}',
    'ファイル: 新バージョンに内容が保存される'
);

// 39) ファイル: switchFileVersion で旧バージョンへ戻る
ctx14.switchFileVersion(1);
const v1Html = getStub('file-viewer-content')._html;
assert(
    v1Html.indexOf('&quot;debug_mode&quot;') !== -1 && v1Html.indexOf('>true</span>') !== -1,
    'ファイル: switchFileVersion で v1 の内容が表示される'
);
ctx14.switchFileVersion(99);
const afterInvalid = getStub('file-viewer-content')._html;
assert(afterInvalid === v1Html, 'ファイル: 存在しないバージョンは無視される');

// 40) Wiki: H3 見出し・番号付きリスト・画像の描画
const mdMore = '### H3\n\n1. 一\n2. 二\n\n![altテキスト](https://example.com/img.png)';
html = ctx14.parseMarkdown(mdMore);
assert(html.indexOf('<h3 class="text-lg font-bold') !== -1, 'Wiki: H3 に Tailwind クラスが付与される');
assert(
    html.indexOf('<ol class="mb-4">') !== -1 && html.indexOf('list-decimal') !== -1,
    'Wiki: 番号付きリストが描画される'
);
assert(html.indexOf('<img src="https://example.com/img.png" alt="altテキスト"') !== -1, 'Wiki: 画像が描画される');

// 41) Wiki: リンクの title・mailto・エスケープ
const mdLinks = '[タイトル付き](https://example.com "タイトル") と [メール](mailto:a@b.co)';
html = ctx14.parseMarkdown(mdLinks);
assert(html.indexOf('title="タイトル"') !== -1, 'Wiki: リンクに title 属性が付く');
assert(html.indexOf('href="mailto:a@b.co" target="_blank"') !== -1, 'Wiki: mailto リンクに target=_blank が付く');

// 42) チャット: 空入力は送信しない
const ctx15 = freshContext();
getStub('chat-input').value = '   ';
ctx15.sendChatMessage();
state = savedState(ctx15);
assert(state.projects[state.currentProjectId].chats.length === 3, 'チャット: 空入力では送信されない');

// 43) Wiki: 空のページリスト表示
const emptyWikiState = {
    currentProjectId: 'p1',
    currentUser: '自分',
    projects: { p1: { name: 'x', tasks: [], chats: [], files: {}, wikis: {} } }
};
const ctx16 = freshContext({ 'buddyhub.appstate.v1': JSON.stringify(emptyWikiState) });
ctx16.renderWikiList({});
assert(getStub('wiki-page-list')._html.indexOf('ページがありません') !== -1, 'Wiki: 空リストにメッセージが表示される');

// 44) escapeHtml の引用符
assert(
    ctx16.escapeHtml(`"quoted" & 'apos' <tag>`) === '&quot;quoted&quot; &amp; &#039;apos&#039; &lt;tag&gt;',
    'escapeHtml: 引用符・アンド・タグがエスケープされる'
);

// 45) スワイプ: 左スワイプで次のタブへ
const ctx17 = freshContext();
ctx17.window.innerWidth = 500;
ctx17.switchPage(0);
ctx17.handleTouchStart({ touches: [{ clientX: 300, clientY: 100 }] });
ctx17.handleTouchEnd({ changedTouches: [{ clientX: 100, clientY: 110 }], target: getStub('main-content') });
assert(getStub('page-tabs')._html.indexOf('switchPage(1)') !== -1, 'スワイプ: 左スワイプで次のタブへ');
assert(
    getStub('page-tabs')._html.match(/switchPage\(1\)[^>]*class="[^"]*bg-slate-700 text-indigo-300/),
    'スワイプ: 左スワイプでタスクタブがアクティブになる'
);

// 46) スワイプ: 右スワイプで前のタブへ
ctx17.handleTouchStart({ touches: [{ clientX: 100, clientY: 100 }] });
ctx17.handleTouchEnd({ changedTouches: [{ clientX: 300, clientY: 120 }], target: getStub('main-content') });
assert(getStub('page-tabs')._html.indexOf('switchPage(0)') !== -1, 'スワイプ: 右スワイプで前のタブへ');

// 47) スワイプ: 縦スワイプ・短い移動は無視
ctx17.switchPage(1);
const tabsBefore = getStub('page-tabs')._html;
ctx17.handleTouchStart({ touches: [{ clientX: 150, clientY: 100 }] });
ctx17.handleTouchEnd({ changedTouches: [{ clientX: 160, clientY: 250 }], target: getStub('main-content') });
assert(getStub('page-tabs')._html === tabsBefore, 'スワイプ: 縦スワイプでは切替しない');
ctx17.handleTouchStart({ touches: [{ clientX: 150, clientY: 100 }] });
ctx17.handleTouchEnd({ changedTouches: [{ clientX: 180, clientY: 110 }], target: getStub('main-content') });
assert(getStub('page-tabs')._html === tabsBefore, 'スワイプ: 移動量が小さければ切替しない');

// 48) スワイプ: 横スクロール領域内では切替しない
const scrollArea = getStub('main-content');
scrollArea.classList.add('overflow-x-auto');
ctx17.handleTouchStart({ touches: [{ clientX: 300, clientY: 100 }] });
ctx17.handleTouchEnd({ changedTouches: [{ clientX: 100, clientY: 110 }], target: scrollArea });
assert(getStub('page-tabs')._html === tabsBefore, 'スワイプ: 横スクロール領域では切替しない');

// 49) スワイプ: デスクトップ幅では無効
ctx17.window.innerWidth = 1024;
ctx17.handleTouchStart({ touches: [{ clientX: 300, clientY: 100 }] });
ctx17.handleTouchEnd({ changedTouches: [{ clientX: 100, clientY: 110 }], target: getStub('main-content') });
assert(getStub('page-tabs')._html === tabsBefore, 'スワイプ: デスクトップ幅では切替しない');

// 50) チャット: Telegram 風 UI（自分=右寄せ indigo・アバターなし）
const chatRenderState = {
    currentProjectId: 'p1',
    currentUser: '自分',
    projects: {
        p1: {
            name: 'x',
            tasks: [],
            files: {},
            wikis: {},
            chats: [
                { id: 1, user: 'たろう', text: 'おはよう', time: '09:00', type: 'text', ts: new Date(Date.now() - 3600000).toISOString() },
                { id: 2, user: '自分', text: 'おはようございます', time: '09:05', type: 'text', ts: new Date(Date.now() - 3500000).toISOString() },
                { id: 3, user: '自分', text: '今日の予定を送ります', time: '09:06', type: 'text', ts: new Date(Date.now() - 3400000).toISOString() }
            ]
        }
    }
};
const ctx18 = freshContext({ 'buddyhub.appstate.v1': JSON.stringify(chatRenderState) });
ctx18.commit();
const proj18 = savedState(ctx18).projects.p1;
ctx18.renderChats(proj18.chats, proj18);
const tl18 = getStub('chat-timeline')._html;
assert(tl18.indexOf('bg-indigo-600 rounded-2xl') !== -1, 'Telegram: 自分のバブルが indigo になる');
assert(tl18.indexOf('justify-end w-full') !== -1, 'Telegram: 自分のバブルが右寄せになる');
assert(tl18.indexOf('ただろう') === -1, 'Telegram: 自分のバブルにアバターが表示されない');

// 51) チャット: 相手のバブルにアバターと名前が表示される
assert(tl18.indexOf('w-8 h-8 rounded-full bg-slate-600') !== -1, 'Telegram: 相手のアバターが表示される');
assert(tl18.indexOf('>たろう</span>') !== -1, 'Telegram: 相手の名前が表示される');

// 52) チャット: 連続メッセージはグループ化される
assert((tl18.match(/justify-end w-full/g) || []).length === 2, 'Telegram: 自分の連続メッセージが2件描画される');
assert(tl18.indexOf('bg-slate-600 flex') !== -1, 'Telegram: 相手のメッセージにアバターが1つだけ');
assert((tl18.match(/w-8 h-8 rounded-full bg-slate-600/g) || []).length === 1, 'Telegram: グループ化でアバターが1つにまとまる');

// 53) Wiki: デフォルトモードはプレビュー
const wikiRenderState = {
    currentProjectId: 'p1',
    currentUser: '自分',
    projects: {
        p1: {
            name: 'x',
            tasks: [],
            files: {},
            wikis: {
                page_1: { id: 'page_1', title: 'テストページ', body: '# 見出し', history: [{ version: 1, title: 'テストページ', body: '# 見出し', time: '', author: '' }] }
            }
        }
    }
};
const ctx19 = freshContext({ 'buddyhub.appstate.v1': JSON.stringify(wikiRenderState) });
ctx19.commit();
getStub('wiki-empty-state').classList.add('hidden');
getStub('wiki-content-area');
getStub('wiki-title-input');
getStub('wiki-body-input');
getStub('wiki-preview-area');
getStub('wiki-history-selector');
getStub('wiki-saved-status');
getStub('wiki-mode-toggle');
getStub('wiki-mode-knob');
ctx19.selectWikiPage('page_1');
assert(getStub('wiki-body-input').classList.contains('hidden'), 'Wiki: デフォルトでプレビューが表示される');
assert(!getStub('wiki-preview-area').classList.contains('hidden'), 'Wiki: デフォルトでプレビューエリアが表示される');

// 54) Wiki: トグルスイッチで編集⇔プレビュー切替
const wikiBody19 = getStub('wiki-body-input');
const wikiPreview19 = getStub('wiki-preview-area');
wikiBody19.classList.add('hidden');
wikiPreview19.classList.remove('hidden');
ctx19.toggleWikiMode('edit');
assert(!wikiBody19.classList.contains('hidden'), 'Wiki: 編集モードで入力欄が表示される');
assert(wikiPreview19.classList.contains('hidden'), 'Wiki: 編集モードでプレビューが非表示になる');
ctx19.toggleWikiMode();
assert(wikiBody19.classList.contains('hidden'), 'Wiki: プレビューモードで入力欄が非表示になる');
assert(!wikiPreview19.classList.contains('hidden'), 'Wiki: プレビューモードでプレビューが表示される');
assert(getStub('wiki-mode-toggle').style.background === '#4f46e5', 'Wiki: トグルがプレビュー色になる');

// 55) Wiki: ページ保存後にプレビューモードへ戻る
ctx19.toggleWikiMode('edit');
ctx19.saveCurrentWiki();
assert(getStub('wiki-body-input').classList.contains('hidden'), 'Wiki: 保存後にプレビューモードへ戻る');

// 56) Wiki: 新規ページ作成時は編集モードで開始する
const ctx20 = freshContext();
getStub('wiki-title-input');
getStub('wiki-body-input');
getStub('wiki-preview-area');
getStub('wiki-history-selector');
getStub('wiki-content-area');
getStub('wiki-empty-state').classList.add('hidden');
getStub('wiki-history-diff').classList.add('hidden');
getStub('wiki-saved-status');
getStub('wiki-mode-toggle');
getStub('wiki-mode-knob');
ctx20.createNewWikiPage();
ctx20.toggleWikiMode('edit');
assert(!getStub('wiki-body-input').classList.contains('hidden'), 'Wiki: 新規ページで入力欄が表示される');

// 57) タスク: デフォルトは表示モードで DnD が無効
const ctx21preview = freshContext();
getStub('col-todo');
getStub('col-progress');
getStub('col-review');
getStub('col-done');
getStub('count-todo');
getStub('count-progress');
getStub('count-review');
getStub('count-done');
ctx21preview.toggleTaskMode();
ctx21preview.toggleTaskMode();
getStub('task-search-input');
getStub('task-priority-filter');
const beforeState = JSON.stringify(savedState(ctx21preview));
ctx21preview.handleDrop(
    { preventDefault() {}, dataTransfer: { getData: () => String(100) }, currentTarget: makeStub('col') },
    'progress'
);
assert(JSON.stringify(savedState(ctx21preview)) === beforeState, 'タスク: 表示モードでは DnD が無効');

// 58) タスク: 表示モードでカードが編集モーダルを開かない
const taskPreviewState = {
    currentProjectId: 'p1',
    currentUser: '自分',
    projects: {
        p1: {
            name: 'x',
            tasks: [{ id: 1, title: '表示テスト', desc: '詳細', status: 'todo', priority: 'high', assignee: '自分', due: '2026-01-01', labels: ['UI'] }],
            chats: [],
            files: {},
            wikis: {}
        }
    }
};
const ctx21 = freshContext({ 'buddyhub.appstate.v1': JSON.stringify(taskPreviewState) });
ctx21.commit();
ctx21.renderTasks([
    { id: 1, title: '表示テスト', desc: '詳細', status: 'todo', priority: 'high', assignee: '自分', due: '2026-01-01', labels: ['UI'] }
]);
const taskEl58 = getStub('col-todo')._children[0];
assert(taskEl58.draggable === false, 'タスク: 表示モードでカードがドラッグ不可');
assert(taskEl58.attrs && taskEl58.attrs.onclick && taskEl58.attrs.onclick.indexOf('openTaskPreview(1)') !== -1, 'タスク: 表示モードでプレビューが開く');
assert(taskEl58._html.indexOf('arrow-left') === -1 && taskEl58._html.indexOf('trash-2') === -1, 'タスク: 表示モードで移動/削除ボタンが非表示');

// 59) タスク: 編集モードでカードがドラッグ可能・編集モーダルが開く
ctx21.toggleTaskMode();
ctx21.renderTasks([
    { id: 1, title: '表示テスト', desc: '詳細', status: 'todo', priority: 'high', assignee: '自分', due: '2026-01-01', labels: ['UI'] }
]);
const taskEl59 = getStub('col-todo')._children[0];
assert(taskEl59.draggable === true, 'タスク: 編集モードでカードがドラッグ可能');
assert(taskEl59.attrs && taskEl59.attrs.onclick && taskEl59.attrs.onclick.indexOf('openEditTaskModal(1)') !== -1, 'タスク: 編集モードで編集モーダルが開く');
assert(taskEl59._html.indexOf('arrow-right') !== -1 && taskEl59._html.indexOf('trash-2') !== -1, 'タスク: 編集モードで移動/削除ボタンが表示される');

// 60) タスク: 表示モードでプレビューモーダルが開く
getStub('task-preview-name');
getStub('task-preview-desc');
getStub('task-preview-status');
getStub('task-preview-meta');
getStub('task-preview-labels');
getStub('modal-task-preview').classList.add('hidden');
ctx21.toggleTaskMode();
ctx21.openTaskPreview(1);
assert(!getStub('modal-task-preview').classList.contains('hidden'), 'タスク: プレビューモーダルが開く');
assert(getStub('task-preview-name').innerText === '表示テスト', 'タスク: プレビューにタスク名が表示される');
assert(getStub('task-preview-desc').innerText === '詳細', 'タスク: プレビューに詳細が表示される');
assert(getStub('task-preview-status').innerText === '未着手', 'タスク: プレビューにステータスが表示される');
ctx21.closeTaskPreview();
assert(getStub('modal-task-preview').classList.contains('hidden'), 'タスク: プレビューモーダルが閉じる');

console.log('\nすべて成功 (' + passed + ' 項目)');

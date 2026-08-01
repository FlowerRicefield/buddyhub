        // --- ページ（タブ）切り替えロジック ---
        // 順序: チャット -> タスク -> ファイル -> Wiki
        const PAGE_ORDER = ['chat', 'board', 'files', 'wiki'];
        const PAGE_NAMES = { 'chat': 'チャット', 'board': 'タスク', 'files': 'ファイル', 'wiki': 'Wiki' };
        const PAGE_ICONS = { 'chat': 'message-square', 'board': 'kanban', 'files': 'git-branch', 'wiki': 'book-open' };
        let currentPageIndex = 0; // 初期表示はチャット

        function switchPage(index) {
            if (index < 0) index = PAGE_ORDER.length - 1;
            if (index >= PAGE_ORDER.length) index = 0;
            currentPageIndex = index;
            const tabId = PAGE_ORDER[currentPageIndex];

            // すべて隠す
            PAGE_ORDER.forEach(t => {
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

            // チャットタブの場合は最下部へスクロール
            if (tabId === 'chat') {
                setTimeout(() => {
                    const timeline = document.getElementById('chat-timeline');
                    if (timeline) timeline.scrollTop = timeline.scrollHeight;
                }, 50);
            }
            setTimeout(() => { lucide.createIcons(); }, 10);
        }

        function prevPage() { switchPage(currentPageIndex - 1); }
        function nextPage() { switchPage(currentPageIndex + 1); }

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
            currentProjectId: "prj_alpha_7721",
            currentUser: "自分",
            projects: {
                "prj_alpha_7721": { name: "メインゲーム開発", tasks: [], chats: [], files: {}, wikis: {} },
                "prj_beta_0984": { name: "自動化ツールプラグイン", tasks: [], chats: [], files: {}, wikis: {} },
                "prj_gamma_1122": { name: "週末の旅行計画", tasks: [], chats: [], files: {}, wikis: {} }
            }
        };

        function injectSampleData() {
            const p1 = appState.projects["prj_alpha_7721"];
            p1.tasks = [
                { id: 1, title: "ダウジングロジックの修正", desc: "2D Canvas上での当たり判定を最適化する", status: "todo", priority: "high", assignee: "たろう", due: "", labels: ["canvas", "バグ"] },
                { id: 2, title: "UIアセットのインポート", status: "progress", priority: "medium", assignee: "じろう", due: "", labels: ["UI"] },
                { id: 3, title: "ティッシュを引くアニメーションの実装", status: "done", priority: "low", assignee: "自分", due: "", labels: [] }
            ];
            p1.chats = [
                { id: 101, user: "たろう", text: "お疲れ様です！例のゲームのモック動くようになりました！", time: "18:24", type: "text" },
                { id: 102, user: "じろう", text: "修正した設定ファイルを共有しておきます。", time: "18:40", type: "file", filename: "game_config.json" },
                { id: 103, user: "たろう", text: "ありがとうございます！Wikiの方にも環境構築の手順をまとめておきました。", time: "19:05", type: "text" }
            ];
            p1.files["game_config.json"] = [
                { version: 1, content: '{\n  "debug_mode": true,\n  "player_speed": 4.5\n}', author: "じろう", time: "18:40" },
                { version: 2, content: '{\n  "debug_mode": false,\n  "player_speed": 5.0,\n  "theme": "dark"\n}', author: "自分", time: "20:15" }
            ];
            p1.wikis = {
                "page_1": { id: "page_1", title: "開発環境セットアップ手順", body: "# 開発環境\n\nフロントエンドの構築手順です。\n\n## 必要なツール\n- Node.js v20系\n- VSCode\n\n## 起動コマンド\n```bash\nnpm install\nnpm run dev\n```\n\n環境変数は `.env.local` にコピーして使ってください。" },
                "page_2": { id: "page_2", title: "Gitブランチ運用ルール", body: "# Git運用\n\n基本はGitHub Flowを採用します。\n\n- `main`: 常にデプロイ可能な状態\n- `feature/xxx`: 機能開発\n- `fix/xxx`: バグ修正\n\nPRは最低1名のApproveが必要です。" }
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
                try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* noop */ }
            }
        };

        // 読み込んだ状態の欠損フィールドを補正する
        function normalizeState(saved) {
            if (!saved || typeof saved !== 'object' || !saved.projects || typeof saved.projects !== 'object') return null;
            Object.values(saved.projects).forEach(p => {
                if (!Array.isArray(p.tasks)) p.tasks = [];
                else p.tasks.forEach(t => {
                    if (!t || typeof t !== 'object') return;
                    if (typeof t.desc !== 'string') t.desc = '';
                    if (typeof t.assignee !== 'string') t.assignee = '';
                    if (typeof t.due !== 'string') t.due = '';
                    if (typeof t.priority !== 'string') t.priority = '';
                    if (!Array.isArray(t.labels)) t.labels = [];
                });
                if (!Array.isArray(p.chats)) p.chats = [];
                if (!p.files || typeof p.files !== 'object') p.files = {};
                if (!p.wikis || typeof p.wikis !== 'object') p.wikis = {};
            });
            if (!saved.currentProjectId || !saved.projects[saved.currentProjectId]) {
                saved.currentProjectId = Object.keys(saved.projects)[0] || null;
            }
            if (!saved.currentUser) saved.currentUser = '自分';
            return saved;
        }

        // 状態を変更したあとに必ず呼ぶ
        function commit() { Storage.save(); }

        // --- 安全なイベントハンドラ用レジストリ ---
        // ファイル名を onclick 内に直接埋め込むと引用符で壊れるため、
        // レジストリ経由の参照キーに変換して渡す
        const fileRefRegistry = new Map();
        let fileRefSeq = 0;
        function fileRef(name) {
            const key = 'f' + (++fileRefSeq);
            fileRefRegistry.set(key, name);
            return key;
        }
        function previewFileRef(key) { const name = fileRefRegistry.get(key); if (name) previewFile(name); }

        // --- 初期化 ---
        let selectedFile = null;
        let selectedWikiId = null;
        let isSidebarOpen = false;
        let wikiMode = 'edit';

        // --- タスクの編集・フィルタ・ドラッグ&ドロップ状態 ---
        let editingTaskId = null;
        let taskSearchQuery = '';
        let taskPriorityFilter = '';
        let dragTaskId = null;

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
        });

        // --- サイドバー＆プロジェクト管理 ---
        function toggleSidebar() {
            const sidebar = document.getElementById('sidebar');
            const overlay = document.getElementById('mobile-overlay');
            isSidebarOpen = !isSidebarOpen;
            
            if (isSidebarOpen) {
                sidebar.classList.remove('-translate-x-full');
                overlay.classList.remove('hidden');
            } else {
                sidebar.classList.add('-translate-x-full');
                overlay.classList.add('hidden');
            }
        }

        function renderSidebarProjectList() {
            const list = document.getElementById('sidebar-project-list');
            list.innerHTML = Object.keys(appState.projects).map(id => {
                const proj = appState.projects[id];
                const isActive = id === appState.currentProjectId;
                return `
                    <button onclick="switchProject('${id}')" class="w-full text-left px-3 py-2.5 rounded-lg flex items-center space-x-3 transition group ${isActive ? 'bg-indigo-600/90 text-white shadow-md' : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'}">
                        <div class="w-6 h-6 rounded flex items-center justify-center shrink-0 ${isActive ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-400 group-hover:text-indigo-400'}">
                            <span class="text-xs font-bold">${escapeHtml(proj.name)[0]}</span>
                        </div>
                        <span class="truncate flex-1 text-sm font-medium ${isActive ? '' : ''}">${escapeHtml(proj.name)}</span>
                    </button>
                `;
            }).join('');
            setTimeout(() => { lucide.createIcons(); }, 10);
        }

        function switchProject(id) {
            appState.currentProjectId = id;
            selectedFile = null;
            selectedWikiId = null;
            
            // WikiとFileビューのリセット
            const wikiEmpty = document.getElementById('wiki-empty-state');
            const wikiContent = document.getElementById('wiki-content-area');
            if(wikiEmpty) wikiEmpty.classList.remove('hidden');
            if(wikiContent) wikiContent.classList.add('hidden');
            
            const vName = document.getElementById('viewer-filename');
            const vMeta = document.getElementById('viewer-meta');
            const vContent = document.getElementById('file-viewer-content');
            const vSelect = document.getElementById('version-selector');
            const fileEditor = document.getElementById('file-editor-area');
            
            if(vName) vName.innerText = "ファイルを選択してください";
            if(vMeta) vMeta.innerText = "---";
            if(vContent) vContent.innerText = "ファイルが選択されていません。";
            if(vSelect) vSelect.innerHTML = "";
            if(fileEditor) fileEditor.classList.add('hidden');
            
            renderSidebarProjectList();
            updateUI();
            
            // 選択中のプロジェクトを記憶しておく
            commit();

            // プロジェクトを切り替えたら必ずチャット画面に戻る
            switchPage(0);
            
            if (window.innerWidth < 768) {
                toggleSidebar(); // モバイルなら閉じる
            }
        }

        function createNewProject() {
            const name = prompt("新規プロジェクト名を入力してください:");
            if (!name || !name.trim()) return;
            const id = "prj_" + Math.random().toString(36).substring(2, 6) + "_" + Math.floor(Math.random() * 9000 + 1000);
            appState.projects[id] = { name: name.trim(), tasks: [], chats: [], files: {}, wikis: {} };
            appState.currentProjectId = id;
            
            appState.projects[id].wikis["page_default"] = {
                id: "page_default", title: "Welcome to " + name, body: "# 新しいプロジェクトへようこそ！\n\nここにプロジェクトの概要などを記載できます。"
            };

            renderSidebarProjectList();
            updateUI();
            switchPage(0);
            commit();
        }

        function updateUI() {
            const proj = appState.projects[appState.currentProjectId];
            if(!proj) return;

            // 前回の描画で作成したファイル参照キーを破棄する
            fileRefRegistry.clear();

            // ヘッダー情報の更新
            document.getElementById('header-project-name').innerText = proj.name;
            document.getElementById('header-project-id').innerText = appState.currentProjectId;

            renderTasks(proj.tasks);
            renderChats(proj.chats);
            renderWikiList(proj.wikis);
            renderFileList(proj.files);
        }

        // --- タスク ---
        const PRIORITY_META = {
            high:   { label: '高', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
            medium: { label: '中', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
            low:    { label: '低', cls: 'bg-slate-500/15 text-slate-400 border-slate-500/30' }
        };

        function formatDueLabel(due) {
            if (!due) return '';
            const parts = due.split('-');
            return `${parts[1]}/${parts[2]}`;
        }
        function isOverdue(task) {
            if (!task.due || task.status === 'done') return false;
            const now = new Date();
            const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
            return task.due < today;
        }

        function renderTasks(tasks) {
            const cols = { todo: 'col-todo', progress: 'col-progress', review: 'col-review', done: 'col-done' };
            Object.values(cols).forEach(id => { const el = document.getElementById(id); if(el) el.innerHTML = ''; });
            let counts = { todo: 0, progress: 0, review: 0, done: 0 };

            const q = taskSearchQuery.toLowerCase();
            const visible = tasks.filter(t => {
                if (!cols[t.status]) return false;
                if (taskPriorityFilter && t.priority !== taskPriorityFilter) return false;
                if (!q) return true;
                const haystack = [t.title, t.desc, t.assignee, (t.labels || []).join(' ')].join(' ').toLowerCase();
                return haystack.indexOf(q) !== -1;
            });

            visible.forEach(task => {
                counts[task.status]++;
                const taskEl = document.createElement('div');
                taskEl.className = "bg-slate-800/80 p-3 sm:p-4 rounded-lg border border-slate-700 shadow-sm hover:border-slate-500 transition group relative cursor-grab active:cursor-grabbing select-none";
                taskEl.draggable = true;
                taskEl.setAttribute('ondragstart', `handleDragStart(event, ${task.id})`);
                taskEl.setAttribute('ondragend', 'handleDragEnd(event)');
                taskEl.setAttribute('onclick', `openEditTaskModal(${task.id})`);

                let statusColor = 'bg-slate-500';
                if(task.status === 'progress') statusColor = 'bg-amber-500';
                if(task.status === 'review') statusColor = 'bg-purple-500';
                if(task.status === 'done') statusColor = 'bg-emerald-500';

                const prio = PRIORITY_META[task.priority];
                const overdue = isOverdue(task);
                const labels = (task.labels || []).map(l => `<span class="px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-300 text-[10px] font-medium">${escapeHtml(l)}</span>`).join('');

                taskEl.innerHTML = `
                    <div class="absolute left-0 top-0 bottom-0 w-1 ${statusColor} rounded-l-lg opacity-50 group-hover:opacity-100 transition"></div>
                    <div class="pl-2">
                        <div class="flex flex-wrap gap-1.5 mb-1.5 items-center">
                            ${prio ? `<span class="px-1.5 py-0.5 rounded border text-[10px] font-bold ${prio.cls}">${prio.label}</span>` : ''}
                            ${task.due ? `<span class="text-[10px] font-medium flex items-center space-x-1 ${overdue ? 'text-rose-400' : 'text-slate-400'}"><i data-lucide="calendar" class="w-3 h-3"></i><span>${formatDueLabel(task.due)}${overdue ? ' 期限切れ' : ''}</span></span>` : ''}
                        </div>
                        <h4 class="text-sm font-bold text-slate-100 mb-1 leading-snug">${escapeHtml(task.title)}</h4>
                        ${task.desc ? `<p class="text-xs text-slate-400 line-clamp-2 mb-2">${escapeHtml(task.desc)}</p>` : ''}
                        ${labels ? `<div class="flex flex-wrap gap-1 mb-2">${labels}</div>` : ''}
                        <div class="flex justify-between items-center mt-3 pt-2 border-t border-slate-700/60">
                            <div class="flex items-center space-x-2 min-w-0">
                                <span class="text-[10px] font-mono text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded shrink-0">#T-${task.id}</span>
                                ${task.assignee ? `<span class="text-[10px] text-slate-400 flex items-center space-x-1 min-w-0"><span class="w-4 h-4 rounded-full bg-slate-600 flex items-center justify-center text-[9px] font-bold text-white shrink-0">${escapeHtml(task.assignee)[0]}</span><span class="truncate">${escapeHtml(task.assignee)}</span></span>` : ''}
                            </div>
                            <div class="flex space-x-1 sm:opacity-0 group-hover:opacity-100 transition">
                                ${task.status !== 'todo' ? `<button onclick="event.stopPropagation(); moveTask(${task.id}, 'prev')" class="bg-slate-700 hover:bg-indigo-600/80 text-slate-300 rounded p-1 transition"><i data-lucide="arrow-left" class="w-3 h-3"></i></button>` : ''}
                                ${task.status !== 'done' ? `<button onclick="event.stopPropagation(); moveTask(${task.id}, 'next')" class="bg-slate-700 hover:bg-indigo-600/80 text-slate-300 rounded p-1 transition"><i data-lucide="arrow-right" class="w-3 h-3"></i></button>` : ''}
                                <button onclick="event.stopPropagation(); deleteTask(${task.id})" class="bg-slate-700 hover:bg-rose-600/80 text-slate-300 rounded p-1 ml-1 transition"><i data-lucide="trash-2" class="w-3 h-3"></i></button>
                            </div>
                        </div>
                    </div>
                `;
                document.getElementById(cols[task.status]).appendChild(taskEl);
            });
            ['todo', 'progress', 'review', 'done'].forEach(s => { const el = document.getElementById(`count-${s}`); if(el) el.innerText = counts[s]; });
            setTimeout(() => { lucide.createIcons(); }, 10);
        }

        // --- タスクの追加 / 編集モーダル ---
        function openTaskModal() {
            editingTaskId = null;
            document.getElementById('modal-task-title').innerText = '新規タスク追加';
            document.getElementById('task-submit-label').innerText = '追加';
            ['task-title', 'task-desc', 'task-assignee', 'task-due', 'task-labels'].forEach(id => document.getElementById(id).value = '');
            document.getElementById('task-priority').value = '';
            document.getElementById('modal-task').classList.remove('hidden');
            setTimeout(() => { document.getElementById('task-title').focus(); }, 10);
        }
        function openEditTaskModal(id) {
            const task = appState.projects[appState.currentProjectId].tasks.find(t => t.id === id);
            if(!task) return;
            editingTaskId = id;
            document.getElementById('modal-task-title').innerText = 'タスクを編集';
            document.getElementById('task-submit-label').innerText = '保存';
            document.getElementById('task-title').value = task.title || '';
            document.getElementById('task-desc').value = task.desc || '';
            document.getElementById('task-assignee').value = task.assignee || '';
            document.getElementById('task-due').value = task.due || '';
            document.getElementById('task-priority').value = task.priority || '';
            document.getElementById('task-labels').value = (task.labels || []).join(', ');
            document.getElementById('modal-task').classList.remove('hidden');
            setTimeout(() => { document.getElementById('task-title').focus(); }, 10);
        }
        function closeTaskModal() {
            editingTaskId = null;
            document.getElementById('modal-task').classList.add('hidden');
        }
        function submitTask() {
            const title = document.getElementById('task-title').value.trim();
            if(!title) return;
            const proj = appState.projects[appState.currentProjectId];
            const data = {
                title,
                desc: document.getElementById('task-desc').value.trim(),
                assignee: document.getElementById('task-assignee').value.trim(),
                due: document.getElementById('task-due').value,
                priority: document.getElementById('task-priority').value,
                labels: document.getElementById('task-labels').value.split(',').map(s => s.trim()).filter(Boolean)
            };
            if (editingTaskId !== null) {
                const task = proj.tasks.find(t => t.id === editingTaskId);
                if(task) Object.assign(task, data);
            } else {
                proj.tasks.push(Object.assign({ id: Math.floor(Math.random() * 9000) + 1000, status: 'todo' }, data));
            }
            closeTaskModal(); commit(); updateUI();
        }
        function moveTask(id, direction) {
            const statuses = ['todo', 'progress', 'review', 'done'];
            const tasks = appState.projects[appState.currentProjectId].tasks;
            const task = tasks.find(t => t.id === id);
            if(!task) return;
            let idx = statuses.indexOf(task.status);
            if(direction === 'next' && idx < 3) task.status = statuses[idx + 1];
            if(direction === 'prev' && idx > 0) task.status = statuses[idx - 1];
            commit(); updateUI();
        }
        function deleteTask(id) {
            if(!confirm("削除しますか？")) return;
            appState.projects[appState.currentProjectId].tasks = appState.projects[appState.currentProjectId].tasks.filter(t => t.id !== id);
            commit(); updateUI();
        }

        // --- 検索 / フィルタ ---
        function applyTaskFilter() {
            taskSearchQuery = document.getElementById('task-search-input').value.trim();
            taskPriorityFilter = document.getElementById('task-priority-filter').value;
            renderTasks(appState.projects[appState.currentProjectId].tasks);
        }
        function resetTaskFilter() {
            document.getElementById('task-search-input').value = '';
            document.getElementById('task-priority-filter').value = '';
            taskSearchQuery = ''; taskPriorityFilter = '';
            renderTasks(appState.projects[appState.currentProjectId].tasks);
        }

        // --- ドラッグ＆ドロップ ---
        function handleDragStart(e, id) {
            dragTaskId = id;
            if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(id)); }
            const el = e.currentTarget;
            if (el) el.classList.add('opacity-40', 'ring-2', 'ring-indigo-500/60');
        }
        function handleDragEnd(e) {
            dragTaskId = null;
            const el = e.currentTarget;
            if (el) el.classList.remove('opacity-40', 'ring-2', 'ring-indigo-500/60');
            clearColumnHighlights();
        }
        function handleDragOver(e) {
            e.preventDefault();
            if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
            e.currentTarget.classList.add('ring-2', 'ring-indigo-500/60', 'bg-slate-700/40');
        }
        function handleDragLeave(e) {
            e.currentTarget.classList.remove('ring-2', 'ring-indigo-500/60', 'bg-slate-700/40');
        }
        function handleDrop(e, status) {
            e.preventDefault();
            let id = dragTaskId;
            if (id === null) id = Number(e.dataTransfer && e.dataTransfer.getData('text/plain'));
            const tasks = appState.projects[appState.currentProjectId].tasks;
            const task = tasks.find(t => t.id === id);
            if(task && task.status !== status) { task.status = status; commit(); updateUI(); }
            clearColumnHighlights();
        }
        function clearColumnHighlights() {
            document.querySelectorAll('.board-col').forEach(el => el.classList.remove('ring-2', 'ring-indigo-500/60', 'bg-slate-700/40'));
        }

        function renderChats(chats) {
            const container = document.getElementById('chat-timeline');
            if(!container) return;
            if(chats.length === 0) { container.innerHTML = `<div class="flex h-full items-center justify-center text-slate-500 text-sm">メッセージはありません</div>`; return; }
            container.innerHTML = chats.map(chat => {
                const isMe = chat.user === appState.currentUser;
                const wrapperClass = isMe ? 'flex-row-reverse space-x-reverse' : '';
                const bubbleClass = isMe ? 'bg-indigo-600/30 border-indigo-500/40 rounded-tr-none' : 'bg-slate-800 border-slate-700/50 rounded-tl-none';
                if (chat.type === 'file') {
                    return `
                        <div class="flex items-start space-x-3 ${wrapperClass} w-full">
                            <div class="w-8 h-8 rounded-full ${isMe?'bg-indigo-600':'bg-slate-600'} flex items-center justify-center text-xs font-bold shrink-0 text-white shadow">${chat.user[0]}</div>
                            <div class="space-y-1 flex-1 max-w-[85%] sm:max-w-md">
                                <div class="flex items-baseline space-x-2 ${isMe ? 'justify-end' : ''}"><span class="text-xs font-medium text-slate-400">${chat.user}</span><span class="text-[10px] text-slate-500">${chat.time}</span></div>
                                <div class="bg-slate-800 border border-slate-700 rounded-xl p-3 shadow-sm">
                                    <div class="flex items-center space-x-1 mb-2 text-xs text-slate-400"><i data-lucide="share" class="w-3 h-3"></i><span>ファイルを共有しました</span></div>
                                    <div class="bg-slate-900 border border-slate-700/60 rounded-lg p-2.5 flex items-center justify-between">
                                        <div class="flex items-center space-x-2 overflow-hidden flex-1 mr-2"><i data-lucide="file-code" class="text-indigo-400 w-5 h-5 shrink-0"></i><span class="text-sm font-mono text-slate-200 truncate">${escapeHtml(chat.filename)}</span></div>
                                        <button onclick="switchPage(2); previewFileRef('${fileRef(chat.filename)}')" class="shrink-0 text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded transition">開く</button>
                                    </div>
                                    ${chat.text ? `<p class="mt-2 text-sm text-slate-300">${escapeHtml(chat.text)}</p>` : ''}
                                </div>
                            </div>
                        </div>`;
                } else {
                    return `
                        <div class="flex items-start space-x-3 ${wrapperClass} w-full">
                            <div class="w-8 h-8 rounded-full ${isMe?'bg-indigo-600':'bg-slate-600'} flex items-center justify-center text-xs font-bold shrink-0 text-white shadow">${chat.user[0]}</div>
                            <div class="flex-1 max-w-[85%] sm:max-w-md space-y-1">
                                <div class="flex items-baseline space-x-2 ${isMe ? 'justify-end' : ''}"><span class="text-xs font-medium text-slate-400">${chat.user}</span><span class="text-[10px] text-slate-500">${chat.time}</span></div>
                                <div class="px-4 py-2.5 rounded-2xl border shadow-sm ${bubbleClass} inline-block ${isMe ? 'float-right' : ''}"><p class="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap break-words">${escapeHtml(chat.text)}</p></div>
                                <div class="clear-both"></div>
                            </div>
                        </div>`;
                }
            }).join('');
            setTimeout(() => { container.scrollTop = container.scrollHeight; lucide.createIcons(); }, 10);
        }

        function sendChatMessage() {
            const input = document.getElementById('chat-input'), text = input.value.trim();
            if(!text) return;
            appState.projects[appState.currentProjectId].chats.push({ id: Date.now(), user: appState.currentUser, text, time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}), type: 'text' });
            input.value = ''; input.focus(); commit(); updateUI();
        }

        function openShareModal() { document.getElementById('modal-share').classList.remove('hidden'); }
        function closeShareModal() { document.getElementById('modal-share').classList.add('hidden'); }
        function submitShareFile() {
            const fileInput = document.getElementById('share-filename'), contentInput = document.getElementById('share-content');
            const filename = fileInput.value.trim(), content = contentInput.value;
            if(!filename || !content.trim()) return;
            const proj = appState.projects[appState.currentProjectId];
            const timestamp = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            if (!proj.files[filename]) proj.files[filename] = [];
            const nextVersion = proj.files[filename].length + 1;
            proj.files[filename].push({ version: nextVersion, content, author: appState.currentUser, time: timestamp });
            proj.chats.push({ id: Date.now(), user: appState.currentUser, time: timestamp, type: "file", filename });
            fileInput.value = ''; contentInput.value = ''; closeShareModal(); commit(); updateUI();
        }

        function renderFileList(files) {
            const listContainer = document.getElementById('repo-file-list');
            if(!listContainer) return;
            const fileNames = Object.keys(files);
            if(fileNames.length === 0) { listContainer.innerHTML = `<div class="text-center py-6 text-slate-500"><p class="text-sm">ファイルがありません</p></div>`; return; }
            listContainer.innerHTML = fileNames.map(name => {
                const latest = files[name][files[name].length - 1];
                return `
                <button onclick="previewFileRef('${fileRef(name)}')" class="w-full text-left px-3 py-2.5 rounded-lg border flex flex-col transition ${selectedFile === name ? 'bg-indigo-600/30 border-indigo-500/50 text-indigo-200' : 'bg-slate-800/50 border-transparent text-slate-300 hover:bg-slate-700/80'}">
                    <div class="flex items-center justify-between w-full">
                        <div class="flex items-center space-x-2 truncate pr-2"><i data-lucide="file-text" class="w-4 h-4 shrink-0 text-slate-400"></i><span class="truncate font-mono text-sm">${escapeHtml(name)}</span></div>
                        <span class="bg-slate-900 text-slate-400 px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0">v${files[name].length}</span>
                    </div>
                    <div class="text-[10px] text-slate-500 mt-1 flex justify-between"><span>${latest.time}</span><span>by ${latest.author}</span></div>
                </button>`;
            }).join('');
            setTimeout(() => { lucide.createIcons(); }, 10);
        }

        function previewFile(filename) {
            selectedFile = filename; renderFileList(appState.projects[appState.currentProjectId].files);
            const history = appState.projects[appState.currentProjectId].files[filename], currentHead = history[history.length - 1];
            document.getElementById('viewer-filename').innerText = filename;
            const selector = document.getElementById('version-selector');
            selector.innerHTML = history.map(h => `<option value="${h.version}" ${h.version === currentHead.version ? 'selected' : ''}>v${h.version} (${h.author})</option>`).reverse().join('');
            displayVersionData(currentHead);
            const editArea = document.getElementById('file-editor-area'), textArea = document.getElementById('file-edit-textarea');
            if(editArea && textArea) { editArea.classList.remove('hidden'); textArea.value = currentHead.content; }
        }
        function switchFileVersion(verNum) {
            if(!selectedFile) return;
            const history = appState.projects[appState.currentProjectId].files[selectedFile], target = history.find(h => h.version == verNum);
            if(target) displayVersionData(target);
        }
        function displayVersionData(fileVerNode) {
            document.getElementById('viewer-meta').innerText = `作成: ${fileVerNode.author} | 更新: ${fileVerNode.time}`;
            const contentEl = document.getElementById('file-viewer-content');
            if(contentEl) {
                let html = escapeHtml(fileVerNode.content);
                html = html.replace(/"([^"]+)":/g, '<span class="text-indigo-300">"$1"</span>:');
                html = html.replace(/: "([^"]+)"/g, ': <span class="text-emerald-300">"$1"</span>');
                html = html.replace(/: (true|false|\d+(\.\d+)?)/g, ': <span class="text-amber-300">$1</span>');
                contentEl.innerHTML = html;
            }
        }
        function commitFileUpdate() {
            if(!selectedFile) return;
            const newContent = document.getElementById('file-edit-textarea').value;
            if(!newContent.trim()) return;
            const history = appState.projects[appState.currentProjectId].files[selectedFile], currentHead = history[history.length - 1];
            if(currentHead.content === newContent) { alert("変更がありません。"); return; }
            const nextVer = history.length + 1, timestamp = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            history.push({ version: nextVer, content: newContent, author: appState.currentUser, time: timestamp });
            appState.projects[appState.currentProjectId].chats.push({ id: Date.now(), user: appState.currentUser, text: `ファイル \`${selectedFile}\` を更新しました (v${nextVer})`, time: timestamp, type: 'text' });
            commit(); previewFile(selectedFile); updateUI();
            const btn = event.currentTarget; const origHtml = btn.innerHTML;
            btn.innerHTML = `<i data-lucide="check" class="w-3.5 h-3.5"></i><span>保存しました</span>`; btn.classList.replace('bg-emerald-600', 'bg-emerald-500');
            setTimeout(() => { btn.innerHTML = origHtml; btn.classList.replace('bg-emerald-500', 'bg-emerald-600'); lucide.createIcons(); }, 2000);
        }

        function renderWikiList(wikis) {
            const listContainer = document.getElementById('wiki-page-list');
            if(!listContainer) return;
            const keys = Object.keys(wikis);
            if(keys.length === 0) { listContainer.innerHTML = `<p class="text-center py-6 text-slate-500"><p class="text-sm">ページがありません</p></p>`; return; }
            listContainer.innerHTML = keys.map(id => `
                <button onclick="selectWikiPage('${id}')" class="w-full text-left text-sm px-3 py-2.5 rounded-lg flex items-center space-x-2 transition ${selectedWikiId === id ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:bg-slate-700/80'}">
                    <i data-lucide="file-text" class="w-4 h-4 shrink-0 ${selectedWikiId === id ? 'text-indigo-200' : 'text-slate-500'}"></i>
                    <span class="truncate flex-1">${escapeHtml(wikis[id].title || '無題のページ')}</span>
                </button>
            `).join('');
            setTimeout(() => { lucide.createIcons(); }, 10);
        }
        function createNewWikiPage() {
            const id = "page_" + Date.now();
            appState.projects[appState.currentProjectId].wikis[id] = { id, title: "", body: "" };
            updateUI(); selectWikiPage(id);
            setTimeout(() => { const t = document.getElementById('wiki-title-input'); if(t) t.focus(); toggleWikiMode('edit'); }, 50);
        }
        function selectWikiPage(id) {
            selectedWikiId = id; renderWikiList(appState.projects[appState.currentProjectId].wikis);
            const empty = document.getElementById('wiki-empty-state'), area = document.getElementById('wiki-content-area');
            if(empty) empty.classList.add('hidden'); if(area) { area.classList.remove('hidden'); area.classList.add('flex'); }
            const page = appState.projects[appState.currentProjectId].wikis[id];
            document.getElementById('wiki-title-input').value = page.title; document.getElementById('wiki-body-input').value = page.body;
            setWikiStatus(true); updateWikiPreview();
            if (window.innerWidth < 768 && area) area.scrollIntoView({ behavior: 'smooth' });
        }
        function saveCurrentWiki() {
            if(!selectedWikiId) return;
            const page = appState.projects[appState.currentProjectId].wikis[selectedWikiId];
            page.title = document.getElementById('wiki-title-input').value; page.body = document.getElementById('wiki-body-input').value;
            commit(); setWikiStatus(true); updateWikiPreview(); renderWikiList(appState.projects[appState.currentProjectId].wikis);
        }
        function setWikiStatus(isSaved) {
            const statusEl = document.getElementById('wiki-saved-status'); if(!statusEl) return;
            if(isSaved) statusEl.innerHTML = `<i data-lucide="check" class="w-3.5 h-3.5 text-emerald-400"></i> <span class="hidden sm:inline text-slate-400">保存済み</span>`;
            else statusEl.innerHTML = `<span class="inline-block w-2 h-2 bg-amber-400 rounded-full animate-pulse"></span> <span class="hidden sm:inline text-amber-400 font-medium">未保存</span>`;
            setTimeout(() => { lucide.createIcons(); }, 10);
        }
        function toggleWikiMode(mode) {
            wikiMode = mode;
            const editArea = document.getElementById('wiki-body-input'), previewArea = document.getElementById('wiki-preview-area');
            const tabEdit = document.getElementById('tab-wiki-edit'), tabPreview = document.getElementById('tab-wiki-preview');
            if(!editArea || !previewArea || !tabEdit || !tabPreview) return;
            if (mode === 'edit') {
                editArea.classList.remove('hidden'); previewArea.classList.add('hidden');
                tabEdit.className = "px-3 py-1 text-xs font-medium text-indigo-400 border-b-2 border-indigo-500 bg-slate-700/30 rounded-t";
                tabPreview.className = "px-3 py-1 text-xs font-medium text-slate-400 hover:text-slate-200 border-b-2 border-transparent";
                editArea.focus();
            } else {
                updateWikiPreview(); editArea.classList.add('hidden'); previewArea.classList.remove('hidden');
                tabEdit.className = "px-3 py-1 text-xs font-medium text-slate-400 hover:text-slate-200 border-b-2 border-transparent";
                tabPreview.className = "px-3 py-1 text-xs font-medium text-indigo-400 border-b-2 border-indigo-500 bg-slate-700/30 rounded-t";
            }
        }
        function updateWikiPreview() {
            const body = document.getElementById('wiki-body-input').value, previewArea = document.getElementById('wiki-preview-area');
            if(previewArea) previewArea.innerHTML = !body.trim() ? `<p class="text-slate-500 italic">内容がありません。</p>` : parseMarkdown(body);
        }
        const titleInput = document.getElementById('wiki-title-input'), bodyInput = document.getElementById('wiki-body-input');
        if(titleInput) titleInput.addEventListener('input', () => setWikiStatus(false));
        if(bodyInput) bodyInput.addEventListener('input', () => setWikiStatus(false));
        document.addEventListener('keydown', function(e) {
            if ((window.navigator.platform.match("Mac") ? e.metaKey : e.ctrlKey) && e.key === 's') {
                const wikiContent = document.getElementById('content-wiki');
                if (wikiContent && !wikiContent.classList.contains('hidden') && selectedWikiId) { e.preventDefault(); saveCurrentWiki(); }
            }
        });
        function escapeHtml(str) { return (!str) ? '' : str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;'); }
        function parseMarkdown(text) {
            if (!text) return ''; let html = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            html = html.replace(/^### (.*$)/gim, '<h3 class="text-lg font-bold mt-4 mb-2 text-slate-200">$1</h3>');
            html = html.replace(/^## (.*$)/gim, '<h2 class="text-xl font-bold mt-5 mb-3 text-slate-100 border-b border-slate-700 pb-1">$1</h2>');
            html = html.replace(/^# (.*$)/gim, '<h1 class="text-2xl font-extrabold mt-6 mb-4 text-indigo-300">$1</h1>');
            html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="text-slate-200 font-bold">$1</strong>');
            html = html.replace(/^\- (.*$)/gim, '<li class="ml-4 list-disc marker:text-indigo-500 my-1">$1</li>');
            html = html.replace(/(<li.*?>.*?<\/li>\n?)+/g, '<ul class="mb-4">$&</ul>');
            html = html.replace(/```([\s\S]*?)```/g, '<pre class="bg-slate-950 border border-slate-700 rounded p-3 my-3 overflow-x-auto"><code class="font-mono text-sm text-slate-300">$1</code></pre>');
            html = html.replace(/`([^`]+)`/g, '<code class="bg-slate-800 text-indigo-300 px-1.5 py-0.5 rounded text-sm font-mono">$1</code>');
            html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" class="text-indigo-400 hover:underline">$1</a>');
            html = html.split('\n\n').map(p => (p.startsWith('<h') || p.startsWith('<ul') || p.startsWith('<pre')) ? p : `<p class="mb-3 leading-relaxed">${p.replace(/\n/g, '<br>')}</p>`).join('');
            return html;
        }

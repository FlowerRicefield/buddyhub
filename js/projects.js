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
                id: "page_default", title: "Welcome to " + name, body: "# 新しいプロジェクトへようこそ！\n\nここにプロジェクトの概要などを記載できます。",
                history: [{ version: 1, title: "Welcome to " + name, body: "# 新しいプロジェクトへようこそ！\n\nここにプロジェクトの概要などを記載できます。", time: "", author: appState.currentUser }]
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


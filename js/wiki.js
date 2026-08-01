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

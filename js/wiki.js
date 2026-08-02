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
        function duplicateWikiPage() {
            if(!selectedWikiId) return;
            saveCurrentWiki();
            const proj = appState.projects[appState.currentProjectId];
            const src = proj.wikis[selectedWikiId];
            const id = "page_" + Date.now();
            proj.wikis[id] = { id, title: (src.title || '無題のページ') + ' (コピー)', body: src.body };
            commit(); selectWikiPage(id); renderWikiList(proj.wikis);
        }
        function deleteWikiPage() {
            if(!selectedWikiId) return;
            const proj = appState.projects[appState.currentProjectId];
            const page = proj.wikis[selectedWikiId];
            if(!confirm(`ページ「${page.title || '無題のページ'}」を削除しますか？`)) return;
            delete proj.wikis[selectedWikiId];
            selectedWikiId = null;
            const empty = document.getElementById('wiki-empty-state'), area = document.getElementById('wiki-content-area');
            if(empty) empty.classList.remove('hidden');
            if(area) { area.classList.add('hidden'); area.classList.remove('flex'); }
            commit(); renderWikiList(proj.wikis);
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
            if (!text) return '';
            return marked.parse(text);
        }

        // marked のデフォルトレンダラーを Tailwind スタイル + XSS 対策で拡張する
        const wikiRenderer = typeof marked !== 'undefined' ? new marked.Renderer() : null;
        if (wikiRenderer) {
            wikiRenderer.heading = function(token) {
                const content = this.parser.parseInline(token.tokens);
                const cls = {
                    1: 'text-2xl font-extrabold mt-6 mb-4 text-indigo-300',
                    2: 'text-xl font-bold mt-5 mb-3 text-slate-100 border-b border-slate-700 pb-1',
                    3: 'text-lg font-bold mt-4 mb-2 text-slate-200'
                }[token.depth] || 'text-base font-bold mt-3 mb-2 text-slate-200';
                return `<h${token.depth} class="${cls}">${content}</h${token.depth}>`;
            };
            wikiRenderer.paragraph = function(token) { return `<p class="mb-3 leading-relaxed">${this.parser.parseInline(token.tokens)}</p>`; };
            wikiRenderer.list = function(token) {
                const tag = token.ordered ? 'ol' : 'ul';
                const body = token.items.map(it => `<li class="ml-4 ${token.ordered ? 'list-decimal' : 'list-disc'} marker:text-indigo-500 my-1">${this.parser.parseInline(it.tokens)}</li>`).join('');
                return `<${tag} class="mb-4">${body}</${tag}>`;
            };
            wikiRenderer.codespan = function(token) { return `<code class="bg-slate-800 text-indigo-300 px-1.5 py-0.5 rounded text-sm font-mono">${escapeHtml(token.text)}</code>`; };
            wikiRenderer.code = function(token) {
                const langAttr = token.lang ? ` class="language-${escapeHtml(token.lang)}"` : '';
                return `<pre class="bg-slate-950 border border-slate-700 rounded p-3 my-3 overflow-x-auto"><code${langAttr} class="font-mono text-sm text-slate-300">${escapeHtml(token.text)}</code></pre>`;
            };
            wikiRenderer.blockquote = function(token) {
                return `<blockquote class="border-l-4 border-indigo-500/50 pl-4 my-3 text-slate-300 italic">${this.parser.parse(token.tokens)}</blockquote>`;
            };
            wikiRenderer.link = function(token) {
                const target = /^https?:|^mailto:/i.test(token.href) ? ' target="_blank"' : '';
                const t = token.title ? ` title="${escapeHtml(token.title)}"` : '';
                return `<a href="${escapeHtml(token.href)}"${t}${target} class="text-indigo-400 hover:underline">${this.parser.parseInline(token.tokens)}</a>`;
            };
            wikiRenderer.image = function(token) {
                const t = token.title ? ` title="${escapeHtml(token.title)}"` : '';
                return `<img src="${escapeHtml(token.href)}" alt="${escapeHtml(token.text)}"${t} class="max-w-full my-3 rounded border border-slate-700">`;
            };
            wikiRenderer.table = function(token) {
                const head = `<tr>${token.header.map(c => `<th class="border border-slate-600 px-2 py-1 text-left">${this.parser.parseInline(c.tokens)}</th>`).join('')}</tr>`;
                const body = token.rows.map(r => `<tr>${r.map(c => `<td class="border border-slate-600 px-2 py-1">${this.parser.parseInline(c.tokens)}</td>`).join('')}</tr>`).join('');
                return `<div class="overflow-x-auto my-3"><table class="w-full border-collapse text-sm">${head}${body}</table></div>`;
            };
            wikiRenderer.html = function(token) { return escapeHtml(token.text); };
            wikiRenderer.text = function(token) {
                if (token.tokens) return this.parser.parseInline(token.tokens);
                return escapeHtml(token.text);
            };
            marked.use({ renderer: wikiRenderer });
        }

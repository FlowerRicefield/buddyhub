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

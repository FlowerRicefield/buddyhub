        function renderFileList(files) {
            const listContainer = document.getElementById('repo-file-list');
            if(!listContainer) return;
            const fileNames = Object.keys(files);
            if(fileNames.length === 0) { listContainer.innerHTML = `<div class="text-center py-6 text-slate-500"><p class="text-sm">ファイルがありません</p></div>`; return; }
            listContainer.innerHTML = fileNames.map(name => {
                const latest = files[name][files[name].length - 1];
                const isBinary = latest && latest.kind === 'binary';
                return `
                <button onclick="previewFileRef('${fileRef(name)}')" class="w-full text-left px-3 py-2.5 rounded-lg border flex flex-col transition ${selectedFile === name ? 'bg-indigo-600/30 border-indigo-500/50 text-indigo-200' : 'bg-slate-800/50 border-transparent text-slate-300 hover:bg-slate-700/80'}">
                    <div class="flex items-center justify-between w-full">
                        <div class="flex items-center space-x-2 truncate pr-2"><i data-lucide="${isBinary ? 'file-binary' : 'file-text'}" class="w-4 h-4 shrink-0 text-slate-400"></i><span class="truncate font-mono text-sm">${escapeHtml(name)}</span></div>
                        <span class="bg-slate-900 text-slate-400 px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0">v${files[name].length}</span>
                    </div>
                    <div class="text-[10px] text-slate-500 mt-1 flex justify-between"><span>${latest.time}${isBinary && latest.size ? ` (${formatSize(latest.size)})` : ''}</span><span>by ${latest.author}</span></div>
                </button>`;
            }).join('');
            setTimeout(() => { lucide.createIcons(); }, 10);
        }

        function formatSize(bytes) {
            if(!bytes) return '';
            if(bytes < 1024) return bytes + ' B';
            if(bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
            return (bytes / 1024 / 1024).toFixed(1) + ' MB';
        }

        // 実ファイルのアップロード（File API で読み取った data URL を保存）
        function storeUploadedFile(filename, dataUrl, mime, size) {
            if(!filename || !dataUrl) return;
            const proj = appState.projects[appState.currentProjectId];
            if(!proj.files[filename]) proj.files[filename] = [];
            const timestamp = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            const version = proj.files[filename].length + 1;
            proj.files[filename].push({ version, content: dataUrl, author: appState.currentUser, time: timestamp, kind: 'binary', mime: mime || '', size: size || 0 });
            proj.chats.push({ id: Date.now(), user: appState.currentUser, time: timestamp, type: "file", filename, ts: new Date().toISOString() });
            commit(); updateUI(); previewFile(filename);
        }

        function handleFileUploadInput(input) {
            const file = input && input.files && input.files[0];
            if(!file) return;
            const reader = new FileReader();
            reader.onload = function(e) {
                storeUploadedFile(file.name, e.target.result, file.type, file.size);
            };
            reader.readAsDataURL(file);
            input.value = '';
        }

        function previewFile(filename) {
            selectedFile = filename; fileDiffMode = false; renderFileList(appState.projects[appState.currentProjectId].files);
            const history = appState.projects[appState.currentProjectId].files[filename], currentHead = history[history.length - 1];
            document.getElementById('viewer-filename').innerText = filename;
            const selector = document.getElementById('version-selector');
            selector.innerHTML = history.map(h => `<option value="${h.version}" ${h.version === currentHead.version ? 'selected' : ''}>v${h.version} (${h.author})</option>`).reverse().join('');
            displayVersionData(currentHead);
            const editArea = document.getElementById('file-editor-area'), textArea = document.getElementById('file-edit-textarea');
            if(editArea && textArea) {
                if(currentHead.kind === 'binary') editArea.classList.add('hidden');
                else { editArea.classList.remove('hidden'); textArea.value = currentHead.content; }
            }
            const downloadWrap = document.getElementById('file-download-area');
            if(downloadWrap) {
                if(currentHead.kind === 'binary') {
                    downloadWrap.classList.remove('hidden');
                    const link = document.getElementById('file-download-link');
                    if(link) { link.href = currentHead.content; link.setAttribute('download', filename); }
                } else downloadWrap.classList.add('hidden');
            }
            const diffBtn = document.getElementById('file-diff-btn');
            if(diffBtn) { diffBtn.classList.remove('bg-indigo-600/80'); diffBtn.classList.add('bg-slate-700/60'); }
        }
        function switchFileVersion(verNum) {
            if(!selectedFile) return;
            const history = appState.projects[appState.currentProjectId].files[selectedFile], target = history.find(h => h.version == verNum);
            if(!target) return;
            if(fileDiffMode) renderFileDiff(target.version);
            else displayVersionData(target);
        }
        function toggleFileDiff() {
            if(!selectedFile) return;
            const history = appState.projects[appState.currentProjectId].files[selectedFile];
            const currentHead = history[history.length - 1];
            if(currentHead.kind !== 'text') { alert("バイナリファイルの差分は表示できません。"); return; }
            fileDiffMode = !fileDiffMode;
            const btn = document.getElementById('file-diff-btn');
            if(btn) {
                if(fileDiffMode) { btn.classList.remove('bg-slate-700/60'); btn.classList.add('bg-indigo-600/80'); }
                else { btn.classList.remove('bg-indigo-600/80'); btn.classList.add('bg-slate-700/60'); }
            }
            if(fileDiffMode) renderFileDiff(currentHead.version);
            else {
                displayVersionData(currentHead);
                const diffArea = document.getElementById('file-diff-area'), contentEl = document.getElementById('file-viewer-content');
                if(diffArea) diffArea.classList.add('hidden');
                if(contentEl) contentEl.classList.remove('hidden');
            }
        }
        function renderFileDiff(targetVersion) {
            const history = appState.projects[appState.currentProjectId].files[selectedFile];
            const target = history.find(h => h.version == targetVersion) || history[history.length - 1];
            const idx = history.findIndex(h => h.version === target.version);
            const prev = idx > 0 ? history[idx - 1] : null;
            const prevContent = prev ? prev.content : '';
            const diffArea = document.getElementById('file-diff-area');
            const contentEl = document.getElementById('file-viewer-content');
            if(!diffArea || !contentEl) return;
            contentEl.classList.add('hidden');
            diffArea.classList.remove('hidden');
            const lines = diffLines(prevContent, target.content);
            const summary = prev ? `v${prev.version} → v${target.version}` : `v${target.version} (新規)`;
            diffArea.innerHTML = `
                <div class="text-[10px] text-slate-500 mb-2 flex items-center space-x-2">
                    <span class="bg-slate-800 px-1.5 py-0.5 rounded font-mono">${summary}</span>
                    <span class="text-emerald-400">+${lines.filter(l => l.type === 'add').length}</span>
                    <span class="text-rose-400">-${lines.filter(l => l.type === 'del').length}</span>
                </div>
                ${lines.map(l => {
                    if(l.type === 'add') return `<div class="px-2 py-0.5 bg-emerald-500/10 border-l-2 border-emerald-400 text-emerald-300"><span class="select-none mr-2 text-emerald-500">+</span><span class="font-mono text-xs">${escapeHtml(l.text)}</span></div>`;
                    if(l.type === 'del') return `<div class="px-2 py-0.5 bg-rose-500/10 border-l-2 border-rose-400 text-rose-300"><span class="select-none mr-2 text-rose-500">-</span><span class="font-mono text-xs">${escapeHtml(l.text)}</span></div>`;
                    return `<div class="px-2 py-0.5 text-slate-500 border-l-2 border-transparent"><span class="select-none mr-2 text-slate-600"> </span><span class="font-mono text-xs">${escapeHtml(l.text)}</span></div>`;
                }).join('')}`;
        }
        function isImageFile(fileVerNode) {
            return fileVerNode && fileVerNode.kind === 'binary' && /^image\/(png|jpe?g|gif|svg\+xml|webp|bmp|avif)$/i.test(fileVerNode.mime || '');
        }

        function displayVersionData(fileVerNode) {
            document.getElementById('viewer-meta').innerText = `作成: ${fileVerNode.author} | 更新: ${fileVerNode.time}`;
            const contentEl = document.getElementById('file-viewer-content');
            if(!contentEl) return;
            if(isImageFile(fileVerNode)) {
                contentEl.innerHTML = `<div class="flex items-center justify-center h-full">
                    <img src="${escapeHtml(fileVerNode.content)}" alt="${escapeHtml(selectedFile)}" class="max-w-full max-h-full rounded border border-slate-700 shadow-lg object-contain">
                </div>`;
                setTimeout(() => { lucide.createIcons(); }, 10);
                return;
            }
            if(fileVerNode.kind === 'binary') {
                contentEl.innerHTML = `<div class="flex flex-col items-center justify-center h-full text-slate-500">
                    <i data-lucide="${/^image\//i.test(fileVerNode.mime) ? 'image' : 'file-binary'}" class="w-10 h-10 mb-3 text-slate-600"></i>
                    <p class="text-sm">バイナリファイルです。</p>
                    <p class="text-xs text-slate-600 mt-1">${fileVerNode.mime ? escapeHtml(fileVerNode.mime) : 'MIME 不明'}${fileVerNode.size ? ' · ' + formatSize(fileVerNode.size) : ''}</p>
                    <a href="${escapeHtml(fileVerNode.content)}" download="${escapeHtml(selectedFile)}" class="mt-4 text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded transition">ダウンロード</a>
                </div>`;
                setTimeout(() => { lucide.createIcons(); }, 10);
                return;
            }
            let html = escapeHtml(fileVerNode.content);
            html = html.replace(/"([^"]+)":/g, '<span class="text-indigo-300">"$1"</span>:');
            html = html.replace(/: "([^"]+)"/g, ': <span class="text-emerald-300">"$1"</span>');
            html = html.replace(/: (true|false|\d+(\.\d+)?)/g, ': <span class="text-amber-300">$1</span>');
            contentEl.innerHTML = html;
        }
        function commitFileUpdate() {
            if(!selectedFile) return;
            const newContent = document.getElementById('file-edit-textarea').value;
            if(!newContent.trim()) return;
            const history = appState.projects[appState.currentProjectId].files[selectedFile], currentHead = history[history.length - 1];
            if(currentHead.content === newContent) { alert("変更がありません。"); return; }
            const nextVer = history.length + 1, timestamp = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            history.push({ version: nextVer, content: newContent, author: appState.currentUser, time: timestamp });
            appState.projects[appState.currentProjectId].chats.push({ id: Date.now(), user: appState.currentUser, text: `ファイル \`${selectedFile}\` を更新しました (v${nextVer})`, time: timestamp, type: 'text', ts: new Date().toISOString() });
            commit(); previewFile(selectedFile); updateUI();
            const btn = event.currentTarget; const origHtml = btn.innerHTML;
            btn.innerHTML = `<i data-lucide="check" class="w-3.5 h-3.5"></i><span>保存しました</span>`; btn.classList.replace('bg-emerald-600', 'bg-emerald-500');
            setTimeout(() => { btn.innerHTML = origHtml; btn.classList.replace('bg-emerald-500', 'bg-emerald-600'); lucide.createIcons(); }, 2000);
        }

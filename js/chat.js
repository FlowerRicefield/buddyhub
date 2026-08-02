        function dateLabel(ts) {
            const d = new Date(ts);
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const that = new Date(d.getFullYear(), d.getMonth(), d.getDate());
            const diff = Math.round((today - that) / 86400000);
            if(diff === 0) return '今日';
            if(diff === 1) return '昨日';
            return `${d.getMonth() + 1}月${d.getDate()}日`;
        }
        function groupChatsByDate(chats) {
            const groups = [];
            chats.forEach(c => {
                const label = dateLabel(c.ts || new Date().toISOString());
                const last = groups[groups.length - 1];
                if(last && last.label === label) last.items.push(c);
                else groups.push({ label, items: [c] });
            });
            return groups;
        }
        function getUnreadCount(proj) {
            if(!proj || !Array.isArray(proj.chats)) return 0;
            const readUntil = proj.chatReadUntil || 0;
            return proj.chats.filter(c => c.user !== appState.currentUser && new Date(c.ts || 0).getTime() > readUntil).length;
        }
        function markChatRead(proj) {
            if(!proj) return;
            proj.chatReadUntil = Date.now();
            commit();
        }
        function renderChats(chats) {
            const container = document.getElementById('chat-timeline');
            if(!container) return;
            if(chats.length === 0) { container.innerHTML = `<div class="flex h-full items-center justify-center text-slate-500 text-sm">メッセージはありません</div>`; return; }
            const proj = appState.projects[appState.currentProjectId];
            const unread = getUnreadCount(proj);
            const unreadBar = unread > 0
                ? `<div class="flex items-center justify-center py-1.5 px-3 bg-amber-500/10 border border-amber-500/30 rounded-full text-xs text-amber-300 mx-auto">
                    <span class="w-2 h-2 bg-amber-400 rounded-full animate-pulse mr-2"></span>
                    <span>未読 ${unread} 件</span>
                    <button onclick="markChatRead(appState.projects[appState.currentProjectId]); updateUI();" class="ml-3 text-amber-300 hover:text-amber-200 underline">既読にする</button>
                </div>`
                : '';
            container.innerHTML = unreadBar + groupChatsByDate(chats).map(group => {
                const sep = `<div class="flex items-center justify-center my-2"><span class="bg-slate-800 text-slate-400 text-[10px] px-2.5 py-0.5 rounded-full border border-slate-700">${group.label}</span></div>`;
                return sep + group.items.map(chat => {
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
            }).join('');
            setTimeout(() => { container.scrollTop = container.scrollHeight; lucide.createIcons(); }, 10);
        }

        function sendChatMessage() {
            const input = document.getElementById('chat-input'), text = input.value.trim();
            if(!text) return;
            appState.projects[appState.currentProjectId].chats.push({ id: Date.now(), user: appState.currentUser, text, time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}), type: 'text', ts: new Date().toISOString() });
            input.value = ''; input.focus(); commit(); updateUI();
        }

        function openShareModal() { document.getElementById('modal-share').classList.remove('hidden'); }
        function closeShareModal() {
            document.getElementById('modal-share').classList.add('hidden');
            const info = document.getElementById('share-file-info');
            if(info) info.innerText = '未選択';
            selectedShareFile = null;
            const input = document.getElementById('share-file-input');
            if(input) input.value = '';
        }
        let selectedShareFile = null;
        function onShareFileSelected(input) {
            const file = input && input.files && input.files[0];
            if(!file) return;
            selectedShareFile = file;
            const info = document.getElementById('share-file-info');
            if(info) info.innerText = file.name + ' (' + (file.size ? formatSize(file.size) : '0 B') + ')';
            const nameInput = document.getElementById('share-filename');
            if(nameInput) nameInput.value = file.name;
        }
        function submitShareFile() {
            const fileInput = document.getElementById('share-filename'), contentInput = document.getElementById('share-content');
            const filename = fileInput.value.trim(), content = contentInput.value;
            if(selectedShareFile) {
                if(!filename) return;
                const reader = new FileReader();
                const targetName = filename;
                reader.onload = function(e) {
                    storeUploadedFile(targetName, e.target.result, selectedShareFile.type || '', selectedShareFile.size || 0);
                    fileInput.value = ''; contentInput.value = ''; closeShareModal();
                };
                reader.readAsDataURL(selectedShareFile);
                return;
            }
            if(!filename || !content.trim()) return;
            const proj = appState.projects[appState.currentProjectId];
            const timestamp = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            if (!proj.files[filename]) proj.files[filename] = [];
            const nextVersion = proj.files[filename].length + 1;
            proj.files[filename].push({ version: nextVersion, content, author: appState.currentUser, time: timestamp, kind: 'text' });
            proj.chats.push({ id: Date.now(), user: appState.currentUser, time: timestamp, type: "file", filename, ts: new Date().toISOString() });
            fileInput.value = ''; contentInput.value = ''; closeShareModal(); commit(); updateUI();
        }

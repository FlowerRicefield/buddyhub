const js = require('@eslint/js');
const prettier = require('eslint-config-prettier');
const globals = require('globals');

// クラシックスクリプト（ES module なし）のため、グローバル関数を明示的に宣言する
const appGlobals = {
    lucide: 'readonly',
    marked: 'readonly',
    fileRefRegistry: 'readonly',
    // core.js
    appState: 'writable',
    commit: 'readonly',
    normalizeState: 'readonly',
    escapeHtml: 'readonly',
    fileRef: 'readonly',
    previewFileRef: 'readonly',
    diffLines: 'readonly',
    switchPage: 'readonly',
    prevPage: 'readonly',
    nextPage: 'readonly',
    renderPageTabsUI: 'readonly',
    injectSampleData: 'readonly',
    updateUI: 'readonly',
    toggleSidebar: 'readonly',
    switchProject: 'readonly',
    selectedFile: 'writable',
    selectedWikiId: 'writable',
    isSidebarOpen: 'writable',
    wikiMode: 'writable',
    fileDiffMode: 'writable',
    editingTaskId: 'writable',
    taskSearchQuery: 'writable',
    taskPriorityFilter: 'writable',
    dragTaskId: 'writable',
    taskEditMode: 'writable',
    // projects.js
    renderSidebarProjectList: 'readonly',
    createNewProject: 'readonly',
    // tasks.js
    renderTasks: 'readonly',
    applyTaskFilter: 'readonly',
    resetTaskFilter: 'readonly',
    openTaskModal: 'readonly',
    openEditTaskModal: 'readonly',
    closeTaskModal: 'readonly',
    submitTask: 'readonly',
    deleteTask: 'readonly',
    moveTask: 'readonly',
    handleDragStart: 'readonly',
    handleDragOver: 'readonly',
    handleDragLeave: 'readonly',
    handleDrop: 'readonly',
    handleDragEnd: 'readonly',
    clearColumnHighlights: 'readonly',
    formatDueLabel: 'readonly',
    isOverdue: 'readonly',
    toggleTaskMode: 'readonly',
    openTaskPreview: 'readonly',
    closeTaskPreview: 'readonly',
    // chat.js
    sendChatMessage: 'readonly',
    renderChats: 'readonly',
    dateLabel: 'readonly',
    groupChatsByDate: 'readonly',
    getUnreadCount: 'readonly',
    markChatRead: 'readonly',
    openShareModal: 'readonly',
    closeShareModal: 'readonly',
    onShareFileSelected: 'readonly',
    submitShareFile: 'readonly',
    // files.js
    previewFile: 'readonly',
    renderFileList: 'readonly',
    displayVersionData: 'readonly',
    switchFileVersion: 'readonly',
    commitFileUpdate: 'readonly',
    formatSize: 'readonly',
    isImageFile: 'readonly',
    toggleFileDiff: 'readonly',
    renderFileDiff: 'readonly',
    handleFileUploadInput: 'readonly',
    storeUploadedFile: 'readonly',
    // wiki.js
    parseMarkdown: 'readonly',
    renderWikiList: 'readonly',
    selectWikiPage: 'readonly',
    toggleWikiMode: 'readonly',
    saveCurrentWiki: 'readonly',
    createNewWikiPage: 'readonly',
    deleteWikiPage: 'readonly',
    duplicateWikiPage: 'readonly',
    setWikiStatus: 'readonly',
    renderWikiHistory: 'readonly',
    switchWikiHistory: 'readonly',
    toggleWikiHistoryDiff: 'readonly',
    renderDiffView: 'readonly',
    updateWikiPreview: 'readonly'
};

module.exports = [
    {
        ignores: ['node_modules/**']
    },
    js.configs.recommended,
    prettier,
    {
        files: ['js/**/*.js'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'script',
            globals: {
                ...globals.browser,
                ...appGlobals
            }
        },
        rules: {
            // クラシックスクリプトで全モジュールがグローバルを共有する設計のため
            // no-redeclare は off（グローバルとして宣言済みの関数を再宣言する）
            // no-unused-vars は off（HTML の inline onclick から参照される関数が多い）
            'no-redeclare': 'off',
            'no-unused-vars': 'off'
        }
    },
    {
        files: ['tests/**/*.js', 'eslint.config.js'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'commonjs',
            globals: {
                ...globals.node
            }
        },
        rules: {}
    }
];

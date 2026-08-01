# AGENTS.md — BuddyHub 開発ガイド

このリポジトリでコードを追加・変更する AI エージェント向けのガイドです。作業前に必ず読んでください。

## プロジェクト概要

チームコラボレーションツール「BuddyHub」のフロントエンドモック。チャット・タスクボード・ファイル共有（バージョン管理）・Wiki の 4 機能を持つ単一ページアプリ。バックエンドなし、データはブラウザの `localStorage` に自動保存されます。

- 開発サーバー: `npm run dev` → http://localhost:3000
- テスト: `npm test`（全モジュールの構文チェック + スモークテスト。**変更後は必ず実行**）

## ディレクトリ構成

```
index.html              ページ構造・UI（Tailwind クラス直書き）
js/core.js              状態・永続化・共通ユーティリティ（最初に読み込む）
js/projects.js          サイドバー・プロジェクト管理
js/tasks.js             タスクボード（DnD・フィルタ・編集モーダル）
js/chat.js              チャット・ファイル共有モーダル
js/files.js             ファイル一覧・履歴・コミット
js/wiki.js              Wiki・Markdown 描画
tests/smoke.test.js     スモークテスト（node + スタブDOM）
ROADMAP.md              開発ロードマップ（並行開発のタスク一覧）
```

読み込み順: `core → projects → tasks → chat → files → wiki`（index.html に記載）。`core` は必ず先頭。

## 必須の規約（守ること）

### アーキテクチャ
- **フレームワークなし**。素の JS + Tailwind（CDN）+ Lucide アイコン。
- ロジックは `js/` の**対応するモジュールにのみ追加**すること。UI 構造の変更は `index.html`、ロジックはモジュール。
- 関数は**グローバル関数として宣言**し、UI からは inline `onclick` / `onchange` などで呼ぶ（既存パターン）。ES module 化しない。
- 複数モジュールで共有する変数は `core.js` に `let`/`const` で宣言する（同一ページの classic script 間では共有される）。**共有変数を他モジュールに移動しない**。

### 状態・永続化
- 全データは `appState`（`core.js`）に保持。スキーマ:
  - project: `{ name, tasks[], chats[], files{}, wikis{} }`
  - task: `{ id, title, desc, status('todo'|'progress'|'review'|'done'), assignee, due('YYYY-MM-DD'), priority('high'|'medium'|'low'|''), labels[] }`
  - chat: `{ id, user, text, time, type('text'|'file'), filename? }`
  - file: ファイル名 → `[{ version, content, author, time }]`
  - wiki: ページID → `{ id, title, body }`
- **状態を変更したら必ず `commit()` を呼ぶ**（localStorage 保存）。
- スキーマを変える場合は `core.js` の `normalizeState()` に既存データの補正を追加する。保存キー `buddyhub.appstate.v1` を安易に上げない（ユーザーデータが消える）。

### 安全な HTML 生成
- ユーザー入力を HTML に埋め込むときは必ず `escapeHtml()` を使う（`core.js`）。
- **ファイル名やユーザー入力値を inline `onclick` に直接文字列で埋め込まない**。`core.js` の `fileRef()` / `previewFileRef()` 方式（レジストリ経由の参照キー）に従うこと。引用符・XSS の原因になる。
- アイコンを生成する DOM を追加したら `setTimeout(() => { lucide.createIcons(); }, 10)` を呼ぶ（Lucide の再描画）。

### テスト
- 変更後は `npm test` を実行して全項目パスさせること。既存テストを壊す変更は不可。
- 新機能を追加したら `tests/smoke.test.js` に検証項目を追加する（`npm test` で自動実行される）。

## ブランチ・PR・コミット規約

- **1 Issue = 1 ブランチ = 1 PR**。ブランチ名: `feature/<issue番号>-<概要>`（例: `feature/12-wiki-page-delete`）。
- 作業前に `ROADMAP.md` の対応 Issue を確認し、必ず最新の `master` からブランチを切る。
- コミットメッセージは英語・簡潔に（例: `Add wiki page deletion and duplicate`）。1 コミットは関連変更にまとめる。
- 完了したら Issue 番号を PR に含めてプッシュ（`Closes #12` 等）。
- PR を出す前に必ず `npm test` を実行する。CI でも実行される。

## 注意

- `node_modules/` は `.gitignore` で除外済み。`npm install` で復元。
- サーバーは `serve`（ビルドなし）。JS 変更はブラウザリロードで反映。
- わからない仕様があれば ROADMAP.md の該当 Issue を参照すること。

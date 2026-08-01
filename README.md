# BuddyHub

チームコラボレーションツールのフロントエンドモック。チャット・タスク管理・ファイル共有（バージョン管理）・Wiki の 4 機能を 1 つの画面で切り替えて使えます。

## 機能

- **チャット**: プロジェクトメンバーとのメッセージ送受信、ファイル共有通知
- **タスク**: カンバン式ボード（未着手 / 進行中 / 確認中 / 完了）。ドラッグ&ドロップでの状態移動、担当者・期限（期限切れ警告）・優先度・ラベル、検索・フィルタ、カードをクリックして編集
- **ファイル**: テキスト・コード資産の共有とバージョン履歴、簡易エディタでコミット
- **Wiki**: Markdown 記法でプロジェクトのドキュメントを作成・プレビュー（Ctrl+S / Cmd+S で保存）

## 技術スタック

- 静的 HTML（`index.html`）+ 機能別に分割した JS モジュール（`js/`）
- [Tailwind CSS](https://tailwindcss.com/)（CDN）
- [Lucide Icons](https://lucide.dev/)（CDN）
- バックエンドなし・データはブラウザの `localStorage` に自動保存（リロードしても保持）

## 必要環境

- Node.js 20 以上（開発サーバー用）
- npm

## セットアップ

```bash
npm install
```

## 起動

```bash
npm run dev
```

ブラウザで http://localhost:3000 を開きます。

## テスト

```bash
npm test
```

全 JS モジュールの構文チェックとスモークテスト（初期化・永続化・タスクCRUD・フィルタ・DnD・データ正規化）を実行します。

## 構成

```
index.html              アプリの構造（HTML）
js/core.js              状態管理・永続化・共通ユーティリティ
js/projects.js          サイドバー・プロジェクト管理
js/tasks.js             タスクボード（DnD・フィルタ・編集）
js/chat.js              チャット・ファイル共有
js/files.js             ファイル一覧・履歴・コミット
js/wiki.js              Wiki・Markdown 描画
tests/smoke.test.js     スモークテスト
ROADMAP.md              開発ロードマップ（並行開発タスク一覧）
AGENTS.md               開発ガイド（AI エージェント向け）
package.json            npm スクリプト（serve / test）
```

## 開発への参加

並行開発のタスク管理は [ROADMAP.md](ROADMAP.md) と GitHub Issue で行っています。規約・ブランチ戦略・コミット規約は [AGENTS.md](AGENTS.md) を参照してください。

## データ保存について

- プロジェクト・タスク・チャット・ファイル・Wiki のすべての変更は自動で `localStorage` に保存されます。
- 初回起動時のみサンプルデータを投入します。
- 保存キー: `buddyhub.appstate.v1`（スキーマ変更時はキーを上げて移行する想定）
- データをリセットしたい場合はブラウザの開発者コンソールで次を実行してください:

  ```js
  localStorage.removeItem('buddyhub.appstate.v1')
  ```

## 補足

- このアプリはフロントエンドのプロトタイプであり、バックエンドやユーザー認証はまだ実装されていません（ロードマップ後半で追加予定）。
- 開発サーバーは `serve` を使用しており、ビルド工程はありません。

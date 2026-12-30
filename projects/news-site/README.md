# ふわふわニュース

AI・テックとGitHubの話題を集める、自分専用のニュースサイト型アプリ。
ビルド不要の静的サイト（HTML / CSS / JavaScript）で、APIキーも不要。

## 開き方

`index.html` をブラウザで開くだけ。
公開する場合は GitHub Pages などにこのフォルダを置く。

## できること

- トップ：Hacker News のフロントページ記事
- AI：Hacker News のAI関連記事
- GitHub：直近1週間でスターを集めた新しいリポジトリ
- 保存済み：気になった記事をブラウザ内（localStorage）に保存
- 見出しの絞り込み検索、ダークモード対応

## 出典

- Hacker News（Algolia API）
- GitHub REST API

見出しと概要のみ表示し、本文は元記事へリンクする。

## 次に足せそうなもの

- 日本語ニュース（RSSを GitHub Actions で定期取得して `news.json` 化）
- カテゴリ追加（ゲーム、補助金、地域など）
- 既読管理、朝刊まとめ

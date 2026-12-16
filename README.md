# ng-tui

ng-tui は、Angular の standalone コンポーネントを Node.js の端末に表示するレンダラーの試作です。デモでは、キーボードでタスクの完了状態を切り替えると、Angular のシグナルとテンプレートを通じて件数と表示順が更新されます。

## デモを動かす

開発には Bun 1.4.4、実行には Node.js 22.22.3 以降の 22 系、24.15.0 以降の 24 系、または 26 系を使います。対応する Angular は 22.3 系です。[Angular のバージョン互換表](https://angular.dev/reference/versions)

```sh
git clone https://github.com/kudoas/ng-tui.git
cd ng-tui
bun install --frozen-lockfile
bun run demo
```

`Tab`、`Shift+Tab`、上下キーでボタンを選び、`Enter` または `Space` で実行します。`Ctrl+C` で終了します。

プレーンテキストで初期画面を見るには `bun run demo --plain`、ビルドとテストには `bun run test` を実行します。

## 別の Angular アプリで使う

このリポジトリと利用側のアプリを同じ親ディレクトリに置きます。`ng-tui` ディレクトリでビルドし、親ディレクトリにインストール用のアーカイブを作ります。

```sh
bun run build
npm pack --pack-destination ..
```

利用側のアプリのディレクトリで `bun add ../ng-tui-0.1.0.tgz` を実行します。利用側も Angular 22.3 系と RxJS 7.8 以降の 7 系を使います。

standalone コンポーネントを端末で起動するエントリを用意します。

```ts
import { runInTerminal } from 'ng-tui';
import { App } from './app.js';

await runInTerminal(App);
```

このエントリとコンポーネントを `ngc` で Node.js 向けの ESM にコンパイルし、出力されたエントリを `node` で実行します。[コンパイラ設定の例](./tsconfig.json)・[`templateUrl` を使うデモ](./demo/task-list.ts)

`runInTerminal(App, options)` は現在の端末でアプリを起動し、終了時に解決します。`renderToText(App, options)` は初回の同期描画を文字列で返し、パイプ出力やテストで使えます。どちらも省略可能な `TuiOptions` を受け取り、`providers` でサービスを登録し、`bindings` でルートコンポーネントに Angular の `inputBinding()` などを渡せます。

## 対応範囲

見出し、段落、リスト、インラインテキストをタグに応じて行に並べ、端末の幅を超える行は末尾を省略します。`@if` と `@for` による表示の更新、`[hidden]`、`<button>` の `[disabled]` と `(click)` に対応します。

CSS、フォーム、リンク遷移、Shadow DOM、DOM を直接操作するコンポーネント、ブラウザ向けのプロバイダーは対象外です。

## Zenn 記事との関係

Zenn の記事「Angular Native から見える Angular の設計思想」で取り上げた、Angular の描画先を差し替えられる設計を、Node.js の端末で試すためのリポジトリです。Angular の DI で `RendererFactory2` を差し替えると、テンプレートの命令が `Renderer2` を通じて端末用のノードツリーを更新します。選択中のボタンにキー入力を渡し、Angular の変更検知後にそのツリーを再描画します。[Zenn 記事を読む](https://zenn.dev/da1chi/articles/1473516340d375)

<div align="center">

<img src="img/square/logo.png" alt="jm-xmas logo" width="160">

# jm-xmas

![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?logo=javascript&logoColor=black&labelColor=F7DF1E)
![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-5FA04E?logo=nodedotjs&logoColor=white)
![HTML5 Canvas](https://img.shields.io/badge/HTML5-Canvas_2D-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-663399?logo=css&logoColor=white)
![Web Audio API](https://img.shields.io/badge/Web_Audio-API-1E6FBA)
![Zero dependencies](https://img.shields.io/badge/dependencies-0-2EA44F)
![MIT License](https://img.shields.io/badge/license-MIT-7DD3FC)

[![English](https://img.shields.io/badge/English-4B5563)](README.md)
[![한국어](https://img.shields.io/badge/%ED%95%9C%EA%B5%AD%EC%96%B4-4B5563)](README.ko.md)
[![简体中文](https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-4B5563)](README.zh-CN.md)
[![日本語](https://img.shields.io/badge/%E6%97%A5%E6%9C%AC%E8%AA%9E-7DD3FC)](README.ja.md)

ターミナルで楽しむ、あたたかいクリスマスの風景です。依存パッケージはありません。

<img src="img/demo/xmas.gif" alt="雪の降る通り" width="800">

</div>

> **インストール画面は偽物です。**
>
> シーンの開始時に `$ sudo install xmas` というコマンド、データベースへの接続、ダウンロードの進捗バーが表示されます。これらはすべて雰囲気を出すためのアニメーションです。
> 
> - `sudo` は実行せず、パスワードを求めることもありません。
> - データベースには接続せず、何もダウンロードもインストールもしません。
> - 画面に出るパッケージ名とサイズは架空のものです。
> 
> 実際にダウンロードされるのは、`npx` または `npm install` の実行時に取得するこのパッケージ（約 30 KB）だけです。アニメーションを省略するには `--no-intro` を付けてください。

## 実行

```bash
npx jm-xmas         # 雪の降る通り、きらめくツリー、行き交う人々
npx jm-xmas tree    # 暖炉のそばの家族の食事
npx jm-xmas fire    # iPad 向けの文字の暖炉をブラウザで開く
npx jm-xmas serve   # 同じ暖炉を http://localhost:3000/ で表示
```

オプションはシーン名の後ろに付けます。

```bash
npx jm-xmas tree --no-intro    # インストール画面なしで家族の食事を表示
npx jm-xmas --safe             # 表示が崩れるときに色ブロックで描画
npx jm-xmas serve --port 4000  # 別のポートで表示
npx jm-xmas@latest             # 古いバージョンが起動し続けるときに最新版で実行
```

<p align="center">
  <img src="img/demo/tree.gif" alt="暖炉のそばの家族の食事" width="49%">
  <img src="img/demo/fire.gif" alt="文字の暖炉" width="49%">
</p>

暖炉のページ（`fireplace.html`）は iPad 向けに作りました。横向きと縦向きの両方に対応し、パソコンのブラウザでも表示できます。`fire` と `serve` は、コマンドを実行したコンピューターでのみ開きます。iPad で見るには、`fireplace.html` を静的ホスティングに置き、そのアドレスを開いてください。

インストールすると、短いコマンドで起動できます。

```bash
npm install -g jm-xmas
xmas               # 雪の降る通り（jm-xmas と同じ）
xmas-tree          # 家族の食事（jm-xmas tree と同じ）
jm-xmas fire       # 暖炉など、ほかのコマンドは jm-xmas で実行
```

アンインストールするには、次のコマンドを実行します。

```bash
npm uninstall -g jm-xmas
```

## 操作

- `q` または `Ctrl+C`：終了して元のターミナル画面に戻る
- その他のキー：表示中のオープニングをスキップ
- `--no-intro`：すぐにシーンを表示
- `--safe`：表示が崩れるときに色ブロックだけで描画（解像度は下がります）
- `--port 4000`：`serve` のポートを変更。サーバーには実行したコンピューターからのみアクセスできます。

## 動作環境

- Node.js 18 以降
- ターミナルのサイズ：通りは 60x20 以上、家族の食事は 78x22 以上
- トゥルーカラー対応のターミナルが最適です。非対応の場合は 256 色で表示されます。
- Windows：[Windows Terminal](https://aka.ms/terminal) を推奨します。従来の cmd/PowerShell ウィンドウは、特に日本語・中国語・韓国語の Windows でブロック文字を 2 マス幅で描画します。その場合は自動的に `--safe` 方式に切り替わります。

## ライセンス

MIT

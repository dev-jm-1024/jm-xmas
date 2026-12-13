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

[![English](https://img.shields.io/badge/English-7DD3FC)](README.md)
[![한국어](https://img.shields.io/badge/%ED%95%9C%EA%B5%AD%EC%96%B4-4B5563)](README.ko.md)
[![简体中文](https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-4B5563)](README.zh-CN.md)
[![日本語](https://img.shields.io/badge/%E6%97%A5%E6%9C%AC%E8%AA%9E-4B5563)](README.ja.md)

Cozy Christmas scenes for your terminal. Zero dependencies.

<img src="img/demo/xmas.gif" alt="Snowy street scene" width="800">

</div>

> **The install screen is fake.**
>
> When a scene starts, it shows `$ sudo install xmas`, a database connection, and download progress bars. This is only an animation.
> 
> - It never runs `sudo` and never asks for your password.
> - It connects to no database and downloads or installs nothing.
> - The packages and sizes on that screen are made up.
> 
> The only real download is this package itself (about 30 KB), when you run `npx` or `npm install`. Use `--no-intro` to skip the animation.

**한국어:** 시작할 때 나오는 설치 화면은 연출입니다. 실제로 `sudo`를 실행하거나 무언가를 내려받지 않습니다.

**简体中文：** 启动时的安装画面只是动画效果，不会真正执行 `sudo`，也不会下载任何内容。

**日本語：** 起動時のインストール画面は演出です。実際に `sudo` を実行したり、何かをダウンロードしたりすることはありません。

## Run

```bash
npx jm-xmas         # snowy street, twinkling tree, people walking by
npx jm-xmas tree    # family dinner by the fireplace
npx jm-xmas fire    # ASCII fireplace for iPad, opens in your browser
npx jm-xmas serve   # the same fireplace at http://localhost:3000/
```

Options go after the scene name:

```bash
npx jm-xmas tree --no-intro    # family dinner, without the pretend install
npx jm-xmas --safe             # plain color blocks if the picture looks broken
npx jm-xmas serve --port 4000  # serve on another port
npx jm-xmas@latest             # if an older cached version keeps running
```

<p align="center">
  <img src="img/demo/tree.gif" alt="Family dinner by the fireplace" width="49%">
  <img src="img/demo/fire.gif" alt="ASCII fireplace" width="49%">
</p>

The fireplace (`fireplace.html`) is designed for iPad, in both landscape and portrait, and also works in a desktop browser. `fire` and `serve` open it on the computer you run them on. To view it on an iPad, put `fireplace.html` on any static web host and open that address.

Or install it and use the short commands:

```bash
npm install -g jm-xmas
xmas               # snowy street (same as jm-xmas)
xmas-tree          # family dinner (same as jm-xmas tree)
jm-xmas fire       # other commands, such as the fireplace, use jm-xmas
```

To remove it:

```bash
npm uninstall -g jm-xmas
```

## Controls

- `q` or `Ctrl+C`: quit and restore your terminal
- any other key: skip the current intro screen
- `--no-intro`: go straight to the scene
- `--safe`: draw with plain colored blocks if the picture looks broken (lower resolution)
- `--port 4000`: change the port for `serve`, which listens on your own computer only

## Requirements

- Node.js 18 or later
- Terminal size: at least 60x20 for the street, 78x22 for the dinner
- A truecolor terminal looks best; others fall back to 256 colors
- Windows: [Windows Terminal](https://aka.ms/terminal) is recommended. The classic cmd/PowerShell window, especially on Korean, Chinese or Japanese Windows, draws block characters two cells wide, so the scenes switch to `--safe` automatically there

## License

MIT

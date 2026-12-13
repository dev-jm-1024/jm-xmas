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
[![简体中文](https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-7DD3FC)](README.zh-CN.md)
[![日本語](https://img.shields.io/badge/%E6%97%A5%E6%9C%AC%E8%AA%9E-4B5563)](README.ja.md)

在终端里欣赏温馨的圣诞场景。零依赖。

<img src="img/demo/xmas.gif" alt="飘雪的街道" width="800">

</div>

> **安装画面是假的。**
>
> 场景开始时会显示 `$ sudo install xmas` 命令、数据库连接和下载进度条。这些都只是营造气氛的动画。
> 
> - 不会执行 `sudo`，也不会要求输入密码。
> - 不会连接任何数据库，也不会下载或安装任何内容。
> - 画面中的软件包名称和大小都是虚构的。
> 
> 真正下载的只有本软件包（约 30 KB），即运行 `npx` 或 `npm install` 的时候。如需跳过动画，请加上 `--no-intro`。

## 运行

```bash
npx jm-xmas         # 飘雪的街道、闪烁的圣诞树和来往的行人
npx jm-xmas tree    # 壁炉旁的家庭晚餐
npx jm-xmas fire    # 在浏览器中打开为 iPad 设计的字符壁炉
npx jm-xmas serve   # 在 http://localhost:3000/ 显示同一个壁炉
```

选项写在场景名称之后：

```bash
npx jm-xmas tree --no-intro    # 跳过安装画面，直接看家庭晚餐
npx jm-xmas --safe             # 画面错乱时只用色块绘制
npx jm-xmas serve --port 4000  # 使用其他端口
npx jm-xmas@latest             # 一直运行旧版本时，改用最新版本
```

<p align="center">
  <img src="img/demo/tree.gif" alt="壁炉旁的家庭晚餐" width="49%">
  <img src="img/demo/fire.gif" alt="字符壁炉" width="49%">
</p>

壁炉页面（`fireplace.html`）专为 iPad 设计，横屏和竖屏均可使用，也可以在电脑浏览器中查看。`fire` 和 `serve` 只会在运行命令的电脑上打开。如需在 iPad 上观看，请将 `fireplace.html` 上传到任意静态网站托管服务，然后访问对应的网址。

也可以安装后使用简短的命令：

```bash
npm install -g jm-xmas
xmas               # 飘雪的街道（同 jm-xmas）
xmas-tree          # 家庭晚餐（同 jm-xmas tree）
jm-xmas fire       # 壁炉等其他命令请用 jm-xmas
```

卸载：

```bash
npm uninstall -g jm-xmas
```

## 操作

- `q` 或 `Ctrl+C`：退出并恢复终端画面
- 其他任意键：跳过当前的开场画面
- `--no-intro`：直接进入场景
- `--safe`：画面显示错乱时，只用色块绘制（分辨率会降低）
- `--port 4000`：更改 `serve` 的端口。该服务器只能从本机访问。

## 环境要求

- Node.js 18 或更高版本
- 终端大小：街道至少 60x20，家庭晚餐至少 78x22
- 推荐使用支持真彩色的终端；不支持时会以 256 色显示
- Windows：推荐使用 [Windows Terminal](https://aka.ms/terminal)。旧版 cmd/PowerShell 窗口（尤其是中文、日文、韩文 Windows）会把方块字符画成两格宽，此时会自动切换为 `--safe` 方式

## 许可证

MIT

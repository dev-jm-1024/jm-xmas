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
[![한국어](https://img.shields.io/badge/%ED%95%9C%EA%B5%AD%EC%96%B4-7DD3FC)](README.ko.md)
[![简体中文](https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-4B5563)](README.zh-CN.md)
[![日本語](https://img.shields.io/badge/%E6%97%A5%E6%9C%AC%E8%AA%9E-4B5563)](README.ja.md)

터미널에서 보는 아늑한 크리스마스 장면입니다. 의존성이 없습니다.

<img src="img/demo/xmas.gif" alt="눈 내리는 거리" width="800">

</div>

> **설치 화면은 가짜입니다.**
>
> 장면이 시작될 때 `$ sudo install xmas` 명령과 데이터베이스 연결, 다운로드 진행 막대가 나옵니다. 모두 분위기를 내기 위한 애니메이션입니다.
> 
> - `sudo`를 실행하지 않고, 비밀번호도 묻지 않습니다.
> - 데이터베이스에 연결하지 않고, 아무것도 내려받거나 설치하지 않습니다.
> - 화면에 나오는 패키지 이름과 용량은 지어낸 것입니다.
> 
> 실제로 내려받는 것은 `npx`나 `npm install`을 실행할 때 받는 이 패키지(약 30KB)뿐입니다. 애니메이션을 건너뛰려면 `--no-intro`를 붙이세요.

## 실행

```bash
npx jm-xmas         # 눈 내리는 거리, 반짝이는 트리, 지나가는 사람들
npx jm-xmas tree    # 벽난로 앞 가족 식사
npx jm-xmas fire    # 아이패드용 문자 벽난로를 브라우저로 열기
npx jm-xmas serve   # 같은 벽난로를 http://localhost:3000/ 에 띄우기
```

옵션은 장면 이름 뒤에 붙입니다.

```bash
npx jm-xmas tree --no-intro    # 설치 화면 없이 바로 가족 식사
npx jm-xmas --safe             # 그림이 깨질 때 색 블록으로 그리기
npx jm-xmas serve --port 4000  # 다른 포트로 띄우기
npx jm-xmas@latest             # 예전 버전이 계속 실행될 때 최신 버전으로 실행
```

<p align="center">
  <img src="img/demo/tree.gif" alt="벽난로 앞 가족 식사" width="49%">
  <img src="img/demo/fire.gif" alt="문자 벽난로" width="49%">
</p>

벽난로(`fireplace.html`)는 아이패드용으로 만들었습니다. 가로와 세로 화면에 모두 맞고, 컴퓨터 브라우저에서도 볼 수 있습니다. `fire`와 `serve`는 명령을 실행한 컴퓨터에서만 열립니다. 아이패드에서 보려면 `fireplace.html`을 정적 웹 호스팅에 올리고 그 주소로 접속하세요.

설치해 두면 짧은 명령으로 켤 수 있습니다.

```bash
npm install -g jm-xmas
xmas               # 눈 내리는 거리 (jm-xmas 와 같음)
xmas-tree          # 가족 식사 (jm-xmas tree 와 같음)
jm-xmas fire       # 벽난로처럼 다른 명령은 jm-xmas 로 실행
```

삭제할 때는 다음 명령을 실행합니다.

```bash
npm uninstall -g jm-xmas
```

## 조작

- `q` 또는 `Ctrl+C`: 종료하고 원래 터미널 화면으로 돌아가기
- 그 밖의 키: 지금 나오는 시작 화면 건너뛰기
- `--no-intro`: 바로 장면 보기
- `--safe`: 그림이 깨져 보일 때 색 블록만으로 그리기 (해상도는 낮아집니다)
- `--port 4000`: `serve`의 포트 바꾸기. 서버는 실행한 컴퓨터에서만 접속할 수 있습니다.

## 필요한 환경

- Node.js 18 이상
- 터미널 크기: 거리는 60x20 이상, 가족 식사는 78x22 이상
- 트루컬러 터미널에서 가장 보기 좋고, 지원하지 않으면 256색으로 나옵니다.
- 윈도우: [Windows Terminal](https://aka.ms/terminal)을 권장합니다. 예전 cmd·PowerShell 창은, 특히 한국어·중국어·일본어 윈도우에서 블록 문자를 두 칸으로 그립니다. 이때는 자동으로 `--safe` 방식으로 바뀝니다.

## 라이선스

MIT

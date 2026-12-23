# LittleJoy · 桌面像素小伙伴

为 macOS 打造的超轻量原生桌面像素宠物客户端（Swift + AppKit + WKWebView，无 Electron 臃肿依赖，安装包仅约 **470 KB**）。

## 登场小伙伴（全员 9 只）
- **火蟹**（Clawd）、**暗影猫**（Cat）、**星尘龙**（Dragon）、**深海鲸**（Whale）
- **3 只迷你小螃蟹**（牛仔、墨镜、小法师）
- **小柒**：原创丸子头粉色小女孩像素伙伴（高频正面原地开心蹦跳、对称大眼睛、6 种轮换点击彩蛋、蹦迪挥舞霓虹荧光棒）
- **小不点**：安静待在右下角暖光气泡里的小宝宝，按**预产期**实时计算孕周与 5 阶段像素成长形态，悬停查看倒计时与进度，点击轻轻胎动冒爱心

## 特色功能
- **纯白模板菜单栏图标**：自动适配深浅菜单栏，点击弹出无箭头深色烟熏毛玻璃控制面板
- **智能鼠标穿透**：空白透明区域自动穿透到桌面与其他应用，只有指针在宠物、气球、泡泡或小不点上时接收点击
- **双向拖拽叠罗汉**：支持任意宠物之间互相拖拽叠站，包括 **小柒 ⇄ 其他宠物** 双向叠罗汉，以及一键「叠罗汉」与「散开」
- **丰富互动彩蛋**：烟花派对、流星许愿、气球飘起（**可点击戳破**）、泡泡浴（**可点击戳破**）、彩虹星雨、蹦迪模式（含荧光棒）、全部起飞、樱花飘落、漫天飞雪、爱心爆发
- **8-bit 可爱音效**：纯 Web Audio API 实时合成，零外部音频文件，支持系统休眠唤醒后自动恢复
- **实用设置**：自由组合登场角色 + 6 张快捷阵容卡片（含「全家福」「姐妹花」）、1x/1.25x/1.5x 大小、程序坞上方 / 屏幕最底部（自动抬至 Dock 上方不遮挡）、跟着鼠标、开机自启（`SMAppService`）

## 安装与使用
1. 从 [Releases](https://github.com/cnmarky/littleJoy/releases) 下载 `LittleJoy.dmg`。
2. 双击打开，将 **LittleJoy.app** 拖入「应用程序（Applications）」后启动。
3. 顶部菜单栏会出现白色像素小螃蟹图标，点击即可打开控制面板。

> 如需使用「开机自启」，建议先将 `LittleJoy.app` 放入 `/Applications` 目录后再开启。

## 从源码构建
```bash
chmod +x build.sh
./build.sh
```
构建产物位于 `build/LittleJoy.app` 和 `LittleJoy.dmg`（需要 macOS 13+ 与 Xcode Command Line Tools）。

## 开源许可与致谢
核心宠物引擎 [dual-mascot-rig.js](Resources/dual-mascot-rig.js) 来自 [RMvdesi/obsidian-prism](https://github.com/RMvdesi/obsidian-prism)（Copyright © 2026 RMvdesi），本项目依据 **GNU General Public License v3.0 (GPL-3.0-only)** 开源。完整许可与第三方声明见 [LICENSE](LICENSE)、[NOTICE](NOTICE) 与 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

# 打包规范、安全红线与社区广场投稿指南

---

## 一、ZIP 打包规范

1. **顶层目录要求**：`manifest.json` 必须直接位于 `.zip` 根目录，不能套一层子文件夹。

```text
✅ 正确
my-style.zip
├── manifest.json
├── preview.jpg
├── index.html
└── main.js

❌ 错误（多套了一层文件夹）
my-style.zip
└── my-style/
    ├── manifest.json
    └── index.html
```

2. **体积与文件说明**：
   - 社区广场**不设单包上传体积上限**（建议保持精简以加快下载和首帧加载速度）；
   - 预览图 `preview.jpg` / `preview.png` 推荐 960×564 或 16:9 比例。
3. **允许的文件后缀白名单**：
   - 代码与配置：`.html`、`.js`、`.mjs`、`.css`、`.json`、`.glsl`、`.vert`、`.frag`、`.wasm`
   - 媒体与字体：`.png`、`.jpg`、`.jpeg`、`.webp`、`.svg`、`.woff2`、`.woff`、`.ttf`、`.otf`
   - 禁止包含可执行文件、隐藏系统垃圾文件（如 `__MACOSX/`、`.DS_Store`、`Thumbs.db`）。

### 命令行一键打包示例

- **Windows (PowerShell)**：
```powershell
Compress-Archive -Path .\my-style\* -DestinationPath .\my-style.zip -Force
```

- **macOS / Linux**：
```bash
cd my-style && zip -r ../my-style.zip . -x "*.DS_Store" "__MACOSX/*"
```

---

## 二、安全沙盒与审核红线

插件在锁屏 SystemUI 环境的独立 WebView 沙盒中运行，宿主强制执行以下策略：

- `blockNetworkLoads = true`（完全禁止外网请求）
- `allowFileAccess = false`、`allowContentAccess = false`
- **零 `@JavascriptInterface`**（不暴露任何原生桥接）
- 响应头注入严格 `Content-Security-Policy`：
  ```http
  default-src 'self' data: blob:; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'none';
  ```

### 会导致自动安检驳回的情况
- ZIP 存在路径穿越（`..` 或绝对路径）或压缩炸弹；
- `manifest.json` 缺失必填字段、`apiVersion` 不支持或 `settings` 格式非法；
- HTML/JS 中硬编码外网链接加载脚本、字体、样式或发起网络请求；
- 包含恶意死循环、高耗电无节制动画（无视 `clock.animate === false`）；
- 预览图或内置素材包含违规内容或侵犯他人版权。

---

## 三、社区广场投稿与更新流程

1. **本地验证**：
   - 先用 `debugger/index.html` 在电脑浏览器完成逐字歌词、频谱、调参、暂停/切歌测试；
   - 打包为 `.zip` 导入手机端 Offscript，在设置页预览与真实锁屏上验证无报错、无卡顿。
2. **提交发布（免人工审核）**：
   - 在 Offscript 社区广场使用 GitHub 账号登录后上传 `.zip`（附带清晰的样式名称、简介与标签）。
   - 服务端自动执行静态安全扫描（路径穿越检查、后缀白名单、`manifest.json` 校验、外链扫描）并计算 `SHA-256`，**通过后即直接公开上架**。
3. **版本更新与事后治理**：
   - 后续更新只需保持 `manifest.json` 的 `id` 不变、递增 `version` 并上传新版本 `.zip`，已安装用户将在 App 内收到更新提示；
   - 作者可随时在广场下架自己的样式；若收到违规举报，管理员可进行事后下架处理。

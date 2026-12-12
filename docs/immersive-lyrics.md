[返回插件类型选择](../README.md)

# 沉浸式歌词插件开发

欢迎使用 **Offscript 沉浸式歌词 / 视觉舞台插件 SDK（`apiVersion: 1`）**。

Offscript 允许创作者使用标准 Web 技术（HTML / CSS / JavaScript / Canvas 2D / WebGL / SVG）制作**完全自包含的 `.zip` 样式包**，在 ColorOS 锁屏沉浸式歌词舞台上运行，并可分享到 Offscript 社区广场。

---

## 核心特性

- **完全自包含**：插件以单个 `.zip` 分发，内置所需的全部代码、字体与贴图，不强绑定宿主内置前端库版本。
- **离线安全沙盒**：运行于离线 WebView 沙盒（禁外网、禁本地文件访问、零 JS Bridge、严格 CSP），单个插件异常或超时自动熔断回退，不影响锁屏稳定性。
- **声明式参数 UI**：只需在 `manifest.json` 中声明 `slider` / `color` / `choice` / `toggle`，Offscript 会自动生成符合原生交互规范的调参页面（滑块可点击编辑与逐项重置、颜色支持 Hex 编辑）。
- **逐字歌词 + 实时频谱**：宿主统一下发精确逐字时间轴、专辑封面、封面主色板以及可选的 30Hz 音频频谱数据。
- **开箱即用调试器**：内置单文件电脑浏览器调试器，无需反复传手机即可完成开发与预览。

---

## 仓库目录

```text
Offscript-Plugin-SDK/
├── README.md                          # 总览与快速开始
├── docs/
│   ├── manifest.md                    # manifest.json 字段规范与参数 Schema
│   ├── runtime-api.md                 # window.OffscriptStage 运行时协议详解
│   ├── tutorials/                     # 三种效果的逐步设计教程
│   └── packaging-and-publish.md       # 打包规范、安全红线与社区广场投稿指南
├── debugger/
│   └── index.html                     # 电脑浏览器本地调试器（双击直接打开）
└── examples/
    ├── neon-pulse/                    # 示例 1：脉冲流光（HTML + CSS + JS 逐字与低频光晕）
    ├── canvas-wave/                   # 示例 2：声波逐字
    ├── shangyang/                     # 商鞅：海报分镜与逐字套色
    ├── machi/                         # 町景：街景招牌
    └── lumiere/                       # 绘光：唱词追光
```

---

## 效果示例与教程

| 效果 | 设计思路 | 逐步教程 |
| --- | --- | --- |
| [商鞅](../examples/shangyang/) | 参考商籁的段落分镜，用海报排版和逐字套印表现唱词 | [从静态海报到镜头入场](../docs/tutorials/shangyang.md) |
| [町景](../examples/machi/) | 用消失点、立面与地面反光构建街景，把歌词画在招牌上 | [从透视草图到街景招牌](../docs/tutorials/machi.md) |
| [绘光](../examples/lumiere/) | 根据当前唱词坐标计算双色光束、落点和可选拖尾 | [从字形坐标到舞台追光](../docs/tutorials/lumiere.md) |

三个教学示例使用 Canvas 2D。每个目录可独立打包，其 `stage.js` 处理宿主时钟、歌词排版和逐字进度，`main.js` 绘制对应的效果。预览时在现有调试器中用「加载本地插件目录」选中示例文件夹，或将示例打包后导入 Offscript。

## 5 分钟快速开始

### 1. 复制一份官方示例
任选上表或 `examples/neon-pulse/`、`examples/canvas-wave/` 中的一个示例作为起点，修改 `manifest.json` 中的 `id`、`name`、`author`。

### 2. 在电脑浏览器中本地调试
1. 直接用现代浏览器（Chrome / Edge）打开 `debugger/index.html`（若浏览器限制 `file://` 相对路径，可在仓库根目录执行 `python -m http.server 8080` 后访问 `http://localhost:8080/debugger/`）。
2. 在调试器顶部选择**内置示例**，或点击「加载本地插件目录」选择你的插件文件夹。
3. 拖动进度条、开启模拟频谱、调整右侧自动生成的参数面板，实时查看渲染效果与 `state()` 状态。

### 3. 打包为 `.zip`
**将插件目录内的文件直接打入压缩包根目录**（确保 `manifest.json` 位于 ZIP 顶层，而不是多套一层文件夹）：

```text
my-style.zip
├── manifest.json
├── preview.jpg
├── index.html
├── style.css
├── main.js
└── stage.js
```

### 4. 导入 Offscript 测试或投稿
- **本地测试**：在 Offscript → 沉浸式歌词 → 歌词动画 → 自定义样式 →「导入本地样式包（ZIP）」，导入后双击宫格即可实时预览与调参。
- **发布分享**：确认符合 [打包与投稿规范](../docs/packaging-and-publish.md) 后，在 Offscript 社区广场上传 `.zip` 与预览图，通过自动安全扫描后即直接上架。

---

## 文档导航

1. [manifest.json 完整规范](../docs/manifest.md)
2. [运行时 JS 协议（window.OffscriptStage）](../docs/runtime-api.md)
3. [打包规范、安全红线与社区投稿指南](../docs/packaging-and-publish.md)

---

## 开源许可

本教程仓库及示例模板采用 [MIT License](../LICENSE)，你可以自由复制、修改示例模板创作并发布自己的插件。

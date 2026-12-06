# `manifest.json` 完整规范（`apiVersion: 1`）

每个插件 `.zip` 的**根目录**必须包含一个 UTF-8 编码的 `manifest.json` 文件。Offscript 在导入本地 ZIP 和社区广场自动安检时都会严格校验该文件。

---

## 完整示例

```json
{
  "apiVersion": 1,
  "id": "neon-pulse",
  "name": "脉冲流光",
  "version": "1.0.0",
  "author": "yuxueyin",
  "description": "逐字高亮与音频低频脉冲光晕",
  "entry": "index.html",
  "preview": "preview.jpg",
  "capabilities": {
    "audioSpectrum": true,
    "albumCover": true,
    "transparentBackdrop": true,
    "inlineSubtitles": false
  },
  "settings": [
    {
      "key": "accent",
      "type": "color",
      "label": "高亮主色",
      "default": "#7DD3FC"
    },
    {
      "key": "glow",
      "type": "slider",
      "label": "脉冲光晕",
      "min": 0,
      "max": 100,
      "default": 65,
      "unit": "%"
    },
    {
      "key": "align",
      "type": "choice",
      "label": "对齐方式",
      "default": "center",
      "options": [
        { "value": "center", "label": "居中" },
        { "value": "left", "label": "左对齐" }
      ]
    },
    {
      "key": "showCover",
      "type": "toggle",
      "label": "显示迷你封面",
      "default": true
    }
  ]
}
```

---

## 顶层字段说明

| 字段 | 类型 | 必填 | 校验规则与说明 |
| :--- | :--- | :---: | :--- |
| `apiVersion` | `number` | 是 | 协议主版本号，当前固定为 `1`。 |
| `id` | `string` | 是 | 插件全局唯一标识，正则 `^[a-z0-9][a-z0-9_-]{1,47}$`（2~48 位小写字母、数字、`-`、`_`）。同 `id` 再次导入会覆盖更新。 |
| `name` | `string` | 是 | 显示名称，1~32 字符。 |
| `version` | `string` | 是 | 语义化版本号，如 `1.0.0`、`1.2.3-beta`。 |
| `author` | `string` | 是 | 作者名，1~32 字符。 |
| `description` | `string` | 否 | 简短介绍，最多 200 字符。 |
| `entry` | `string` | 否 | 渲染入口 HTML 相对路径，默认 `"index.html"`。禁止包含 `..` 或以 `/` 开头。 |
| `preview` | `string` | 否 | 宫格静态预览图相对路径（如 `"preview.jpg"` 或 `"preview.png"`），建议 16:9、≤ 512 KB。 |
| `capabilities` | `object` | 否 | 声明插件需要宿主提供的能力，见下表。 |
| `settings` | `array` | 否 | 声明式可调参数列表，最多 24 项，见下表。 |

---

## `capabilities` 能力声明

所有子字段均为可选布尔值。**按需开启**能显著降低锁屏功耗：

| 字段 | 默认值 | 说明 |
| :--- | :---: | :--- |
| `audioSpectrum` | `false` | 设为 `true` 时，宿主在亮屏播放期间以 ~30Hz 调用 `setAudio(...)` 推送频谱能量。不需要频谱联动请保持 `false`。 |
| `albumCover` | `false` | 设为 `true` 时，宿主在 `look.stageCover` 中提供当前专辑封面的虚拟 URL（`https://offscript-plugin.invalid/stage-cover/...`）。 |
| `transparentBackdrop` | `true` | 设为 `true` 时，保留 Offscript 动态背景（AGSL 着色器）或原生封面模糊；设为 `false` 表示插件自行绘制完整背景。 |
| `inlineSubtitles` | `false` | 设为 `false` 时，翻译、音译与和声轨由宿主屏幕平面字幕层统一绘制；设为 `true` 时由插件自行排版翻译/音译。 |

---

## `settings` 声明式参数 Schema

Offscript 会根据 `settings` 数组自动在插件详情页生成原生控件，并将用户当前值以键值对形式通过 `look.settings` 传给插件。

公共字段：
- `key`（必填）：参数键名，正则 `^[a-zA-Z0-9_]{1,32}$`，在当前插件内唯一。
- `type`（必填）：`"slider"` | `"color"` | `"choice"` | `"toggle"`。
- `label`（必填）：设置项标题，1~24 字符。
- `default`（必填）：默认值，类型需与 `type` 匹配。

### 1. `slider`（整数滑块）
在 Offscript 中自动支持**点击数值精确编辑**，以及**偏离默认值时显示逐项重置图标**。
```json
{
  "key": "glow",
  "type": "slider",
  "label": "脉冲光晕",
  "min": 0,
  "max": 100,
  "default": 65,
  "unit": "%"
}
```
- `min`、`max`、`default` 必须为整数且 `min <= default <= max`。
- `unit` 可选（如 `"%"`、`"px"`、`"ms"`），最多 8 字符。

### 2. `color`（十六进制颜色）
在 Offscript 中直接显示可点击编辑的十六进制色值。
```json
{
  "key": "accent",
  "type": "color",
  "label": "高亮主色",
  "default": "#7DD3FC"
}
```
- `default` 必须为 `#RRGGBB` 或 `#AARRGGBB` 格式。

### 3. `choice`（单选列表）
```json
{
  "key": "align",
  "type": "choice",
  "label": "对齐方式",
  "default": "center",
  "options": [
    { "value": "center", "label": "居中" },
    { "value": "left", "label": "左对齐" }
  ]
}
```
- `options` 长度 `2..12`，`default` 必须在 `options[].value` 中存在。

### 4. `toggle`（开关）
```json
{
  "key": "showCover",
  "type": "toggle",
  "label": "显示迷你封面",
  "summary": "在歌词上方展示圆角专辑图",
  "default": true
}
```
- `summary` 可选，副标题说明。

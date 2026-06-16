# Code Assistant Desktop

AI 驱动的编程助手桌面应用，支持多模型、多模态交互和技能系统。

![Electron](https://img.shields.io/badge/Electron-20232F?style=flat-square&logo=electron&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=node.js&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

## 功能特性

- **多模型支持** - 自定义 API / OpenAI GPT-4o / Ollama 本地模型
- **完整多模态** - 图片/文件/代码处理
- **技能系统** - 类似 Codex 的 skill 机制
- **文件管理** - 浏览、编辑项目文件
- **任务管理** - 创建和跟踪开发任务
- **内置终端** - 执行命令行操作

## 快速开始

### 安装

```bash
cd mimocode-desktop
npm install
```

### 启动

```bash
npm start
```

### 开发模式

```bash
npm run dev
```

## 配置

启动应用后，点击左下角 ⚙️ 按钮进入设置：

1. **API Key** - 推荐使用 [OpenRouter](https://openrouter.ai/keys) 获取 API Key
2. **API Base URL** - 请在设置中配置你的 API 地址
3. **Model** - 默认 `default-model`（请在设置中配置）

### 模型选择

| 模型 | 说明 | 需要 |
|------|------|------|
| 自定义 API | 自定义推理端点 | API Key + Base URL |
| OpenAI GPT-4o | OpenAI 官方模型 | OpenAI API Key |
| DeepSeek | DeepSeek 模型 | DeepSeek API Key |
| Ollama | 本地模型 | Ollama 服务 |
| 自定义 | OpenAI 兼容的任意 API | API Key + Base URL |

## 项目结构

```
mimocode-desktop/
├── electron/           # Electron 主进程
│   ├── main.js        # 主进程入口
│   └── preload.js     # 预加载脚本
├── src/               # 前端界面
│   ├── index.html     # 主页面
│   ├── styles/        # 样式文件
│   └── js/            # 前端逻辑
├── backend/           # 后端服务
│   ├── server.js      # Express 服务
│   ├── routes/        # API 路由
│   └── skills/        # 技能系统
├── skills/            # 内置技能
└── config/            # 配置文件
```

## 内置技能

| 技能 | 说明 |
|------|------|
| code-review | 代码审查，检查质量、安全性和最佳实践 |
| code-generator | 代码生成，快速创建函数、类、API |
| code-explain | 代码解释和调试帮助 |
| doc-generator | 文档生成，README、API 文档等 |
| refactor | 代码重构建议 |
| scaffold | 项目脚手架生成 |

## 安装技能

### 从 npm 安装

```bash
npm install code-assistant-skill-xxx
```

### 从 Git 安装

```bash
git clone https://github.com/xxx/skill.git plugins/skill-name
```

### 本地安装

将技能目录复制到 `plugins/` 目录。

## 技能格式

```json
{
  "name": "my-skill",
  "version": "1.0.0",
  "description": "技能描述",
  "author": "作者",
  "category": "development",
  "tags": ["tag1", "tag2"],
  "actions": [
    {
      "name": "action-name",
      "description": "动作描述",
      "parameters": {
        "param1": {
          "type": "string",
          "required": true,
          "description": "参数说明"
        }
      },
      "type": "prompt",
      "template": "提示词模板"
    }
  ]
}
```

## 开发

### 技术栈

- **前端**: HTML5 + CSS3 + JavaScript
- **桌面**: Electron
- **后端**: Node.js + Express
- **模型**: OpenAI API / Ollama / 自定义

### 构建

```bash
npm run build
```

## 安全说明

- **代码执行**：仅在开发模式下可用，生产环境会禁用
- **文件访问**：限制在当前工作区内
- **API Key**：存储在 localStorage，不会上传到任何服务器
- **IPC 通信**：使用 contextIsolation + contextBridge，无 nodeIntegration

## 作者

**杨羡瑜** - *开发者*

## 许可证

MIT License

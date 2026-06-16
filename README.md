# MiMo Code Desktop

AI 驱动的编程助手桌面应用，支持多模型、多模态交互和技能系统。

![Electron](https://img.shields.io/badge/Electron-20232F?style=flat-square&logo=electron&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=node.js&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

## 功能特性

- **多模型支持** - MiMo Auto / OpenAI GPT-4o / Ollama 本地模型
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

1. **MiMo API Key** - 推荐使用 [OpenRouter](https://openrouter.ai/keys) 获取 API Key
2. **MiMo Base URL** - 默认 `https://openrouter.ai/api/v1`
3. **MiMo Model** - 默认 `openrouter/auto`（自动路由到最佳模型）

### 模型选择

| 模型 | 说明 | 需要 |
|------|------|------|
| MiMo Auto | OpenRouter 自动路由 | OpenRouter API Key |
| OpenAI GPT-4o | OpenAI 官方模型 | OpenAI API Key |
| Ollama | 本地模型 | Ollama 服务 |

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

## 安装技能

### 从 npm 安装

```bash
npm install mimocode-skill-xxx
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
- **模型**: OpenAI API / Ollama

### 构建

```bash
npm run build
```

## 许可证

MIT License
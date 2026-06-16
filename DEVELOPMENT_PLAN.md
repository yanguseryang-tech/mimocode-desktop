# MiMo Code Desktop - 开发计划

## 项目概述
构建一个类似 Codex 的 AI 编程助手桌面应用，支持多模型、多模态、技能系统。

## 技术栈
- **前端**: Electron + HTML/CSS/JS
- **后端**: Node.js
- **模型**: OpenAI API + Ollama (本地)
- **多模态**: 图片/音频/视频/文件/代码

## 架构设计

```
mimocode-desktop/
├── package.json
├── electron/
│   ├── main.js          # Electron 主进程
│   └── preload.js       # 预加载脚本
├── src/
│   ├── index.html       # 主界面
│   ├── styles/
│   ├── js/
│   │   ├── app.js       # 主应用逻辑
│   │   ├── chat.js      # 聊天模块
│   │   ├── models.js    # 模型管理
│   │   └── settings.js  # 设置管理
├── backend/
│   ├── server.js        # API 服务
│   ├── models/
│   │   ├── openai.js    # OpenAI 调用
│   │   ├── ollama.js    # Ollama 调用
│   │   └── index.js     # 统一接口
│   ├── skills/
│   │   ├── loader.js    # 技能加载器
│   │   ├── installer.js # 技能安装器
│   │   └── executor.js  # 技能执行器
│   ├── multimodal/
│   │   ├── image.js     # 图片处理
│   │   ├── audio.js     # 音频处理
│   │   └── file.js      # 文件处理
├── skills/              # 内置技能
├── plugins/             # 用户安装的技能
└── config/
    └── default.json     # 默认配置
```

## 核心功能模块

### 1. 模型管理模块
- [ ] OpenAI API 集成 (GPT-4o, GPT-4, GPT-3.5)
- [ ] Ollama 本地模型集成
- [ ] 模型切换/配置界面
- [ ] 流式响应支持

### 2. 聊天界面
- [ ] Markdown 渲染
- [ ] 代码高亮
- [ ] 消息历史
- [ ] 对话导出

### 3. 多模态处理
- [ ] 图片上传/识别 (Vision API)
- [ ] 音频转文字 (Whisper)
- [ ] 文件内容提取
- [ ] 代码执行沙箱

### 4. 技能系统
- [ ] 技能定义格式 (skill.json)
- [ ] 技能加载器
- [ ] 技能安装器 (npm/git/local)
- [ ] 技能市场 (可选)

### 5. 文件/代码管理
- [ ] 文件浏览器
- [ ] 代码编辑器
- [ ] 文件搜索
- [ ] Git 集成

### 6. 任务管理
- [ ] 任务创建/跟踪
- [ ] 进度保存
- [ ] 任务历史

### 7. 终端集成
- [ ] 内置终端
- [ ] 命令执行
- [ ] 输出捕获

## 开发阶段

### 阶段 1: 基础框架 (2-3天)
- Electron 项目搭建
- 基础界面框架
- 窗口管理

### 阶段 2: 模型集成 (2-3天)
- OpenAI API 集成
- Ollama 集成
- 流式响应

### 阶段 3: 聊天功能 (2天)
- 消息收发
- Markdown 渲染
- 历史记录

### 阶段 4: 多模态 (2天)
- 图片处理
- 音频处理
- 文件处理

### 阶段 5: 技能系统 (2-3天)
- 技能格式定义
- 加载/安装机制
- 内置技能开发

### 阶段 6: 完善优化 (2天)
- 设置界面
- 错误处理
- 打包发布

## 技能定义格式

```json
{
  "name": "code-review",
  "version": "1.0.0",
  "description": "代码审查技能",
  "author": "MiMo",
  "skills": [
    {
      "name": "review",
      "trigger": "review code",
      "description": "审查代码质量",
      "parameters": {
        "file": { "type": "string", "required": true }
      }
    }
  ]
}
```

## 安装的技能来源
- npm 包 (mimocode-skill-*)
- Git 仓库
- 本地目录
- 内置技能

## 配置文件

```json
{
  "version": "1.0.0",
  "activeProvider": "mimo",
  "activeModel": "mimo-auto",
  "providers": {
    "mimo": {
      "name": "MiMo (OpenRouter)",
      "type": "openai-compatible",
      "baseUrl": "https://openrouter.ai/api/v1",
      "apiKey": "",
      "models": {
        "mimo-auto": {
          "name": "MiMo Auto",
          "id": "mimo/mimo-auto",
          "maxTokens": 4096,
          "temperature": 0.7,
          "supportsImages": false,
          "supportsStreaming": true,
          "description": "MiMo 自动选择最佳模型"
        }
      }
    },
    "openai": {
      "name": "OpenAI",
      "type": "openai",
      "baseUrl": "https://api.openai.com/v1",
      "apiKey": "",
      "models": {
        "gpt-4o": {
          "name": "GPT-4o",
          "id": "gpt-4o",
          "maxTokens": 4096,
          "temperature": 0.7,
          "supportsImages": true,
          "supportsStreaming": true,
          "description": "OpenAI 多模态旗舰模型"
        }
      }
    },
    "anthropic": {
      "name": "Anthropic",
      "type": "anthropic",
      "baseUrl": "https://api.anthropic.com/v1",
      "apiKey": "",
      "models": {}
    },
    "deepseek": {
      "name": "DeepSeek",
      "type": "openai-compatible",
      "baseUrl": "https://api.deepseek.com/v1",
      "apiKey": "",
      "models": {}
    },
    "qwen": {
      "name": "通义千问",
      "type": "openai-compatible",
      "baseUrl": "https://dashscope.aliyuncs.com/compatible-mode/v1",
      "apiKey": "",
      "models": {}
    },
    "ollama": {
      "name": "Ollama (本地)",
      "type": "ollama",
      "baseUrl": "http://localhost:11434",
      "apiKey": "",
      "models": {}
    },
    "custom": {
      "name": "自定义",
      "type": "openai-compatible",
      "baseUrl": "",
      "apiKey": "",
      "models": {}
    }
  }
}
```

## 模型配置系统特性

- **多供应商支持**: MiMo, OpenAI, Anthropic, DeepSeek, 通义千问, Ollama, 自定义
- **多模型管理**: 每个供应商可配置多个模型
- **动态添加/删除**: 支持运行时添加、编辑、删除供应商和模型
- **配置持久化**: JSON 配置文件 + localStorage 缓存
- **快速切换**: 下拉选择器支持快速切换模型
- **模型属性**: 支持配置 maxTokens, temperature, 流式支持, 图片支持等

## 下一步
等待用户确认后，开始阶段 1 的开发。

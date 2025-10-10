# 视频剪辑工具

一个基于 Electron + React + Tailwind CSS 的视频处理应用程序。

## 功能特性

- 🎬 视频合并
- ✂️ 视频拼接  
- 🖼️ 图片转视频
- 🎛️ 视频处理（裁剪、尺寸调整、变速、循环、分割）

## 技术栈

- **Electron** - 跨平台桌面应用框架
- **React** - 用户界面库
- **Tailwind CSS** - 实用优先的CSS框架

## 开发环境设置

### 前置要求

- Node.js (版本 16 或更高)
- npm 或 yarn

### 安装依赖

```bash
npm install
```

### 开发模式运行

```bash
# 启动React开发服务器和Electron应用
npm run electron-dev
```

### 构建应用

```bash
# 构建React应用
npm run build

# 打包Electron应用
npm run electron-pack
```

## 项目结构

```
co-electron-app/
├── public/
│   ├── electron.js          # Electron主进程
│   └── index.html           # HTML模板
├── src/
│   ├── components/          # React组件
│   │   ├── ActionButtons.js
│   │   ├── FolderSettings.js
│   │   ├── ProcessingLog.js
│   │   ├── ProcessingProgress.js
│   │   └── VideoProcessingPanel.js
│   ├── App.js               # 主应用组件
│   ├── index.js             # React入口点
│   └── index.css            # 全局样式
├── package.json
├── tailwind.config.js       # Tailwind配置
└── README.md
```

## 开发说明

### 添加新功能

1. 在 `src/components/` 目录下创建新的React组件
2. 在 `src/App.js` 中导入并使用组件
3. 使用Tailwind CSS类进行样式设计

### 样式指南

- 使用Tailwind CSS实用类进行样式设计
- 遵循组件化设计原则
- 保持界面简洁美观

## 许可证

MIT License

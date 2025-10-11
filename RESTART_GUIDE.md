# 应用重启指南

## 问题描述
当修改了 `electron.js` 文件后，出现以下错误：
```
处理失败: Error invoking remote method 'get-video-files': Error: No handler registered for 'get-video-files'
```

## 问题原因
Electron主进程的IPC处理程序在应用启动时注册。当修改了 `electron.js` 文件后，需要重启Electron应用才能加载新的IPC处理程序。

## 解决方案

### 方法1：完全重启应用
1. **停止当前应用**：
   - 在终端中按 `Ctrl+C` 停止当前运行的进程
   - 或者关闭Electron应用窗口

2. **重新启动应用**：
   ```bash
   cd /Users/ls/Desktop/workspace/bangdao/co-electron-app
   npm run electron-dev
   ```

### 方法2：使用开发者工具重启
1. 在Electron应用中按 `F12` 或 `Ctrl+Shift+I` 打开开发者工具
2. 在控制台中输入：
   ```javascript
   location.reload()
   ```

### 方法3：强制重启主进程
1. 在Electron应用中按 `Ctrl+R` 重新加载渲染进程
2. 如果问题仍然存在，需要重启整个应用

## 验证修复
重启后，尝试以下操作验证修复：
1. 选择输入文件夹
2. 选择输出文件夹  
3. 配置工作流步骤
4. 点击"开始处理工作流"

如果仍然出现错误，请检查：
1. `electron.js` 文件是否有语法错误
2. IPC处理程序是否正确注册
3. 应用是否完全重启

## 预防措施
为了避免类似问题，建议：
1. 在修改 `electron.js` 文件后立即重启应用
2. 使用热重载工具（如 `nodemon`）自动重启Electron进程
3. 在开发时使用 `npm run electron-dev` 而不是直接运行 `electron .`

## 调试信息
如果问题持续存在，可以：
1. 检查控制台输出是否有错误信息
2. 使用 `test-ipc.js` 脚本检查IPC处理程序注册状态
3. 查看Electron主进程日志

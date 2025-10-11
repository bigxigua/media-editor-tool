# 🔧 开发模式调试指南

## 🚀 启动Electron开发环境

### 方法1：使用electron-dev脚本（推荐）
```bash
npm run electron-dev
```

这个命令会：
1. 启动React开发服务器（http://localhost:3000）
2. 等待服务器启动完成
3. 启动Electron应用并加载React应用

### 方法2：手动启动
```bash
# 终端1：启动React开发服务器
npm start

# 终端2：启动Electron应用
npm run electron
```

## 🎯 调试FFmpeg功能

### 1. 检查FFmpeg安装
在Electron应用中，打开开发者工具（F12），在控制台中运行：
```javascript
// 检查electronAPI是否可用
console.log('electronAPI:', window.electronAPI);

// 检查FFmpeg状态
window.electronAPI.checkFFmpeg().then(result => {
  console.log('FFmpeg可用:', result);
});
```

### 2. 测试视频处理功能
1. 在应用中启用"视频裁剪"选项
2. 设置要删除的秒数（例如：5秒）
3. 点击"开始处理视频"
4. 选择包含视频文件的输入文件夹
5. 选择输出文件夹
6. 观察处理进度和结果

### 3. 调试技巧

#### 查看主进程日志
在终端中可以看到Electron主进程的日志输出，包括：
- FFmpeg命令执行
- 文件处理进度
- 错误信息

#### 查看渲染进程日志
在Electron应用的开发者工具中可以看到：
- React组件状态
- IPC通信
- 用户界面更新

#### 调试IPC通信
在preload.js中添加更多日志：
```javascript
contextBridge.exposeInMainWorld('electronAPI', {
  checkFFmpeg: () => {
    console.log('调用checkFFmpeg');
    return ipcRenderer.invoke('check-ffmpeg');
  },
  // ... 其他API
});
```

## 🐛 常见问题调试

### 问题1：FFmpeg未找到
**症状**：显示"FFmpeg未安装"
**调试步骤**：
1. 在终端中运行 `ffmpeg -version` 确认安装
2. 检查PATH环境变量
3. 重启Electron应用

### 问题2：视频处理失败
**症状**：处理过程中出现错误
**调试步骤**：
1. 查看终端中的FFmpeg错误输出
2. 检查输入文件格式是否支持
3. 确认输出文件夹有写入权限

### 问题3：进度更新不显示
**症状**：进度条不更新
**调试步骤**：
1. 检查IPC通信是否正常
2. 查看控制台中的进度事件
3. 确认React组件状态更新

## 🔍 高级调试

### 启用详细日志
在electron.js中添加更多日志：
```javascript
// 在VideoProcessor类中添加
console.log('FFmpeg命令:', args);
console.log('输入文件:', inputPath);
console.log('输出文件:', outputPath);
```

### 测试特定功能
创建测试脚本：
```javascript
// 在开发者工具中运行
async function testVideoProcessing() {
  try {
    const result = await window.electronAPI.processVideos(
      '/path/to/input',
      '/path/to/output',
      { trimSeconds: 5 }
    );
    console.log('处理结果:', result);
  } catch (error) {
    console.error('处理失败:', error);
  }
}
```

### 监控文件系统
```javascript
// 监控输出文件夹
const fs = require('fs');
const path = require('path');

function watchOutputDir(outputDir) {
  fs.watch(outputDir, (eventType, filename) => {
    console.log(`文件 ${filename} ${eventType}`);
  });
}
```

## 📋 开发检查清单

- [ ] FFmpeg已安装并可用
- [ ] Electron开发环境正常启动
- [ ] React应用在Electron中正常加载
- [ ] IPC通信正常工作
- [ ] 文件夹选择对话框正常
- [ ] 视频处理功能正常
- [ ] 进度更新正常显示
- [ ] 错误处理正常工作

## 🎯 测试用例

### 基本功能测试
1. **FFmpeg检测**：应用启动时正确检测FFmpeg状态
2. **文件夹选择**：能够选择输入和输出文件夹
3. **视频处理**：能够处理单个视频文件
4. **批量处理**：能够处理多个视频文件
5. **进度显示**：实时显示处理进度
6. **错误处理**：正确处理各种错误情况

### 边界情况测试
1. **空文件夹**：输入文件夹中没有视频文件
2. **无效文件**：输入文件夹中有不支持的文件
3. **权限问题**：输出文件夹没有写入权限
4. **磁盘空间**：磁盘空间不足
5. **网络中断**：处理过程中网络中断

## 💡 开发建议

1. **使用版本控制**：提交前确保所有功能正常
2. **测试不同平台**：在Windows、macOS、Linux上测试
3. **性能优化**：监控内存和CPU使用情况
4. **用户体验**：确保界面响应及时
5. **错误处理**：提供友好的错误提示

现在您可以使用 `npm run electron-dev` 来启动完整的开发环境，并调试FFmpeg功能了！

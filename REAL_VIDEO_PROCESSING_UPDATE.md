# 真实视频处理功能更新

## 更新内容

### 1. 移除Mock数据，使用真实视频文件 ✅
- **问题**：之前使用硬编码的mock视频文件列表
- **解决方案**：实现真实的文件夹扫描和视频文件读取
- **实现**：
  - 添加 `getVideoFiles` API方法扫描输入文件夹
  - 支持多种视频格式：`.mp4`, `.avi`, `.mov`, `.mkv`, `.flv`, `.wmv`, `.webm`
  - 实时显示找到的视频文件数量

### 2. 实现完整的工作流处理逻辑 ✅
- **功能**：按工作流步骤顺序处理每个视频文件
- **实现**：
  - `processVideoFile` 函数处理单个视频文件
  - `processVideoStep` 函数处理单个工作流步骤
  - 支持多步骤串联处理（上一步输出作为下一步输入）

### 3. 添加完整的视频处理方法 ✅
在Electron主进程中实现了所有视频处理功能：

#### 视频裁剪 (videoCropping)
```javascript
// 删除视频开头和结尾的指定秒数
trimVideo(inputPath, outputPath, trimSeconds, trimEndSeconds)
```

#### 视频尺寸/码率调整 (videoSizeBitrate)
```javascript
// 调整视频分辨率、视频码率、音频码率
resizeVideo(inputPath, outputPath, {
    width: 1080,
    height: 1920,
    videoBitrate: 1500,
    audioBitrate: 128
})
```

#### 视频变速 (videoSpeed)
```javascript
// 改变视频播放速度
changeVideoSpeed(inputPath, outputPath, speed)
```

#### 视频循环 (videoLoop)
```javascript
// 循环播放视频到指定时长
loopVideo(inputPath, outputPath, loopToSeconds)
```

#### 视频分割 (videoSplit)
```javascript
// 按数量或时长分割视频
splitVideo(inputPath, outputPath, {
    splitType: 'quantity' | 'duration',
    segmentValue: '3' | '30'
})
```

## 技术实现

### 前端组件更新 (WorkflowPanel.js)

#### 1. 真实文件扫描
```javascript
// 读取输入文件夹下的实际视频文件
const videoFiles = await window.electronAPI.getVideoFiles(inputFolder);

if (!videoFiles || videoFiles.length === 0) {
    const errorMsg = '输入文件夹中没有找到视频文件';
    safeAddLog(errorMsg, 'warning');
    alert(errorMsg);
    return;
}
```

#### 2. 工作流处理逻辑
```javascript
// 处理每个视频文件
for (let i = 0; i < videoFiles.length; i++) {
    const fileName = videoFiles[i];
    
    // 根据工作流步骤处理视频
    const processResult = await processVideoFile(fileName, inputFolder, outputFolder, workflowSteps);
    
    if (processResult.success) {
        safeAddLog(`✅ ${fileName} 处理成功`, 'success');
    } else {
        safeAddLog(`❌ ${fileName} 处理失败: ${processResult.error}`, 'error');
    }
}
```

#### 3. 多步骤串联处理
```javascript
// 按工作流步骤处理视频
for (let stepIndex = 0; stepIndex < workflowSteps.length; stepIndex++) {
    const step = workflowSteps[stepIndex];
    
    // 如果不是第一步，使用上一步的输出作为当前输入
    if (stepIndex > 0) {
        currentInputFile = currentOutputFile;
    }
    
    // 根据步骤类型处理视频
    const stepResult = await processVideoStep(currentInputFile, currentOutputFile, step, stepIndex);
}
```

### Electron主进程更新 (electron.js)

#### 1. 新增API方法
```javascript
// 获取文件夹中的视频文件
async getVideoFiles(folderPath) {
    return new Promise((resolve, reject) => {
        fs.readdir(folderPath, (err, files) => {
            if (err) {
                reject(err);
                return;
            }
            
            const videoFiles = files.filter(file => {
                const ext = path.extname(file).toLowerCase();
                return this.supportedFormats.includes(ext);
            });
            
            resolve(videoFiles);
        });
    });
}
```

#### 2. 视频处理方法实现
每个处理方法都使用FFmpeg命令行工具：
- 统一的错误处理
- 进度监控支持
- 输出文件路径管理

#### 3. IPC通信处理
```javascript
ipcMain.handle('get-video-files', async (event, folderPath) => {
    try {
        return await videoProcessor.getVideoFiles(folderPath);
    } catch (error) {
        console.error('获取视频文件失败:', error);
        return [];
    }
});

ipcMain.handle('process-video-file', async (event, inputPath, outputPath, processType, settings) => {
    try {
        return await videoProcessor.processVideoFile(inputPath, outputPath, processType, settings);
    } catch (error) {
        console.error('处理视频文件失败:', error);
        return {
            success: false,
            error: error.message
        };
    }
});
```

### 预加载脚本更新 (preload.js)
```javascript
// 获取文件夹中的视频文件
getVideoFiles: (folderPath) => ipcRenderer.invoke('get-video-files', folderPath),

// 处理单个视频文件
processVideoFile: (inputPath, outputPath, processType, settings) => 
    ipcRenderer.invoke('process-video-file', inputPath, outputPath, processType, settings),
```

## 功能特点

### 1. 真实文件处理
- 扫描用户选择的输入文件夹
- 自动识别支持的视频格式
- 显示找到的视频文件数量

### 2. 工作流支持
- 支持多步骤视频处理
- 每步输出作为下一步输入
- 灵活的工作流配置

### 3. 错误处理
- 完善的错误捕获和报告
- 详细的错误日志记录
- 用户友好的错误提示

### 4. 进度跟踪
- 实时显示处理进度
- 当前处理文件显示
- 成功/失败统计

## 使用流程

1. **选择文件夹**：用户选择包含视频文件的输入文件夹
2. **扫描文件**：系统自动扫描并显示找到的视频文件
3. **配置工作流**：用户配置处理步骤和参数
4. **开始处理**：系统按工作流顺序处理每个视频文件
5. **进度监控**：实时显示处理进度和日志
6. **结果反馈**：显示处理结果统计

## 支持的视频格式
- MP4 (.mp4)
- AVI (.avi)
- MOV (.mov)
- MKV (.mkv)
- FLV (.flv)
- WMV (.wmv)
- WebM (.webm)

## 下一步计划

1. 添加视频预览功能
2. 支持更多视频格式
3. 优化处理性能
4. 添加批量重命名功能
5. 支持自定义FFmpeg参数

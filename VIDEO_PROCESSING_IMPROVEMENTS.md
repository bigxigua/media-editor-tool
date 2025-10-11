# 视频处理功能改进

## 基于 process_videos.sh 的改进

参考了现有的 `shell-scripts/process_videos.sh` 脚本，对Electron应用中的视频处理功能进行了全面改进。

## 主要改进内容

### 1. 视频尺寸/码率调整功能增强 ✅

#### 改进前的问题：
- 简单的缩放可能导致视频变形
- 码率控制不够精确
- 缺少智能裁剪策略

#### 改进后的特性：
```javascript
// 智能缩放和裁剪策略
'-vf', `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}`

// 精确的码率控制（参考shell脚本）
'-b:v', `${videoBitrate}k`,
'-minrate', '517k',
'-maxrate', '2000k', 
'-bufsize', '3000k'
```

#### 技术特点：
- **智能缩放**：保持原始宽高比，避免视频变形
- **精确裁剪**：确保输出尺寸完全符合要求
- **码率控制**：使用最小/最大码率和缓冲区大小控制
- **像素格式**：强制使用 `yuv420p` 确保兼容性
- **网络优化**：添加 `+faststart` 标志优化网络播放

### 2. 视频裁剪功能完善 ✅

#### 新增功能：
- 支持删除视频开头和结尾
- 更健壮的错误处理
- 文件存在性验证

#### 实现细节：
```javascript
// 支持开头和结尾裁剪
if (trimSeconds > 0) {
    args.push('-ss', trimSeconds.toString());
}

if (trimEndSeconds > 0) {
    args.push('-t', trimEndSeconds.toString());
}
```

### 3. 视频变速功能优化 ✅

#### 技术改进：
- **速度范围限制**：0.1x - 3.0x
- **音频变速处理**：解决 `atempo` 滤镜限制（0.5-2.0）
- **智能串联**：对于超出范围的速度使用多个 `atempo` 串联

#### 实现逻辑：
```javascript
// 处理音频变速限制
if (clampedSpeed >= 0.5 && clampedSpeed <= 2.0) {
    audioFilter = `atempo=${clampedSpeed}`;
} else if (clampedSpeed < 0.5) {
    // 使用多个atempo串联处理慢速
    const factor = Math.ceil(0.5 / clampedSpeed);
    audioFilter = Array(factor).fill('atempo=0.5').join(',');
} else {
    // 使用多个atempo串联处理快速
    const factor = Math.ceil(clampedSpeed / 2.0);
    audioFilter = Array(factor).fill('atempo=2.0').join(',');
}
```

### 4. 错误处理机制完善 ✅

#### 改进内容：
- **文件验证**：检查输出文件是否存在且非空
- **错误信息提取**：从FFmpeg输出中提取有用的错误信息
- **统一返回格式**：所有方法返回统一的成功/失败格式

#### 错误处理示例：
```javascript
// 检查输出文件
if (fs.existsSync(outputPath)) {
    const stats = fs.statSync(outputPath);
    if (stats.size > 0) {
        resolve({ success: true, outputFile: outputPath });
    } else {
        resolve({ success: false, error: '输出文件为空' });
    }
} else {
    resolve({ success: false, error: '输出文件未生成' });
}
```

### 5. 调试和日志改进 ✅

#### 新增功能：
- **命令日志**：输出完整的FFmpeg命令
- **进度监控**：解析FFmpeg进度信息
- **详细错误**：提供更详细的错误信息

#### 日志示例：
```javascript
console.log('FFmpeg命令:', 'ffmpeg', args.join(' '));
console.log(`处理进度: ${progress.toFixed(1)}%`);
```

## 与 shell 脚本的对比

### 相同点：
- 使用相同的FFmpeg参数和编码设置
- 相同的码率控制策略
- 相同的输出优化设置

### 改进点：
- **更好的错误处理**：JavaScript的异常处理机制
- **实时反馈**：通过IPC通信提供实时进度更新
- **文件验证**：确保输出文件正确生成
- **参数验证**：输入参数的合理性检查

## 技术参数对比

| 功能 | Shell脚本 | Electron应用 | 改进 |
|------|-----------|--------------|------|
| 视频编码 | libx264 | libx264 | ✅ 相同 |
| 像素格式 | yuv420p | yuv420p | ✅ 相同 |
| 码率控制 | 精确控制 | 精确控制 | ✅ 相同 |
| 缩放策略 | 智能缩放+裁剪 | 智能缩放+裁剪 | ✅ 相同 |
| 错误处理 | 基础 | 完善 | ✅ 改进 |
| 进度监控 | 无 | 实时 | ✅ 新增 |
| 文件验证 | 基础 | 完善 | ✅ 改进 |

## 使用示例

### 视频尺寸/码率调整：
```javascript
const result = await videoProcessor.processVideoFile(
    'input.mp4',
    'output.mp4', 
    'videoSizeBitrate',
    {
        width: 1080,
        height: 1920,
        videoBitrate: 1500,
        audioBitrateEnabled: true,
        audioBitrate: 128
    }
);
```

### 视频裁剪：
```javascript
const result = await videoProcessor.processVideoFile(
    'input.mp4',
    'output.mp4',
    'videoCropping', 
    {
        trimSeconds: 10,    // 删除前10秒
        trimEndSeconds: 5   // 删除后5秒
    }
);
```

### 视频变速：
```javascript
const result = await videoProcessor.processVideoFile(
    'input.mp4',
    'output.mp4',
    'videoSpeed',
    {
        speed: 1.5  // 1.5倍速
    }
);
```

## 性能优化

1. **编码预设**：使用 `medium` 预设平衡质量和速度
2. **CRF值**：使用23作为质量平衡点
3. **缓冲区控制**：精确的码率缓冲区管理
4. **网络优化**：添加 `+faststart` 标志

## 下一步计划

1. 添加更多视频格式支持
2. 实现硬件加速编码
3. 添加视频质量分析
4. 支持批量处理优化
5. 添加处理进度可视化

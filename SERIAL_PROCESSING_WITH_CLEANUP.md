# 串行处理与临时文件清理功能

## 功能概述

实现了真正的串行处理工作流，其中每个步骤的输出作为下一步的输入，并且自动清理中间步骤的临时文件，最终输出文件夹只保留最后一步的处理结果。

## 核心改进

### 1. 真正的串行处理逻辑

```javascript
// 处理流程
步骤1: 输入文件 → 临时文件1 (filename_temp_step1.mp4)
步骤2: 临时文件1 → 临时文件2 (filename_temp_step2.mp4) + 删除临时文件1
步骤3: 临时文件2 → 最终文件 (filename.mp4) + 删除临时文件2
```

### 2. 文件命名策略

- **中间步骤**: 使用 `filename_temp_step{N}.mp4` 格式
- **最终步骤**: 使用原始文件名 `filename.mp4`
- **自动清理**: 每完成一步后自动删除上一步的临时文件

### 3. 实现代码

```javascript
// 处理单个视频文件
const processVideoFile = async (fileName, inputFolder, outputFolder, workflowSteps) => {
    try {
        let currentInputFile = `${inputFolder}/${fileName}`;
        const lastDotIndex = fileName.lastIndexOf('.');
        const baseName = lastDotIndex > 0 ? fileName.substring(0, lastDotIndex) : fileName;
        const ext = lastDotIndex > 0 ? fileName.substring(lastDotIndex) : '';
        
        safeAddLog(`开始处理文件: ${fileName}`, 'info');
        
        // 按工作流步骤串行处理视频
        for (let stepIndex = 0; stepIndex < workflowSteps.length; stepIndex++) {
            const step = workflowSteps[stepIndex];
            
            if (!step.type) {
                continue; // 跳过未配置的步骤
            }
            
            // 确定当前步骤的输出文件
            let stepOutputFile;
            if (stepIndex === workflowSteps.length - 1) {
                // 最后一步，使用原始文件名作为输出
                stepOutputFile = `${outputFolder}/${fileName}`;
            } else {
                // 中间步骤，使用临时文件名
                stepOutputFile = `${outputFolder}/${baseName}_temp_step${stepIndex + 1}${ext}`;
            }
            
            safeAddLog(`执行步骤 ${stepIndex + 1}: ${step.type}`, 'info');
            safeAddLog(`输入: ${currentInputFile}`, 'info');
            safeAddLog(`输出: ${stepOutputFile}`, 'info');
            
            // 根据步骤类型处理视频
            const stepResult = await processVideoStep(currentInputFile, stepOutputFile, step, stepIndex);
            
            if (!stepResult.success) {
                const errorMsg = `步骤 ${stepIndex + 1} (${step.type}) 处理失败: ${stepResult.error}`;
                safeAddLog(errorMsg, 'error');
                return {
                    success: false,
                    error: errorMsg
                };
            }
            
            // 如果不是最后一步，清理上一步的临时文件
            if (stepIndex > 0) {
                const previousTempFile = `${outputFolder}/${baseName}_temp_step${stepIndex}${ext}`;
                try {
                    // 调用Electron API删除临时文件
                    if (window.electronAPI && window.electronAPI.deleteFile) {
                        await window.electronAPI.deleteFile(previousTempFile);
                        safeAddLog(`已清理临时文件: ${previousTempFile}`, 'info');
                    }
                } catch (deleteError) {
                    safeAddLog(`清理临时文件失败: ${deleteError.message}`, 'warning');
                }
            }
            
            // 更新输入文件为当前步骤的输出文件
            currentInputFile = stepResult.outputFile || stepOutputFile;
            safeAddLog(`✅ 步骤 ${stepIndex + 1} 完成`, 'success');
        }
        
        safeAddLog(`处理完成，最终输出: ${currentInputFile}`, 'success');
        
        return {
            success: true,
            outputFile: currentInputFile
        };
        
    } catch (error) {
        const errorMsg = `处理文件 ${fileName} 时发生错误: ${error.message}`;
        safeAddLog(errorMsg, 'error');
        return {
            success: false,
            error: errorMsg
        };
    }
};
```

## 新增API

### 1. Electron主进程 - 删除文件API

```javascript
ipcMain.handle('delete-file', async (event, filePath) => {
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`已删除文件: ${filePath}`);
            return { success: true };
        } else {
            console.log(`文件不存在，无需删除: ${filePath}`);
            return { success: true };
        }
    } catch (error) {
        console.error('删除文件失败:', error);
        return {
            success: false,
            error: error.message
        };
    }
});
```

### 2. Preload脚本 - 暴露删除文件API

```javascript
// 删除文件
deleteFile: (filePath) => ipcRenderer.invoke('delete-file', filePath),
```

## 处理流程示例

### 3步工作流示例

假设有一个3步工作流：裁剪 → 变速 → 分割

```
开始处理文件: example.mp4

执行步骤 1: videoTrim
输入: /input/example.mp4
输出: /output/example_temp_step1.mp4
✅ 步骤 1 完成

执行步骤 2: videoSpeed
输入: /output/example_temp_step1.mp4
输出: /output/example_temp_step2.mp4
已清理临时文件: /output/example_temp_step1.mp4
✅ 步骤 2 完成

执行步骤 3: videoSplit
输入: /output/example_temp_step2.mp4
输出: /output/example.mp4 (以及分割后的其他文件)
已清理临时文件: /output/example_temp_step2.mp4
✅ 步骤 3 完成

处理完成，最终输出: /output/example.mp4
```

## 技术特性

### 1. 真正的串行处理
- 每个步骤的输出确实作为下一步的输入
- 严格按照步骤顺序执行
- 任何步骤失败都会停止整个流程

### 2. 自动文件清理
- 每完成一步后自动删除上一步的临时文件
- 最终输出文件夹只保留最后一步的结果
- 节省磁盘空间，避免文件堆积

### 3. 智能文件命名
- 中间步骤使用临时文件名，避免冲突
- 最终步骤使用原始文件名，保持一致性
- 支持各种文件扩展名

### 4. 错误处理
- 文件删除失败不会影响主流程
- 详细的日志记录，便于调试
- 优雅的错误恢复机制

### 5. 详细的处理日志
- 每个步骤的执行状态
- 输入输出文件路径
- 临时文件清理状态
- 错误和警告信息

## 优势

### 1. 磁盘空间管理
- **自动清理**: 不需要手动清理临时文件
- **空间节省**: 避免中间文件占用大量磁盘空间
- **整洁输出**: 输出文件夹只包含最终结果

### 2. 处理效率
- **真正串行**: 确保每个步骤都基于前一步的结果
- **文件传递**: 正确的文件输入输出链
- **错误隔离**: 任何步骤失败都不会影响已完成的步骤

### 3. 用户体验
- **清晰日志**: 详细的处理过程记录
- **自动管理**: 无需用户手动管理临时文件
- **一致输出**: 最终文件名与原始文件名一致

### 4. 系统稳定性
- **错误处理**: 完善的错误处理和恢复机制
- **资源管理**: 及时释放磁盘资源
- **状态跟踪**: 清晰的处理状态跟踪

## 注意事项

### 1. 磁盘空间
- 处理过程中需要足够的临时空间
- 建议确保输出文件夹有足够的可用空间

### 2. 错误恢复
- 如果处理过程中断，临时文件可能不会被清理
- 可以手动清理 `*_temp_step*.mp4` 文件

### 3. 文件权限
- 确保应用有删除文件的权限
- 某些系统可能限制文件删除操作

## 总结

通过这次改进：

✅ **真正的串行处理**: 每个步骤的输出确实作为下一步的输入
✅ **自动文件清理**: 自动删除中间步骤的临时文件
✅ **整洁的输出**: 最终输出文件夹只保留最后一步的结果
✅ **智能文件管理**: 合理的文件命名和清理策略
✅ **详细的日志**: 完整的处理过程记录
✅ **错误处理**: 完善的错误处理和恢复机制

现在用户可以创建复杂的多步骤工作流，系统会自动管理文件传递和清理，确保输出文件夹的整洁和处理的正确性。

# 临时文件夹串行处理功能

## 功能概述

实现了基于临时文件夹的串行处理工作流，每个步骤都生成一个新的临时文件夹，下一步从这个临时文件夹读取，最后一步输出到最终输出文件夹，并自动清理中间步骤的临时文件夹。

## 核心逻辑

### 处理流程

```
步骤1: 输入文件夹 → 临时文件夹1 (temp_step_1)
步骤2: 临时文件夹1 → 临时文件夹2 (temp_step_2) + 删除临时文件夹1
步骤3: 临时文件夹2 → 最终输出文件夹 + 删除临时文件夹2
```

### 关键特性

1. **临时文件夹管理**: 每个步骤都创建独立的临时文件夹
2. **串行处理**: 每完成一步后，下一步从当前步骤的临时文件夹读取
3. **自动清理**: 每完成一步后自动删除上一步的临时文件夹
4. **最终输出**: 最后一步直接输出到用户指定的输出文件夹

## 实现代码

```javascript
// 处理单个视频文件
const processVideoFile = async (fileName, inputFolder, outputFolder, workflowSteps) => {
    try {
        let currentInputFolder = inputFolder;
        let currentInputFile = `${currentInputFolder}/${fileName}`;
        const lastDotIndex = fileName.lastIndexOf('.');
        const baseName = lastDotIndex > 0 ? fileName.substring(0, lastDotIndex) : fileName;
        const ext = lastDotIndex > 0 ? fileName.substring(lastDotIndex) : '';
        
        safeAddLog(`开始处理文件: ${fileName}`, 'info');
        safeAddLog(`初始输入文件夹: ${currentInputFolder}`, 'info');
        safeAddLog(`最终输出文件夹: ${outputFolder}`, 'info');
        
        // 按工作流步骤串行处理视频
        for (let stepIndex = 0; stepIndex < workflowSteps.length; stepIndex++) {
            const step = workflowSteps[stepIndex];
            
            if (!step.type) {
                continue; // 跳过未配置的步骤
            }
            
            // 确定当前步骤的输出文件夹
            let currentOutputFolder;
            if (stepIndex === workflowSteps.length - 1) {
                // 最后一步，输出到最终输出文件夹
                currentOutputFolder = outputFolder;
            } else {
                // 中间步骤，创建临时文件夹
                currentOutputFolder = `${outputFolder}/temp_step_${stepIndex + 1}`;
            }
            
            // 当前步骤的输入和输出文件
            currentInputFile = `${currentInputFolder}/${fileName}`;
            const stepOutputFile = `${currentOutputFolder}/${fileName}`;
            
            safeAddLog(`执行步骤 ${stepIndex + 1}: ${step.type}`, 'info');
            safeAddLog(`输入文件夹: ${currentInputFolder}`, 'info');
            safeAddLog(`输出文件夹: ${currentOutputFolder}`, 'info');
            safeAddLog(`输入文件: ${currentInputFile}`, 'info');
            safeAddLog(`输出文件: ${stepOutputFile}`, 'info');
            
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
            
            safeAddLog(`✅ 步骤 ${stepIndex + 1} 完成`, 'success');
            safeAddLog(`步骤 ${stepIndex + 1} 输出文件: ${stepResult.outputFile || stepOutputFile}`, 'info');
            
            // 如果不是最后一步，清理上一步的临时文件夹
            if (stepIndex > 0) {
                const previousTempFolder = `${outputFolder}/temp_step_${stepIndex}`;
                try {
                    // 调用Electron API删除临时文件夹
                    if (window.electronAPI && window.electronAPI.deleteFolder) {
                        await window.electronAPI.deleteFolder(previousTempFolder);
                        safeAddLog(`已清理临时文件夹: ${previousTempFolder}`, 'info');
                    }
                } catch (deleteError) {
                    safeAddLog(`清理临时文件夹失败: ${deleteError.message}`, 'warning');
                }
            }
            
            // 更新输入文件夹为当前步骤的输出文件夹
            currentInputFolder = currentOutputFolder;
            safeAddLog(`步骤 ${stepIndex + 1} 完成，下一步输入文件夹: ${currentInputFolder}`, 'info');
        }
        
        safeAddLog(`处理完成，最终输出文件夹: ${outputFolder}`, 'success');
        
        return {
            success: true,
            outputFile: `${outputFolder}/${fileName}`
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

### 1. Electron主进程 - 删除文件夹API

```javascript
ipcMain.handle('delete-folder', async (event, folderPath) => {
    try {
        if (fs.existsSync(folderPath)) {
            // 递归删除文件夹及其内容
            const deleteFolderRecursive = (path) => {
                if (fs.existsSync(path)) {
                    fs.readdirSync(path).forEach((file) => {
                        const curPath = path + "/" + file;
                        if (fs.lstatSync(curPath).isDirectory()) {
                            deleteFolderRecursive(curPath);
                        } else {
                            fs.unlinkSync(curPath);
                        }
                    });
                    fs.rmdirSync(path);
                }
            };
            
            deleteFolderRecursive(folderPath);
            console.log(`已删除文件夹: ${folderPath}`);
            return { success: true };
        } else {
            console.log(`文件夹不存在，无需删除: ${folderPath}`);
            return { success: true };
        }
    } catch (error) {
        console.error('删除文件夹失败:', error);
        return {
            success: false,
            error: error.message
        };
    }
});
```

### 2. Preload脚本 - 暴露删除文件夹API

```javascript
// 删除文件夹
deleteFolder: (folderPath) => ipcRenderer.invoke('delete-folder', folderPath),
```

## 处理流程示例

### 3步工作流示例

假设有一个3步工作流：裁剪 → 变速 → 分割

```
开始处理文件: example.mp4
初始输入文件夹: /input
最终输出文件夹: /output

执行步骤 1: videoTrim
输入文件夹: /input
输出文件夹: /output/temp_step_1
输入文件: /input/example.mp4
输出文件: /output/temp_step_1/example.mp4
✅ 步骤 1 完成
步骤 1 输出文件: /output/temp_step_1/example.mp4
步骤 1 完成，下一步输入文件夹: /output/temp_step_1

执行步骤 2: videoSpeed
输入文件夹: /output/temp_step_1
输出文件夹: /output/temp_step_2
输入文件: /output/temp_step_1/example.mp4
输出文件: /output/temp_step_2/example.mp4
已清理临时文件夹: /output/temp_step_1
✅ 步骤 2 完成
步骤 2 输出文件: /output/temp_step_2/example.mp4
步骤 2 完成，下一步输入文件夹: /output/temp_step_2

执行步骤 3: videoSplit
输入文件夹: /output/temp_step_2
输出文件夹: /output
输入文件: /output/temp_step_2/example.mp4
输出文件: /output/example.mp4
已清理临时文件夹: /output/temp_step_2
✅ 步骤 3 完成
步骤 3 输出文件: /output/example.mp4
步骤 3 完成，下一步输入文件夹: /output

处理完成，最终输出文件夹: /output
```

## 技术特性

### 1. 临时文件夹管理
- **独立文件夹**: 每个步骤都创建独立的临时文件夹
- **命名规范**: 使用 `temp_step_{步骤号}` 的命名规范
- **自动清理**: 每完成一步后自动删除上一步的临时文件夹

### 2. 真正的串行处理
- **步骤1**: 从原始输入文件夹读取，输出到临时文件夹1
- **步骤2**: 从临时文件夹1读取，输出到临时文件夹2
- **步骤N**: 从临时文件夹N-1读取，输出到最终输出文件夹

### 3. 递归文件夹删除
- **完整删除**: 递归删除文件夹及其所有内容
- **安全处理**: 检查文件夹是否存在，避免错误
- **错误处理**: 删除失败不会影响主流程

### 4. 详细的日志记录
- **文件夹跟踪**: 记录每个步骤的输入和输出文件夹
- **文件路径**: 显示具体的输入和输出文件路径
- **清理状态**: 记录临时文件夹的清理状态

### 5. 错误处理
- **步骤失败**: 任何步骤失败都会停止整个流程
- **详细错误**: 记录失败步骤的具体错误信息
- **清理失败**: 临时文件夹清理失败不会影响主流程

## 优势

### 1. 真正的串行处理
- 每个步骤的输出确实作为下一步的输入
- 严格按照步骤顺序执行
- 任何步骤失败都会停止整个流程

### 2. 自动资源管理
- 自动创建临时文件夹
- 自动清理中间步骤的临时文件夹
- 节省磁盘空间，避免文件堆积

### 3. 清晰的文件夹结构
- 每个步骤都有独立的临时文件夹
- 最终结果在用户指定的输出文件夹中
- 中间过程不会污染最终输出

### 4. 用户体验
- 详细的处理过程记录
- 清晰的文件夹路径显示
- 自动管理临时文件，用户无需手动清理

### 5. 系统稳定性
- 完善的错误处理机制
- 临时文件夹清理失败不影响主流程
- 任何步骤失败都会保留已完成的步骤结果

## 注意事项

### 1. 磁盘空间
- 处理过程中需要足够的临时空间
- 建议确保输出文件夹有足够的可用空间

### 2. 错误恢复
- 如果处理过程中断，临时文件夹可能不会被清理
- 可以手动清理 `temp_step_*` 文件夹

### 3. 文件权限
- 确保应用有创建和删除文件夹的权限
- 某些系统可能限制文件夹操作

## 总结

通过这次实现：

✅ **真正的串行处理**: 每个步骤的输出确实作为下一步的输入
✅ **临时文件夹管理**: 每个步骤都创建独立的临时文件夹
✅ **自动清理**: 自动删除中间步骤的临时文件夹
✅ **递归删除**: 完整的文件夹删除功能
✅ **详细的日志**: 完整的处理过程记录
✅ **错误处理**: 完善的错误处理和恢复机制
✅ **资源管理**: 自动管理临时文件夹，节省磁盘空间

现在用户可以创建复杂的多步骤工作流，每个步骤都会基于前一步的临时文件夹进行处理，实现真正的基于临时文件夹的串行处理。

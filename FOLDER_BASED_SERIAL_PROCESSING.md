# 基于文件夹的串行处理功能

## 功能概述

实现了真正的基于文件夹的串行处理工作流，其中每完成一步后，输出文件夹就变成下一步的输入文件夹，实现真正的文件夹级别的串行处理。

## 核心逻辑

### 处理流程

```
步骤1: 输入文件夹 → 输出文件夹
步骤2: 输出文件夹（作为新的输入文件夹）→ 输出文件夹
步骤3: 输出文件夹（作为新的输入文件夹）→ 输出文件夹
...
```

### 关键特性

1. **文件夹级别的串行**: 每完成一步后，输出文件夹变成下一步的输入文件夹
2. **文件覆盖**: 每个步骤都使用相同的文件名，后一步覆盖前一步的结果
3. **简化管理**: 不需要管理临时文件，直接使用输出文件夹作为下一步的输入

## 实现代码

```javascript
// 处理单个视频文件
const processVideoFile = async (fileName, inputFolder, outputFolder, workflowSteps) => {
    try {
        let currentInputFolder = inputFolder;
        let currentOutputFolder = outputFolder;
        let currentInputFile = `${currentInputFolder}/${fileName}`;
        
        safeAddLog(`开始处理文件: ${fileName}`, 'info');
        safeAddLog(`初始输入文件夹: ${currentInputFolder}`, 'info');
        safeAddLog(`初始输出文件夹: ${currentOutputFolder}`, 'info');
        
        // 按工作流步骤串行处理视频
        for (let stepIndex = 0; stepIndex < workflowSteps.length; stepIndex++) {
            const step = workflowSteps[stepIndex];
            
            if (!step.type) {
                continue; // 跳过未配置的步骤
            }
            
            // 如果不是第一步，上一步的输出文件夹变成当前步骤的输入文件夹
            if (stepIndex > 0) {
                currentInputFolder = currentOutputFolder;
                currentInputFile = `${currentInputFolder}/${fileName}`;
                safeAddLog(`步骤 ${stepIndex + 1} 输入文件夹已更新为: ${currentInputFolder}`, 'info');
            }
            
            // 当前步骤的输出文件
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
        }
        
        safeAddLog(`处理完成，最终输出文件夹: ${currentOutputFolder}`, 'success');
        
        return {
            success: true,
            outputFile: `${currentOutputFolder}/${fileName}`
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

## 处理流程示例

### 3步工作流示例

假设有一个3步工作流：裁剪 → 变速 → 分割

```
开始处理文件: example.mp4
初始输入文件夹: /input
初始输出文件夹: /output

执行步骤 1: videoTrim
输入文件夹: /input
输出文件夹: /output
输入文件: /input/example.mp4
输出文件: /output/example.mp4
✅ 步骤 1 完成
步骤 1 输出文件: /output/example.mp4

执行步骤 2: videoSpeed
步骤 2 输入文件夹已更新为: /output
输入文件夹: /output
输出文件夹: /output
输入文件: /output/example.mp4
输出文件: /output/example.mp4
✅ 步骤 2 完成
步骤 2 输出文件: /output/example.mp4

执行步骤 3: videoSplit
步骤 3 输入文件夹已更新为: /output
输入文件夹: /output
输出文件夹: /output
输入文件: /output/example.mp4
输出文件: /output/example.mp4
✅ 步骤 3 完成
步骤 3 输出文件: /output/example.mp4

处理完成，最终输出文件夹: /output
```

## 技术特性

### 1. 文件夹级别的串行处理
- **第一步**: 从原始输入文件夹读取文件，输出到输出文件夹
- **后续步骤**: 从输出文件夹读取文件，输出到输出文件夹
- **真正的串行**: 每步都基于前一步的输出结果

### 2. 简化的文件管理
- **无临时文件**: 不需要创建和管理临时文件
- **文件覆盖**: 每个步骤直接覆盖输出文件夹中的文件
- **统一输出**: 最终结果始终在指定的输出文件夹中

### 3. 清晰的日志记录
- **文件夹跟踪**: 记录每个步骤的输入和输出文件夹
- **文件路径**: 显示具体的输入和输出文件路径
- **状态更新**: 明确显示文件夹的更新过程

### 4. 错误处理
- **步骤失败**: 任何步骤失败都会停止整个流程
- **详细错误**: 记录失败步骤的具体错误信息
- **状态保持**: 失败前的步骤结果会保留在输出文件夹中

## 优势

### 1. 简单直观
- **易于理解**: 文件夹级别的串行处理逻辑清晰
- **无需管理**: 不需要管理临时文件和复杂的文件命名
- **统一输出**: 所有结果都在同一个输出文件夹中

### 2. 资源效率
- **无临时文件**: 不创建额外的临时文件
- **磁盘空间**: 节省磁盘空间，避免文件堆积
- **内存效率**: 不需要跟踪多个临时文件

### 3. 用户体验
- **清晰日志**: 详细的处理过程记录
- **状态可见**: 可以清楚看到每个步骤的输入输出
- **结果一致**: 最终结果始终在预期的输出文件夹中

### 4. 系统稳定性
- **简单逻辑**: 减少了复杂的文件管理逻辑
- **错误隔离**: 任何步骤失败都不会影响已完成的步骤
- **状态一致**: 输出文件夹始终包含最新的处理结果

## 注意事项

### 1. 文件覆盖
- 每个步骤都会覆盖输出文件夹中的文件
- 如果需要保留中间结果，需要手动备份

### 2. 错误恢复
- 如果处理过程中断，输出文件夹会包含最后成功步骤的结果
- 可以基于输出文件夹中的文件继续处理

### 3. 并发处理
- 多个文件同时处理时，每个文件都会独立进行串行处理
- 不同文件的处理不会相互影响

## 总结

通过这次修正：

✅ **真正的文件夹串行**: 每完成一步后，输出文件夹变成下一步的输入文件夹
✅ **简化的文件管理**: 不需要管理临时文件，直接使用输出文件夹
✅ **清晰的日志记录**: 详细记录每个步骤的文件夹和文件路径
✅ **统一的输出**: 最终结果始终在指定的输出文件夹中
✅ **高效的资源使用**: 不创建临时文件，节省磁盘空间
✅ **直观的处理流程**: 文件夹级别的串行处理逻辑清晰易懂

现在用户可以创建复杂的多步骤工作流，每个步骤都会基于前一步的输出文件夹进行处理，实现真正的文件夹级别的串行处理。

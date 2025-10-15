import React, { useState, useEffect } from 'react';
import WorkflowStep from './WorkflowStep';
import UpdateChecker from './UpdateChecker';

const WorkflowPanel = ({ onProcessingStart, onProcessingProgress, onProcessingComplete, logMethods }) => {
    const [workflowSteps, setWorkflowSteps] = useState([
        { type: '', settings: {} }
    ]);
    const [newStepIndex, setNewStepIndex] = useState(null);
    const [inputFolder, setInputFolder] = useState('');
    const [outputFolder, setOutputFolder] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [ffmpegAvailable, setFFmpegAvailable] = useState(null);
    const [processingComplete, setProcessingComplete] = useState(false);

    // 缓存键名
    const CACHE_KEYS = {
        INPUT_FOLDER: 'video_processor_input_folder',
        OUTPUT_FOLDER: 'video_processor_output_folder'
    };

    // 安全的日志调用方法
    const safeAddLog = (message, type = 'info') => {
        if (logMethods && logMethods.addLog) {
            logMethods.addLog(message, type);
        } else {
            console.log(`[日志] ${type.toUpperCase()}: ${message}`);
        }
    };

    // 缓存文件夹路径
    const saveFolderToCache = (folderType, folderPath) => {
        try {
            localStorage.setItem(CACHE_KEYS[folderType], folderPath);
            console.log(`已缓存${folderType === 'INPUT_FOLDER' ? '输入' : '输出'}文件夹: ${folderPath}`);
        } catch (error) {
            console.warn('保存文件夹缓存失败:', error);
        }
    };

    // 从缓存加载文件夹路径
    const loadFolderFromCache = (folderType) => {
        try {
            const cachedPath = localStorage.getItem(CACHE_KEYS[folderType]);
            if (cachedPath) {
                console.log(`从缓存加载${folderType === 'INPUT_FOLDER' ? '输入' : '输出'}文件夹: ${cachedPath}`);
                return cachedPath;
            }
        } catch (error) {
            console.warn('加载文件夹缓存失败:', error);
        }
        return '';
    };

    // 清除文件夹缓存
    const clearFolderCache = (folderType) => {
        try {
            localStorage.removeItem(CACHE_KEYS[folderType]);
            console.log(`已清除${folderType === 'INPUT_FOLDER' ? '输入' : '输出'}文件夹缓存`);
        } catch (error) {
            console.warn('清除文件夹缓存失败:', error);
        }
    };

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
            let validStepsCount = 0;
            for (let stepIndex = 0; stepIndex < workflowSteps.length; stepIndex++) {
                const step = workflowSteps[stepIndex];
                
                if (!step.type) {
                    safeAddLog(`跳过步骤 ${stepIndex + 1}: 未配置处理类型`, 'warning');
                    continue; // 跳过未配置的步骤
                }
                
                validStepsCount++;
                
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
                
                // 确保输出目录存在
                try {
                    if (window.electronAPI && window.electronAPI.ensureDirectoryExists) {
                        await window.electronAPI.ensureDirectoryExists(currentOutputFolder);
                        safeAddLog(`已确保输出目录存在: ${currentOutputFolder}`, 'info');
                    } else {
                        safeAddLog(`警告: 无法确保输出目录存在，可能处理失败`, 'warning');
                    }
                } catch (dirError) {
                    const errorMsg = `创建输出目录失败: ${dirError.message}`;
                    safeAddLog(errorMsg, 'error');
                    return {
                        success: false,
                        error: errorMsg
                    };
                }
                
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
            
            // 检查是否有有效步骤被执行
            if (validStepsCount === 0) {
                const errorMsg = `文件 ${fileName} 没有有效的处理步骤，所有步骤都未配置`;
                safeAddLog(errorMsg, 'error');
                return {
                    success: false,
                    error: errorMsg
                };
            }
            
            safeAddLog(`处理完成，共执行了 ${validStepsCount} 个有效步骤，最终输出文件夹: ${outputFolder}`, 'success');
            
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

    // 处理单个工作流步骤
    const processVideoStep = async (inputFile, outputFile, step, stepIndex) => {
        try {
            let processSettings = {};
            
            // 根据步骤类型构建处理参数
            switch (step.type) {
                case 'videoCropping':
                    processSettings = {
                        trimSeconds: parseInt(step.settings.deleteBefore) || 0,
                        trimEndSeconds: parseInt(step.settings.deleteAfter) || 0
                    };
                    break;
                    
                case 'videoSizeBitrate':
                    processSettings = {
                        width: parseInt(step.settings.customWidth) || 1080,
                        height: parseInt(step.settings.customHeight) || 1920,
                        videoBitrate: parseInt(step.settings.videoBitrate) || 1500,
                        audioBitrate: step.settings.audioBitrateEnabled ? 
                            parseInt(step.settings.audioBitrate) || 128 : null
                    };
                    break;
                    
                case 'videoSpeed':
                    processSettings = {
                        speed: parseFloat(step.settings.multiplier) || 1.0
                    };
                    break;
                    
                case 'videoLoop':
                    processSettings = {
                        loopToSeconds: parseInt(step.settings.loopToSeconds) || 20
                    };
                    break;
                    
                case 'videoSplit':
                    processSettings = {
                        splitType: step.settings.splitType || 'quantity',
                        segmentValue: step.settings.segmentValue || ''
                    };
                    break;
                    
                default:
                    return {
                        success: false,
                        error: `未知的处理类型: ${step.type}`
                    };
            }
            
            // 调用Electron API处理视频
            const result = await window.electronAPI.processVideoFile(
                inputFile,
                outputFile,
                step.type,
                processSettings
            );
            
            return {
                success: result.success,
                error: result.error,
                outputFile: result.outputFile || outputFile
            };
            
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    };

    // 初始化：加载缓存的文件夹路径和检查FFmpeg
    useEffect(() => {
        // 加载缓存的文件夹路径
        const cachedInputFolder = loadFolderFromCache('INPUT_FOLDER');
        const cachedOutputFolder = loadFolderFromCache('OUTPUT_FOLDER');
        
        if (cachedInputFolder) {
            setInputFolder(cachedInputFolder);
        }
        if (cachedOutputFolder) {
            setOutputFolder(cachedOutputFolder);
        }

        // 检查FFmpeg可用性
        const checkFFmpeg = async () => {
            console.log('FFmpeg可用性:', window.electronAPI);
            if (window.electronAPI) {
                const available = await window.electronAPI.checkFFmpeg();
                setFFmpegAvailable(available);
            } else {
                setFFmpegAvailable(false);
            }
        };
        checkFFmpeg();

        // 监听 FFmpeg 状态更新
        const handleFFmpegStatusUpdate = (event, data) => {
            console.log('收到 FFmpeg 状态更新:', data);
            setFFmpegAvailable(data.available);
        };

        if (window.electronAPI && window.electronAPI.onFFmpegStatusUpdate) {
            window.electronAPI.onFFmpegStatusUpdate(handleFFmpegStatusUpdate);
        }

        // 清理监听器
        return () => {
            if (window.electronAPI && window.electronAPI.removeFFmpegStatusListener) {
                window.electronAPI.removeFFmpegStatusListener(handleFFmpegStatusUpdate);
            }
        };
    }, []);

    // 添加新步骤
    const addStep = () => {
        const newIndex = workflowSteps.length;
        setWorkflowSteps([...workflowSteps, { type: '', settings: {} }]);
        setNewStepIndex(newIndex);
        // 3秒后清除新步骤标记
        setTimeout(() => {
            setNewStepIndex(null);
        }, 3000);
    };

    // 更新步骤
    const updateStep = (stepNumber, updatedStep) => {
        const newSteps = [...workflowSteps];
        newSteps[stepNumber - 1] = updatedStep;
        setWorkflowSteps(newSteps);
    };

    // 删除步骤
    const deleteStep = (stepNumber) => {
        if (workflowSteps.length > 1) {
            const newSteps = workflowSteps.filter((_, index) => index !== stepNumber - 1);
            setWorkflowSteps(newSteps);
        }
    };

    // 选择输入文件夹
    const selectInputFolder = async () => {
        if (!window.electronAPI) {
            alert('应用API不可用，请重新启动应用');
            return;
        }
        const folder = await window.electronAPI.selectDirectory();
        if (folder) {
            setInputFolder(folder);
            saveFolderToCache('INPUT_FOLDER', folder);
            safeAddLog(`已选择输入文件夹: ${folder}`, 'info');
        }
    };

    // 选择输出文件夹
    const selectOutputFolder = async () => {
        if (!window.electronAPI) {
            alert('应用API不可用，请重新启动应用');
            return;
        }
        const folder = await window.electronAPI.selectDirectory();
        if (folder) {
            setOutputFolder(folder);
            saveFolderToCache('OUTPUT_FOLDER', folder);
            safeAddLog(`已选择输出文件夹: ${folder}`, 'info');
        }
    };

    // 清除输入文件夹缓存
    const clearInputFolder = () => {
        setInputFolder('');
        clearFolderCache('INPUT_FOLDER');
        safeAddLog('已清除输入文件夹', 'info');
    };

    // 清除输出文件夹缓存
    const clearOutputFolder = () => {
        setOutputFolder('');
        clearFolderCache('OUTPUT_FOLDER');
        safeAddLog('已清除输出文件夹', 'info');
    };

    // 打开输出文件夹
    const openOutputFolder = async () => {
        if (!outputFolder) {
            alert('请先选择输出文件夹');
            return;
        }

        if (!window.electronAPI) {
            alert('应用API不可用，请重新启动应用');
            return;
        }

        try {
            const result = await window.electronAPI.openFolder(outputFolder);
            if (result.success) {
                safeAddLog(`已打开输出文件夹: ${outputFolder}`, 'info');
            } else {
                safeAddLog(`打开输出文件夹失败: ${result.error}`, 'error');
                alert(`打开输出文件夹失败: ${result.error}`);
            }
        } catch (error) {
            const errorMsg = `打开输出文件夹时发生错误: ${error.message}`;
            safeAddLog(errorMsg, 'error');
            alert(errorMsg);
        }
    };

    // 验证工作流
    const validateWorkflow = () => {
        if (!inputFolder) {
            alert('请选择输入文件夹');
            return false;
        }
        if (!outputFolder) {
            alert('请选择输出文件夹');
            return false;
        }
        if (workflowSteps.some(step => !step.type)) {
            alert('请为所有步骤选择处理类型');
            return false;
        }
        return true;
    };

    // 开始处理
    const handleStartProcessing = async () => {
        if (!ffmpegAvailable) {
            const errorMsg = 'FFmpeg未安装或不可用，请先安装FFmpeg';
            alert(errorMsg);
            safeAddLog(errorMsg, 'error');
            return;
        }

        if (!validateWorkflow()) {
            return;
        }

        setIsProcessing(true);
        setProcessingComplete(false);
        if (onProcessingStart) {
            onProcessingStart();
        }

        // 添加开始处理日志
        safeAddLog(`开始处理工作流，共 ${workflowSteps.length} 个步骤`, 'info');
        safeAddLog(`输入文件夹: ${inputFolder}`, 'info');
        safeAddLog(`输出文件夹: ${outputFolder}`, 'info');
        
        // 调试：显示工作流步骤详情
        workflowSteps.forEach((step, index) => {
            safeAddLog(`步骤 ${index + 1}: ${step.type || '未配置'}`, 'info');
            if (step.settings) {
                safeAddLog(`步骤 ${index + 1} 设置: ${JSON.stringify(step.settings)}`, 'info');
            }
        });

        try {
            // 读取输入文件夹下的实际视频文件
            safeAddLog('正在扫描输入文件夹...', 'info');
            
            // 获取文件夹中的视频文件
            const videoFiles = await window.electronAPI.getVideoFiles(inputFolder);
            
            if (!videoFiles || videoFiles.length === 0) {
                const errorMsg = '输入文件夹中没有找到视频文件';
                safeAddLog(errorMsg, 'warning');
                alert(errorMsg);
                setIsProcessing(false);
                return;
            }
            
            const totalFiles = videoFiles.length;
            safeAddLog(`找到 ${totalFiles} 个视频文件`, 'info');
            
            // 设置进度监听器
            window.electronAPI.onVideoProcessingProgress((progress) => {
                if (onProcessingProgress) {
                    onProcessingProgress(progress);
                }
            });

            window.electronAPI.onVideoFileComplete((data) => {
                const logMsg = `文件 ${data.file} 处理${data.success ? '成功' : '失败'}: ${data.error || ''}`;
                console.log(logMsg);
                safeAddLog(logMsg, data.success ? 'success' : 'error');
            });

            // 处理每个视频文件
            const results = [];
            for (let i = 0; i < videoFiles.length; i++) {
                const fileName = videoFiles[i];
                
                // 更新进度
                const progress = {
                    overallProgress: ((i + 1) / totalFiles) * 100,
                    currentFile: fileName,
                    processedCount: i + 1,
                    totalCount: totalFiles
                };
                
                if (onProcessingProgress) {
                    onProcessingProgress(progress);
                }
                
                safeAddLog(`正在处理: ${fileName} (${i + 1}/${totalFiles})`, 'info');
                
                try {
                    // 根据工作流步骤处理视频
                    const processResult = await processVideoFile(fileName, inputFolder, outputFolder, workflowSteps);
                    results.push({
                        file: fileName,
                        success: processResult.success,
                        error: processResult.error
                    });
                    
                    if (processResult.success) {
                        safeAddLog(`✅ ${fileName} 处理成功`, 'success');
                    } else {
                        safeAddLog(`❌ ${fileName} 处理失败: ${processResult.error}`, 'error');
                    }
                } catch (error) {
                    const errorMsg = `处理文件 ${fileName} 时发生错误: ${error.message}`;
                    safeAddLog(errorMsg, 'error');
                    results.push({
                        file: fileName,
                        success: false,
                        error: error.message
                    });
                }
            }

            if (onProcessingComplete) {
                onProcessingComplete(results);
            }

            const successCount = results.filter(r => r.success).length;
            const message = `处理完成！成功处理 ${successCount}/${results.length} 个文件`;
            alert(message);
            
            // 设置处理完成状态
            setProcessingComplete(true);

        } catch (error) {
            const errorMsg = `处理失败: ${error.message}`;
            alert(errorMsg);
            safeAddLog(errorMsg, 'error');
        } finally {
            setIsProcessing(false);
            // 清理监听器
            window.electronAPI.removeAllListeners('video-processing-progress');
            window.electronAPI.removeAllListeners('video-file-complete');
        }
    };

    return (
        <div className="card fade-in">
            {/* 头部 */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-6 -m-6 mb-6 rounded-t-xl">
                <div className="flex justify-between items-start">
                    <div>
                        <h2 className="text-3xl font-bold text-white mb-3">视频处理工作流</h2>
                        <p className="text-blue-100 text-lg">创建自定义的视频处理任务流程，每一步的输出将作为下一步的输入</p>
                    </div>
                    <div className="flex gap-2">
                        <UpdateChecker />
                        <button
                            onClick={() => {
                                if (window.electronAPI && window.electronAPI.toggleDevTools) {
                                    window.electronAPI.toggleDevTools();
                                }
                            }}
                            className="px-4 py-2 text-sm bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors shadow-lg"
                            title="F12 或 Ctrl+Shift+I 打开调试控制台"
                        >
                            🐛 调试控制台
                        </button>
                    </div>
                </div>
            </div>

            <div className="space-y-8">
                {/* 文件夹选择 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="block text-sm font-semibold text-gray-700">
                                📁 输入文件夹
                            </label>
                            {inputFolder && (
                                <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">
                                    💾 已缓存
                                </span>
                            )}
                        </div>
                        <div className="flex items-center space-x-2">
                            <input
                                type="text"
                                value={inputFolder}
                                readOnly
                                className="input-field flex-1 bg-gray-50"
                                placeholder="请选择包含视频文件的文件夹"
                            />
                            <button
                                onClick={selectInputFolder}
                                className="btn-primary px-4 py-2 text-sm"
                            >
                                选择
                            </button>
                            {inputFolder && (
                                <button
                                    onClick={clearInputFolder}
                                    className="btn-secondary px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                                    title="清除缓存"
                                >
                                    🗑️
                                </button>
                            )}
                        </div>
                    </div>
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="block text-sm font-semibold text-gray-700">
                                📤 输出文件夹
                            </label>
                            {outputFolder && (
                                <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">
                                    💾 已缓存
                                </span>
                            )}
                        </div>
                        <div className="flex items-center space-x-2">
                            <input
                                type="text"
                                value={outputFolder}
                                readOnly
                                className="input-field flex-1 bg-gray-50"
                                placeholder="请选择处理后的视频保存位置"
                            />
                            <button
                                onClick={selectOutputFolder}
                                className="btn-primary px-4 py-2 text-sm"
                            >
                                选择
                            </button>
                            {outputFolder && (
                                <button
                                    onClick={clearOutputFolder}
                                    className="btn-secondary px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                                    title="清除缓存"
                                >
                                    🗑️
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* 工作流步骤 */}
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xl font-bold text-gray-900">🔄 处理步骤</h3>
                        <button
                            onClick={addStep}
                            className="btn-primary bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 flex items-center space-x-2"
                        >
                            <span className="text-lg">+</span>
                            <span>添加步骤</span>
                        </button>
                    </div>

                    <div className="space-y-4">
                        {workflowSteps.map((step, index) => (
                            <WorkflowStep
                                key={index}
                                stepNumber={index + 1}
                                step={step}
                                onUpdateStep={updateStep}
                                onDeleteStep={deleteStep}
                                isLastStep={index === workflowSteps.length - 1}
                                canDelete={workflowSteps.length > 1}
                                isNewStep={newStepIndex === index}
                            />
                        ))}
                        
                        {/* 在步骤列表下方也添加一个添加步骤按钮 */}
                        <div className="flex justify-center pt-4">
                            <button
                                onClick={addStep}
                                className="btn-primary bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 flex items-center space-x-2 px-6 py-3"
                            >
                                <span className="text-lg">+</span>
                                <span>添加新步骤</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* FFmpeg状态 */}
                <div className="settings-panel">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-semibold text-gray-700 mb-1">🔧 FFmpeg状态</h3>
                            <p className={`text-sm ${
                                ffmpegAvailable === null ? 'text-gray-500' :
                                ffmpegAvailable ? 'text-green-600' : 'text-red-600'
                            }`}>
                                {ffmpegAvailable === null ? '检查中...' :
                                    ffmpegAvailable ? '✅ FFmpeg已安装并可用' : '❌ FFmpeg未安装或不可用'}
                            </p>
                        </div>
                        {ffmpegAvailable === false && (
                            <a
                                href="https://ffmpeg.org/download.html"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 text-sm underline font-medium"
                            >
                                下载FFmpeg
                            </a>
                        )}
                    </div>
                </div>

                {/* 开始处理按钮和打开输出文件夹按钮 */}
                <div className="pt-6 border-t border-gray-200 space-y-4">
                    <button
                        onClick={handleStartProcessing}
                        disabled={isProcessing || !ffmpegAvailable || !inputFolder || !outputFolder || workflowSteps.some(step => !step.type)}
                        className={`w-full px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-200 ${
                            isProcessing || !ffmpegAvailable || !inputFolder || !outputFolder || workflowSteps.some(step => !step.type)
                                ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl transform hover:scale-105'
                        }`}
                    >
                        {isProcessing ? (
                            <span className="flex items-center justify-center space-x-3">
                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                <span>处理中...</span>
                            </span>
                        ) : (
                            '🚀 开始处理工作流'
                        )}
                    </button>
                    
                    {/* 处理完成后显示打开输出文件夹按钮 */}
                    {processingComplete && outputFolder && (
                        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                                        <span className="text-green-600 text-lg">✅</span>
                                    </div>
                                    <div>
                                        <h4 className="text-sm font-semibold text-green-800">处理完成！</h4>
                                        <p className="text-xs text-green-600">视频已保存到输出文件夹</p>
                                    </div>
                                </div>
                                <button
                                    onClick={openOutputFolder}
                                    className="btn-primary bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 flex items-center space-x-2 px-4 py-2 text-sm"
                                >
                                    <span className="text-lg">📁</span>
                                    <span>打开输出文件夹</span>
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default WorkflowPanel;

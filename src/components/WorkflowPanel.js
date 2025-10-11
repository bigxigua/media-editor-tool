import React, { useState, useEffect } from 'react';
import WorkflowStep from './WorkflowStep';

const WorkflowPanel = ({ onProcessingStart, onProcessingProgress, onProcessingComplete, logMethods }) => {
    const [workflowSteps, setWorkflowSteps] = useState([
        { type: '', settings: {} }
    ]);
    const [newStepIndex, setNewStepIndex] = useState(null);
    const [inputFolder, setInputFolder] = useState('');
    const [outputFolder, setOutputFolder] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [ffmpegAvailable, setFFmpegAvailable] = useState(null);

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
            let currentInputFile = `${inputFolder}/${fileName}`;
            let currentOutputFile = `${outputFolder}/${fileName}`;
            
            // 按工作流步骤处理视频
            for (let stepIndex = 0; stepIndex < workflowSteps.length; stepIndex++) {
                const step = workflowSteps[stepIndex];
                
                if (!step.type) {
                    continue; // 跳过未配置的步骤
                }
                
                // 如果不是第一步，使用上一步的输出作为当前输入
                if (stepIndex > 0) {
                    currentInputFile = currentOutputFile;
                }
                
                // 根据步骤类型处理视频
                const stepResult = await processVideoStep(currentInputFile, currentOutputFile, step, stepIndex);
                
                if (!stepResult.success) {
                    return {
                        success: false,
                        error: `步骤 ${stepIndex + 1} 处理失败: ${stepResult.error}`
                    };
                }
                
                // 更新输出文件路径（为下一步准备）
                currentOutputFile = stepResult.outputFile;
            }
            
            return {
                success: true,
                outputFile: currentOutputFile
            };
            
        } catch (error) {
            return {
                success: false,
                error: error.message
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

    // 检查FFmpeg可用性
    useEffect(() => {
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
        if (onProcessingStart) {
            onProcessingStart();
        }

        // 添加开始处理日志
        safeAddLog(`开始处理工作流，共 ${workflowSteps.length} 个步骤`, 'info');
        safeAddLog(`输入文件夹: ${inputFolder}`, 'info');
        safeAddLog(`输出文件夹: ${outputFolder}`, 'info');

        try {
            // 读取输入文件夹下的实际视频文件
            safeAddLog('正在扫描输入文件夹...', 'info');
            
            // 获取文件夹中的视频文件
            const videoFiles = await window.electronAPI.getVideoFiles(inputFolder);
            
            if (!videoFiles || videoFiles.length === 0) {
                const errorMsg = '输入文件夹中没有找到视频文件';
                safeAddLog(errorMsg, 'warning');
                alert(errorMsg);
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
                <h2 className="text-3xl font-bold text-white mb-3">视频处理工作流</h2>
                <p className="text-blue-100 text-lg">创建自定义的视频处理任务流程，每一步的输出将作为下一步的输入</p>
            </div>

            <div className="space-y-8">
                {/* 文件夹选择 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                        <label className="block text-sm font-semibold text-gray-700">
                            📁 输入文件夹
                        </label>
                        <div className="flex items-center space-x-3">
                            <input
                                type="text"
                                value={inputFolder}
                                readOnly
                                className="input-field flex-1 bg-gray-50"
                                placeholder="请选择包含视频文件的文件夹"
                            />
                            <button
                                onClick={selectInputFolder}
                                className="btn-primary px-6 py-3"
                            >
                                选择
                            </button>
                        </div>
                    </div>
                    <div className="space-y-3">
                        <label className="block text-sm font-semibold text-gray-700">
                            📤 输出文件夹
                        </label>
                        <div className="flex items-center space-x-3">
                            <input
                                type="text"
                                value={outputFolder}
                                readOnly
                                className="input-field flex-1 bg-gray-50"
                                placeholder="请选择处理后的视频保存位置"
                            />
                            <button
                                onClick={selectOutputFolder}
                                className="btn-primary px-6 py-3"
                            >
                                选择
                            </button>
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

                {/* 开始处理按钮 */}
                <div className="pt-6 border-t border-gray-200">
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
                </div>
            </div>
        </div>
    );
};

export default WorkflowPanel;

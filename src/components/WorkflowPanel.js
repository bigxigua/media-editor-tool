import React, { useState, useEffect } from 'react';
import WorkflowStep from './WorkflowStep';

const WorkflowPanel = ({ onProcessingStart, onProcessingProgress, onProcessingComplete }) => {
    const [workflowSteps, setWorkflowSteps] = useState([
        { type: '', settings: {} }
    ]);
    const [newStepIndex, setNewStepIndex] = useState(null);
    const [inputFolder, setInputFolder] = useState('');
    const [outputFolder, setOutputFolder] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [ffmpegAvailable, setFFmpegAvailable] = useState(null);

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
            alert('FFmpeg未安装或不可用，请先安装FFmpeg');
            return;
        }

        if (!validateWorkflow()) {
            return;
        }

        setIsProcessing(true);
        if (onProcessingStart) {
            onProcessingStart();
        }

        try {
            // 设置进度监听器
            window.electronAPI.onVideoProcessingProgress((progress) => {
                if (onProcessingProgress) {
                    onProcessingProgress(progress);
                }
            });

            window.electronAPI.onVideoFileComplete((data) => {
                console.log(`文件 ${data.file} 处理${data.success ? '成功' : '失败'}: ${data.error || ''}`);
            });

            // 这里需要根据工作流步骤来处理视频
            // 目前先使用第一个步骤的设置作为示例
            const firstStep = workflowSteps[0];
            let processSettings = {};

            if (firstStep.type === 'videoCropping') {
                processSettings = {
                    trimSeconds: parseInt(firstStep.settings.deleteBefore) || 0
                };
            }

            const results = await window.electronAPI.processVideos(
                inputFolder,
                outputFolder,
                processSettings
            );

            if (onProcessingComplete) {
                onProcessingComplete(results);
            }

            alert(`处理完成！成功处理 ${results.filter(r => r.success).length}/${results.length} 个文件`);

        } catch (error) {
            alert(`处理失败: ${error.message}`);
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

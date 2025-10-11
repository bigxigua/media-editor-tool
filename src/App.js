import React, { useState, useRef } from 'react';
import WorkflowPanel from './components/WorkflowPanel';
import FolderSettings from './components/FolderSettings';
import ProcessingProgress from './components/ProcessingProgress';
import ProcessingLog from './components/ProcessingLog';
import ActionButtons from './components/ActionButtons';

function App() {
    const [processingState, setProcessingState] = useState('idle'); // idle, processing, paused
    const [processingProgress, setProcessingProgress] = useState(0);
    const [currentFile, setCurrentFile] = useState('');
    const [processedCount, setProcessedCount] = useState(0);
    const [totalCount, setTotalCount] = useState(0);
    const logMethodsRef = useRef(null);

    // 安全的日志调用方法
    const safeAddLog = (message, type = 'info') => {
        if (logMethodsRef.current && logMethodsRef.current.addLog) {
            logMethodsRef.current.addLog(message, type);
        } else {
            console.log(`[日志] ${type.toUpperCase()}: ${message}`);
        }
    };

    // 处理回调函数
    const handleProcessingStart = () => {
        setProcessingState('processing');
        setProcessingProgress(0);
        setCurrentFile('');
        setProcessedCount(0);
        setTotalCount(0);
        
        // 添加开始处理日志
        safeAddLog('开始处理视频工作流', 'info');
    };

    const handleProcessingProgress = (progress) => {
        setProcessingProgress(progress.overallProgress);
        setCurrentFile(progress.currentFile);
        
        // 更新处理计数
        if (progress.processedCount !== undefined) {
            setProcessedCount(progress.processedCount);
        }
        if (progress.totalCount !== undefined) {
            setTotalCount(progress.totalCount);
        }
        
        // 添加进度日志
        if (progress.currentFile) {
            safeAddLog(`正在处理: ${progress.currentFile}`, 'info');
        }
    };

    const handleProcessingComplete = (results) => {
        setProcessingState('idle');
        setProcessingProgress(100);
        setCurrentFile('');
        
        // 添加完成日志
        const successCount = results.filter(r => r.success).length;
        const totalCount = results.length;
        safeAddLog(
            `处理完成！成功处理 ${successCount}/${totalCount} 个文件`, 
            successCount === totalCount ? 'success' : 'warning'
        );
        
        console.log('处理完成:', results);
    };

    // 日志方法回调
    const handleLogUpdate = (logMethods) => {
        logMethodsRef.current = logMethods;
        console.log('日志方法已设置:', logMethods);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
            {/* 标题 */}
            <div className="text-center py-8">
                <h1 className="text-4xl font-bold text-gray-900 mb-2">视频处理工作流</h1>
                <p className="text-lg text-gray-600">创建自定义的视频处理任务流程</p>
            </div>

            {/* 主内容区域 */}
            <div className="px-8 pb-8 max-w-6xl mx-auto">
                <div className="space-y-6">
                    {/* 视频处理工作流面板 */}
                    <WorkflowPanel 
                        onProcessingStart={handleProcessingStart}
                        onProcessingProgress={handleProcessingProgress}
                        onProcessingComplete={handleProcessingComplete}
                        logMethods={logMethodsRef.current}
                    />

                    {/* 处理进度 */}
                    <ProcessingProgress 
                        state={processingState} 
                        progress={processingProgress}
                        currentFile={currentFile}
                        processedCount={processedCount}
                        totalCount={totalCount}
                    />

                    {/* 处理日志 */}
                    <ProcessingLog onLogUpdate={handleLogUpdate} />

                    {/* 操作按钮 */}
                    <ActionButtons
                        state={processingState}
                        onStateChange={setProcessingState}
                    />
                </div>
            </div>
        </div>
    );
}

export default App;

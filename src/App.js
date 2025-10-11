import React, { useState } from 'react';
import WorkflowPanel from './components/WorkflowPanel';
import FolderSettings from './components/FolderSettings';
import ProcessingProgress from './components/ProcessingProgress';
import ProcessingLog from './components/ProcessingLog';
import ActionButtons from './components/ActionButtons';

function App() {
    const [processingState, setProcessingState] = useState('idle'); // idle, processing, paused
    const [processingProgress, setProcessingProgress] = useState(0);
    const [currentFile, setCurrentFile] = useState('');

    // 处理回调函数
    const handleProcessingStart = () => {
        setProcessingState('processing');
        setProcessingProgress(0);
        setCurrentFile('');
    };

    const handleProcessingProgress = (progress) => {
        setProcessingProgress(progress.overallProgress);
        setCurrentFile(progress.currentFile);
    };

    const handleProcessingComplete = (results) => {
        setProcessingState('idle');
        setProcessingProgress(100);
        setCurrentFile('');
        console.log('处理完成:', results);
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
                    />

                    {/* 处理进度 */}
                    <ProcessingProgress 
                        state={processingState} 
                        progress={processingProgress}
                        currentFile={currentFile}
                    />

                    {/* 处理日志 */}
                    <ProcessingLog />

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

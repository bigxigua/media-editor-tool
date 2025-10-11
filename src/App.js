import React, { useState } from 'react';
import VideoProcessingPanel from './components/VideoProcessingPanel';
import FolderSettings from './components/FolderSettings';
import ProcessingProgress from './components/ProcessingProgress';
import ProcessingLog from './components/ProcessingLog';
import ActionButtons from './components/ActionButtons';

function App() {
    const [activeTab, setActiveTab] = useState('video-processing');
    const [processingState, setProcessingState] = useState('idle'); // idle, processing, paused
    const [processingProgress, setProcessingProgress] = useState(0);
    const [currentFile, setCurrentFile] = useState('');

    const tabs = [
        { id: 'video-merge', label: '视频合并' },
        { id: 'video-splice', label: '视频拼接' },
        { id: 'image-to-video', label: '图片转视频' },
        { id: 'video-processing', label: '视频处理' }
    ];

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
        <div className="min-h-screen bg-white">
            {/* 标题 */}
            <div className="text-center py-6">
                <h1 className="text-3xl font-bold text-gray-900">媒体编辑工具</h1>
            </div>

            {/* 功能选项卡 */}
            <div className="px-8 mb-8">
                <div className="grid grid-cols-4 gap-4">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`p-4 text-center font-medium transition-all duration-200 ${activeTab === tab.id
                                    ? 'tab-active'
                                    : 'tab-inactive'
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* 主内容区域 */}
            <div className="px-8 pb-8">
                {activeTab === 'video-processing' && (
                    <div className="space-y-6">
                        {/* 视频处理面板 */}
                        <VideoProcessingPanel 
                            onProcessingStart={handleProcessingStart}
                            onProcessingProgress={handleProcessingProgress}
                            onProcessingComplete={handleProcessingComplete}
                        />

                        {/* 文件夹设置 */}
                        <FolderSettings />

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
                )}

                {activeTab === 'video-merge' && (
                    <div className="text-center py-20 text-gray-500">
                        <p>视频合并功能开发中...</p>
                    </div>
                )}

                {activeTab === 'video-splice' && (
                    <div className="text-center py-20 text-gray-500">
                        <p>视频拼接功能开发中...</p>
                    </div>
                )}

                {activeTab === 'image-to-video' && (
                    <div className="text-center py-20 text-gray-500">
                        <p>图片转视频功能开发中...</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default App;

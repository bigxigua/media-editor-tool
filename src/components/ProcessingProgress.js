import React from 'react';

const ProcessingProgress = ({ state }) => {
    // 模拟进度值，实际应用中应该从props或状态管理获取
    const progress = state === 'processing' ? 45 : 0;

    return (
        <div className="card">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">处理进度</h2>

            <div className="space-y-3">
                {/* 进度条 */}
                <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                        className="bg-blue-600 h-3 rounded-full transition-all duration-300 ease-in-out"
                        style={{ width: `${progress}%` }}
                    ></div>
                </div>

                {/* 进度百分比 */}
                <div className="flex justify-between items-center text-sm text-gray-600">
                    <span>处理进度: {progress}%</span>
                    <span className="text-gray-500">
                        {state === 'idle' && '等待开始'}
                        {state === 'processing' && '正在处理...'}
                        {state === 'paused' && '已暂停'}
                    </span>
                </div>
            </div>
        </div>
    );
};

export default ProcessingProgress;

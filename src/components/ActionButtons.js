import React from 'react';

const ActionButtons = ({ state, onStateChange }) => {
    const handleStart = () => {
        onStateChange('processing');
    };

    const handlePause = () => {
        onStateChange(state === 'processing' ? 'paused' : 'processing');
    };

    const handleExit = () => {
        // 在Electron应用中，这应该调用app.quit()
        if (window.electronAPI) {
            window.electronAPI.quit();
        } else {
            window.close();
        }
    };

    return (
        <div className="flex justify-between items-center pt-6">
            {/* 左侧按钮组 */}
            <div className="flex space-x-4">
                <button
                    onClick={handleStart}
                    disabled={state === 'processing'}
                    className={`px-6 py-3 rounded-md font-medium transition-all duration-200 ${state === 'processing'
                            ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                            : 'btn-primary hover:bg-gray-700'
                        }`}
                >
                    开始处理
                </button>

                <button
                    onClick={handlePause}
                    disabled={state === 'idle'}
                    className={`px-6 py-3 rounded-md font-medium transition-all duration-200 ${state === 'idle'
                            ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                            : state === 'processing'
                                ? 'bg-yellow-600 hover:bg-yellow-700 text-white'
                                : 'btn-primary'
                        }`}
                >
                    {state === 'processing' ? '暂停处理' : '继续处理'}
                </button>
            </div>

            {/* 右侧退出按钮 */}
            <button
                onClick={handleExit}
                className="btn-secondary px-6 py-3 hover:bg-gray-300"
            >
                退出
            </button>
        </div>
    );
};

export default ActionButtons;

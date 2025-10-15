import React, { useState, useEffect } from 'react';

const UpdateChecker = () => {
    const [updateStatus, setUpdateStatus] = useState('idle'); // idle, checking, available, downloading, downloaded, error
    const [updateInfo, setUpdateInfo] = useState(null);
    const [downloadProgress, setDownloadProgress] = useState(0);
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        if (!window.electronAPI) return;

        // 监听更新事件
        const handleUpdateChecking = () => {
            setUpdateStatus('checking');
            setErrorMessage('');
        };

        const handleUpdateAvailable = (info) => {
            setUpdateStatus('available');
            setUpdateInfo(info);
        };

        const handleUpdateNotAvailable = () => {
            setUpdateStatus('not-available');
        };

        const handleUpdateError = (error) => {
            setUpdateStatus('error');
            setErrorMessage(error);
        };

        const handleDownloadProgress = (progress) => {
            setUpdateStatus('downloading');
            setDownloadProgress(progress.percent);
        };

        const handleUpdateDownloaded = (info) => {
            setUpdateStatus('downloaded');
            setUpdateInfo(info);
        };

        // 注册事件监听器
        window.electronAPI.onUpdateChecking(handleUpdateChecking);
        window.electronAPI.onUpdateAvailable(handleUpdateAvailable);
        window.electronAPI.onUpdateNotAvailable(handleUpdateNotAvailable);
        window.electronAPI.onUpdateError(handleUpdateError);
        window.electronAPI.onUpdateDownloadProgress(handleDownloadProgress);
        window.electronAPI.onUpdateDownloaded(handleUpdateDownloaded);

        // 清理函数
        return () => {
            // 清理事件监听器
            if (window.electronAPI.removeAllListeners) {
                window.electronAPI.removeAllListeners('update-checking');
                window.electronAPI.removeAllListeners('update-available');
                window.electronAPI.removeAllListeners('update-not-available');
                window.electronAPI.removeAllListeners('update-error');
                window.electronAPI.removeAllListeners('update-download-progress');
                window.electronAPI.removeAllListeners('update-downloaded');
            }
        };
    }, []);

    const checkForUpdates = async () => {
        if (!window.electronAPI) return;
        
        try {
            const result = await window.electronAPI.checkForUpdates();
            if (!result.success) {
                setErrorMessage(result.error);
                setUpdateStatus('error');
            }
        } catch (error) {
            setErrorMessage(error.message);
            setUpdateStatus('error');
        }
    };

    const downloadUpdate = async () => {
        if (!window.electronAPI) return;
        
        try {
            const result = await window.electronAPI.downloadUpdate();
            if (!result.success) {
                setErrorMessage(result.error);
                setUpdateStatus('error');
            }
        } catch (error) {
            setErrorMessage(error.message);
            setUpdateStatus('error');
        }
    };

    const installUpdate = async () => {
        if (!window.electronAPI) return;
        
        try {
            await window.electronAPI.installUpdate();
        } catch (error) {
            setErrorMessage(error.message);
            setUpdateStatus('error');
        }
    };

    const dismissUpdate = () => {
        setUpdateStatus('idle');
        setUpdateInfo(null);
        setDownloadProgress(0);
        setErrorMessage('');
    };

    if (updateStatus === 'idle') {
        return (
            <div className="flex items-center gap-2">
                <button
                    onClick={checkForUpdates}
                    className="px-3 py-1 text-sm bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
                >
                    🔄 检查更新
                </button>
            </div>
        );
    }

    if (updateStatus === 'checking') {
        return (
            <div className="flex items-center gap-2 text-blue-600">
                <div className="animate-spin w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>
                <span className="text-sm">正在检查更新...</span>
            </div>
        );
    }

    if (updateStatus === 'not-available') {
        return (
            <div className="flex items-center gap-2 text-green-600">
                <span className="text-sm">✅ 已是最新版本</span>
                <button
                    onClick={dismissUpdate}
                    className="text-xs text-gray-500 hover:text-gray-700"
                >
                    ✕
                </button>
            </div>
        );
    }

    if (updateStatus === 'available') {
        return (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <div className="flex items-center justify-between">
                    <div>
                        <h4 className="font-medium text-blue-800">发现新版本</h4>
                        <p className="text-sm text-blue-600">
                            版本 {updateInfo?.version} 可用
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={downloadUpdate}
                            className="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                        >
                            下载更新
                        </button>
                        <button
                            onClick={dismissUpdate}
                            className="px-3 py-1 text-sm bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
                        >
                            稍后
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (updateStatus === 'downloading') {
        return (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-yellow-800">正在下载更新</h4>
                    <span className="text-sm text-yellow-600">{downloadProgress.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-yellow-200 rounded-full h-2">
                    <div 
                        className="bg-yellow-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${downloadProgress}%` }}
                    ></div>
                </div>
            </div>
        );
    }

    if (updateStatus === 'downloaded') {
        return (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <div className="flex items-center justify-between">
                    <div>
                        <h4 className="font-medium text-green-800">更新下载完成</h4>
                        <p className="text-sm text-green-600">
                            重启应用以安装更新
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={installUpdate}
                            className="px-3 py-1 text-sm bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
                        >
                            立即重启
                        </button>
                        <button
                            onClick={dismissUpdate}
                            className="px-3 py-1 text-sm bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
                        >
                            稍后重启
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (updateStatus === 'error') {
        return (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <div className="flex items-center justify-between">
                    <div>
                        <h4 className="font-medium text-red-800">更新失败</h4>
                        <p className="text-sm text-red-600">{errorMessage}</p>
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={checkForUpdates}
                            className="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                        >
                            重试
                        </button>
                        <button
                            onClick={dismissUpdate}
                            className="px-3 py-1 text-sm bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
                        >
                            关闭
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return null;
};

export default UpdateChecker;

import React, { useState } from 'react';

const FolderSettings = () => {
    const [folders, setFolders] = useState({
        imageFolder: '',
        resultFolder: ''
    });

    const handleBrowse = (folderType) => {
        // 这里应该调用Electron的对话框API来选择文件夹
        // 暂时使用模拟的文件夹选择
        const folderPath = window.prompt(`请选择${folderType === 'image' ? '图片' : '结果'}文件夹路径:`);
        if (folderPath) {
            setFolders(prev => ({
                ...prev,
                [folderType === 'image' ? 'imageFolder' : 'resultFolder']: folderPath
            }));
        }
    };

    return (
        <div className="card">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">文件夹设置</h2>

            <div className="space-y-4">
                {/* 图片文件夹 */}
                <div className="flex items-center space-x-4">
                    <label className="text-sm font-medium text-gray-700 w-24">
                        图片文件夹:
                    </label>
                    <input
                        type="text"
                        value={folders.imageFolder}
                        onChange={(e) => setFolders(prev => ({ ...prev, imageFolder: e.target.value }))}
                        className="input-field flex-1"
                        placeholder="请选择图片文件夹"
                    />
                    <button
                        onClick={() => handleBrowse('image')}
                        className="btn-secondary px-4 py-2"
                    >
                        浏览
                    </button>
                </div>

                {/* 结果文件夹 */}
                <div className="flex items-center space-x-4">
                    <label className="text-sm font-medium text-gray-700 w-24">
                        结果文件夹:
                    </label>
                    <input
                        type="text"
                        value={folders.resultFolder}
                        onChange={(e) => setFolders(prev => ({ ...prev, resultFolder: e.target.value }))}
                        className="input-field flex-1"
                        placeholder="请选择结果文件夹"
                    />
                    <button
                        onClick={() => handleBrowse('result')}
                        className="btn-secondary px-4 py-2"
                    >
                        浏览
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FolderSettings;

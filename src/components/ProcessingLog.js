import React, { useState, useEffect, useRef } from 'react';

const ProcessingLog = ({ onLogUpdate }) => {
    const [logs, setLogs] = useState([
        { id: 1, timestamp: new Date(), message: '系统初始化完成', type: 'info' },
        { id: 2, timestamp: new Date(), message: '等待用户操作...', type: 'info' }
    ]);
    const [nextId, setNextId] = useState(3);
    const logContainerRef = useRef(null);

    // 自动滚动到底部
    const scrollToBottom = () => {
        if (logContainerRef.current) {
            logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
        }
    };

    // 添加日志的通用方法
    const addLog = (message, type = 'info') => {
        const newLog = {
            id: nextId,
            timestamp: new Date(),
            message,
            type
        };
        setLogs(prev => [...prev, newLog]);
        setNextId(prev => prev + 1);
        
        // 通知父组件日志更新
        if (onLogUpdate) {
            onLogUpdate(newLog);
        }
        
        // 自动滚动到底部
        setTimeout(scrollToBottom, 100);
    };

    // 删除所有日志
    const clearLogs = () => {
        setLogs([
            { id: 1, timestamp: new Date(), message: '日志已清空', type: 'info' }
        ]);
        setNextId(2);
    };

    // 删除单条日志
    const deleteLog = (logId) => {
        setLogs(prev => prev.filter(log => log.id !== logId));
    };

    // 暴露方法给父组件
    useEffect(() => {
        if (onLogUpdate) {
            onLogUpdate({ addLog, clearLogs, deleteLog });
        }
    }, [onLogUpdate]);

    // 格式化时间戳
    const formatTimestamp = (timestamp) => {
        return timestamp.toLocaleTimeString('zh-CN', { 
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    };

    // 获取日志类型样式
    const getLogTypeStyle = (type) => {
        switch (type) {
            case 'success':
                return 'text-green-600 bg-green-50 border-l-4 border-green-400';
            case 'error':
                return 'text-red-600 bg-red-50 border-l-4 border-red-400';
            case 'warning':
                return 'text-yellow-600 bg-yellow-50 border-l-4 border-yellow-400';
            case 'info':
            default:
                return 'text-blue-600 bg-blue-50 border-l-4 border-blue-400';
        }
    };

    // 获取日志类型图标
    const getLogTypeIcon = (type) => {
        switch (type) {
            case 'success':
                return '✅';
            case 'error':
                return '❌';
            case 'warning':
                return '⚠️';
            case 'info':
            default:
                return 'ℹ️';
        }
    };

    return (
        <div className="card">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-800">📝 处理日志</h2>
                <div className="flex space-x-2">
                    <button
                        onClick={clearLogs}
                        className="px-3 py-1 text-sm bg-red-100 text-red-600 rounded-md hover:bg-red-200 transition-colors"
                    >
                        🗑️ 清空日志
                    </button>
                </div>
            </div>

            <div 
                ref={logContainerRef}
                className="bg-gray-50 border border-gray-200 rounded-lg p-4 h-64 overflow-y-auto"
            >
                <div className="space-y-2">
                    {logs.map((log) => (
                        <div 
                            key={log.id} 
                            className={`p-3 rounded-md ${getLogTypeStyle(log.type)} transition-all duration-200 hover:shadow-sm`}
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex items-start space-x-2 flex-1">
                                    <span className="text-sm mt-0.5">{getLogTypeIcon(log.type)}</span>
                                    <div className="flex-1">
                                        <div className="text-sm font-medium">{log.message}</div>
                                        <div className="text-xs text-gray-500 mt-1">
                                            {formatTimestamp(log.timestamp)}
                                        </div>
                                    </div>
                                </div>
                                <button
                                    onClick={() => deleteLog(log.id)}
                                    className="text-gray-400 hover:text-red-500 transition-colors ml-2"
                                    title="删除此日志"
                                >
                                    ×
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
                
                {logs.length === 0 && (
                    <div className="text-center text-gray-500 py-8">
                        <div className="text-4xl mb-2">📝</div>
                        <div>暂无日志</div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ProcessingLog;

import React, { useState, useEffect } from 'react';

const ProcessingLog = () => {
    const [logs, setLogs] = useState([
        '系统初始化完成',
        '等待用户操作...'
    ]);

    // 模拟日志更新
    useEffect(() => {
        const interval = setInterval(() => {
            const now = new Date().toLocaleTimeString();
            setLogs(prev => [...prev, `[${now}] 系统运行正常`]);
        }, 10000); // 每10秒添加一条日志

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="card">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">处理日志</h2>

            <div className="bg-gray-50 border border-gray-200 rounded-md p-4 h-48 overflow-y-auto">
                <div className="space-y-1 text-sm font-mono text-gray-700">
                    {logs.map((log, index) => (
                        <div key={index} className="py-1">
                            {log}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default ProcessingLog;

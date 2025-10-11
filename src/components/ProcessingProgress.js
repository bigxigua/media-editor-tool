import React from 'react';

const ProcessingProgress = ({ 
    state, 
    progress = 0, 
    currentFile = '', 
    processedCount = 0, 
    totalCount = 0 
}) => {

	return (
		<div className="card">
			<h2 className="text-xl font-semibold mb-4 text-gray-800">📊 处理进度</h2>

			<div className="space-y-4">
				{/* 进度条 */}
				<div className="w-full bg-gray-200 rounded-full h-4">
					<div
						className="bg-gradient-to-r from-blue-500 to-indigo-500 h-4 rounded-full transition-all duration-500 ease-in-out shadow-sm"
						style={{ width: `${progress}%` }}
					></div>
				</div>

				{/* 进度信息 */}
				<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
					{/* 进度百分比 */}
					<div className="text-center p-3 bg-blue-50 rounded-lg">
						<div className="text-2xl font-bold text-blue-600">{Math.round(progress)}%</div>
						<div className="text-sm text-gray-600">完成进度</div>
					</div>

					{/* 文件计数 */}
					<div className="text-center p-3 bg-green-50 rounded-lg">
						<div className="text-2xl font-bold text-green-600">
							{processedCount}/{totalCount}
						</div>
						<div className="text-sm text-gray-600">文件处理</div>
					</div>

					{/* 状态 */}
					<div className="text-center p-3 bg-gray-50 rounded-lg">
						<div className="text-lg font-semibold text-gray-700">
							{state === 'idle' && '⏸️ 等待开始'}
							{state === 'processing' && '🔄 正在处理'}
							{state === 'paused' && '⏸️ 已暂停'}
						</div>
						<div className="text-sm text-gray-600">当前状态</div>
					</div>
				</div>

				{/* 当前处理文件 */}
				{currentFile && (
					<div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
						<div className="flex items-center space-x-2">
							<span className="text-yellow-600">🎬</span>
							<span className="text-sm font-medium text-gray-700">当前处理:</span>
							<span className="text-sm text-gray-600 font-mono">{currentFile}</span>
						</div>
					</div>
				)}

				{/* 处理统计 */}
				{totalCount > 0 && (
					<div className="grid grid-cols-2 gap-4 text-sm">
						<div className="text-center p-2 bg-gray-50 rounded">
							<div className="font-semibold text-gray-700">剩余文件</div>
							<div className="text-lg text-orange-600">{totalCount - processedCount}</div>
						</div>
						<div className="text-center p-2 bg-gray-50 rounded">
							<div className="font-semibold text-gray-700">成功处理</div>
							<div className="text-lg text-green-600">{processedCount}</div>
						</div>
					</div>
				)}
			</div>
		</div>
	);
};

export default ProcessingProgress;

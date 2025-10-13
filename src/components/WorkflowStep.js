import React, { useState } from 'react';

const WorkflowStep = ({
    stepNumber,
    step,
    onUpdateStep,
    onDeleteStep,
    isLastStep,
    canDelete,
    isNewStep = false
}) => {
    const [isExpanded, setIsExpanded] = useState(isNewStep || stepNumber === 1);

    const processTypes = [
        { id: 'videoCropping', label: '视频裁剪', icon: '✂️' },
        { id: 'videoSizeBitrate', label: '视频尺寸/码率调整', icon: '📐' },
        { id: 'videoSpeed', label: '视频变速', icon: '⚡' },
        { id: 'videoLoop', label: '视频循环', icon: '🔄' },
        { id: 'videoSplit', label: '视频分割', icon: '✂️' }
    ];

    const updateStepType = (typeId) => {
        let defaultSettings = {};
        
        // 为特定类型设置默认值
        if (typeId === 'videoSplit') {
            defaultSettings = {
                splitType: 'quantity',  // 默认按数量分割
                segmentValue: '3'       // 默认分成3段
            };
        } else if (typeId === 'videoSizeBitrate') {
            defaultSettings = {
                customWidth: '1080',     // 默认宽度
                customHeight: '1920',    // 默认高度
                videoBitrate: '1500'     // 默认视频码率
            };
        } else if (typeId === 'videoCropping') {
            defaultSettings = {
                deleteBefore: '1'        // 默认删除前1秒
            };
        }
        
        const newStep = { ...step, type: typeId, settings: defaultSettings };
        onUpdateStep(stepNumber, newStep);
    };

    const updateSetting = (field, value) => {
        const newStep = {
            ...step,
            settings: {
                ...step.settings,
                [field]: value
            }
        };
        onUpdateStep(stepNumber, newStep);
    };

    const renderSettings = () => {
        if (!step.type) return null;

        switch (step.type) {
            case 'videoCropping':
                return (
                    <div className="form-group">
                        <div className="input-group">
                            <label className="input-group-label">删除每个视频前</label>
                            <input
                                type="number"
                                value={step.settings.deleteBefore || ''}
                                onChange={(e) => updateSetting('deleteBefore', e.target.value)}
                                className="form-input-small"
                                placeholder="0"
                                min="0"
                            />
                            <span className="input-group-unit">秒</span>
                        </div>
                        <div className="input-group">
                            <label className="input-group-label">删除每个视频后</label>
                            <input
                                type="number"
                                value={step.settings.deleteAfter || ''}
                                onChange={(e) => updateSetting('deleteAfter', e.target.value)}
                                className="form-input-small"
                                placeholder="0"
                                min="0"
                            />
                            <span className="input-group-unit">秒</span>
                        </div>
                    </div>
                );

            case 'videoSizeBitrate':
                // 预设尺寸选项
                const presetSizes = [
                    { width: 720, height: 1280, label: '720×1280 (竖屏)', orientation: 'portrait' },
                    { width: 1280, height: 720, label: '1280×720 (横屏)', orientation: 'landscape' },
                    { width: 1080, height: 1920, label: '1080×1920 (竖屏)', orientation: 'portrait' },
                    { width: 1920, height: 1080, label: '1920×1080 (横屏)', orientation: 'landscape' },
                    { width: 1440, height: 2560, label: '1440×2560 (竖屏)', orientation: 'portrait' },
                    { width: 2560, height: 1440, label: '2560×1440 (横屏)', orientation: 'landscape' }
                ];

                const selectPresetSize = (width, height) => {
                    // 同时更新宽度和高度
                    const newStep = {
                        ...step,
                        settings: {
                            ...step.settings,
                            customWidth: width.toString(),
                            customHeight: height.toString()
                        }
                    };
                    onUpdateStep(stepNumber, newStep);
                };

                return (
                    <div className="form-group">
                        <div className="space-y-4">
                            <div>
                                <label className="form-label">📐 输出尺寸</label>
                                
                                {/* 预设尺寸选择 */}
                                <div className="mb-4">
                                    <div className="text-sm text-gray-600 mb-2">常用尺寸：</div>
                                    <div className="grid grid-cols-2 gap-2">
                                        {presetSizes.map((preset, index) => (
                                            <button
                                                key={index}
                                                onClick={() => selectPresetSize(preset.width, preset.height)}
                                                className={`p-2 text-xs rounded-lg border transition-all ${
                                                    step.settings.customWidth === preset.width.toString() && 
                                                    step.settings.customHeight === preset.height.toString()
                                                        ? 'bg-blue-100 border-blue-300 text-blue-700'
                                                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                                                }`}
                                            >
                                                <div className="font-medium">{preset.width}×{preset.height}</div>
                                                <div className="text-xs opacity-75">
                                                    {preset.orientation === 'portrait' ? '📱' : '🖥️'} {preset.orientation === 'portrait' ? '竖屏' : '横屏'}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* 自定义尺寸输入 */}
                                <div className="text-sm text-gray-600 mb-2">自定义尺寸：</div>
                                <div className="input-group">
                                    <input
                                        type="number"
                                        value={step.settings.customWidth ?? ''}
                                        onChange={(e) => updateSetting('customWidth', e.target.value)}
                                        className="form-input-small"
                                        min="1"
                                        placeholder="1080"
                                    />
                                    <span className="input-group-unit">×</span>
                                    <input
                                        type="number"
                                        value={step.settings.customHeight ?? ''}
                                        onChange={(e) => updateSetting('customHeight', e.target.value)}
                                        className="form-input-small"
                                        min="1"
                                        placeholder="1920"
                                    />
                                </div>
                            </div>
                            <div className="input-group">
                                <label className="input-group-label">🎥 视频码率</label>
                                <input
                                    type="number"
                                    value={step.settings.videoBitrate ?? ''}
                                    onChange={(e) => updateSetting('videoBitrate', e.target.value)}
                                    className="form-input-small"
                                    min="100"
                                    placeholder="1500"
                                />
                                <span className="input-group-unit">Kbps</span>
                            </div>
                            <div className="checkbox-item">
                                <input
                                    type="checkbox"
                                    id={`audio-bitrate-${stepNumber}`}
                                    checked={step.settings.audioBitrateEnabled || false}
                                    onChange={(e) => updateSetting('audioBitrateEnabled', e.target.checked)}
                                    className="checkbox-input"
                                />
                                <label htmlFor={`audio-bitrate-${stepNumber}`} className="checkbox-label">
                                    🔊 启用音频码率调整
                                </label>
                            </div>
                            {step.settings.audioBitrateEnabled && (
                                <div className="input-group">
                                    <label className="input-group-label">🎵 音频码率</label>
                                    <input
                                        type="number"
                                        value={step.settings.audioBitrate ?? ''}
                                        onChange={(e) => updateSetting('audioBitrate', e.target.value)}
                                        className="form-input-small"
                                        min="64"
                                        placeholder="128"
                                    />
                                    <span className="input-group-unit">Kbps</span>
                                </div>
                            )}
                        </div>
                    </div>
                );

            case 'videoSpeed':
                return (
                    <div className="form-group">
                        <div className="input-group">
                            <label className="input-group-label">⚡ 播放倍数</label>
                            <input
                                type="number"
                                step="0.1"
                                min="0.1"
                                max="3"
                                value={step.settings.multiplier ?? ''}
                                onChange={(e) => updateSetting('multiplier', e.target.value)}
                                className="form-input-small"
                                placeholder="1.1"
                            />
                            <span className="input-group-unit">倍 (0.1~3)</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-2">
                            💡 提示：1.0为正常速度，大于1.0为加速，小于1.0为减速
                        </div>
                    </div>
                );

            case 'videoLoop':
                return (
                    <div className="form-group">
                        <div className="input-group">
                            <label className="input-group-label">🔄 循环至</label>
                            <input
                                type="number"
                                value={step.settings.loopToSeconds ?? ''}
                                onChange={(e) => updateSetting('loopToSeconds', e.target.value)}
                                className="form-input-small"
                                min="1"
                                placeholder="20"
                            />
                            <span className="input-group-unit">秒</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-2">
                            💡 提示：视频将循环播放直到达到指定时长
                        </div>
                    </div>
                );

            case 'videoSplit':
                return (
                    <div className="form-group">
                        <div className="space-y-4">
                            <div>
                                <label className="form-label">✂️ 分割方式</label>
                                <div className="radio-group">
                                    <div className="radio-item">
                                        <input
                                            type="radio"
                                            id={`split-quantity-${stepNumber}`}
                                            name={`split-type-${stepNumber}`}
                                            checked={step.settings.splitType === 'quantity' || step.settings.splitType === undefined}
                                            onChange={() => updateSetting('splitType', 'quantity')}
                                            className="radio-input"
                                        />
                                        <label htmlFor={`split-quantity-${stepNumber}`} className="radio-label">
                                            按数量分割
                                        </label>
                                    </div>
                                    <div className="radio-item">
                                        <input
                                            type="radio"
                                            id={`split-duration-${stepNumber}`}
                                            name={`split-type-${stepNumber}`}
                                            checked={step.settings.splitType === 'duration'}
                                            onChange={() => updateSetting('splitType', 'duration')}
                                            className="radio-input"
                                        />
                                        <label htmlFor={`split-duration-${stepNumber}`} className="radio-label">
                                            按时长分割
                                        </label>
                                    </div>
                                </div>
                            </div>
                            <div className="input-group">
                                <label className="input-group-label">
                                    {(step.settings.splitType === 'quantity' || step.settings.splitType === undefined) ? '📊 分段数量' : '⏱️ 每段时长'}
                                </label>
                                <input
                                    type="text"
                                    value={step.settings.segmentValue || ''}
                                    onChange={(e) => updateSetting('segmentValue', e.target.value)}
                                    className="form-input-medium"
                                    placeholder={(step.settings.splitType === 'quantity' || step.settings.splitType === undefined) ? '例如：3' : '例如：30'}
                                />
                                <span className="input-group-unit">
                                    {(step.settings.splitType === 'quantity' || step.settings.splitType === undefined) ? '段' : '秒'}
                                </span>
                            </div>
                            <div className="text-xs text-gray-500 mt-2">
                                💡 提示：{(step.settings.splitType === 'quantity' || step.settings.splitType === undefined)
                                    ? '视频将被平均分割成指定数量的片段'
                                    : '视频将按指定时长分割成多个片段'}
                            </div>
                        </div>
                    </div>
                );

            default:
                return null;
        }
    };

    const selectedProcessType = processTypes.find(type => type.id === step.type);

    return (
        <div className={`workflow-step fade-in ${isNewStep ? 'ring-2 ring-green-400 ring-opacity-50' : ''}`}>
            {/* 步骤头部 */}
            <div
                className={`workflow-step-header ${isNewStep ? 'bg-gradient-to-r from-green-50 to-emerald-50' : ''} cursor-pointer`}
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <div className={`flex items-center justify-center w-10 h-10 text-white rounded-full font-bold text-lg shadow-lg ${isNewStep
                                ? 'bg-gradient-to-r from-green-500 to-emerald-500 animate-pulse'
                                : 'bg-gradient-to-r from-blue-500 to-indigo-500'
                            }`}>
                            {stepNumber}
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-gray-900">
                                {selectedProcessType ? (
                                    <span className="flex items-center space-x-2">
                                        <span className="text-xl">{selectedProcessType.icon}</span>
                                        <span>{selectedProcessType.label}</span>
                                    </span>
                                ) : (
                                    '选择处理类型'
                                )}
                            </h3>
                            <p className="text-sm text-gray-600">
                                {isNewStep ? '🆕 新步骤 - 请选择处理类型' :
                                    selectedProcessType ? '已配置' : '请选择要执行的处理操作'}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center space-x-2">
                        <div className="p-2 text-gray-400 transition-colors rounded-lg">
                            <span className="text-lg">{isExpanded ? '▲' : '▼'}</span>
                        </div>
                        {canDelete && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation(); // 阻止事件冒泡
                                    onDeleteStep(stepNumber);
                                }}
                                className="p-2 text-red-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50"
                            >
                                <span className="text-lg">🗑️</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* 步骤内容 */}
            {isExpanded && (
                <div className="workflow-step-content">
                    {/* 处理类型选择 */}
                    <div className="mb-6">
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                            选择处理类型
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {processTypes.map((type) => (
                                <button
                                    key={type.id}
                                    onClick={() => updateStepType(type.id)}
                                    className={`process-type-btn ${step.type === type.id ? 'active' : 'inactive'
                                        }`}
                                >
                                    <div className="flex items-center space-x-3">
                                        <span className="text-2xl">{type.icon}</span>
                                        <span className="text-sm font-medium">{type.label}</span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* 设置选项 */}
                    {step.type && (
                        <div className="settings-panel">
                            {renderSettings()}
                        </div>
                    )}
                </div>
            )}

            {/* 连接线 */}
            {!isLastStep && (
                <div className="flex justify-center py-2">
                    <div className="w-px h-6 bg-gray-300"></div>
                </div>
            )}
        </div>
    );
};

export default WorkflowStep;

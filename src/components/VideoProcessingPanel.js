import React, { useState } from 'react';

const VideoProcessingPanel = () => {
    const [settings, setSettings] = useState({
        // 视频裁剪
        videoCropping: {
            enabled: false,
            deleteBefore: '',
            deleteAfter: ''
        },
        // 视频尺寸/码率调整
        videoSizeBitrate: {
            enabled: false,
            outputSize: 'custom',
            customWidth: '1080',
            customHeight: '1920',
            videoBitrate: '1500',
            audioBitrate: '128',
            audioBitrateEnabled: false
        },
        // 视频变速
        videoSpeed: {
            enabled: false,
            multiplier: '1.1'
        },
        // 视频循环
        videoLoop: {
            enabled: false,
            loopToSeconds: '20'
        },
        // 视频分割
        videoSplit: {
            enabled: false,
            splitType: 'quantity', // quantity or duration
            segmentValue: ''
        }
    });

    const updateSetting = (section, field, value) => {
        setSettings(prev => ({
            ...prev,
            [section]: {
                ...prev[section],
                [field]: value
            }
        }));
    };

    return (
        <div className="card">
            <h2 className="text-xl font-semibold mb-6 text-gray-800">视频处理</h2>

            <div className="space-y-6">
                {/* 视频裁剪 */}
                <div className="border-b border-gray-200 pb-6">
                    <div className="flex items-center mb-4">
                        <input
                            type="checkbox"
                            id="video-cropping"
                            checked={settings.videoCropping.enabled}
                            onChange={(e) => updateSetting('videoCropping', 'enabled', e.target.checked)}
                            className="mr-3 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <label htmlFor="video-cropping" className="text-lg font-medium text-gray-700">
                            视频裁剪
                        </label>
                    </div>

                    {settings.videoCropping.enabled && (
                        <div className="ml-7 space-y-3">
                            <div className="flex items-center space-x-2">
                                <label className="text-sm text-gray-600">删除每个视频前</label>
                                <input
                                    type="number"
                                    value={settings.videoCropping.deleteBefore}
                                    onChange={(e) => updateSetting('videoCropping', 'deleteBefore', e.target.value)}
                                    className="input-field w-20"
                                    placeholder="0"
                                />
                                <span className="text-sm text-gray-600">秒</span>
                            </div>

                            <div className="flex items-center space-x-2">
                                <label className="text-sm text-gray-600">删除每个视频后</label>
                                <input
                                    type="number"
                                    value={settings.videoCropping.deleteAfter}
                                    onChange={(e) => updateSetting('videoCropping', 'deleteAfter', e.target.value)}
                                    className="input-field w-20"
                                    placeholder="0"
                                />
                                <span className="text-sm text-gray-600">秒</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* 视频尺寸/码率调整 */}
                <div className="border-b border-gray-200 pb-6">
                    <div className="flex items-center mb-4">
                        <input
                            type="checkbox"
                            id="video-size-bitrate"
                            checked={settings.videoSizeBitrate.enabled}
                            onChange={(e) => updateSetting('videoSizeBitrate', 'enabled', e.target.checked)}
                            className="mr-3 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <label htmlFor="video-size-bitrate" className="text-lg font-medium text-gray-700">
                            视频尺寸/码率调整
                        </label>
                    </div>

                    {settings.videoSizeBitrate.enabled && (
                        <div className="ml-7 space-y-4">
                            {/* 输出尺寸 */}
                            <div>
                                <div className="flex items-center mb-2">
                                    <input
                                        type="radio"
                                        id="output-size-custom"
                                        name="output-size"
                                        checked={settings.videoSizeBitrate.outputSize === 'custom'}
                                        onChange={(e) => updateSetting('videoSizeBitrate', 'outputSize', 'custom')}
                                        className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                                    />
                                    <label htmlFor="output-size-custom" className="text-sm text-gray-700">
                                        输出尺寸:自定义
                                    </label>
                                </div>

                                <div className="ml-6 flex items-center space-x-2">
                                    <select className="input-field">
                                        <option>自定义</option>
                                    </select>
                                    <input
                                        type="number"
                                        value={settings.videoSizeBitrate.customWidth}
                                        onChange={(e) => updateSetting('videoSizeBitrate', 'customWidth', e.target.value)}
                                        className="input-field w-20"
                                    />
                                    <span className="text-gray-600">*</span>
                                    <input
                                        type="number"
                                        value={settings.videoSizeBitrate.customHeight}
                                        onChange={(e) => updateSetting('videoSizeBitrate', 'customHeight', e.target.value)}
                                        className="input-field w-20"
                                    />
                                </div>
                            </div>

                            {/* 视频码率 */}
                            <div className="flex items-center space-x-2">
                                <input
                                    type="radio"
                                    id="video-bitrate"
                                    name="bitrate"
                                    checked={true}
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                                />
                                <label htmlFor="video-bitrate" className="text-sm text-gray-700">
                                    视频码率:
                                </label>
                                <input
                                    type="number"
                                    value={settings.videoSizeBitrate.videoBitrate}
                                    onChange={(e) => updateSetting('videoSizeBitrate', 'videoBitrate', e.target.value)}
                                    className="input-field w-20"
                                />
                                <span className="text-sm text-gray-600">K</span>
                            </div>

                            {/* 音频码率 */}
                            <div className="flex items-center space-x-2">
                                <input
                                    type="radio"
                                    id="audio-bitrate"
                                    name="bitrate"
                                    checked={settings.videoSizeBitrate.audioBitrateEnabled}
                                    onChange={(e) => updateSetting('videoSizeBitrate', 'audioBitrateEnabled', e.target.checked)}
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                                />
                                <label htmlFor="audio-bitrate" className="text-sm text-gray-700">
                                    音频码率:
                                </label>
                                <input
                                    type="number"
                                    value={settings.videoSizeBitrate.audioBitrate}
                                    onChange={(e) => updateSetting('videoSizeBitrate', 'audioBitrate', e.target.value)}
                                    className="input-field w-20"
                                />
                                <span className="text-sm text-gray-600">K</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* 视频变速 */}
                <div className="border-b border-gray-200 pb-6">
                    <div className="flex items-center mb-4">
                        <input
                            type="checkbox"
                            id="video-speed"
                            checked={settings.videoSpeed.enabled}
                            onChange={(e) => updateSetting('videoSpeed', 'enabled', e.target.checked)}
                            className="mr-3 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <label htmlFor="video-speed" className="text-lg font-medium text-gray-700">
                            视频变速
                        </label>
                    </div>

                    {settings.videoSpeed.enabled && (
                        <div className="ml-7 flex items-center space-x-2">
                            <label className="text-sm text-gray-600">倍数</label>
                            <input
                                type="number"
                                step="0.1"
                                min="0.1"
                                max="3"
                                value={settings.videoSpeed.multiplier}
                                onChange={(e) => updateSetting('videoSpeed', 'multiplier', e.target.value)}
                                className="input-field w-20"
                            />
                            <span className="text-sm text-gray-500">(0.1~3)</span>
                        </div>
                    )}
                </div>

                {/* 视频循环 */}
                <div className="border-b border-gray-200 pb-6">
                    <div className="flex items-center mb-4">
                        <input
                            type="checkbox"
                            id="video-loop"
                            checked={settings.videoLoop.enabled}
                            onChange={(e) => updateSetting('videoLoop', 'enabled', e.target.checked)}
                            className="mr-3 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <label htmlFor="video-loop" className="text-lg font-medium text-gray-700">
                            视频循环
                        </label>
                    </div>

                    {settings.videoLoop.enabled && (
                        <div className="ml-7 flex items-center space-x-2">
                            <label className="text-sm text-gray-600">每个视频循环至</label>
                            <input
                                type="number"
                                value={settings.videoLoop.loopToSeconds}
                                onChange={(e) => updateSetting('videoLoop', 'loopToSeconds', e.target.value)}
                                className="input-field w-20"
                            />
                            <span className="text-sm text-gray-600">秒</span>
                        </div>
                    )}
                </div>

                {/* 视频分割 */}
                <div>
                    <div className="flex items-center mb-4">
                        <input
                            type="checkbox"
                            id="video-split"
                            checked={settings.videoSplit.enabled}
                            onChange={(e) => updateSetting('videoSplit', 'enabled', e.target.checked)}
                            className="mr-3 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <label htmlFor="video-split" className="text-lg font-medium text-gray-700">
                            视频分割
                        </label>
                    </div>

                    {settings.videoSplit.enabled && (
                        <div className="ml-7 space-y-3">
                            <div className="flex items-center space-x-4">
                                <div className="flex items-center">
                                    <input
                                        type="radio"
                                        id="split-quantity"
                                        name="split-type"
                                        checked={settings.videoSplit.splitType === 'quantity'}
                                        onChange={(e) => updateSetting('videoSplit', 'splitType', 'quantity')}
                                        className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                                    />
                                    <label htmlFor="split-quantity" className="text-sm text-gray-700">
                                        按数量分割
                                    </label>
                                </div>

                                <div className="flex items-center">
                                    <input
                                        type="radio"
                                        id="split-duration"
                                        name="split-type"
                                        checked={settings.videoSplit.splitType === 'duration'}
                                        onChange={(e) => updateSetting('videoSplit', 'splitType', 'duration')}
                                        className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                                    />
                                    <label htmlFor="split-duration" className="text-sm text-gray-700">
                                        按时长分割
                                    </label>
                                </div>
                            </div>

                            <div className="flex items-center space-x-2">
                                <label className="text-sm text-gray-600">分段数量/时长</label>
                                <input
                                    type="text"
                                    value={settings.videoSplit.segmentValue}
                                    onChange={(e) => updateSetting('videoSplit', 'segmentValue', e.target.value)}
                                    className="input-field w-32"
                                    placeholder="输入值"
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default VideoProcessingPanel;

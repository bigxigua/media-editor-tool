const { contextBridge, ipcRenderer } = require('electron');

// 暴露安全的API给渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
  // 检查FFmpeg是否可用
  checkFFmpeg: () => ipcRenderer.invoke('check-ffmpeg'),
  
  // 处理视频
  processVideos: (inputDir, outputDir, settings) => 
    ipcRenderer.invoke('process-videos', inputDir, outputDir, settings),
  
  // 选择文件夹
  selectDirectory: () => ipcRenderer.invoke('select-directory'),
  
  // 获取文件夹中的视频文件
  getVideoFiles: (folderPath) => ipcRenderer.invoke('get-video-files', folderPath),
  
  // 处理单个视频文件
  processVideoFile: (inputPath, outputPath, processType, settings) => 
    ipcRenderer.invoke('process-video-file', inputPath, outputPath, processType, settings),
  
  // 打开文件夹
  openFolder: (folderPath) => ipcRenderer.invoke('open-folder', folderPath),
  
  // 删除文件
  deleteFile: (filePath) => ipcRenderer.invoke('delete-file', filePath),
  
  // 删除文件夹
  deleteFolder: (folderPath) => ipcRenderer.invoke('delete-folder', folderPath),
  
  // 确保目录存在
  ensureDirectoryExists: (folderPath) => ipcRenderer.invoke('ensure-directory-exists', folderPath),
  
  // 监听视频处理进度
  onVideoProcessingProgress: (callback) => {
    ipcRenderer.on('video-processing-progress', (event, progress) => callback(progress));
  },
  
  // 监听文件处理完成
  onVideoFileComplete: (callback) => {
    ipcRenderer.on('video-file-complete', (event, data) => callback(data));
  },
  
  // 监听 FFmpeg 状态更新
  onFFmpegStatusUpdate: (callback) => {
    ipcRenderer.on('ffmpeg-status-update', (event, data) => callback(event, data));
  },
  
  // 移除 FFmpeg 状态监听器
  removeFFmpegStatusListener: (callback) => {
    ipcRenderer.removeListener('ffmpeg-status-update', callback);
  },
  
  // 移除监听器
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  },
  
  // 退出应用
  quit: () => ipcRenderer.invoke('quit-app'),
  
  // 开发者工具控制
  openDevTools: () => ipcRenderer.invoke('open-dev-tools'),
  closeDevTools: () => ipcRenderer.invoke('close-dev-tools'),
  toggleDevTools: () => ipcRenderer.invoke('toggle-dev-tools'),
  
  // 自动更新控制
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),
  downloadUpdate: () => ipcRenderer.invoke('download-update'),
  installUpdate: () => ipcRenderer.invoke('install-update'),
  
  // 监听更新事件
  onUpdateChecking: (callback) => {
    ipcRenderer.on('update-checking', callback);
  },
  onUpdateAvailable: (callback) => {
    ipcRenderer.on('update-available', (event, info) => callback(info));
  },
  onUpdateNotAvailable: (callback) => {
    ipcRenderer.on('update-not-available', (event, info) => callback(info));
  },
  onUpdateError: (callback) => {
    ipcRenderer.on('update-error', (event, error) => callback(error));
  },
  onUpdateDownloadProgress: (callback) => {
    ipcRenderer.on('update-download-progress', (event, progress) => callback(progress));
  },
  onUpdateDownloaded: (callback) => {
    ipcRenderer.on('update-downloaded', (event, info) => callback(info));
  }
});

// 测试IPC处理程序是否正确注册
const { ipcMain } = require('electron');

console.log('检查IPC处理程序注册状态:');

// 检查已注册的IPC处理程序
const handlers = [
    'check-ffmpeg',
    'process-videos', 
    'select-directory',
    'get-video-files',
    'process-video-file'
];

handlers.forEach(handler => {
    const isRegistered = ipcMain.listenerCount(handler) > 0;
    console.log(`${handler}: ${isRegistered ? '✅ 已注册' : '❌ 未注册'}`);
});

// 列出所有已注册的IPC处理程序
console.log('\n所有已注册的IPC处理程序:');
const allHandlers = ipcMain.eventNames();
allHandlers.forEach(handler => {
    console.log(`- ${handler}`);
});

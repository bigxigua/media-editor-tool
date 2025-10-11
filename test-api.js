// 测试API是否可用
console.log('测试Electron API可用性:');

if (window.electronAPI) {
    console.log('✅ electronAPI 已加载');
    
    // 测试各个API方法
    const apis = [
        'checkFFmpeg',
        'processVideos',
        'selectDirectory',
        'getVideoFiles',
        'processVideoFile',
        'onVideoProcessingProgress',
        'onVideoFileComplete',
        'removeAllListeners'
    ];
    
    apis.forEach(api => {
        if (typeof window.electronAPI[api] === 'function') {
            console.log(`✅ ${api} 方法可用`);
        } else {
            console.log(`❌ ${api} 方法不可用`);
        }
    });
} else {
    console.log('❌ electronAPI 未加载');
}

#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// 颜色输出
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

function checkPrerequisites() {
    log('🔍 检查发布前置条件...', 'cyan');
    
    // 检查是否在 git 仓库中
    try {
        execSync('git status', { stdio: 'pipe' });
    } catch (error) {
        log('❌ 错误: 当前目录不是 git 仓库', 'red');
        process.exit(1);
    }
    
    // 检查是否有未提交的更改
    try {
        const status = execSync('git status --porcelain', { encoding: 'utf8' });
        if (status.trim()) {
            log('⚠️  警告: 有未提交的更改', 'yellow');
            log('建议先提交所有更改再发布', 'yellow');
        }
    } catch (error) {
        log('❌ 错误: 无法检查 git 状态', 'red');
        process.exit(1);
    }
    
    // 检查 GitHub Token
    if (!process.env.GH_TOKEN) {
        log('⚠️  警告: 未设置 GH_TOKEN 环境变量', 'yellow');
        log('请设置 GitHub Personal Access Token:', 'yellow');
        log('export GH_TOKEN=your_github_token', 'yellow');
    }
    
    log('✅ 前置条件检查完成', 'green');
}

function updateVersion(type = 'patch') {
    log(`📝 更新版本号 (${type})...`, 'cyan');
    
    try {
        const output = execSync(`npm version ${type}`, { encoding: 'utf8' });
        const newVersion = output.trim();
        log(`✅ 版本已更新为: ${newVersion}`, 'green');
        return newVersion;
    } catch (error) {
        log('❌ 错误: 版本更新失败', 'red');
        log(error.message, 'red');
        process.exit(1);
    }
}

function buildAndPublish() {
    log('🏗️  构建并发布应用...', 'cyan');
    
    try {
        // 构建应用
        log('📦 构建 React 应用...', 'blue');
        execSync('npm run build', { stdio: 'inherit' });
        
        // 发布到 GitHub
        log('🚀 发布到 GitHub Releases...', 'blue');
        execSync('npx electron-builder --publish=always', { stdio: 'inherit' });
        
        log('✅ 发布成功!', 'green');
    } catch (error) {
        log('❌ 错误: 发布失败', 'red');
        log(error.message, 'red');
        process.exit(1);
    }
}

function createReleaseNotes(version) {
    log('📝 创建发布说明...', 'cyan');
    
    const changelogPath = path.join(__dirname, '..', 'CHANGELOG.md');
    let changelog = '';
    
    if (fs.existsSync(changelogPath)) {
        changelog = fs.readFileSync(changelogPath, 'utf8');
    }
    
    const releaseNotes = `
## 🎉 版本 ${version} 发布

### ✨ 新功能
- 支持热更新功能
- 预设视频尺寸选择
- 调试控制台支持

### 🐛 修复
- 修复视频变速滤镜参数错误
- 修复预设尺寸选择状态更新问题
- 修复打包后快捷键无法打开调试控制台

### 🔧 改进
- 优化 FFmpeg 检测机制
- 添加详细的处理参数日志
- 改进错误处理和用户反馈

### 📦 下载
- Windows: 媒体编辑工具 Setup ${version}.exe
- macOS: 媒体编辑工具-${version}.dmg

### 🔄 自动更新
应用支持自动更新，用户可以通过以下方式获取更新：
1. 应用内点击"检查更新"按钮
2. 应用启动时自动检查
3. 手动下载最新版本

---
${changelog}
`;
    
    const releaseNotesPath = path.join(__dirname, '..', 'RELEASE_NOTES.md');
    fs.writeFileSync(releaseNotesPath, releaseNotes);
    
    log('✅ 发布说明已创建: RELEASE_NOTES.md', 'green');
}

function main() {
    log('🚀 开始发布流程...', 'bright');
    
    const args = process.argv.slice(2);
    const versionType = args[0] || 'patch';
    
    if (!['patch', 'minor', 'major'].includes(versionType)) {
        log('❌ 错误: 版本类型必须是 patch, minor 或 major', 'red');
        process.exit(1);
    }
    
    try {
        // 1. 检查前置条件
        checkPrerequisites();
        
        // 2. 更新版本号
        const newVersion = updateVersion(versionType);
        
        // 3. 创建发布说明
        createReleaseNotes(newVersion);
        
        // 4. 构建并发布
        buildAndPublish();
        
        // 5. 完成
        log('🎉 发布流程完成!', 'green');
        log(`📱 新版本 ${newVersion} 已发布到 GitHub Releases`, 'green');
        log('🔗 请访问 GitHub Releases 页面查看发布结果', 'blue');
        
    } catch (error) {
        log('❌ 发布流程失败', 'red');
        log(error.message, 'red');
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = { main };

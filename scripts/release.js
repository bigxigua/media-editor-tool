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
            log('建议先提交所有更改到 GitLab', 'yellow');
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

function commitAndPushToGitLab() {
    log('📝 提交更改到 GitLab...', 'cyan');

    try {
        // 添加所有更改
        execSync('git add .', { stdio: 'inherit' });

        // 提交更改
        const commitMessage = `feat: 添加热更新功能和发布配置

- 集成 electron-updater 自动更新功能
- 添加 UpdateChecker 组件
- 配置 GitHub Releases 发布
- 添加发布脚本和文档
- 优化调试控制台支持`;

        execSync(`git commit -m "${commitMessage}"`, { stdio: 'inherit' });

        // 推送到 GitLab
        execSync('git push origin main', { stdio: 'inherit' });

        log('✅ 代码已推送到 GitLab', 'green');
    } catch (error) {
        log('❌ 错误: 推送到 GitLab 失败', 'red');
        log(error.message, 'red');
        process.exit(1);
    }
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

function pushToGitHub(version) {
    log('🚀 推送代码到 GitHub...', 'cyan');

    try {
        // 推送代码到 GitHub
        execSync('git push github main', { stdio: 'inherit' });

        // 推送标签到 GitHub
        execSync(`git push github v${version}`, { stdio: 'inherit' });

        log('✅ 代码已推送到 GitHub', 'green');
    } catch (error) {
        log('❌ 错误: 推送到 GitHub 失败', 'red');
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
        execSync('npx electron-builder --config electron-builder-update.json --publish=always', { stdio: 'inherit' });

        log('✅ 发布成功!', 'green');
    } catch (error) {
        log('❌ 错误: 发布失败', 'red');
        log(error.message, 'red');
        process.exit(1);
    }
}

function createReleaseNotes(version) {
    log('📝 创建发布说明...', 'cyan');

    const releaseNotes = `
## 🎉 版本 ${version} 发布

### ✨ 新功能
- 🔄 **热更新功能**: 支持自动检查和安装更新
- 📐 **预设尺寸选择**: 6个常用视频尺寸一键选择
- 🐛 **调试控制台**: 支持F12快捷键和多种调试方式
- 📊 **详细日志**: 视频处理参数和进度实时显示

### 🐛 修复
- 修复视频变速滤镜参数错误
- 修复预设尺寸选择状态更新问题
- 修复打包后快捷键无法打开调试控制台

### 🔧 改进
- 优化 FFmpeg 检测机制（启动时一次性检测）
- 添加智能音频流检测
- 改进错误处理和用户反馈
- 优化打包体积（减少48%）

### 📦 下载
- **Windows**: 媒体编辑工具 Setup ${version}.exe (90M)
- **macOS**: 媒体编辑工具-${version}.dmg (102-106M)

### 🔄 自动更新
应用支持自动更新，用户可以通过以下方式获取更新：
1. 应用内点击"🔄 检查更新"按钮
2. 应用启动时自动检查
3. 手动下载最新版本

### 🛠️ 技术特性
- Electron + React 架构
- FFmpeg 视频处理引擎
- 跨平台支持 (Windows, macOS, Linux)
- 现代化 UI 设计
- 实时处理进度显示

---
**开发仓库**: GitLab (内部开发)  
**发布仓库**: GitHub (公开发布)  
**自动更新**: GitHub Releases
`;

    const releaseNotesPath = path.join(__dirname, '..', 'RELEASE_NOTES.md');
    fs.writeFileSync(releaseNotesPath, releaseNotes);

    log('✅ 发布说明已创建: RELEASE_NOTES.md', 'green');
}

function main() {
    log('🚀 开始发布流程 (GitLab → GitHub)...', 'bright');

    const args = process.argv.slice(2);
    const versionType = args[0] || 'patch';

    if (!['patch', 'minor', 'major'].includes(versionType)) {
        log('❌ 错误: 版本类型必须是 patch, minor 或 major', 'red');
        process.exit(1);
    }

    try {
        // 1. 检查前置条件
        checkPrerequisites();

        // 2. 提交并推送到 GitLab
        commitAndPushToGitLab();

        // 3. 更新版本号
        const newVersion = updateVersion(versionType);

        // 4. 创建发布说明
        createReleaseNotes(newVersion);

        // 5. 推送到 GitHub
        pushToGitHub(newVersion);

        // 6. 构建并发布
        buildAndPublish();

        // 7. 完成
        log('🎉 发布流程完成!', 'green');
        log(`📱 新版本 ${newVersion} 已发布到 GitHub Releases`, 'green');
        log('🔗 请访问 GitHub Releases 页面查看发布结果', 'blue');
        log('📋 开发代码已同步到 GitLab', 'blue');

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

#!/usr/bin/env node

// 简单的FFmpeg测试脚本
const { spawn } = require('child_process');

console.log('🎬 测试FFmpeg功能...\n');

// 测试1：检查FFmpeg是否安装
console.log('1. 检查FFmpeg安装状态...');
const ffmpeg = spawn('ffmpeg', ['-version']);

ffmpeg.on('error', (error) => {
  console.log('❌ FFmpeg未安装或不在PATH中');
  console.log('   错误:', error.message);
  console.log('\n💡 请安装FFmpeg:');
  console.log('   - Windows: choco install ffmpeg');
  console.log('   - macOS: brew install ffmpeg');
  console.log('   - Linux: sudo apt install ffmpeg');
});

ffmpeg.on('close', (code) => {
  if (code === 0) {
    console.log('✅ FFmpeg已安装');
    
    // 测试2：检查支持的格式
    console.log('\n2. 检查支持的视频格式...');
    const ffprobe = spawn('ffprobe', ['-formats']);
    
    ffprobe.stdout.on('data', (data) => {
      const output = data.toString();
      const supportedFormats = ['.mp4', '.avi', '.mov', '.mkv', '.flv', '.wmv', '.webm'];
      
      console.log('✅ 支持的格式:');
      supportedFormats.forEach(format => {
        if (output.includes(format.substring(1).toUpperCase())) {
          console.log(`   - ${format}`);
        }
      });
    });
    
    ffprobe.on('close', (code) => {
      if (code === 0) {
        console.log('\n🎉 FFmpeg测试完成！');
        console.log('\n📋 下一步:');
        console.log('1. 运行 npm run electron-dev 启动开发环境');
        console.log('2. 在应用中测试视频处理功能');
        console.log('3. 准备一些测试视频文件');
      }
    });
  } else {
    console.log('❌ FFmpeg检查失败');
  }
});

// 测试3：检查当前目录
console.log('\n3. 检查当前工作目录...');
console.log('   当前目录:', process.cwd());
console.log('   项目文件:', require('fs').readdirSync('.').filter(f => f.endsWith('.js') || f.endsWith('.json')));

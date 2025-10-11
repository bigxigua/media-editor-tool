# 视频剪辑工具 - 打包指南

## 打包前准备

### 1. 安装依赖
```bash
npm install
```

### 2. 准备图标文件（可选）
在 `assets/` 目录下放置以下图标文件：
- `icon.icns` - macOS图标
- `icon.ico` - Windows图标  
- `icon.png` - Linux图标

如果没有图标文件，系统会使用默认图标。

## 打包命令

### 基础打包命令

#### 打包所有平台
```bash
npm run pack:all
```
生成Windows、macOS、Linux三个平台的安装包。

#### 单独打包各平台
```bash
# 打包macOS
npm run pack:mac

# 打包Windows
npm run pack:win

# 打包Linux
npm run pack:linux
```

### 特定格式打包

#### macOS格式
```bash
# 生成DMG安装包
npm run pack:mac-dmg
```

#### Windows格式
```bash
# 生成NSIS安装程序
npm run pack:win-nsis

# 生成便携版（无需安装）
npm run pack:win-portable
```

### 其他打包命令
```bash
# 构建但不发布
npm run dist

# 传统打包命令
npm run electron-pack
```

## 输出文件说明

打包完成后，文件会输出到 `dist/` 目录：

### macOS
- `视频剪辑工具-1.0.0.dmg` - DMG安装包
- `视频剪辑工具-1.0.0-mac.zip` - ZIP压缩包
- `视频剪辑工具-1.0.0-arm64-mac.zip` - Apple Silicon版本

### Windows
- `视频剪辑工具 Setup 1.0.0.exe` - NSIS安装程序
- `视频剪辑工具 1.0.0.exe` - 便携版

### Linux
- `视频剪辑工具-1.0.0.AppImage` - AppImage格式
- `视频剪辑工具_1.0.0_amd64.deb` - Debian包

## 跨平台打包注意事项

### macOS打包
- **系统要求**：需要在macOS系统上进行
- **代码签名**：生产环境建议配置代码签名
- **公证**：App Store分发需要公证

### Windows打包
- **系统要求**：可以在任何系统上打包Windows版本
- **架构支持**：支持x64和ia32架构
- **数字签名**：生产环境建议配置数字签名

### Linux打包
- **系统要求**：建议在Linux系统上打包
- **依赖**：确保系统安装了必要的构建工具

## 高级配置

### 环境变量
```bash
# 设置发布渠道
export GH_TOKEN=your_github_token

# 设置代码签名（macOS）
export CSC_LINK=path_to_certificate.p12
export CSC_KEY_PASSWORD=your_password
```

### 自定义配置
可以修改 `electron-builder.json` 文件来自定义打包配置：

```json
{
  "build": {
    "appId": "com.yourcompany.video-editing-tool",
    "productName": "您的应用名称",
    "directories": {
      "output": "release"
    }
  }
}
```

## 常见问题

### 1. 打包失败
- 检查Node.js版本（建议16+）
- 确保所有依赖已正确安装
- 检查网络连接（需要下载Electron二进制文件）

### 2. 图标不显示
- 确保图标文件格式正确
- 检查图标文件路径
- 图标尺寸建议512x512像素

### 3. 应用无法启动
- 检查主进程文件路径
- 确保React构建文件存在
- 查看控制台错误信息

### 4. 文件过大
- 使用 `files` 配置排除不必要的文件
- 考虑使用 `asar` 压缩
- 排除开发依赖

## 发布建议

### 测试
1. 在目标系统上测试安装包
2. 验证所有功能正常工作
3. 检查文件关联和快捷方式

### 分发
1. **GitHub Releases**：上传到GitHub Releases
2. **官网下载**：提供直接下载链接
3. **应用商店**：考虑发布到应用商店

### 版本管理
- 使用语义化版本号
- 更新package.json中的version字段
- 记录更新日志

## 自动化打包

可以配置CI/CD来自动化打包流程：

### GitHub Actions示例
```yaml
name: Build
on: [push, pull_request]
jobs:
  build:
    runs-on: ${{ matrix.os }}
    strategy:
      matrix:
        os: [macos-latest, windows-latest, ubuntu-latest]
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '16'
      - run: npm install
      - run: npm run pack:${{ matrix.os }}
```

# 🎬 FFmpeg 安装指南

## 什么是FFmpeg？

FFmpeg是一个开源的音视频处理工具，我们的媒体编辑工具需要它来处理视频文件。

## 安装方法

### Windows

#### 方法1：使用Chocolatey（推荐）
```bash
# 安装Chocolatey（如果未安装）
Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))

# 安装FFmpeg
choco install ffmpeg
```

#### 方法2：手动安装
1. 访问 [FFmpeg官网](https://ffmpeg.org/download.html)
2. 下载Windows版本
3. 解压到 `C:\ffmpeg`
4. 将 `C:\ffmpeg\bin` 添加到系统PATH环境变量

#### 方法3：使用winget
```bash
winget install ffmpeg
```

### macOS

#### 方法1：使用Homebrew（推荐）
```bash
# 安装Homebrew（如果未安装）
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# 安装FFmpeg
brew install ffmpeg
```

#### 方法2：使用MacPorts
```bash
sudo port install ffmpeg
```

### Linux

#### Ubuntu/Debian
```bash
sudo apt update
sudo apt install ffmpeg
```

#### CentOS/RHEL/Fedora
```bash
# CentOS/RHEL
sudo yum install ffmpeg

# Fedora
sudo dnf install ffmpeg
```

#### Arch Linux
```bash
sudo pacman -S ffmpeg
```

## 验证安装

安装完成后，在终端中运行以下命令验证：

```bash
ffmpeg -version
```

如果显示版本信息，说明安装成功。

## 在应用中使用

1. 确保FFmpeg已正确安装并添加到PATH
2. 启动媒体编辑工具
3. 在视频处理面板中，FFmpeg状态应显示"✅ FFmpeg已安装"
4. 现在可以开始处理视频文件

## 常见问题

### Q: 应用显示"FFmpeg未安装"但已安装
A: 请确保FFmpeg已添加到系统PATH环境变量中

### Q: Windows上找不到ffmpeg命令
A: 重启命令提示符或PowerShell，或重启计算机

### Q: 处理视频时出错
A: 检查输入文件格式是否支持，确保有足够的磁盘空间

## 支持的文件格式

- **输入格式**: MP4, AVI, MOV, MKV, FLV, WMV, WebM
- **输出格式**: MP4 (H.264 + AAC)

## 性能建议

- 使用SSD硬盘可以提高处理速度
- 确保有足够的RAM（建议8GB以上）
- 关闭其他占用CPU的程序

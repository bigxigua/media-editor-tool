# 应用图标资源

这个目录包含应用打包所需的图标文件。

## 需要的图标文件

### macOS 图标
- `icon.icns` - macOS应用图标（512x512像素，包含多种尺寸）

### Windows 图标
- `icon.ico` - Windows应用图标（256x256像素，包含多种尺寸）

### Linux 图标
- `icon.png` - Linux应用图标（512x512像素）

### DMG 背景图（可选）
- `dmg-background.png` - macOS DMG安装包的背景图片（600x400像素）

## 图标制作建议

1. **设计尺寸**：建议使用512x512像素的PNG格式作为源文件
2. **图标风格**：简洁、现代，符合视频处理工具的主题
3. **颜色搭配**：建议使用蓝色或绿色系，体现专业感
4. **格式转换**：
   - PNG → ICO：使用在线转换工具或ImageMagick
   - PNG → ICNS：使用iconutil命令或在线转换工具

## 在线转换工具推荐

- [ConvertICO](https://convertico.com/) - PNG转ICO
- [CloudConvert](https://cloudconvert.com/) - 多种格式转换
- [IconKitchen](https://icon.kitchen/) - 生成多平台图标

## 临时解决方案

如果没有准备图标文件，可以：
1. 从package.json中移除icon配置
2. 使用默认的Electron图标
3. 后续添加图标后重新打包

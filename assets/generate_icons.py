#!/usr/bin/env python3
"""
图标生成脚本
将SVG图标转换为不同平台需要的格式
"""

import os
import sys
from pathlib import Path

def check_dependencies():
    """检查必要的依赖"""
    try:
        import cairosvg
        import PIL
        print("✅ 依赖检查通过")
        return True
    except ImportError as e:
        print("❌ 缺少依赖，请安装：")
        print("pip install cairosvg pillow")
        return False

def generate_icons():
    """生成各种格式的图标"""
    if not check_dependencies():
        return False
    
    import cairosvg
    from PIL import Image
    import io
    
    svg_file = "icon-simple.svg"
    
    if not os.path.exists(svg_file):
        print(f"❌ 找不到SVG文件: {svg_file}")
        return False
    
    print("🎨 开始生成图标...")
    
    # 生成PNG图标 (512x512)
    try:
        png_data = cairosvg.svg2png(url=svg_file, output_width=512, output_height=512)
        with open("icon.png", "wb") as f:
            f.write(png_data)
        print("✅ 生成 icon.png (512x512)")
    except Exception as e:
        print(f"❌ 生成PNG失败: {e}")
    
    # 生成不同尺寸的PNG
    sizes = [256, 128, 64, 32, 16]
    for size in sizes:
        try:
            png_data = cairosvg.svg2png(url=svg_file, output_width=size, output_height=size)
            with open(f"icon-{size}.png", "wb") as f:
                f.write(png_data)
            print(f"✅ 生成 icon-{size}.png ({size}x{size})")
        except Exception as e:
            print(f"❌ 生成{size}x{size}PNG失败: {e}")
    
    # 生成ICO文件 (Windows)
    try:
        # 创建多尺寸ICO
        ico_sizes = [256, 128, 64, 48, 32, 16]
        images = []
        
        for size in ico_sizes:
            png_data = cairosvg.svg2png(url=svg_file, output_width=size, output_height=size)
            img = Image.open(io.BytesIO(png_data))
            images.append(img)
        
        # 保存ICO文件
        images[0].save("icon.ico", format='ICO', sizes=[(img.width, img.height) for img in images])
        print("✅ 生成 icon.ico (多尺寸)")
    except Exception as e:
        print(f"❌ 生成ICO失败: {e}")
    
    print("🎉 图标生成完成！")
    return True

def create_icns():
    """创建ICNS文件 (macOS)"""
    print("🍎 生成macOS ICNS文件...")
    
    # 检查是否有iconutil命令
    if os.system("which iconutil > /dev/null 2>&1") != 0:
        print("❌ 需要macOS系统来生成ICNS文件")
        print("💡 提示：可以在macOS上运行此脚本，或使用在线转换工具")
        return False
    
    # 创建iconset目录
    iconset_dir = "icon.iconset"
    os.makedirs(iconset_dir, exist_ok=True)
    
    # 生成不同尺寸的PNG
    sizes = {
        "icon_16x16.png": 16,
        "icon_16x16@2x.png": 32,
        "icon_32x32.png": 32,
        "icon_32x32@2x.png": 64,
        "icon_128x128.png": 128,
        "icon_128x128@2x.png": 256,
        "icon_256x256.png": 256,
        "icon_256x256@2x.png": 512,
        "icon_512x512.png": 512,
        "icon_512x512@2x.png": 1024
    }
    
    try:
        import cairosvg
        
        for filename, size in sizes.items():
            png_data = cairosvg.svg2png(url="icon-simple.svg", output_width=size, output_height=size)
            with open(os.path.join(iconset_dir, filename), "wb") as f:
                f.write(png_data)
        
        # 使用iconutil生成ICNS
        os.system(f"iconutil -c icns {iconset_dir}")
        
        # 清理临时目录
        import shutil
        shutil.rmtree(iconset_dir)
        
        print("✅ 生成 icon.icns")
        return True
        
    except Exception as e:
        print(f"❌ 生成ICNS失败: {e}")
        return False

if __name__ == "__main__":
    print("🎬 视频加工工具 - 图标生成器")
    print("=" * 40)
    
    # 生成基础图标
    if generate_icons():
        # 尝试生成ICNS
        create_icns()
        
        print("\n📁 生成的文件:")
        for file in ["icon.png", "icon.ico", "icon.icns"]:
            if os.path.exists(file):
                size = os.path.getsize(file)
                print(f"  ✅ {file} ({size} bytes)")
            else:
                print(f"  ❌ {file} (未生成)")
    
    print("\n💡 使用说明:")
    print("1. 将生成的图标文件复制到项目根目录的assets/文件夹")
    print("2. 运行 npm run pack:win 或 npm run pack:mac 进行打包")
    print("3. 如果没有ICNS文件，可以在macOS上运行此脚本生成")

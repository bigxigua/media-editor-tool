#!/bin/bash

# 设置颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 显示欢迎信息
echo -e "${BLUE}==============================================${NC}"
echo -e "${BLUE}           视频批量处理工具${NC}"
echo -e "${BLUE}==============================================${NC}"
echo

# 检查 ffmpeg 是否可用
if ! command -v ffmpeg &> /dev/null; then
    echo -e "${RED}❌ 错误：未找到 ffmpeg，请确保已正确安装${NC}"
    exit 1
fi

# 交互式输入分辨率
echo -e "${YELLOW}请输入目标分辨率：${NC}"
read -p "宽度 (默认: 1080): " width
width=${width:-1080}

read -p "高度 (默认: 1920): " height
height=${height:-1920}

# 交互式输入码率
echo
read -p "视频码率 (默认: 1500k): " bitrate
bitrate=${bitrate:-1500k}

read -p "音频码率 (默认: 128k): " audio_bitrate
audio_bitrate=${audio_bitrate:-128k}

# 交互式输入文件大小限制
read -p "最大文件大小 (默认: 100M): " file_size
file_size=${file_size:-100M}

# 显示配置确认
echo
echo -e "${GREEN}配置确认：${NC}"
echo -e "分辨率: ${width}x${height}"
echo -e "视频码率: ${bitrate}"
echo -e "音频码率: ${audio_bitrate}"
echo -e "文件大小限制: ${file_size}"
echo

read -p "是否开始处理？(y/N): " confirm
if [[ ! "$confirm" =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}已取消处理${NC}"
    exit 0
fi

# 创建输出目录
current_dir=$(basename "$PWD")
output_dir="${current_dir}_output"
mkdir -p "$output_dir"

echo
echo -e "${BLUE}开始处理视频文件...${NC}"

# 查找并处理视频文件
processed=0
for input_file in *.mp4 *.avi *.mov *.mkv *.flv *.wmv; do
    if [[ -f "$input_file" ]]; then
        filename=$(basename "$input_file")
        extension="${filename##*.}"
        basename="${filename%.*}"
        output_file="$output_dir/${basename}_output.mp4"

        echo -e "${YELLOW}处理中: $filename${NC}"
        
        # 删除旧文件
        rm -f "$output_file"
        
        # 使用 ffmpeg 处理
        ffmpeg -i "$input_file" \
            -vf "scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}" \
            -b:v "$bitrate" -minrate 517k -maxrate 2000k -bufsize 3000k \
            -c:v libx264 -pix_fmt yuv420p -c:a aac -b:a "$audio_bitrate" \
            -movflags +faststart -fs "$file_size" \
            -y "$output_file" 2>/dev/null
        
        # 检查处理结果
        if [[ -f "$output_file" ]]; then
            original_size=$(du -h "$input_file" | cut -f1)
            new_size=$(du -h "$output_file" | cut -f1)
            echo -e "${GREEN}✅ 成功: $output_file (${original_size} → ${new_size})${NC}"
            ((processed++))
        else
            echo -e "${RED}❌ 失败: $filename${NC}"
        fi
        echo
    fi
done

# 显示处理结果摘要
echo -e "${BLUE}==============================================${NC}"
if [[ $processed -gt 0 ]]; then
    echo -e "${GREEN}处理完成！共成功处理 ${processed} 个文件${NC}"
    echo -e "${GREEN}输出目录: $output_dir${NC}"
else
    echo -e "${YELLOW}未找到可处理的视频文件${NC}"
    echo -e "${YELLOW}支持格式: mp4, avi, mov, mkv, flv, wmv${NC}"
fi
echo -e "${BLUE}==============================================${NC}"

# 询问是否打开输出目录
read -p "是否打开输出目录？(y/N): " open_dir
if [[ "$open_dir" =~ ^[Yy]$ ]]; then
    if command -v explorer &> /dev/null; then
        explorer "$(cygpath -w "$output_dir")"
    else
        echo -e "${YELLOW}无法自动打开目录，请手动访问: $output_dir${NC}"
    fi
fi
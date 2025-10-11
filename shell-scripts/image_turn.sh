#!/bin/bash

# 设置颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# 显示欢迎信息
echo -e "${BLUE}==============================================${NC}"
echo -e "${BLUE}           图片批量处理工具${NC}"
echo -e "${BLUE}==============================================${NC}"
echo

# 检查 ffmpeg 是否可用
if ! command -v ffmpeg &> /dev/null; then
    echo -e "${RED}❌ 错误：未找到 ffmpeg，请确保已正确安装${NC}"
    echo -e "${YELLOW}请先安装 ffmpeg 再运行此脚本${NC}"
    exit 1
fi

# 交互式输入设置
echo -e "${YELLOW}请输入处理参数：${NC}"
read -p "目标宽度 (默认: 750): " target_width
target_width=${target_width:-750}

read -p "目标高度 (默认: 750): " target_height
target_height=${target_height:-750}

read -p "输出格式 (默认: jpg, 可选: jpg/png/webp): " output_format
output_format=${output_format:-jpg}

# 选择裁剪模式
echo
echo -e "${CYAN}请选择裁剪模式：${NC}"
echo -e "1. 中心裁剪 (默认)"
echo -e "2. 缩放填充 (保持比例，添加边框)"
echo -e "3. 强制拉伸 (不保持比例)"
read -p "请选择 (1/2/3): " crop_mode
crop_mode=${crop_mode:-1}

# 显示配置确认
echo
echo -e "${GREEN}配置确认：${NC}"
echo -e "目标尺寸: ${target_width}x${target_height}"
echo -e "输出格式: ${output_format}"
echo -e "裁剪模式: $crop_mode (1=中心裁剪, 2=缩放填充, 3=强制拉伸)"
echo

read -p "是否开始处理？(y/N): " confirm
if [[ ! "$confirm" =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}已取消处理${NC}"
    exit 0
fi

# 创建 output 目录（如果不存在）
mkdir -p output

echo
echo -e "${BLUE}开始处理图片文件...${NC}"

# 计数器
processed=0
failed=0

# 遍历当前目录下的所有图片
for img in *.jpg *.jpeg *.png *.webp *.bmp *.tiff; do
    # 检查文件是否存在（防止没有匹配的文件时报错）
    if [ ! -f "$img" ]; then
        continue
    fi

    # 获取文件名（去掉扩展名）
    filename=$(basename "$img" | cut -d. -f1)
    output_file="output/${filename}.${output_format}"

    echo -e "${YELLOW}处理中: $img${NC}"
    
    # 删除已存在的输出文件
    rm -f "$output_file"
    
    # 根据选择的模式处理图片
    case $crop_mode in
        2)
            # 模式2: 缩放填充（保持比例，添加边框）
            ffmpeg -i "$img" \
                -vf "scale=w=${target_width}:h=${target_height}:force_original_aspect_ratio=decrease,pad=${target_width}:${target_height}:(ow-iw)/2:(oh-ih)/2:color=black" \
                -y "$output_file" 2>/dev/null
            ;;
        3)
            # 模式3: 强制拉伸（不保持比例）
            ffmpeg -i "$img" \
                -vf "scale=${target_width}:${target_height}" \
                -y "$output_file" 2>/dev/null
            ;;
        *)
            # 模式1: 中心裁剪（默认）
            ffmpeg -i "$img" \
                -vf "scale=w=${target_width}:h=${target_height}:force_original_aspect_ratio=increase,crop=${target_width}:${target_height}:(iw-${target_width})/2:(ih-${target_height})/2" \
                -y "$output_file" 2>/dev/null
            ;;
    esac
    
    # 检查处理结果
    if [[ -f "$output_file" ]]; then
        original_size=$(du -h "$img" | cut -f1)
        new_size=$(du -h "$output_file" | cut -f1)
        echo -e "${GREEN}✅ 成功: $output_file (${original_size} → ${new_size})${NC}"
        ((processed++))
    else
        echo -e "${RED}❌ 失败: $img${NC}"
        ((failed++))
    fi
    echo
done

# 显示处理结果摘要
echo -e "${BLUE}==============================================${NC}"
if [[ $processed -gt 0 ]]; then
    echo -e "${GREEN}处理完成！成功: ${processed} 个文件，失败: ${failed} 个文件${NC}"
    echo -e "${GREEN}输出目录: output/${NC}"
    
    # 显示输出文件列表
    echo -e "${CYAN}生成的文件：${NC}"
    ls -la output/ | grep -E "\.(${output_format}|jpg|jpeg|png|webp)$" | awk '{print $5 " bytes | " $9}'
else
    echo -e "${YELLOW}未找到可处理的图片文件${NC}"
    echo -e "${YELLOW}支持格式: jpg, jpeg, png, webp, bmp, tiff${NC}"
fi
echo -e "${BLUE}==============================================${NC}"

# 询问是否打开输出目录
read -p "是否打开输出目录？(y/N): " open_dir
if [[ "$open_dir" =~ ^[Yy]$ ]]; then
    if command -v explorer &> /dev/null; then
        explorer "$(cygpath -w "$(pwd)/output")"
    else
        echo -e "${YELLOW}无法自动打开目录，请手动访问: output/${NC}"
    fi
fi
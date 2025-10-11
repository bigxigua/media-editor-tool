#!/bin/bash

# 询问用户需要去除的秒数
read -p "请输入需要去除的视频前导秒数（例如：5）: " trim_seconds

# 验证输入是否为数字
if ! [[ "$trim_seconds" =~ ^[0-9]+$ ]]; then
    echo "错误：请输入有效的数字！"
    exit 1
fi

# 创建输出目录
current_dir=$(basename "$PWD")
output_dir="${current_dir}_output"
mkdir -p "$output_dir"

echo "开始处理视频，去除前 ${trim_seconds} 秒..."

# 处理所有视频文件
for input_file in *.mp4 *.avi *.mov *.mkv *.flv *.wmv *.webm; do
    # 跳过不匹配的文件
    [ -e "$input_file" ] || continue
    
    filename=$(basename "$input_file")
    extension="${filename##*.}"
    filename_noext="${filename%.*}"
    output_file="$output_dir/${filename_noext}_trimmed.${extension}"

    # 确保旧文件不存在
    rm -f "$output_file"

    echo "正在处理: $input_file"

    # 使用ffmpeg去除前xx秒，并保持原有分辨率
    ffmpeg -i "$input_file" \
        -ss "$trim_seconds" \
        -c:v libx264 -preset medium -crf 23 \
        -c:a aac -b:a 128k \
        -movflags +faststart \
        "$output_file" 2>/dev/null

    # 检查是否转换成功
    if [[ -f "$output_file" ]]; then
        echo "✅ $output_file 处理成功"
    else
        echo "❌ 处理失败: $input_file"
    fi
done

echo ""
echo "所有视频处理完成！输出文件保存在: $output_dir"
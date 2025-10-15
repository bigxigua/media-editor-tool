# 📦 发布指南

## 🚀 发布到 GitHub Releases

### 1. 准备工作

#### 创建 GitHub 仓库
1. 在 GitHub 上创建新仓库：`media-editor-tool`
2. 将代码推送到仓库
3. 获取 GitHub Personal Access Token

#### 配置 GitHub Token
1. 访问 GitHub Settings → Developer settings → Personal access tokens
2. 生成新的 token，权限包括：
   - `repo` (完整仓库访问权限)
   - `write:packages` (写入包权限)
3. 设置环境变量：
   ```bash
   export GH_TOKEN=your_github_token
   ```

### 2. 修改配置

#### 更新 package.json
```json
{
  "publish": {
    "provider": "github",
    "owner": "your-github-username",
    "repo": "media-editor-tool"
  }
}
```

#### 更新版本号
```bash
# 使用 npm version 自动更新版本号
npm version patch  # 补丁版本 (1.0.0 → 1.0.1)
npm version minor  # 小版本 (1.0.0 → 1.1.0)
npm version major  # 大版本 (1.0.0 → 2.0.0)
```

### 3. 发布命令

#### 发布到 GitHub Releases
```bash
# 构建并发布
npm run publish

# 或者分步执行
npm run build
npx electron-builder --publish=always
```

#### 发布特定平台
```bash
# 只发布 Windows 版本
npx electron-builder --win --publish=always

# 只发布 macOS 版本
npx electron-builder --mac --publish=always

# 只发布 Linux 版本
npx electron-builder --linux --publish=always
```

### 4. 发布流程

1. **构建应用** → 生成安装包
2. **上传到 GitHub** → 创建 Release
3. **生成更新文件** → latest.yml, latest-mac.yml 等
4. **用户自动更新** → 应用检测到新版本

## 🌐 其他发布方式

### AWS S3 发布
```json
{
  "publish": {
    "provider": "s3",
    "bucket": "your-bucket-name",
    "region": "us-east-1"
  }
}
```

### 自建服务器发布
```json
{
  "publish": {
    "provider": "generic",
    "url": "https://your-server.com/updates/"
  }
}
```

### 阿里云 OSS 发布
```json
{
  "publish": {
    "provider": "generic",
    "url": "https://your-bucket.oss-cn-hangzhou.aliyuncs.com/updates/"
  }
}
```

## 📋 发布检查清单

- [ ] 更新版本号
- [ ] 更新 CHANGELOG.md
- [ ] 测试应用功能
- [ ] 配置 GitHub Token
- [ ] 运行发布命令
- [ ] 验证 Release 创建
- [ ] 测试自动更新功能

## 🔧 故障排除

### 常见问题

1. **Token 权限不足**
   - 确保 token 有 `repo` 权限
   - 检查仓库访问权限

2. **发布失败**
   - 检查网络连接
   - 验证仓库名称和所有者
   - 查看详细错误日志

3. **自动更新不工作**
   - 确认 Release 包含 latest.yml
   - 检查应用版本号
   - 验证更新服务器可访问

### 调试命令
```bash
# 详细日志
DEBUG=electron-builder npx electron-builder --publish=always

# 检查更新文件
ls -la dist/latest*
```

## 📊 发布统计

发布后可以在以下位置查看统计：
- GitHub Releases 页面
- 应用内更新检查
- 用户下载统计

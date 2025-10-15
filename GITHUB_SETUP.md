# 🔑 GitHub 发布设置指南

## 1. 创建 GitHub Personal Access Token

### 步骤：
1. 访问 [GitHub Settings](https://github.com/settings/tokens)
2. 点击 "Generate new token" → "Generate new token (classic)"
3. 填写 Token 信息：
   - **Note**: `media-editor-tool-release`
   - **Expiration**: `90 days` (或根据需要)
   - **Scopes**: 选择以下权限：
     - ✅ `repo` (完整仓库访问权限)
     - ✅ `write:packages` (写入包权限)

4. 点击 "Generate token"
5. **重要**: 复制生成的 token 并保存（只显示一次）

### 设置环境变量：

#### macOS/Linux:
```bash
# 临时设置（当前终端会话）
export GH_TOKEN=ghp_your_token_here

# 永久设置（添加到 ~/.zshrc 或 ~/.bashrc）
echo 'export GH_TOKEN=ghp_your_token_here' >> ~/.zshrc
source ~/.zshrc
```

#### Windows:
```cmd
# 临时设置
set GH_TOKEN=ghp_your_token_here

# 永久设置（系统环境变量）
setx GH_TOKEN "ghp_your_token_here"
```

## 2. 验证设置

```bash
# 检查环境变量
echo $GH_TOKEN

# 测试 GitHub 连接
curl -H "Authorization: token $GH_TOKEN" https://api.github.com/user
```

## 3. 发布流程

### 开发流程：
1. **开发**: 在 GitLab 仓库中开发
2. **提交**: 提交代码到 GitLab
3. **发布**: 运行发布脚本

### 发布命令：
```bash
# 补丁版本发布 (1.0.0 → 1.0.1)
npm run release:patch

# 小版本发布 (1.0.0 → 1.1.0)
npm run release:minor

# 大版本发布 (1.0.0 → 2.0.0)
npm run release:major
```

### 发布流程说明：
1. **检查前置条件** → Git 状态、Token 等
2. **提交到 GitLab** → 保存开发代码
3. **更新版本号** → 自动更新 package.json
4. **推送到 GitHub** → 同步代码到发布仓库
5. **构建应用** → 编译 React 应用
6. **发布 Release** → 创建 GitHub Release 和上传文件

## 4. 仓库结构

```
GitLab (开发仓库)
├── 源代码
├── 开发历史
├── 内部文档
└── 开发流程

GitHub (发布仓库)
├── 发布版本
├── GitHub Releases
├── 自动更新文件
└── 用户下载
```

## 5. 发布后文件

### GitHub Releases 包含：
- **Windows**: `媒体编辑工具 Setup 1.0.1.exe`
- **macOS**: `媒体编辑工具-1.0.1.dmg`
- **更新文件**: `latest.yml`, `latest-mac.yml`
- **发布说明**: 自动生成的更新日志

### 自动更新文件：
- `latest.yml` - Windows 更新信息
- `latest-mac.yml` - macOS 更新信息
- `latest-linux.yml` - Linux 更新信息

## 6. 故障排除

### 常见问题：

1. **Token 权限不足**
   ```
   错误: 403 Forbidden
   解决: 确保 token 有 repo 权限
   ```

2. **仓库不存在**
   ```
   错误: 404 Not Found
   解决: 检查仓库名称和所有者
   ```

3. **网络连接问题**
   ```
   错误: Network Error
   解决: 检查网络连接和代理设置
   ```

### 调试命令：
```bash
# 详细日志
DEBUG=electron-builder npm run release:patch

# 检查更新文件
ls -la dist/latest*

# 验证 GitHub 连接
curl -H "Authorization: token $GH_TOKEN" https://api.github.com/repos/bigxigua/media-editor-tool
```

## 7. 安全建议

1. **Token 安全**:
   - 不要将 token 提交到代码仓库
   - 定期轮换 token
   - 使用最小权限原则

2. **仓库权限**:
   - GitHub 仓库设为 Public
   - GitLab 仓库保持 Private
   - 分离开发和生产环境

3. **发布验证**:
   - 发布前测试应用功能
   - 验证自动更新功能
   - 检查发布文件完整性

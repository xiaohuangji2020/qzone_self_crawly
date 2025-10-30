# QQ空间说说爬虫

一个基于 Node.js 和 Vue 的 QQ 空间说说爬虫工具，通过 Cookie 模拟登录爬取个人说说数据。

## 项目结构

```
qzone_self_crawly/
├── backend/          # 后端服务（Node.js + Express）
│   ├── server.js     # Express 服务器
│   ├── crawler.js    # 爬虫逻辑
│   └── package.json
├── frontend/         # 前端界面（Vue + Vite）
│   ├── src/
│   │   ├── App.vue
│   │   ├── main.js
│   │   └── components/
│   │       └── CrawlerForm.vue
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── README.md
```

## 功能特性

- ✅ 使用 Cookie 模拟登录，无需账号密码
- ✅ 友好的 Web 界面，便于操作
- ✅ 自动分页爬取，支持大量说说
- ✅ 每页请求间隔10秒，避免被封禁
- ✅ 提取完整数据：说说内容、图片、视频、定位、评论（含嵌套回复）
- ✅ 导出 JSON 和 Markdown 两种格式
- ✅ 自动打包成 ZIP 文件下载
- ✅ 前后端分离架构

## 快速开始

### 1. 安装依赖

```bash
# 安装后端依赖
cd backend
npm install

# 安装前端依赖
cd ../frontend
npm install
```

### 2. 启动服务

**启动后端服务器：**
```bash
cd backend
npm start
# 或使用开发模式（自动重启）
npm run dev
```

后端服务将运行在 `http://localhost:3000`

**启动前端开发服务器：**
```bash
cd frontend
npm run dev
```

前端服务将运行在 `http://localhost:5173`

### 3. 使用说明

1. 在浏览器中访问 `http://localhost:5173`
2. 登录 QQ 空间（https://user.qzone.qq.com/）
3. 按 F12 打开浏览器开发者工具
4. 切换到 Network（网络）标签
5. 刷新页面，找到任意请求
6. 在请求头中复制完整的 Cookie 值（必须包含 `p_skey`）
7. 在页面中粘贴 Cookie
8. 点击"开始爬取"按钮
9. 等待爬取完成（说说数量多时需要较长时间，每页间隔10秒）
10. 浏览器会自动下载包含 JSON 和 Markdown 文件的 ZIP 压缩包

**注意：** 不需要手动输入QQ号，用户信息会从Cookie对应的账号自动获取

## 数据格式说明

### JSON 格式

每条说说包含以下字段：

```json
[
  {
    "time": "2025年10月30日 18:12:11",
    "content": "说说内容",
    "pics": ["图片URL1", "图片URL2"],
    "video": "视频URL",
    "lbs": "位置信息",
    "comments": [
      {
        "name": "评论人昵称",
        "content": "评论内容",
        "time": "2025年10月30日 18:13:00",
        "replies": [
          {
            "name": "回复人昵称",
            "content": "回复内容",
            "time": "2025年10月30日 18:14:00"
          }
        ]
      }
    ]
  }
]
```

### Markdown 格式

生成可读性强的 Markdown 文档，包含：
- 用户信息和导出时间
- 说说总数统计
- 每条说说的完整内容（包括图片、视频、位置、评论）
- 评论格式：**评论人：** 内容 _(时间)_

## 技术栈

### 后端
- **Node.js** - JavaScript 运行时
- **Express** - Web 框架
- **Axios** - HTTP 客户端
- **Archiver** - ZIP 文件打包
- **CORS** - 跨域支持

### 前端
- **Vue 3** - 前端框架
- **Vite** - 构建工具
- **Axios** - HTTP 客户端

## API 接口

### POST /api/crawl
触发爬取任务并返回 ZIP 压缩包

**请求体：**
```json
{
  "cookie": "完整的Cookie字符串（必须包含p_skey）"
}
```

**响应：**
- 成功：返回 `application/zip` 类型的二进制数据（包含 JSON 和 Markdown 文件）
- 失败：返回 JSON 格式的错误信息

```json
{
  "success": false,
  "message": "错误描述"
}
```

### GET /health
健康检查接口

**响应：**
```json
{
  "status": "ok"
}
```

## 爬取流程

1. 从 Cookie 中提取 `p_skey`
2. 使用 DJB hash 算法计算 `g_tk` 鉴权参数
3. 发送第一次请求，获取说说总数
4. 根据总数计算需要请求的页数（每页40条）
5. 分页爬取所有数据，每次间隔10秒
6. 提取并格式化数据（内容、图片、视频、位置、评论）
7. 生成 JSON 和 Markdown 文件
8. 打包成 ZIP 并返回给前端

## 可能的改进

- [ ] 添加爬取进度实时反馈（WebSocket）
- [ ] 支持自定义每页数量和请求间隔
- [ ] 支持下载图片和视频到本地
- [ ] 添加 Cookie 有效性预检查
- [ ] 支持导出为其他格式（PDF、Excel等）
- [ ] 添加数据可视化统计功能

## 注意事项

⚠️ **重要提示：**
- 本项目仅供学习交流使用
- 请勿用于商业用途或大规模爬取
- 爬取数据时请遵守 QQ 空间的使用条款
- Cookie 包含敏感信息，请妥善保管，切勿泄露
- 请求间隔已设置为10秒，避免频繁请求导致账号被封禁
- Cookie 可能会过期，需要重新登录获取
- 说说数量较多时爬取时间会较长，请耐心等待

## 常见问题

**Q: Cookie 在哪里找？**
A: 登录 QQ 空间后，F12 → Network → 刷新页面 → 选择任一请求 → Request Headers → Cookie

**Q: 提示"Cookie中未找到p_skey"怎么办？**
A: 确保复制了完整的 Cookie 字符串，包含 `p_skey` 字段

**Q: 爬取失败或返回空数据？**
A: 检查 Cookie 是否过期，尝试重新登录QQ空间获取新的 Cookie

**Q: 爬取速度很慢？**
A: 为避免被封禁，每页请求间隔10秒，说说多时会比较慢，这是正常现象

**Q: 下载的 ZIP 文件包含什么？**
A: 包含两个文件：
  - `qzone_talks_[用户名].json` - 结构化的 JSON 数据
  - `qzone_talks_[用户名].md` - 可读的 Markdown 文档

## 许可证

MIT License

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
- ✅ 爬取数据导出为 JSON 格式
- ✅ 前后端分离架构
- ⏳ 具体爬取逻辑待实现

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
6. 在请求头中复制完整的 Cookie 值
7. 在页面中输入你的 QQ 号和 Cookie
8. 点击"开始爬取"按钮
9. 等待爬取完成后，点击"下载 JSON 文件"保存数据

## 技术栈

### 后端
- **Node.js** - JavaScript 运行时
- **Express** - Web 框架
- **Axios** - HTTP 客户端
- **CORS** - 跨域支持

### 前端
- **Vue 3** - 前端框架
- **Vite** - 构建工具
- **Axios** - HTTP 客户端

## API 接口

### POST /api/crawl
触发爬取任务

**请求体：**
```json
{
  "username": "QQ号或用户名",
  "cookie": "完整的Cookie字符串"
}
```

**响应：**
```json
{
  "success": true,
  "data": {
    "username": "用户名",
    "crawlTime": "2025-10-30T10:00:00.000Z",
    "talks": []
  },
  "message": "爬取成功"
}
```

## 待开发

- [ ] 实现具体的爬取逻辑（crawler.js）
- [ ] 支持分页爬取
- [ ] 支持爬取评论和点赞信息
- [ ] 支持下载图片
- [ ] 错误处理优化

## 注意事项

⚠️ **重要提示：**
- 本项目仅供学习交流使用
- 请勿用于商业用途或大规模爬取
- 爬取数据时请遵守 QQ 空间的使用条款
- Cookie 包含敏感信息，请妥善保管

## 许可证

MIT License

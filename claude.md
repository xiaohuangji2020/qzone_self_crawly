# Claude 项目开发文档

> 本文档面向 AI 助手，说明项目结构、开发规则和技术约定。

## 项目概述

**项目名称：** QQ空间说说爬虫
**项目类型：** 全栈 Web 应用（前后端分离）
**主要功能：** 通过 Cookie 模拟登录爬取 QQ 空间个人说说数据，导出为 JSON 文件

## 核心原则

1. **前后端分离架构** - 前端和后端完全独立，通过 HTTP API 通信
2. **使用 HTTP 请求** - 不使用浏览器自动化工具（如 Puppeteer）
3. **Cookie 认证** - 用户手动提供 Cookie，后端使用 Cookie 发送请求
4. **数据导出** - 爬取结果以 JSON 格式在前端浏览器中下载

## 项目结构

```
qzone_self_crawly/
├── backend/                    # 后端目录（Node.js）
│   ├── server.js              # Express 服务器主文件
│   ├── crawler.js             # 爬虫核心逻辑
│   └── package.json           # 后端依赖配置
│
├── frontend/                   # 前端目录（Vue）
│   ├── src/
│   │   ├── main.js            # Vue 应用入口
│   │   ├── App.vue            # 根组件
│   │   └── components/
│   │       └── CrawlerForm.vue # 爬虫表单组件
│   ├── index.html             # HTML 入口
│   ├── vite.config.js         # Vite 配置（含代理）
│   └── package.json           # 前端依赖配置
│
├── .gitignore                 # Git 忽略文件
├── README.md                  # 用户文档
└── claude.md                  # 本文件（AI 开发文档）
```

## 技术栈

### 后端（backend/）
- **运行时：** Node.js (ES Module 模式)
- **框架：** Express 4.x
- **HTTP 客户端：** Axios
- **跨域：** CORS 中间件
- **端口：** 3000

### 前端（frontend/）
- **框架：** Vue 3 (Composition API)
- **构建工具：** Vite 5.x
- **HTTP 客户端：** Axios
- **开发端口：** 5173
- **代理配置：** `/api` 代理到 `http://localhost:3000`

## 开发规则

### 1. 代码风格

**通用要求：**
- 使用 ES6+ 语法
- 使用 ES Module（`import/export`）
- 函数和变量使用驼峰命名
- 添加必要的注释（特别是复杂逻辑）

**后端要求：**
- 所有文件使用 ES Module（package.json 中 `"type": "module"`）
- 异步函数使用 async/await
- 错误处理使用 try-catch
- API 响应统一格式（见下文）

**前端要求：**
- 使用 Vue 3 Composition API (`<script setup>`)
- 组件使用 PascalCase 命名
- 使用 ref/reactive 管理状态
- CSS 使用 scoped 样式

### 2. API 接口规范

**统一响应格式：**

成功响应：
```json
{
  "success": true,
  "data": { ... },
  "message": "操作成功描述"
}
```

失败响应：
```json
{
  "success": false,
  "message": "错误描述"
}
```

**现有接口：**

- `POST /api/crawl` - 触发爬取任务
  - 请求体：`{ username: string, cookie: string }`
  - 响应：包含爬取结果的 JSON 对象

- `GET /health` - 健康检查
  - 响应：`{ status: "ok" }`

### 3. 爬虫逻辑规范（crawler.js）

**核心函数：** `crawlQzoneTalks(username, cookie)`

**实现要求：**
- 使用 axios 发送 HTTP 请求
- 请求头必须包含：
  - `Cookie`: 用户提供的完整 Cookie
  - `User-Agent`: 模拟浏览器
  - `Referer`: `https://user.qzone.qq.com/`
- 返回数据结构：
  ```javascript
  {
    username: string,      // 用户名/QQ号
    crawlTime: string,     // ISO 格式时间戳
    talks: [               // 说说列表
      {
        id: string,        // 说说ID
        content: string,   // 说说内容
        createTime: string,// 发布时间
        images: [],        // 图片URL数组
        likeCount: number, // 点赞数
        commentCount: number // 评论数
      }
    ]
  }
  ```

**辅助函数：** `fetchWithCookie(url, cookie)`
- 封装带 Cookie 的 HTTP 请求
- 统一处理请求头
- 统一错误处理

### 4. 前端组件规范

**CrawlerForm.vue 组件职责：**
- 收集用户输入（QQ号、Cookie）
- 发送爬取请求到后端
- 显示加载状态和��果
- 提供 JSON 文件下载功能

**状态管理：**
```javascript
formData    // 表单数据
loading     // 加载状态
message     // 提示信息
messageType // 消息类型（success/error）
crawlResult // 爬取结果
```

**下载功能实现：**
- 使用 Blob API 创建 JSON 文件
- 文件名格式：`qzone_talks_{username}_{timestamp}.json`
- 自动触发浏览器下载

### 5. 错误处理

**后端错误处理：**
```javascript
try {
  // 业务逻辑
} catch (error) {
  console.error('错误描述:', error);
  res.status(500).json({
    success: false,
    message: error.message || '默认错误信息'
  });
}
```

**前端错误处理：**
```javascript
try {
  const response = await axios.post('/api/crawl', data);
  // 处理响应
} catch (error) {
  message.value = error.response?.data?.message || '网络错误'
  messageType.value = 'error'
}
```

### 6. 启动与调试

**开发模式启动流程：**
```bash
# 终端 1：启动后端
cd backend
npm install  # 首次运行
npm run dev  # 使用 nodemon 自动重启

# 终端 2：启动前端
cd frontend
npm install  # 首次运行
npm run dev  # 启动 Vite 开发服务器
```

**生产模式：**
```bash
# 后端
cd backend
npm start

# 前端
cd frontend
npm run build
npm run preview
```

## 扩展开发指南

### 添加新的爬取功能

1. 在 `crawler.js` 中创建新函数
2. 在 `server.js` 中添加新的 API 路由
3. 在 `CrawlerForm.vue` 中添加对应的 UI 和请求逻辑

### 添加新的数据字段

修改 `crawler.js` 中的返回数据结构，前端会自动接收并可下载。

### 处理分页数据

在 `crawler.js` 中实现循环请求逻辑，合并多页数据后返回。

## 注意事项

⚠️ **安全性：**
- Cookie 包含敏感信息，不要在代码中硬编码
- 不要将用户 Cookie 保存到服务器
- 添加请求频率限制，避免被封禁

⚠️ **合规性：**
- 仅用于个人数据备份
- 遵守 QQ 空间使用条款
- 不要用于商业用途或大规模爬取

⚠️ **错误处理：**
- Cookie 过期时给出明确提示
- 网络错误时重试机制
- QQ 空间 API 变更时的兼容处理

## 待实现功能清单

- [ ] crawler.js 中的具体爬取逻辑
- [ ] 分页爬取支持
- [ ] 评论数据爬取
- [ ] 图片下载功能
- [ ] 进度条显示
- [ ] Cookie 有效性验证
- [ ] 请求频率控制

## Git 提交规范

使用约定式提交（Conventional Commits）：

- `feat:` 新功能
- `fix:` 修复 bug
- `docs:` 文档更新
- `style:` 代码格式调整
- `refactor:` 重构
- `test:` 测试相关
- `chore:` 构建/工具链相关

示例：`feat: 实现说说列表爬取功能`

## 调试技巧

1. **后端调试：** 在 server.js 和 crawler.js 中使用 `console.log` 输出请求和响应
2. **前端调试：** 使用 Vue DevTools 查看组件状态
3. **网络调试：** 使用浏览器开发者工具 Network 标签查看 API 请求
4. **跨域问题：** 确保 Vite 代理配置正确，后端 CORS 中间件已启用

## 常见问题

**Q: 如何获取 QQ 空间的 Cookie？**
A: 登录 QQ 空间 → F12 开发者工具 → Network → 刷新页面 → 找到请求 → 复制 Cookie

**Q: 前端请求后端 404？**
A: 检查后端是否启动、Vite 代理配置是否正确

**Q: Cookie 失效？**
A: QQ 空间 Cookie 会过期，需要重新登录获取

---

**最后更新：** 2025-10-30
**维护者：** Claude

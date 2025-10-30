# Claude 项目开发文档

> 本文档面向 AI 助手，说明项目结构、开发规则和技术约定。

## 项目概述

**项目名称：** QQ空间说说爬虫
**项目类型：** 全栈 Web 应用（前后端分离）
**主要功能：** 通过 Cookie 模拟登录爬取 QQ 空间个人说说数据，导出为 JSON 和 Markdown 格式，打包成 ZIP 文件下载
**实现状态：** ✅ 已完成全部核心功能

## 核心原则

1. **前后端分离架构** - 前端和后端完全独立，通过 HTTP API 通信
2. **使用 HTTP 请求** - 不使用浏览器自动化工具（如 Puppeteer），直接调用 QQ 空间 API
3. **Cookie 认证** - 用户手动提供 Cookie，后端使用 Cookie 发送请求
4. **数据导出** - 爬取结果以 JSON 和 Markdown 两种格式打包成 ZIP 文件下载
5. **请求限速** - 每页请求间隔 10 秒，避免被封禁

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
- **文件打包：** Archiver (ZIP 压缩)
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

**主要接口：**

#### POST /api/crawl
触发爬取任务并返回 ZIP 压缩包

**请求体：**
```json
{
  "cookie": "完整的Cookie字符串（必须包含p_skey）"
}
```

**响应：**
- 成功：返回 `application/zip` 类型的二进制数据
  - Content-Type: `application/zip`
  - Content-Disposition: `attachment; filename="{uin}_{name}_{timestamp}.zip"`
  - ZIP 包含：`{uin}_{name}_{timestamp}.json` 和 `{uin}_{name}_{timestamp}.md`

- 失败：返回 JSON 格式的错误信息
  ```json
  {
    "success": false,
    "message": "错误描述"
  }
  ```

#### GET /health
健康检查接口

**响应：**
```json
{
  "status": "ok"
}
```

### 3. 爬虫逻辑规范（crawler.js）

**核心函数：** `crawlQzoneTalks(cookie)`

**参数：**
- `cookie`: 用户的完整Cookie字符串（必须包含p_skey）

**返回值：** `Promise<{ buffer: Buffer, filename: string }>`

**完整实现流程：**

1. **提取 p_skey 并计算 g_tk**
   ```javascript
   const p_skey = extractPSkey(cookie);  // 从 Cookie 中提取 p_skey
   const g_tk = getGTK(p_skey);          // 使用 DJB hash 算法计算
   ```

2. **发送第一次请求，获取用户信息**
   - API: `https://user.qzone.qq.com/proxy/domain/taotao.qq.com/cgi-bin/emotion_cgi_msglist_v6`
   - 参数：`code_version=1, format=jsonp, need_private_comment=1, pos=0, num=40, g_tk`
   - 获取：`total`（说说总数）、`usrinfo.uin`（QQ号）、`usrinfo.name`（昵称）
   - **注意：** 不需要用户手动输入QQ号，从API响应中自动获取

3. **计算分页并循环爬取**
   - 每页 40 条数据
   - 计算总页数：`Math.ceil(total / 40)`
   - 每次请求间隔 **10 秒**（避免被封禁）
   - 偏移量：`pos = page * 40`（0, 40, 80, ...）

4. **解析 JSONP 响应**
   ```javascript
   // 去掉 _Callback( 和 );
   const jsonStr = jsonpStr.replace(/^_Callback\(/, '').replace(/\);?\s*$/, '');
   return JSON.parse(jsonStr);
   ```

5. **提取数据字段**
   从 `msglist` 数组中提取每条说说：
   - `time`: `formatTime(createTime)` - 格式化为中文时间
   - `content`: 说说内容
   - `pics`: `pic.map(p => p.url3)` - 图片 URL 数组
   - `video`: `video.url3` - 视频 URL
   - `lbs`: `${idname} ${name}` - 位置信息
   - `comments`: 评论列表（递归处理 `list_3` 嵌套回复）

6. **生成文件名**
   ```javascript
   const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
   const baseFilename = `${uin}_${name}_${timestamp}`;
   // 示例：123456_张三_2025-10-30T02-30-00
   ```

7. **生成两种格式文件**
   - **JSON**: `JSON.stringify(allTalks, null, 2)`
   - **Markdown**: `generateMarkdown(allTalks, name)`

8. **打包成 ZIP**
   ```javascript
   const archive = archiver('zip', { zlib: { level: 9 } });
   archive.append(jsonContent, { name: `${baseFilename}.json` });
   archive.append(mdContent, { name: `${baseFilename}.md` });
   archive.finalize();
   ```

**数据结构：**
```javascript
[
  {
    time: "2025年10月30日 18:12:11",    // 中文日期时间格式
    content: "说说内容",
    pics: ["图片URL1", "图片URL2"],     // 可选
    video: "视频URL",                    // 可选
    lbs: "位置名称",                     // 可选
    comments: [                          // 可选
      {
        name: "评论人昵称",              // 评论人名字
        content: "评论内容",
        time: "2025年10月30日 18:13:00",
        replies: [                       // 嵌套回复
          {
            name: "回复人昵称",          // 回复人名字
            content: "回复内容",
            time: "2025年10月30日 18:14:00"
          }
        ]
      }
    ]
  }
]
```

**关键辅助函数：**

- `extractPSkey(cookie)` - 从 Cookie 中提取 p_skey
- `getGTK(p_skey)` - DJB hash 算法计算 g_tk
  ```javascript
  let hash = 5381;
  for (let i = 0; i < p_skey.length; i++) {
    hash += (hash << 5) + p_skey.charCodeAt(i);
  }
  return hash & 0x7fffffff;
  ```
- `parseJSONP(jsonpStr)` - 解析 JSONP 格式
- `sleep(ms)` - 延迟函数（用于请求间隔）
- `formatTime(timestamp, includeTime)` - 时间戳转中文格式
  - 自动识别秒级、毫秒级时间戳或字符串日期
  - includeTime=true: "2025年10月30日 18:12:11"
  - includeTime=false: "2025年10月30日"
- `extractComment(comment)` - 递归提取评论和回复（包含评论人名字）
- `extractTalkData(msg)` - 提取单条说说数据
- `generateMarkdown(talks, username)` - 生成 Markdown 文档

### 4. 前端组件规范

**CrawlerForm.vue 组件职责：**
- 收集用户输入（仅需要Cookie）
- 发送爬取请求到后端
- 显示加载状态和结果
- 自动下载 ZIP 文件

**状态管理：**
```javascript
formData    // 表单数据 { cookie }
loading     // 加载状态
message     // 提示信息
messageType // 消息类型（success/error/info）
```

**下载功能实现：**
```javascript
// 使用 responseType: 'blob' 接收二进制数据
const response = await axios.post('/api/crawl', {
  cookie: formData.value.cookie
}, {
  responseType: 'blob',
  timeout: 600000  // 10分钟超时
});

// 创建下载链接
const blob = new Blob([response.data], { type: 'application/zip' });
const url = URL.createObjectURL(blob);
const link = document.createElement('a');
link.href = url;
link.download = filename; // 从 Content-Disposition 头获取
link.click();
URL.revokeObjectURL(url);
```

**重要说明：**
- 前端不再需要用户输入QQ号/用户名
- 用户信息（uin、name）从Cookie对应的QQ空间账号自动获取
- 只需要一个Cookie输入框即可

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

## 已实现功能清单

- [x] crawler.js 中的完整爬取逻辑
- [x] 分页爬取支持（每页40条，间隔10秒）
- [x] 评论数据爬取（包括嵌套回复）
- [x] g_tk 鉴权计算（DJB hash 算法）
- [x] JSONP 响应解析
- [x] JSON 和 Markdown 双格式导出
- [x] ZIP 文件打包
- [x] 从 usrinfo 提取用户信息
- [x] 文件命名规则（uin_name_timestamp）
- [x] 请求频率控制（10秒间隔）
- [x] Cookie 有效性检查
- [x] 完整的错误处理

## 待优化功能

- [ ] WebSocket 实时进度反馈
- [ ] 支持自定义每页数量和请求间隔
- [ ] 支持下载图片和视频到本地
- [ ] 支持导出为其他格式（PDF、Excel等）
- [ ] 添加数据可视化统计功能
- [ ] 断点续传功能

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

**Q: 需要输入QQ号吗？**
A: 不需要。用户信息（QQ号和昵称）会从Cookie对应的账号自动获取

**Q: 如何获取 QQ 空间的 Cookie？**
A: 登录 QQ 空间 → F12 开发者工具 → Network → 刷新页面 → 找到请求 → 复制 Cookie（必须包含 p_skey）

**Q: 前端请求后端 404？**
A: 检查后端是否启动、Vite 代理配置是否正确

**Q: Cookie 失效？**
A: QQ 空间 Cookie 会过期，需要重新登录获取

**Q: 文件名格式是什么？**
A: `{uin}_{name}_{timestamp}.zip`，例如：`123456789_张三_2025-10-30T02-30-00.zip`

**Q: 如何修改请求间隔？**
A: 修改 `crawler.js:261` 的 `await sleep(10000)` 参数（单位：毫秒）

**Q: 响应数据结构是什么？**
A: 参见上文"爬虫逻辑规范"中的"数据结构"部分

## 关键实现细节速查

### 文件命名规则
- **格式：** `{uin}_{name}_{timestamp}`
- **uin：** 从 `firstPage.usrinfo.uin` 获取
- **name：** 从 `firstPage.usrinfo.name` 获取
- **timestamp：** `new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)`
- **示例：** `123456789_张三_2025-10-30T02-30-00`

### QQ 空间 API
- **URL：** `https://user.qzone.qq.com/proxy/domain/taotao.qq.com/cgi-bin/emotion_cgi_msglist_v6`
- **固定参数：**
  - `code_version: 1`
  - `format: jsonp`
  - `need_private_comment: 1`
- **变化参数：**
  - `pos`: 偏移量（0, 40, 80, ...）
  - `num`: 每页数量（固定 40）
  - `g_tk`: 鉴权参数（从 Cookie 中的 p_skey 计算得出）

### g_tk 计算算法
```javascript
function getGTK(p_skey) {
  let hash = 5381;
  for (let i = 0; i < p_skey.length; i++) {
    hash += (hash << 5) + p_skey.charCodeAt(i);
  }
  return hash & 0x7fffffff;
}
```

### JSONP 解析
```javascript
// 原始响应: _Callback({"code":0,"message":"ok",...});
// 解析方法:
const jsonStr = jsonpStr.replace(/^_Callback\(/, '').replace(/\);?\s*$/, '');
const data = JSON.parse(jsonStr);
```

### 响应数据关键字段
- `code`: 0 表示成功
- `total`: 说说总数
- `usrinfo.uin`: 用户 QQ 号
- `usrinfo.name`: 用户昵称
- `pic[]`: 图片列表（取 `url3`）
- `video[]`: 视频列表（取 `url3`）
- `lbs.idname` + `lbs.name`: 位置信息
- `msglist[]`: 说说列表
  - `createTime`: 发布时间戳（秒或毫秒）
  - `content`: 说说内容
  - `commentlist[]`: 评论列表
    - `name`: 评论人昵称
    - `content`: 评论内容
    - `createTime2`: 评论时间戳
    - `list_3[]`: 嵌套回复（递归处理，结构同上）

### 时间格式化
```javascript
// 支持多种时间戳格式 → 中文格式
function formatTime(timestamp, includeTime = true) {
  // 自动识别秒级时间戳、毫秒时间戳或日期字符串
  // timestamp > 10000000000 视为毫秒，否则视为秒

  // 输出格式：
  // includeTime = true:  "2025年10月30日 18:12:11"
  // includeTime = false: "2025年10月30日"

  const date = new Date(timestamp > 10000000000 ? timestamp : timestamp * 1000);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  if (!includeTime) {
    return `${year}年${month}月${day}日`;
  }

  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  return `${year}年${month}月${day}日 ${hours}:${minutes}:${seconds}`;
}
// 示例输出: 2025年10月30日 18:12:11
```

### 文件结构
- **ZIP 包含：**
  - `{uin}_{name}_{timestamp}.json` - 结构化数据
  - `{uin}_{name}_{timestamp}.md` - Markdown 文档

### 请求头设置
```javascript
headers: {
  'Cookie': cookie,
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Referer': 'https://user.qzone.qq.com/'
}
```

---

**最后更新：** 2025-10-30
**维护者：** Claude

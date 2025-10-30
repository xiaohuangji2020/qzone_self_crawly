import express from 'express';
import cors from 'cors';
import { crawlQzoneTalks } from './crawler.js';

const app = express();
const PORT = 3000;

// 中间件
app.use(cors());
app.use(express.json());

// API 路由：触发爬取
app.post('/api/crawl', async (req, res) => {
  try {
    const { username, cookie } = req.body;

    // 验证必填字段
    if (!username || !cookie) {
      return res.status(400).json({
        success: false,
        message: '用户名和Cookie不能为空'
      });
    }

    console.log(`开始爬取用户 ${username} 的QQ空间说说...`);

    // 调用爬虫函数
    const result = await crawlQzoneTalks(username, cookie);

    // 返回爬取结果
    res.json({
      success: true,
      data: result,
      message: '爬取成功'
    });

  } catch (error) {
    console.error('爬取失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '爬取失败'
    });
  }
});

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`后端服务器运行在 http://localhost:${PORT}`);
});

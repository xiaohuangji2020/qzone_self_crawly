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
    const { cookie } = req.body;

    // 验证必填字段
    if (!cookie) {
      return res.status(400).json({
        success: false,
        message: 'Cookie不能为空'
      });
    }

    console.log('开始爬取QQ空间说说...');

    // 调用爬虫函数，返回 { buffer, filename }
    const result = await crawlQzoneTalks(cookie);

    // 设置响应头，返回zip文件
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(result.filename)}"`);
    res.setHeader('Content-Length', result.buffer.length);

    res.send(result.buffer);
    console.log(`爬取完成，文件已发送: ${result.filename}`);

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

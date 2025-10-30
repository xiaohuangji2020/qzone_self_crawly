import axios from 'axios';
import archiver from 'archiver';
import { Readable } from 'stream';

/**
 * 从Cookie中提取p_skey
 * @param {string} cookie - Cookie字符串
 * @returns {string} p_skey值
 */
function extractPSkey(cookie) {
  const match = cookie.match(/p_skey=([^;]+)/);
  if (!match) {
    throw new Error('Cookie中未找到p_skey，请确保Cookie完整');
  }
  return match[1];
}

/**
 * 计算g_tk（DJB-style hash算法）
 * @param {string} p_skey - p_skey值
 * @returns {number} g_tk值
 */
function getGTK(p_skey) {
  let hash = 5381;
  for (let i = 0; i < p_skey.length; i++) {
    hash += (hash << 5) + p_skey.charCodeAt(i);
  }
  return hash & 0x7fffffff;
}

/**
 * 解析JSONP响应
 * @param {string} jsonpStr - JSONP字符串
 * @returns {Object} 解析后的JSON对象
 */
function parseJSONP(jsonpStr) {
  // 去掉 _Callback( 和 );
  const jsonStr = jsonpStr.replace(/^_Callback\(/, '').replace(/\);?\s*$/, '');
  return JSON.parse(jsonStr);
}

/**
 * 延迟函数
 * @param {number} ms - 延迟毫秒数
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 格式化时间戳
 * @param {number|string} timestamp - 时间戳（秒或毫秒）或日期字符串
 * @param {boolean} includeTime - 是否包含时间部分，默认true
 * @returns {string} 格式化后的时间字符串，如：2025年10月30日 18:12:11
 */
function formatTime(timestamp, includeTime = true) {
  if (!timestamp) return '';

  let date;

  // 处理不同的时间戳格式
  if (typeof timestamp === 'string') {
    return timestamp;
  } else if (typeof timestamp === 'number') {
    // 判断是秒还是毫秒（毫秒的时间戳通常大于 10000000000）
    if (timestamp > 10000000000) {
      date = new Date(timestamp); // 毫秒
    } else {
      date = new Date(timestamp * 1000); // 秒
    }
  } else {
    return '';
  }

  // 检查日期是否有效
  if (isNaN(date.getTime())) {
    return '';
  }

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

/**
 * 提取评论数据（递归处理嵌套回复）
 * @param {Object} comment - 评论对象
 * @returns {Object} 格式化后的评论
 */
function extractComment(comment) {
  const result = {
    name: comment.name || '匿名',
    content: (comment.content || '').replace(/^@\{[^}]*\}\s*/, ''),
    time: formatTime(comment.createTime2 || comment.createTime)
  };

  // 处理嵌套的回复（list_3）
  if (comment.list_3 && comment.list_3.length > 0) {
    result.replies = comment.list_3.map(reply => extractComment(reply));
  }

  return result;
}

/**
 * 提取单条说说的数据
 * @param {Object} msg - 原始说说对象
 * @returns {Object} 格式化后的说说
 */
function extractTalkData(msg) {
  const talk = {
    time: formatTime(msg.createTime),
    content: msg.content || ''
  };

  // 图片
  if (msg.pic && msg.pic.length > 0) {
    talk.pics = msg.pic.map(p => p.url3 || p.url2 || p.url1).filter(Boolean);
  }

  // 视频
  if (msg.video && msg.video.length > 0) {
    talk.videos = msg.video.map(v => v.url3).filter(Boolean);
  }

  // 定位信息
  if (msg.lbs && (msg.lbs.idname || msg.lbs.name)) {
    talk.lbs = `${msg.lbs.idname || ''} ${msg.lbs.name || ''}`.trim();
  }

  // 评论列表
  if (msg.commentlist && msg.commentlist.length > 0) {
    talk.comments = msg.commentlist.map(comment => extractComment(comment));
  }

  return talk;
}

/**
 * 请求单页说说数据
 * @param {string} cookie - Cookie字符串
 * @param {number} g_tk - g_tk值
 * @param {number} pos - 偏移量
 * @param {number} num - 每页数量
 * @returns {Promise<Object>} 响应数据
 */
async function fetchTalksPage(cookie, g_tk, pos, num) {
  const url = 'https://user.qzone.qq.com/proxy/domain/taotao.qq.com/cgi-bin/emotion_cgi_msglist_v6';

  const params = {
    code_version: 1,
    format: 'jsonp',
    need_private_comment: 1,
    pos: pos,
    num: num,
    g_tk: g_tk
  };

  try {
    const response = await axios.get(url, {
      params,
      headers: {
        'Cookie': cookie,
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': 'https://user.qzone.qq.com/'
      }
    });

    return parseJSONP(response.data);
  } catch (error) {
    throw new Error(`请求第${pos}条数据失败: ${error.message}`);
  }
}

/**
 * 生成Markdown内容
 * @param {Array} talks - 说说列表
 * @param {string} username - 用户名
 * @returns {string} Markdown内容
 */
function generateMarkdown(talks, username) {
  let md = `# QQ空间说说备份\n\n`;
  md += `**用户：** ${username}\n`;
  md += `**导出时间：** ${formatTime(Date.now())}\n`;
  md += `**说说总数：** ${talks.length}\n\n`;
  md += `---\n\n`;

  talks.forEach((talk, index) => {
    md += `## ${index + 1}. ${talk.time}\n\n`;

    if (talk.content) {
      md += `${talk.content}\n\n`;
    }

    if (talk.pics && talk.pics.length > 0) {
      md += `**图片：**\n`;
      talk.pics.forEach(pic => {
        md += `- ![图片](${pic})\n`;
      });
      md += `\n`;
    }

    if (talk.videos && talk.videos.length > 0) {
      md += `**视频：**\n`;
      talk.videos.forEach(video => {
        md += `- ![视频](${video})\n`;
      });
      md += `\n`;
    }

    if (talk.lbs) {
      md += `**位置：** ${talk.lbs}\n\n`;
    }

    if (talk.comments && talk.comments.length > 0) {
      md += `**评论 (${talk.comments.length})：**\n\n`;
      talk.comments.forEach((comment, idx) => {
        md += `${idx + 1}. **${comment.name}：** ${comment.content} _(${comment.time})_\n`;

        // 递归显示回复
        if (comment.replies && comment.replies.length > 0) {
          comment.replies.forEach(reply => {
            md += `   - **${reply.name}：** ${reply.content} _(${reply.time})_\n`;
          });
        }
      });
      md += `\n`;
    }

    md += `---\n\n`;
  });

  return md;
}

/**
 * 爬取QQ空间说说
 * @param {string} cookie - 用户的Cookie
 * @returns {Promise<Object>} { buffer: Buffer, filename: string }
 */
export async function crawlQzoneTalks(cookie) {
  try {
    console.log('开始爬取...');

    // 1. 提取p_skey并计算g_tk
    const p_skey = extractPSkey(cookie);
    const g_tk = getGTK(p_skey);
    console.log(`g_tk: ${g_tk}`);

    // 2. 第一次请求，获取总数和用户信息
    const pageSize = 40;
    const firstPage = await fetchTalksPage(cookie, g_tk, 0, pageSize);

    if (firstPage.code !== 0) {
      throw new Error(firstPage.message || '请求失败，可能Cookie已过期');
    }

    // 提取用户信息
    const uin = firstPage.usrinfo?.uin || 'unknown';
    const name = firstPage.usrinfo?.name || 'user';
    console.log(`用户信息: uin=${uin}, name=${name}`);

    const total = firstPage.total || 0;
    console.log(`说说总数: ${total}`);

    if (total === 0) {
      throw new Error('没有找到说说数据');
    }

    // 3. 计算需要请求的次数
    const totalPages = Math.ceil(total / pageSize);
    console.log(`需要请求 ${totalPages} 页`);

    // 4. 收集所有说说
    let allTalks = [];

    // 处理第一页数据
    if (firstPage.msglist && firstPage.msglist.length > 0) {
      allTalks = firstPage.msglist.map(msg => extractTalkData(msg));
    }

    // 5. 分页爬取剩余数据（间隔10秒）
    for (let page = 1; page < totalPages; page++) {
      const pos = page * pageSize;
      console.log(`[${uin}] 等待10秒后请求第 ${page + 1}/${totalPages} 页 (pos=${pos})...`);

      await sleep(10000); // 延迟10秒

      const pageData = await fetchTalksPage(cookie, g_tk, pos, pageSize);

      if (pageData.msglist && pageData.msglist.length > 0) {
        const talks = pageData.msglist.map(msg => extractTalkData(msg));
        allTalks.push(...talks);
        console.log(`[${uin}] 已获取 ${allTalks.length}/${total} 条说说`);
      }
    }

    console.log(`[${uin}] 爬取完成，共 ${allTalks.length} 条说说`);

    // 6. 生成文件名（格式：uin_name_timestamp）
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const baseFilename = `${uin}_${name}_${timestamp}`;
    const zipFilename = `${baseFilename}.zip`;

    // 7. 生成JSON和Markdown文件
    const jsonContent = JSON.stringify(allTalks, null, 2);
    const mdContent = generateMarkdown(allTalks, name);

    // 8. 创建压缩包
    const buffer = await new Promise((resolve, reject) => {
      const archive = archiver('zip', { zlib: { level: 9 } });
      const chunks = [];

      archive.on('data', chunk => chunks.push(chunk));
      archive.on('end', () => {
        console.log(`[${uin}] 压缩包创建完成`);
        resolve(Buffer.concat(chunks));
      });
      archive.on('error', reject);

      // 添加文件到压缩包（使用新的文件名格式）
      archive.append(jsonContent, { name: `${baseFilename}.json` });
      archive.append(mdContent, { name: `${baseFilename}.md` });

      archive.finalize();
    });

    return {
      buffer,
      filename: zipFilename
    };

  } catch (error) {
    console.error('爬取过程出错:', error);
    throw new Error('爬取失败: ' + error.message);
  }
}

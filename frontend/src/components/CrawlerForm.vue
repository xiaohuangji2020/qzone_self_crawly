<template>
  <div class="crawler-form">
    <div class="form-group">
      <label for="cookie">Cookie</label>
      <textarea
        id="cookie"
        v-model="formData.cookie"
        rows="6"
        placeholder="请输入完整的Cookie（从浏览器开发者工具中获取，必须包含p_skey）"
        :disabled="loading"
      ></textarea>
      <div class="hint">
        提示：登录QQ空间后，按F12打开开发者工具，在Network标签中找到请求，复制完整的Cookie
      </div>
    </div>

    <button
      class="submit-btn"
      @click="handleCrawl"
      :disabled="loading || !formData.cookie"
    >
      {{ loading ? '爬取中...' : '开始爬取' }}
    </button>

    <div v-if="message" :class="['message', messageType]">
      {{ message }}
    </div>

    <div v-if="loading" class="progress-info">
      <p>说说数量较多时可能需要较长时间，请耐心等待...</p>
      <p>每页数据间隔10秒，避免请求过快被封禁</p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import axios from 'axios'

const formData = ref({
  cookie: ''
})

const loading = ref(false)
const message = ref('')
const messageType = ref('info')

const handleCrawl = async () => {
  loading.value = true
  message.value = '正在爬取，请稍候...'
  messageType.value = 'info'

  try {
    // 发送请求，responseType设置为blob以接收二进制数据
    const response = await axios.post('/api/crawl', {
      cookie: formData.value.cookie
    }, {
      responseType: 'blob',
      timeout: 600000  // 10分钟超时
    })

    // 检查响应类型，如果是JSON说明出错了
    if (response.data.type === 'application/json') {
      const text = await response.data.text()
      const errorData = JSON.parse(text)
      message.value = errorData.message || '爬取失败'
      messageType.value = 'error'
      return
    }

    // 获取文件名（从响应头中获取，或使用默认名称）
    const contentDisposition = response.headers['content-disposition']
    let filename = `qzone_talks_${Date.now()}.zip`

    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename="?(.+)"?/)
      if (filenameMatch) {
        filename = filenameMatch[1]
      }
    }

    // 创建下载链接
    const blob = new Blob([response.data], { type: 'application/zip' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)

    message.value = '爬取成功！文件已开始下载'
    messageType.value = 'success'

  } catch (error) {
    console.error('爬取出错:', error)

    // 尝试解析错误响应
    if (error.response?.data) {
      try {
        if (error.response.data instanceof Blob) {
          const text = await error.response.data.text()
          const errorData = JSON.parse(text)
          message.value = errorData.message || '爬取失败'
        } else {
          message.value = error.response.data.message || '爬取失败'
        }
      } catch {
        message.value = '爬取失败，请检查Cookie是否有效'
      }
    } else {
      message.value = '网络错误，请检查后端服务是否运行'
    }

    messageType.value = 'error'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.crawler-form {
  width: 100%;
}

.form-group {
  margin-bottom: 24px;
}

label {
  display: block;
  font-weight: 600;
  margin-bottom: 8px;
  color: #333;
}

input,
textarea {
  width: 100%;
  padding: 12px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.3s;
}

input:focus,
textarea:focus {
  outline: none;
  border-color: #667eea;
}

input:disabled,
textarea:disabled {
  background-color: #f5f5f5;
  cursor: not-allowed;
}

textarea {
  resize: vertical;
  font-family: monospace;
}

.hint {
  margin-top: 6px;
  font-size: 12px;
  color: #666;
}

.submit-btn {
  width: 100%;
  padding: 14px;
  font-size: 16px;
  font-weight: 600;
  color: white;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.submit-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

.submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

.message {
  margin-top: 20px;
  padding: 12px;
  border-radius: 8px;
  text-align: center;
}

.message.success {
  background-color: #d4edda;
  color: #155724;
  border: 1px solid #c3e6cb;
}

.message.error {
  background-color: #f8d7da;
  color: #721c24;
  border: 1px solid #f5c6cb;
}

.message.info {
  background-color: #d1ecf1;
  color: #0c5460;
  border: 1px solid #bee5eb;
}

.progress-info {
  margin-top: 20px;
  padding: 16px;
  background-color: #fff3cd;
  border: 1px solid #ffeaa7;
  border-radius: 8px;
  color: #856404;
}

.progress-info p {
  margin: 6px 0;
  font-size: 14px;
}
</style>

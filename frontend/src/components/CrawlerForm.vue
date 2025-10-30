<template>
  <div class="crawler-form">
    <div class="form-group">
      <label for="username">QQ号/用户名</label>
      <input
        id="username"
        v-model="formData.username"
        type="text"
        placeholder="请输入QQ号或用户名"
        :disabled="loading"
      />
    </div>

    <div class="form-group">
      <label for="cookie">Cookie</label>
      <textarea
        id="cookie"
        v-model="formData.cookie"
        rows="5"
        placeholder="请输入完整的Cookie（从浏览器开发者工具中获取）"
        :disabled="loading"
      ></textarea>
      <div class="hint">
        提示：登录QQ空间后，按F12打开开发者工具，在Network标签中找到请求，复制Cookie
      </div>
    </div>

    <button
      class="submit-btn"
      @click="handleCrawl"
      :disabled="loading || !formData.username || !formData.cookie"
    >
      {{ loading ? '爬取中...' : '开始爬取' }}
    </button>

    <div v-if="message" :class="['message', messageType]">
      {{ message }}
    </div>

    <div v-if="crawlResult" class="result-section">
      <h3>爬取成功！</h3>
      <div class="result-info">
        <p>用户名: {{ crawlResult.username }}</p>
        <p>爬取时间: {{ crawlResult.crawlTime }}</p>
        <p>说说数量: {{ crawlResult.talks.length }}</p>
      </div>
      <button class="download-btn" @click="downloadJSON">
        下载JSON文件
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import axios from 'axios'

const formData = ref({
  username: '',
  cookie: ''
})

const loading = ref(false)
const message = ref('')
const messageType = ref('info')
const crawlResult = ref(null)

const handleCrawl = async () => {
  loading.value = true
  message.value = ''
  crawlResult.value = null

  try {
    const response = await axios.post('/api/crawl', {
      username: formData.value.username,
      cookie: formData.value.cookie
    })

    if (response.data.success) {
      crawlResult.value = response.data.data
      message.value = '爬取成功！'
      messageType.value = 'success'
    } else {
      message.value = response.data.message || '爬取失败'
      messageType.value = 'error'
    }
  } catch (error) {
    console.error('爬取出错:', error)
    message.value = error.response?.data?.message || '网络错误，请检查后端服务是否运行'
    messageType.value = 'error'
  } finally {
    loading.value = false
  }
}

const downloadJSON = () => {
  if (!crawlResult.value) return

  const dataStr = JSON.stringify(crawlResult.value, null, 2)
  const blob = new Blob([dataStr], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `qzone_talks_${crawlResult.value.username}_${Date.now()}.json`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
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

.submit-btn,
.download-btn {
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

.submit-btn:hover:not(:disabled),
.download-btn:hover {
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

.result-section {
  margin-top: 30px;
  padding: 20px;
  background-color: #f8f9fa;
  border-radius: 8px;
}

.result-section h3 {
  color: #667eea;
  margin-bottom: 16px;
}

.result-info {
  margin-bottom: 20px;
}

.result-info p {
  margin: 8px 0;
  color: #555;
}

.download-btn {
  margin-top: 12px;
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
}
</style>

<template>
  <div class="markdown-preview">
    <div class="upload-section">
      <div class="upload-area" :class="{ 'dragging': isDragging }"
           @drop.prevent="handleDrop"
           @dragover.prevent="isDragging = true"
           @dragleave.prevent="isDragging = false">
        <input
          type="file"
          ref="fileInput"
          @change="handleFileSelect"
          accept=".md,.markdown"
          style="display: none"
        />
        <div class="upload-content">
          <svg class="upload-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="17 8 12 3 7 8"></polyline>
            <line x1="12" y1="3" x2="12" y2="15"></line>
          </svg>
          <p class="upload-text">拖拽 Markdown 文件到这里，或</p>
          <button @click="$refs.fileInput.click()" class="select-btn">选择文件</button>
          <p class="upload-hint">支持 .md 和 .markdown 格式</p>
        </div>
      </div>

      <div v-if="fileName" class="file-info">
        <span class="file-name">当前文件：{{ fileName }}</span>
        <button @click="clearFile" class="clear-btn">清除</button>
      </div>
    </div>

    <div v-if="error" class="error-message">
      {{ error }}
    </div>

    <div v-if="htmlContent" class="preview-section">
      <div class="preview-header">
        <h2>预览</h2>
        <div class="preview-actions">
          <button @click="copyMarkdown" class="action-btn" title="复制原始内容">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
            {{ copyButtonText }}
          </button>
        </div>
      </div>
      <div class="markdown-content" v-html="htmlContent"></div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { marked } from 'marked'

const fileInput = ref(null)
const fileName = ref('')
const markdownContent = ref('')
const error = ref('')
const isDragging = ref(false)
const copyButtonText = ref('复制')

// 配置 marked
marked.setOptions({
  breaks: true,
  gfm: true,
  headerIds: true,
  mangle: false
})

// 计算 HTML 内容
const htmlContent = computed(() => {
  if (!markdownContent.value) return ''
  try {
    return marked.parse(markdownContent.value)
  } catch (err) {
    error.value = '解析 Markdown 失败：' + err.message
    return ''
  }
})

// 处理文件选择
const handleFileSelect = (event) => {
  const file = event.target.files[0]
  if (file) {
    readFile(file)
  }
}

// 处理拖拽上传
const handleDrop = (event) => {
  isDragging.value = false
  const file = event.dataTransfer.files[0]
  if (file) {
    // 检查文件类型
    if (!file.name.endsWith('.md') && !file.name.endsWith('.markdown')) {
      error.value = '请上传 .md 或 .markdown 格式的文件'
      return
    }
    readFile(file)
  }
}

// 读取文件内容
const readFile = (file) => {
  error.value = ''
  fileName.value = file.name

  const reader = new FileReader()
  reader.onload = (e) => {
    markdownContent.value = e.target.result
  }
  reader.onerror = () => {
    error.value = '读取文件失败，请重试'
  }
  reader.readAsText(file, 'UTF-8')
}

// 清除文件
const clearFile = () => {
  fileName.value = ''
  markdownContent.value = ''
  error.value = ''
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

// 复制 Markdown 内容
const copyMarkdown = async () => {
  try {
    await navigator.clipboard.writeText(markdownContent.value)
    copyButtonText.value = '已复制'
    setTimeout(() => {
      copyButtonText.value = '复制'
    }, 2000)
  } catch (err) {
    error.value = '复制失败，请手动复制'
  }
}
</script>

<style scoped>
.markdown-preview {
  width: 100%;
}

.upload-section {
  margin-bottom: 30px;
}

.upload-area {
  border: 3px dashed #d0d0d0;
  border-radius: 12px;
  padding: 60px 20px;
  text-align: center;
  background-color: #fafafa;
  transition: all 0.3s;
  cursor: pointer;
}

.upload-area.dragging {
  border-color: #667eea;
  background-color: #f0f4ff;
}

.upload-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.upload-icon {
  width: 64px;
  height: 64px;
  color: #999;
}

.upload-text {
  font-size: 16px;
  color: #666;
  margin: 0;
}

.upload-hint {
  font-size: 13px;
  color: #999;
  margin: 0;
}

.select-btn {
  padding: 10px 24px;
  font-size: 15px;
  font-weight: 600;
  color: white;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.select-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

.file-info {
  margin-top: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background-color: #f0f4ff;
  border-radius: 8px;
}

.file-name {
  font-size: 14px;
  color: #333;
  font-weight: 500;
}

.clear-btn {
  padding: 6px 16px;
  font-size: 13px;
  color: #666;
  background-color: white;
  border: 1px solid #d0d0d0;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.clear-btn:hover {
  border-color: #999;
  color: #333;
}

.error-message {
  padding: 12px 16px;
  background-color: #fff3f3;
  border: 1px solid #ffcccc;
  border-radius: 8px;
  color: #cc0000;
  margin-bottom: 20px;
}

.preview-section {
  border: 1px solid #e0e0e0;
  border-radius: 12px;
  overflow: hidden;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background-color: #f8f8f8;
  border-bottom: 1px solid #e0e0e0;
}

.preview-header h2 {
  margin: 0;
  font-size: 18px;
  color: #333;
}

.preview-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  font-size: 13px;
  color: #666;
  background-color: white;
  border: 1px solid #d0d0d0;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn svg {
  width: 16px;
  height: 16px;
}

.action-btn:hover {
  border-color: #667eea;
  color: #667eea;
}

.markdown-content {
  padding: 30px;
  background-color: white;
  min-height: 200px;
  max-height: 800px;
  overflow-y: auto;
}

/* Markdown 内容样式 */
.markdown-content :deep(h1) {
  font-size: 32px;
  font-weight: 700;
  margin: 24px 0 16px 0;
  padding-bottom: 12px;
  border-bottom: 2px solid #e0e0e0;
  color: #222;
}

.markdown-content :deep(h2) {
  font-size: 26px;
  font-weight: 600;
  margin: 20px 0 14px 0;
  padding-bottom: 10px;
  border-bottom: 1px solid #e8e8e8;
  color: #333;
}

.markdown-content :deep(h3) {
  font-size: 22px;
  font-weight: 600;
  margin: 18px 0 12px 0;
  color: #444;
}

.markdown-content :deep(h4) {
  font-size: 18px;
  font-weight: 600;
  margin: 16px 0 10px 0;
  color: #555;
}

.markdown-content :deep(h5),
.markdown-content :deep(h6) {
  font-size: 16px;
  font-weight: 600;
  margin: 14px 0 8px 0;
  color: #666;
}

.markdown-content :deep(p) {
  margin: 12px 0;
  line-height: 1.7;
  color: #444;
}

.markdown-content :deep(ul),
.markdown-content :deep(ol) {
  margin: 12px 0;
  padding-left: 28px;
  line-height: 1.7;
}

.markdown-content :deep(li) {
  margin: 6px 0;
}

.markdown-content :deep(blockquote) {
  margin: 16px 0;
  padding: 12px 20px;
  border-left: 4px solid #667eea;
  background-color: #f8f9ff;
  color: #555;
}

.markdown-content :deep(code) {
  padding: 2px 6px;
  background-color: #f5f5f5;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 0.9em;
  color: #d63384;
}

.markdown-content :deep(pre) {
  margin: 16px 0;
  padding: 16px;
  background-color: #2d2d2d;
  border-radius: 8px;
  overflow-x: auto;
}

.markdown-content :deep(pre code) {
  padding: 0;
  background-color: transparent;
  border: none;
  color: #f8f8f2;
  font-size: 14px;
}

.markdown-content :deep(a) {
  color: #667eea;
  text-decoration: none;
  transition: color 0.2s;
}

.markdown-content :deep(a:hover) {
  color: #764ba2;
  text-decoration: underline;
}

.markdown-content :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  margin: 16px 0;
}

.markdown-content :deep(table) {
  border-collapse: collapse;
  width: 100%;
  margin: 16px 0;
}

.markdown-content :deep(th),
.markdown-content :deep(td) {
  border: 1px solid #e0e0e0;
  padding: 10px 14px;
  text-align: left;
}

.markdown-content :deep(th) {
  background-color: #f8f8f8;
  font-weight: 600;
}

.markdown-content :deep(tr:nth-child(even)) {
  background-color: #fafafa;
}

.markdown-content :deep(hr) {
  margin: 24px 0;
  border: none;
  border-top: 2px solid #e0e0e0;
}
</style>

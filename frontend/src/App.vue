<template>
  <div id="app">
    <header>
      <h1>QQ空间说说爬虫</h1>
      <nav class="tabs">
        <button
          :class="['tab', { active: activeTab === 'crawler' }]"
          @click="activeTab = 'crawler'"
        >
          数据爬取
        </button>
        <button
          :class="['tab', { active: activeTab === 'preview' }]"
          @click="activeTab = 'preview'"
        >
          Markdown预览
        </button>
      </nav>
    </header>
    <main>
      <CrawlerForm v-if="activeTab === 'crawler'" />
      <MarkdownPreview v-if="activeTab === 'preview'" />
    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import CrawlerForm from './components/CrawlerForm.vue'
import MarkdownPreview from './components/MarkdownPreview.vue'

const activeTab = ref('crawler')
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
  padding: 20px;
}

#app {
  max-width: 900px;
  margin: 0 auto;
}

header {
  text-align: center;
  color: white;
  margin-bottom: 40px;
}

header h1 {
  font-size: 2.5rem;
  font-weight: 700;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
  margin-bottom: 20px;
}

.tabs {
  display: flex;
  justify-content: center;
  gap: 12px;
}

.tab {
  padding: 10px 24px;
  font-size: 15px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.8);
  background-color: rgba(255, 255, 255, 0.1);
  border: 2px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  backdrop-filter: blur(10px);
}

.tab:hover {
  background-color: rgba(255, 255, 255, 0.2);
  color: white;
}

.tab.active {
  background-color: white;
  color: #667eea;
  border-color: white;
}

main {
  background: white;
  border-radius: 12px;
  padding: 30px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}
</style>

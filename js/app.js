/**
 * 儿童识字小报生成器 - 主应用逻辑
 * 整合UI交互、提示词生成和API调用
 */
class App {
    constructor() {
        this.promptGenerator = new PromptGenerator();
        this.apiClient = new ApiClient();
        this.isGenerating = false;

        // 初始化
        this.init();
    }

    /**
     * 初始化应用
     */
    init() {
        this.bindEvents();
        this.loadSavedApiKey();
        this.showSection('input-section');
    }

    /**
     * 绑定事件监听器
     */
    bindEvents() {
        // 表单提交事件
        const form = document.getElementById('generationForm');
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleGenerate();
        });

        // 重试按钮
        const retryBtn = document.getElementById('retryBtn');
        if (retryBtn) {
            retryBtn.addEventListener('click', () => {
                this.showSection('input-section');
            });
        }

        // 重新生成按钮
        const regenerateBtn = document.getElementById('regenerateBtn');
        if (regenerateBtn) {
            regenerateBtn.addEventListener('click', () => {
                this.handleGenerate();
            });
        }

        // API密钥输入框变化时保存
        const apiKeyInput = document.getElementById('apiKey');
        if (apiKeyInput) {
            apiKeyInput.addEventListener('blur', () => {
                this.saveApiKey(apiKeyInput.value);
            });
        }

        // 图片预览功能
        this.bindImagePreviewEvents();

        // 回车键快捷键
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && e.ctrlKey && !this.isGenerating) {
                this.handleGenerate();
            }
        });
    }

    /**
     * 绑定图片预览相关事件
     */
    bindImagePreviewEvents() {
        const resultImage = document.getElementById('resultImage');
        const modal = document.getElementById('imagePreviewModal');
        const modalImage = document.getElementById('modalImage');
        const closeBtn = document.querySelector('.image-preview-close');

        // 点击图片打开预览
        if (resultImage) {
            resultImage.addEventListener('click', (e) => {
                if (resultImage.src && resultImage.naturalWidth > 0) {
                    this.openImagePreview(resultImage.src);
                }
            });
        }

        // 点击关闭按钮关闭预览
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                this.closeImagePreview();
            });
        }

        // 点击背景关闭预览
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeImagePreview();
                }
            });
        }

        // ESC键关闭预览
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeImagePreview();
            }
        });
    }

    /**
     * 打开图片预览
     * @param {string} imageSrc - 图片URL
     */
    openImagePreview(imageSrc) {
        const modal = document.getElementById('imagePreviewModal');
        const modalImage = document.getElementById('modalImage');

        if (modal && modalImage) {
            modalImage.src = imageSrc;
            modal.style.display = 'flex';
            document.body.style.overflow = 'hidden'; // 防止背景滚动
        }
    }

    /**
     * 关闭图片预览
     */
    closeImagePreview() {
        const modal = document.getElementById('imagePreviewModal');
        const modalImage = document.getElementById('modalImage');

        if (modal && modalImage) {
            modal.style.display = 'none';
            modalImage.src = '';
            document.body.style.overflow = ''; // 恢复滚动
        }
    }

    /**
     * 处理生成请求
     */
    async handleGenerate() {
        if (this.isGenerating) {
            return;
        }

        // 获取表单数据
        const formData = this.getFormData();

        // 验证输入
        const validation = this.validateInputs(formData);
        if (!validation.isValid) {
            this.showError(validation.errors.join('\n'));
            return;
        }

        // 验证API密钥
        const apiKeyValidation = this.apiClient.validateApiKey(formData.apiKey);
        if (!apiKeyValidation.isValid) {
            this.showError(apiKeyValidation.error);
            return;
        }

        // 开始生成流程
        this.isGenerating = true;
        this.setGenerateButtonLoading(true);

        try {
            // 1. 生成提示词
            this.showProgress('正在生成专业提示词...', 10);
            await new Promise(resolve => setTimeout(resolve, 500)); // 添加小延迟确保UI更新
            const prompt = this.promptGenerator.generatePrompt(formData.theme, formData.title);

            // 2. 调用API生成图像
            this.showProgress('正在调用AI生成图像...', 30);
            await new Promise(resolve => setTimeout(resolve, 500)); // 添加小延迟确保UI更新

            const result = await this.apiClient.generateImage(
                formData.apiKey,
                prompt,
                {
                    aspectRatio: formData.aspectRatio,
                    resolution: formData.resolution
                },
                (progress) => {
                    this.handleApiProgress(progress);
                }
            );

            if (result.success) {
                // 3. 显示结果
                this.showProgress('图像生成完成，正在展示结果...', 100);
                await new Promise(resolve => setTimeout(resolve, 500)); // 添加小延迟确保UI更新
                this.showResult(prompt, result.resultUrls);
            } else {
                throw new Error(result.error);
            }

        } catch (error) {
            this.showError(error.message);
        } finally {
            this.isGenerating = false;
            this.setGenerateButtonLoading(false);
        }
    }

    /**
     * 处理API进度回调
     * @param {object} progress - 进度信息
     */
    handleApiProgress(progress) {
        let progressPercentage = 30;
        let progressMessage = progress.message;

        switch (progress.step) {
            case 'create':
                progressPercentage = 20;
                break;
            case 'poll':
                switch (progress.state) {
                    case 'waiting':
                        progressPercentage = 40;
                        break;
                    case 'running':
                        progressPercentage = 60;
                        break;
                    case 'success':
                        progressPercentage = 90;
                        break;
                }
                break;
        }

        this.showProgress(progressMessage, progressPercentage);

        // 如果有任务ID，显示详细信息
        if (progress.taskId) {
            this.updateProgressDetails(progress);
        }
    }

    /**
     * 获取表单数据
     * @returns {object} 表单数据
     */
    getFormData() {
        return {
            apiKey: document.getElementById('apiKey').value.trim(),
            theme: document.getElementById('theme').value.trim(),
            title: document.getElementById('title').value.trim(),
            aspectRatio: document.getElementById('aspectRatio').value,
            resolution: document.getElementById('resolution').value
        };
    }

    /**
     * 验证输入数据
     * @param {object} data - 输入数据
     * @returns {object} 验证结果
     */
    validateInputs(data) {
        const errors = [];

        // 验证主题和标题
        const promptValidation = this.promptGenerator.validateInput(data.theme, data.title);
        if (!promptValidation.isValid) {
            errors.push(...promptValidation.errors);
        }

        // 验证提示词长度
        const prompt = this.promptGenerator.generatePrompt(data.theme, data.title);
        const promptLengthValidation = this.apiClient.validatePrompt(prompt);
        if (!promptLengthValidation.isValid) {
            errors.push(promptLengthValidation.error);
        }

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    /**
     * 设置生成按钮的加载状态
     * @param {boolean} isLoading - 是否加载中
     */
    setGenerateButtonLoading(isLoading) {
        const btn = document.getElementById('generateBtn');
        const btnText = btn.querySelector('.btn-text');
        const btnLoading = btn.querySelector('.btn-loading');

        if (isLoading) {
            btn.disabled = true;
            btnText.style.display = 'none';
            btnLoading.style.display = 'inline-flex';
        } else {
            btn.disabled = false;
            btnText.style.display = 'inline-flex';
            btnLoading.style.display = 'none';
        }
    }

    /**
     * 显示进度
     * @param {string} message - 进度消息
     * @param {number} percentage - 进度百分比
     */
    showProgress(message, percentage) {
        this.showSection('progress-section');

        const progressText = document.getElementById('progressText');
        const progressFill = document.getElementById('progressFill');

        if (progressText) {
            progressText.textContent = message;
        }

        if (progressFill) {
            progressFill.style.width = `${percentage}%`;
        }
    }

    /**
     * 更新进度详细信息
     * @param {object} progress - 进度信息
     */
    updateProgressDetails(progress) {
        const progressDetails = document.getElementById('progressDetails');
        if (progressDetails && progress.attempts) {
            progressDetails.innerHTML = `
                <div>尝试次数: ${progress.attempts}</div>
                <div>任务状态: ${progress.state}</div>
                ${progress.taskId ? `<div>任务ID: ${progress.taskId}</div>` : ''}
            `;
        }
    }

    /**
     * 显示生成结果
     * @param {string} prompt - 生成的提示词
     * @param {array} imageUrls - 图片URL列表
     */
    async showResult(prompt, imageUrls) {
        this.showSection('result-section');

        // 显示提示词
        const promptPreview = document.getElementById('promptPreview');
        if (promptPreview) {
            promptPreview.textContent = prompt;
        }

        // 显示图片
        if (imageUrls && imageUrls.length > 0) {
            const resultImage = document.getElementById('resultImage');
            const downloadBtn = document.getElementById('downloadBtn');
            const imageContainer = document.getElementById('imageContainer');

            // 显示加载状态
            if (imageContainer) {
                imageContainer.classList.add('loading');
            }

            if (resultImage) {
                resultImage.src = imageUrls[0];

                // 使用Promise包装图片加载
                try {
                    await this.loadImage(resultImage);
                    console.log('图片加载完成');

                    // 移除加载状态
                    if (imageContainer) {
                        imageContainer.classList.remove('loading');
                        imageContainer.classList.add('loaded');
                    }

                    // 显示图片信息和操作按钮
                    this.showImageInfo(imageUrls[0]);

                } catch (error) {
                    console.error('图片加载失败:', error);
                    if (imageContainer) {
                        imageContainer.classList.remove('loading');
                    }
                    this.showError('图片加载失败，请检查网络连接或稍后重试');
                    return;
                }
            }

            // 设置下载功能
            if (downloadBtn && imageUrls[0]) {
                downloadBtn.href = imageUrls[0];
                // 设置下载文件名
                const formData = this.getFormData();
                const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
                const filename = `${formData.theme}_${formData.title}_${timestamp}.png`;
                downloadBtn.download = filename;

                // 增强下载按钮功能
                downloadBtn.onclick = (e) => {
                    this.downloadImage(imageUrls[0], filename);
                    e.preventDefault();
                };
            }
        } else {
            this.showError('生成完成但未获取到图片');
        }
    }

    /**
     * 加载图片的Promise包装
     * @param {HTMLImageElement} img - 图片元素
     * @returns {Promise}
     */
    loadImage(img) {
        return new Promise((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error('图片加载失败'));

            // 如果图片已经加载完成
            if (img.complete && img.naturalWidth > 0) {
                resolve();
            }
        });
    }

    /**
     * 显示图片信息
     * @param {string} imageUrl - 图片URL
     */
    showImageInfo(imageUrl) {
        const resultImage = document.getElementById('resultImage');
        if (!resultImage) return;

        // 获取图片尺寸信息
        const info = document.createElement('div');
        info.className = 'image-info';
        info.innerHTML = `
            <div class="image-details">
                <span>尺寸: ${resultImage.naturalWidth} × ${resultImage.naturalHeight}px</span>
                <span>生成时间: ${new Date().toLocaleString('zh-CN')}</span>
            </div>
        `;

        // 添加到图片容器
        const imageContainer = document.getElementById('imageContainer');
        const existingInfo = imageContainer.querySelector('.image-info');
        if (existingInfo) {
            existingInfo.remove();
        }
        imageContainer.appendChild(info);
    }

    /**
     * 下载图片
     * @param {string} url - 图片URL
     * @param {string} filename - 文件名
     */
    async downloadImage(url, filename) {
        try {
            // 方法1: 直接下载（适用于同源图片）
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            // 如果直接下载失败，尝试方法2
            setTimeout(() => {
                this.downloadImageFallback(url, filename);
            }, 1000);

        } catch (error) {
            console.error('下载失败，使用备用方法:', error);
            this.downloadImageFallback(url, filename);
        }
    }

    /**
     * 备用下载方法
     * @param {string} url - 图片URL
     * @param {string} filename - 文件名
     */
    async downloadImageFallback(url, filename) {
        try {
            // 获取图片数据
            const response = await fetch(url);
            const blob = await response.blob();

            // 创建下载链接
            const blobUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = filename;
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            // 清理URL对象
            setTimeout(() => URL.revokeObjectURL(blobUrl), 100);

            // 显示成功提示
            this.showToast('图片下载成功！');

        } catch (error) {
            console.error('备用下载方法也失败了:', error);
            this.showToast('下载失败，请右键图片另存为', 'error');
        }
    }

    /**
     * 显示提示消息
     * @param {string} message - 消息内容
     * @param {string} type - 消息类型 (success/error)
     */
    showToast(message, type = 'success') {
        // 创建提示元素
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;

        // 添加样式
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            background: ${type === 'success' ? '#4CAF50' : '#f44336'};
            color: white;
            border-radius: 4px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.2);
            z-index: 1000;
            font-size: 14px;
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease;
        `;

        // 添加到页面
        document.body.appendChild(toast);

        // 显示动画
        setTimeout(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateX(0)';
        }, 100);

        // 自动隐藏
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (document.body.contains(toast)) {
                    document.body.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }

    /**
     * 显示错误信息
     * @param {string} message - 错误消息
     */
    showError(message) {
        this.showSection('error-section');

        const errorMessage = document.getElementById('errorMessage');
        if (errorMessage) {
            errorMessage.textContent = message;
        }
    }

    /**
     * 显示指定的区块
     * @param {string} sectionId - 区块ID
     */
    showSection(sectionId) {
        // 隐藏所有主要区块
        const sections = [
            'input-section',
            'progress-section',
            'result-section',
            'error-section'
        ];

        sections.forEach(id => {
            const section = document.getElementById(id);
            if (section) {
                section.style.display = id === sectionId ? 'block' : 'none';
            }
        });
    }

    /**
     * 保存API密钥到本地存储
     * @param {string} apiKey - API密钥
     */
    saveApiKey(apiKey) {
        if (apiKey) {
            localStorage.setItem('nanobana_api_key', apiKey);
        }
    }

    /**
     * 从本地存储加载API密钥
     */
    loadSavedApiKey() {
        const savedApiKey = localStorage.getItem('nanobana_api_key');
        if (savedApiKey) {
            const apiKeyInput = document.getElementById('apiKey');
            if (apiKeyInput) {
                apiKeyInput.value = savedApiKey;
            }
        }
    }

    /**
     * 清除保存的API密钥
     */
    clearSavedApiKey() {
        localStorage.removeItem('nanobana_api_key');
    }

    /**
     * 格式化文件大小
     * @param {number} bytes - 字节数
     * @returns {string} 格式化的大小
     */
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    /**
     * 复制文本到剪贴板
     * @param {string} text - 要复制的文本
     */
    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            // 可以添加成功提示
            console.log('复制成功');
        } catch (err) {
            console.error('复制失败:', err);
        }
    }

    /**
     * 分享功能（如果支持）
     * @param {string} url - 要分享的URL
     * @param {string} title - 分享标题
     */
    async share(url, title) {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: title,
                    url: url
                });
            } catch (err) {
                console.log('分享取消或失败');
            }
        } else {
            // 如果不支持Web Share API，复制链接
            this.copyToClipboard(url);
        }
    }
}

// 页面加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});

// 添加一些实用的全局函数
window.utils = {
    formatDate: (date) => {
        return new Date(date).toLocaleString('zh-CN');
    },

    debounce: (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
};
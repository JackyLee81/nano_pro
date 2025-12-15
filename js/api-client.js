/**
 * NanoBana Pro API客户端
 * 处理与图像生成API的交互
 */
class ApiClient {
    constructor() {
        this.baseURL = 'https://api.kie.ai/api/v1/jobs';
        this.timeout = 300000; // 5分钟超时
    }

    /**
     * 创建图像生成任务
     * @param {string} apiKey - API密钥
     * @param {string} prompt - 提示词
     * @param {object} options - 可选参数
     * @returns {Promise<object>} 任务ID
     */
    async createTask(apiKey, prompt, options = {}) {
        const requestBody = {
            model: 'nano-banana-pro',
            input: {
                prompt: prompt,
                image_input: [],
                aspect_ratio: options.aspectRatio || '3:4',
                resolution: options.resolution || '2K',
                output_format: 'png'
            },
            callBackUrl: options.callBackUrl || null
        };

        try {
            const response = await fetch(`${this.baseURL}/createTask`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });

            const data = await response.json();

            if (response.ok && data.code === 200) {
                return {
                    success: true,
                    taskId: data.data.taskId
                };
            } else {
                throw new Error(this.getErrorMessage(data.code, data.msg));
            }
        } catch (error) {
            return {
                success: false,
                error: error.message || '创建任务失败'
            };
        }
    }

    /**
     * 查询任务状态
     * @param {string} taskId - 任务ID
     * @returns {Promise<object>} 任务状态信息
     */
    async queryTask(taskId) {
        try {
            const response = await fetch(`${this.baseURL}/recordInfo?taskId=${taskId}`);
            const data = await response.json();

            if (response.ok && data.code === 200) {
                return {
                    success: true,
                    data: data.data
                };
            } else {
                throw new Error(this.getErrorMessage(data.code, data.msg));
            }
        } catch (error) {
            return {
                success: false,
                error: error.message || '查询任务状态失败'
            };
        }
    }

    /**
     * 轮询任务直到完成
     * @param {string} taskId - 任务ID
     * @param {function} onProgress - 进度回调函数
     * @param {number} pollInterval - 轮询间隔（毫秒）
     * @returns {Promise<object>} 最终结果
     */
    async pollTask(taskId, onProgress = null, pollInterval = 3000) {
        const startTime = Date.now();
        let attempts = 0;
        const maxAttempts = 100; // 最大尝试次数

        while (attempts < maxAttempts) {
            attempts++;

            // 检查超时
            if (Date.now() - startTime > this.timeout) {
                throw new Error('任务超时，请稍后重试');
            }

            // 查询任务状态
            const result = await this.queryTask(taskId);

            if (!result.success) {
                throw new Error(result.error);
            }

            const taskData = result.data;
            const state = taskData.state;

            // 调用进度回调
            if (onProgress) {
                onProgress({
                    state: state,
                    attempts: attempts,
                    taskData: taskData
                });
            }

            // 检查任务状态
            if (state === 'success') {
                // 解析结果
                let resultUrls = [];
                try {
                    const resultJson = JSON.parse(taskData.resultJson);
                    resultUrls = resultJson.resultUrls || [];
                } catch (e) {
                    console.error('解析结果JSON失败:', e);
                }

                return {
                    success: true,
                    state: 'success',
                    resultUrls: resultUrls,
                    taskData: taskData
                };
            } else if (state === 'fail') {
                throw new Error(`任务失败: ${taskData.failMsg || '未知错误'}`);
            }

            // 如果任务仍在进行中，等待后继续
            await this.sleep(pollInterval);
        }

        throw new Error('任务轮询超时，请稍后重试');
    }

    /**
     * 完整的生成流程
     * @param {string} apiKey - API密钥
     * @param {string} prompt - 提示词
     * @param {object} options - 可选参数
     * @param {function} onProgress - 进度回调
     * @returns {Promise<object>} 生成结果
     */
    async generateImage(apiKey, prompt, options = {}, onProgress = null) {
        try {
            // 第一步：创建任务
            if (onProgress) {
                onProgress({ step: 'create', message: '正在创建生成任务...' });
            }

            const createResult = await this.createTask(apiKey, prompt, options);

            if (!createResult.success) {
                throw new Error(createResult.error);
            }

            const taskId = createResult.taskId;

            // 第二步：轮询任务状态
            if (onProgress) {
                onProgress({ step: 'poll', message: '正在生成图像，请稍候...', taskId: taskId });
            }

            const pollResult = await this.pollTask(
                taskId,
                (progress) => {
                    if (onProgress) {
                        const progressMessage = this.getProgressMessage(progress.state);
                        onProgress({
                            step: 'poll',
                            message: progressMessage,
                            state: progress.state,
                            attempts: progress.attempts,
                            taskId: taskId
                        });
                    }
                }
            );

            return pollResult;

        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * 根据任务状态获取进度消息
     * @param {string} state - 任务状态
     * @returns {string} 进度消息
     */
    getProgressMessage(state) {
        const messages = {
            'waiting': '任务已提交，等待处理中...',
            'running': '正在生成图像，AI正在创作中...',
            'success': '图像生成完成！',
            'fail': '生成失败'
        };
        return messages[state] || '处理中...';
    }

    /**
     * 根据错误码获取错误信息
     * @param {number} code - 错误码
     * @param {string} msg - 错误消息
     * @returns {string} 格式化的错误信息
     */
    getErrorMessage(code, msg) {
        const errorMap = {
            400: '请求参数错误',
            401: 'API密钥无效，请检查您的密钥',
            402: '账户余额不足',
            404: '资源未找到',
            422: '参数验证失败',
            429: '请求过于频繁，请稍后重试',
            500: '服务器内部错误'
        };

        const baseMessage = errorMap[code] || `请求失败 (错误码: ${code})`;
        return msg ? `${baseMessage}: ${msg}` : baseMessage;
    }

    /**
     * 延迟函数
     * @param {number} ms - 延迟毫秒数
     * @returns {Promise}
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * 验证API密钥格式
     * @param {string} apiKey - API密钥
     * @returns {object} 验证结果
     */
    validateApiKey(apiKey) {
        if (!apiKey || typeof apiKey !== 'string') {
            return {
                isValid: false,
                error: 'API密钥不能为空'
            };
        }

        if (apiKey.length < 10) {
            return {
                isValid: false,
                error: 'API密钥格式不正确'
            };
        }

        return {
            isValid: true
        };
    }

    /**
     * 验证提示词
     * @param {string} prompt - 提示词
     * @returns {object} 验证结果
     */
    validatePrompt(prompt) {
        if (!prompt || typeof prompt !== 'string') {
            return {
                isValid: false,
                error: '提示词不能为空'
            };
        }

        if (prompt.length > 10000) {
            return {
                isValid: false,
                error: '提示词长度不能超过10000个字符'
            };
        }

        return {
            isValid: true
        };
    }

    /**
     * 取消任务（如果支持的话）
     * @param {string} taskId - 任务ID
     * @returns {Promise<object>} 取消结果
     */
    async cancelTask(taskId) {
        // 注意：根据API文档，当前API可能不支持取消任务
        // 这里提供一个占位实现
        return {
            success: false,
            error: '当前API不支持取消任务'
        };
    }
}

// 导出类供其他模块使用
window.ApiClient = ApiClient;
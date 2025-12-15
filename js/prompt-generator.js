/**
 * 儿童识字小报提示词生成器
 * 基于主题/场景自动生成专业的识字小报提示词
 */
class PromptGenerator {
    constructor() {
        // 主题词汇库 - 根据不同主题预定义相关词汇
        this.themeVocabulary = {
            '超市': {
                core: ['shōu yín yuán 收银员', 'huò jià 货架', 'tuī chē 推车', 'shāng pǐn 商品', 'jìn chū kǒu 进出口'],
                items: ['píng guǒ 苹果', 'niú nǎi 牛奶', 'miàn bāo 面包', 'qiāo kè lì 巧克力', 'shuǐ guǒ 水果', 'shū cài 蔬菜', 'yǐn liào 饮料', 'bǐ zhǐ 笔纸', 'wán jù 玩具'],
                environment: ['dēng 灯', 'qiáng 墙', 'mén 门', 'chuāng 窗', 'zhǐ tiáo 纸条', 'jià gé 价格']
            },
            '医院': {
                core: ['yī shēng 医生', 'hù shì 护士', 'bìng rén 病人', 'yào 药', 'zhěn suǒ 诊所'],
                items: ['tǐ wēn jì 体温计', 'tīng zhěn 器 听诊器', 'yà zi 牙子', 'mián qiú 棉球', 'chuáng 床', 'yǐ zǐ 椅子', 'shǒu shù 刀 手术刀', 'yào xiè 药箱'],
                environment: ['dēng 灯', 'qiáng 墙', 'mén 门', 'chuāng 窗', 'zhǐ tiáo 纸条', 'guà hào 挂号', 'děng dài 等待']
            },
            '公园': {
                core: ['gōng yuán 公园', 'huā 花', 'shù 树', 'cǎo 草', 'yóu lè yuán 游乐园'],
                items: ['huáng huā 黄花', 'hóng huā 红花', 'niǎo 鸟', 'hú dié 蝴蝶', 'qiāo qiāo qián 桥', 'cháng yǐ 长椅', 'tíē zi 帖子', 'wán jù 玩具'],
                environment: ['tài yáng 太阳', 'yún 云', 'tiān 天', 'lù 路', 'shí tou 石头', 'shuǐ 水', 'shān 山']
            },
            '学校': {
                core: ['lǎo shī 老师', 'xué shēng 学生', 'jiào shì 教室', 'zhuō zi 桌子', 'yǐ zǐ 椅子'],
                items: ['shū běn 书本', 'bǐ 笔', 'bǐ jì běn 笔记本', 'bái bái 黑板', 'fěn bǐ 粉笔', 'diàn nǎo 电脑', 'tú shū shū 图书', 'qiú 球'],
                environment: ['dēng 灯', 'qiáng 墙', 'mén 门', 'chuāng 窗', 'hēi bǎn 黑板', 'guà zhōng 挂钟', 'tí shì tí 示']
            },
            '动物园': {
                core: ['dòng wù yuán 动物园', 'hóu zi 猴子', 'dà xiàng 大象', 'lǎo hǔ 老虎', 'niú 牛'],
                items: ['niǎo 鸟', 'yú 鱼', 'shé 蛇', 'wū guī 乌龟', 'tù zi 兔子', 'māo 猫', 'gǒu 狗', 'zhū 猪'],
                environment: ['lóng zi 笼子', 'shuǐ 水', 'shù 树', 'cǎo 草', 'shí tou 石头', 'qiáo 桥', 'fáng zi 房子']
            },
            '家庭': {
                core: ['jiā 家庭', 'bà ba 爸爸', 'mā ma 妈妈', 'hái zi 孩子', 'jiā 家'],
                items: ['shū fǎ 沙发', 'zhuō zi 桌子', 'yǐ zǐ 椅子', 'chuáng 床', 'diàn shì 电视', 'bīng xiāng 冰箱', 'xǐ yī jī 洗衣机', 'dēng 灯'],
                environment: ['qiáng 墙', 'mén 门', 'chuāng 窗', 'dì bǎn 地板', 'tiān huā bǎn 天花板', 'yáng tái 阳台']
            }
        };
    }

    /**
     * 根据主题生成识字小报提示词
     * @param {string} theme - 主题/场景
     * @param {string} title - 小报标题
     * @returns {string} 生成的提示词
     */
    generatePrompt(theme, title) {
        // 获取主题相关的词汇
        const vocabulary = this.getThemeVocabulary(theme);

        // 生成提示词
        const prompt = `请生成一张儿童识字小报《${theme}》，竖版 A4，学习小报版式，适合 5–9 岁孩子 认字与看图识物。

# 一、小报标题区（顶部）

**顶部居中大标题**：《${title}》
* **风格**：十字小报 / 儿童学习报感
* **文本要求**：大字、醒目、卡通手写体、彩色描边
* **装饰**：周围添加与 ${theme} 相关的贴纸风装饰，颜色鲜艳

# 二、小报主体（中间主画面）

画面中心是一幅 **卡通插画风的「${theme}」场景**：
* **整体气氛**：明亮、温暖、积极
* **构图**：物体边界清晰，方便对应文字，不要过于拥挤。

**场景分区与核心内容**
1.  **核心区域 A（主要对象）**：表现 ${theme} 的核心活动。
2.  **核心区域 B（配套设施）**：展示相关的工具或物品。
3.  **核心区域 C（环境背景）**：体现环境特征（如墙面、指示牌等）。

**主题人物**
* **角色**：1 位可爱卡通人物（职业/身份：与 ${theme} 匹配）。
* **动作**：正在进行与场景相关的自然互动。

# 三、必画物体与识字清单（Generated Content）

**请务必在画面中清晰绘制以下物体，并为其预留贴标签的位置：**

**1. 核心角色与设施：**
${vocabulary.core.join('\n')}

**2. 常见物品/工具：**
${vocabulary.items.join('\n')}

**3. 环境与装饰：**
${vocabulary.environment.join('\n')}

*(注意：画面中的物体数量不限于此，但以上列表必须作为重点描绘对象)*

# 四、识字标注规则

对上述清单中的物体，贴上中文识字标签：
* **格式**：两行制（第一行拼音带声调，第二行简体汉字）。
* **样式**：彩色小贴纸风格，白底黑字或深色字，清晰可读。
* **排版**：标签靠近对应的物体，不遮挡主体。

# 五、画风参数
* **风格**：儿童绘本风 + 识字小报风
* **色彩**：高饱和、明快、温暖 (High Saturation, Warm Tone)
* **质量**：8k resolution, high detail, vector illustration style, clean lines.`;

        return prompt;
    }

    /**
     * 获取主题相关的词汇
     * @param {string} theme - 主题
     * @returns {object} 包含core, items, environment的词汇对象
     */
    getThemeVocabulary(theme) {
        // 查找匹配的主题（支持模糊匹配）
        let matchedTheme = null;

        // 精确匹配
        if (this.themeVocabulary[theme]) {
            matchedTheme = theme;
        } else {
            // 模糊匹配
            const themeLower = theme.toLowerCase();
            for (const key in this.themeVocabulary) {
                if (key.includes(themeLower) || themeLower.includes(key)) {
                    matchedTheme = key;
                    break;
                }
            }
        }

        // 如果找到匹配的主题，返回预定义词汇
        if (matchedTheme) {
            return this.themeVocabulary[matchedTheme];
        }

        // 如果没有匹配的主题，生成通用词汇
        return this.generateGenericVocabulary(theme);
    }

    /**
     * 为未知主题生成通用词汇
     * @param {string} theme - 主题
     * @returns {object} 包含core, items, environment的词汇对象
     */
    generateGenericVocabulary(theme) {
        return {
            core: [
                `${this.toPinyin(theme)} ${theme}`,
                'rén rén 人',
                'dōng xi 东西',
                'dì fang 地方',
                'huó dòng 活动'
            ],
            items: [
                'wán jù 玩具',
                'shū běn 书本',
                'bǐ 笔',
                'yǐ zǐ 椅子',
                'zhuō zi 桌子',
                'qiāng 枪',
                'qiú 球',
                'huā 花'
            ],
            environment: [
                'dēng 灯',
                'qiáng 墙',
                'mén 门',
                'chuāng 窗',
                'lù 路',
                'shù 树',
                'cǎo 草',
                'tiān 天'
            ]
        };
    }

    /**
     * 简单的拼音转换（仅用于演示）
     * 实际项目中应该使用更准确的拼音库
     * @param {string} chinese - 中文字符串
     * @returns {string} 拼音字符串
     */
    toPinyin(chinese) {
        // 这里只是一个简化的示例，实际使用时应该引入完整的拼音库
        const pinyinMap = {
            '超': 'chāo',
            '市': 'shì',
            '医': 'yī',
            '院': 'yuàn',
            '公': 'gōng',
            '园': 'yuán',
            '学': 'xué',
            '校': 'xiào',
            '家': 'jiā',
            '庭': 'tíng',
            '动': 'dòng',
            '物': 'wù',
            '园': 'yuán'
        };

        let result = '';
        for (let char of chinese) {
            result += pinyinMap[char] || char;
        }
        return result || 'pin yin';
    }

    /**
     * 验证输入参数
     * @param {string} theme - 主题
     * @param {string} title - 标题
     * @returns {object} 验证结果
     */
    validateInput(theme, title) {
        const errors = [];

        if (!theme || theme.trim().length === 0) {
            errors.push('主题不能为空');
        }

        if (!title || title.trim().length === 0) {
            errors.push('标题不能为空');
        }

        if (theme && theme.length > 20) {
            errors.push('主题长度不能超过20个字符');
        }

        if (title && title.length > 50) {
            errors.push('标题长度不能超过50个字符');
        }

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }
}

// 导出类供其他模块使用
window.PromptGenerator = PromptGenerator;
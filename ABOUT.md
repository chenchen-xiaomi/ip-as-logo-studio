# About Logo Design Studio

Logo Design Studio 帮助创作者把产品价值转成亲切、容易识别的品牌角色。它把品牌角色设计拆成两段：先用产品介绍构思角色方向，再由图像模型生成可比较的视觉草案。

## 为什么做这个项目

很多产品在早期阶段还没有完整的品牌规范，却已经需要一个能代表产品气质的角色。Logo Design Studio 希望把角色设计的起点做得更轻：不要求用户先会写提示词，也不要求先决定每个造型细节；从产品是谁、服务谁、希望带来什么感受开始，逐步形成方向和图像。

项目参考 [IP as Logo Skill](https://github.com/s1dashu/ip-as-logo-skill) 的方法，强调少量颜色、简洁轮廓、清晰记忆点和亲切表情。生成结果是创意草案，适合用于探索和讨论；完整品牌识别仍需要进一步的设计判断与整理。

## 它如何工作

用户填写产品名称、产品介绍、受众和品牌气质。所选文本模型据此提出三个角色方向；用户选择方向后，所选图片模型逐张生成最多六张方形候选。用户可以比较、复制提示词、下载图片，并将喜欢的结果保存到本机浏览器。

当前可选择 SenseNova 6.8 Flash Lite 或 Agnes 2.5 Flash 生成方向，也可选择 SenseNova U1.6 Lite 或 Agnes Image 2.0 Flash 生成图片。模型服务端是否配置、服务商是否有可用额度，决定对应选项能否使用。

## 数据与使用方式

产品资料和生成提示词会发送给所选模型服务商，以完成方向构思或图像生成。Cloudflare 线上体验由服务端保存模型 Key，网页不会拿到这些密钥。作品库保存在当前浏览器，没有账号和跨设备同步；用户可以下载 PNG 或导出 JSON 备份。

线上体验地址：[https://logo-design-studio.pages.dev](https://logo-design-studio.pages.dev)

## GitHub 仓库 About 文案

**简介**

Logo Design Studio：把产品故事变成品牌角色，用 AI 构思三个方向、生成六张视觉候选，并在浏览器本地保存作品。

**网站**

https://logo-design-studio.pages.dev

**Topics**

brand-character · mascot-design · image-generation · creative-tools · cloudflare-pages

## About in English

Logo Design Studio turns a product brief into brand-character concepts. It proposes three mascot directions, generates up to six image candidates with a selectable model, and keeps saved work in the user's browser. Text and image generation run through SenseNova or Agnes APIs configured on the server.

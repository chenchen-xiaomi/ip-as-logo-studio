# Logo Design Studio · 品牌角色设计工作室

**把产品故事变成品牌角色。** Logo Design Studio 是一款面向品牌创作者的网页工具：填写产品信息，探索三个角色设计方向，再用图像模型生成方形角色候选。它参考 [IP as Logo Skill](https://github.com/s1dashu/ip-as-logo-skill) 的角色设计方法，并将流程整理成可直接体验的创作工作台。

在线体验：[logo-design-studio.pages.dev](https://logo-design-studio.pages.dev) · 项目介绍：[ABOUT.md](ABOUT.md)。旧的 Pages 地址会跳转到新站。

## 适合谁

适合正在为产品、独立品牌、内容账号或小型团队寻找亲切视觉形象的创作者。无需先准备完整的品牌手册；一个产品名称和一段产品介绍就能开始。角色图适合用作灵感草案，正式商用前仍建议由设计师审核、修改并建立完整的品牌规范。

## 创作流程

1. **介绍产品。** 填写产品名称、产品价值、目标受众、品牌气质和角色背景色，也可以指定角色主体。
2. **构思方向。** 文本模型根据产品信息提出三个角色方向，说明每个角色代表的品牌承诺、性格、轮廓和配色。也可以在文本模型暂不可用时使用内置方向模板。
3. **选择方向。** 选择一个或多个方向。系统会把六个候选名额分配给所选方向。
4. **生成角色图。** 图片模型逐张独立生成 1024 × 1024 方图。失败的候选可以单独重试；重试会再次调用模型。
5. **保存或导出。** 下载 PNG、复制完整提示词，或将作品保存到此浏览器的作品库。作品库可以导出为 JSON 备份。

## 设计原则

每个角色方向围绕一个产品承诺展开，重点表现清楚、柔和、容易记住的外轮廓。图像提示词会约束角色使用两种主色和一个纯色背景，控制在约 4–7 个大形状，并采用从左下方探出的构图，尽量避免文字、水印、复杂场景和细碎装饰。图像模型会依提示生成，结果可能偏离这些要求，工作室不会自动筛选或修图。

角色方向由文本模型结合产品信息生成；图片由单独选择的图片模型生成。默认方向模型和图片模型均为 SenseNova 的 Lite 型号，也可以切换到 Agnes。当前支持的模型如下：

| 用途 | 模型 | 提供方 |
| --- | --- | --- |
| 文本方向 | SenseNova 6.8 Flash Lite | SenseNova |
| 文本方向 | Agnes 2.5 Flash | Agnes |
| 角色图片 | SenseNova U1.6 Lite | SenseNova |
| 角色图片 | Agnes Image 2.0 Flash | Agnes |

具体可用选项取决于服务端配置。线上体验由项目托管者配置共享 API Key，访客无需填写自己的密钥。免费体验额度、模型可用性和服务商限流由对应平台决定，额度用尽或服务商调整规则时，线上生成可能暂时不可用。接口会在单个运行实例内按访问 IP 做短时请求限制，作为基础防护；服务商仍可能施加独立限流。一次生成最多发起六次独立图片请求，每次手动重试也会新增一次请求。

## 数据与密钥

- 产品信息在浏览器中整理成角色方向请求，随后发送给所选文本模型；图片提示词会发送给所选图片模型。请勿提交密码、个人身份信息或其他不适合交给模型服务商的内容。
- 线上共享 Key 保存在 Cloudflare Pages Functions 的服务端 Secret 中，由 Functions 转发到模型服务商，不会发送到网页脚本。
- 应用代码不会把 API Key 写入浏览器数据库或作品库。访客作品只在主动保存后写入当前浏览器的 IndexedDB；项目没有账号系统，也不会在应用服务器同步作品。
- 清理浏览器站点数据会删除本地作品。导出的 JSON 备份包含图像和创作信息，请像管理其他个人文件一样妥善保管。

## 本地运行

需要 Node.js 22 或更新版本。

~~~bash
npm install
cp .env.example .env
~~~

在 <code>.env</code> 中填写需要使用的模型 Key：

~~~dotenv
SENSENOVA_API_KEY=你的 SenseNova Key
AGNES_API_KEY=你的 Agnes Key
~~~

启动工作室：

~~~bash
npm start
~~~

打开 http://localhost:4321。开发模式使用 <code>npm run dev</code>。不设置模型 Key 时，仍可使用内置方向模板，但文本模型和图片生成需要对应服务端 Key。

在本地模拟 Cloudflare Pages Functions 时，可复制 <code>.dev.vars.example</code> 为 <code>.dev.vars</code> 并填入 Key，然后运行：

~~~bash
npm run cf:dev
~~~

## Cloudflare Pages 部署

项目已部署到 [logo-design-studio.pages.dev](https://logo-design-studio.pages.dev)。要在自己的 Cloudflare 账号部署：

~~~bash
npm install
npm run cf:create
npm run cf:deploy
~~~

首次部署前，使用 Wrangler 登录 Cloudflare，或为当前 shell 设置 <code>CLOUDFLARE_API_TOKEN</code>。部署后，在 Cloudflare Pages 项目的 Settings → Variables and Secrets 中添加以下加密变量：

- <code>SENSENOVA_API_KEY</code>：启用 SenseNova 文本和图片模型。
- <code>AGNES_API_KEY</code>：启用 Agnes 文本和图片模型。

也可以用 <code>wrangler pages secret put SENSENOVA_API_KEY --project-name logo-design-studio</code> 和 <code>wrangler pages secret put AGNES_API_KEY --project-name logo-design-studio</code> 添加。不要将 Key 写进源码、README、<code>.env.example</code> 或 Git 提交。

本地模拟 Pages Functions：

~~~bash
npm run cf:dev
~~~

## Vercel 部署

GitHub 仓库：[chenchen-xiaomi/logo-design-studio](https://github.com/chenchen-xiaomi/logo-design-studio)。仓库也保留了 Vercel 配置。导入项目后，在项目环境变量中设置 <code>SENSENOVA_API_KEY</code> 和/或 <code>AGNES_API_KEY</code>，再部署。只配置一种服务商时，对应的另一组模型会显示为不可用。

## 项目结构

~~~text
public/              网页界面、样式、浏览器端创作逻辑
src/model-catalog.js 支持的文本模型、图片模型和服务商配置
src/ai-service.js    模型请求、输入校验和方向结果整理
functions/api/       Cloudflare Pages Functions
api/                 Vercel Functions
server.js            本地 Node.js 服务
test/                项目测试
~~~

## 常用命令

| 命令 | 用途 |
| --- | --- |
| <code>npm start</code> | 启动本地服务 |
| <code>npm run dev</code> | 监听文件变化并启动本地服务 |
| <code>npm run cf:dev</code> | 本地运行 Cloudflare Pages Functions |
| <code>npm run cf:create</code> | 创建 Cloudflare Pages 项目 |
| <code>npm run cf:deploy</code> | 发布到 Cloudflare Pages |
| <code>npm test</code> | 运行测试 |

更多项目背景、定位和仓库简介见 [ABOUT.md](ABOUT.md)。

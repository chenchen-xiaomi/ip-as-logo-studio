# 小像工作室 · IP as Logo Studio

一个本地优先的品牌角色创作工作台，参考 [ip-as-logo-skill](https://github.com/s1dashu/ip-as-logo-skill) 的方法，把产品背景转成三个角色方向，再生成六张独立的方形角色图。

## 已实现

- 产品故事表单：产品名、产品描述、受众、品牌气质和角色主体。
- 方向规划：根据产品语境给出三个有产品连接的方向，支持全选、单选和重新编辑。
- 角色生成：按所选方向分配六个独立候选，每张结果独立请求图片 API；失败结果可以手动重试。
- 设计约束：两种角色色 + 一个固体背景色、4–7 个大形状、可爱的低复杂度角色、左下角探出构图。
- 作品管理：图片下载、完整提示词复制、IndexedDB 本地作品库、删除和 JSON 备份。
- 引擎配置：支持服务端 OPENAI_API_KEY，也支持浏览器当前会话临时填写密钥。

## Cloudflare Pages 部署

项目通过 Cloudflare Pages 托管静态页面和 Functions API。公开体验版不使用站点所有者的 OpenAI Key；每位访客在设置中临时填写自己的 Key，Key 随单次请求转发，不会写入作品库或服务端环境变量。

在线体验：[ip-as-logo-studio.pages.dev](https://ip-as-logo-studio.pages.dev)

~~~bash
npm install
# 首次部署创建 Pages 项目
npm run cf:create
# 本地模拟 Pages Functions
npm run cf:dev
# 发布；先设置 CLOUDFLARE_API_TOKEN
npm run cf:deploy
~~~

## Vercel 部署

项目也保留 Vercel 静态站点和 API 函数配置，可在 Vercel 中导入项目根目录部署。


## 启动

~~~bash
cd /home/niu/ip-as-logo-studio
cp .env.example .env
# 在 .env 中填写 OPENAI_API_KEY，或者启动后点左下角设置填写
npm start
~~~

打开 http://localhost:4321。开发时可以使用 npm run dev。

默认使用 gpt-image-2。如果你的账户或代理使用其他图片模型，可以设置 OPENAI_IMAGE_MODEL；服务端会把它原样传给图像生成接口。

## 本地数据

作品图像和提示词保存在浏览器 IndexedDB 中，服务端不会保存作品。浏览器中输入的 API Key 只存于当前标签页内存，关闭标签页后清除；服务端环境变量只留在当前运行进程。

## 验收路径

1. 填写产品名称和描述，点击“为我想想角色方向”。
2. 检查三个方向的产品承诺、轮廓、颜色和底色，选择一个或多个。
3. 连接图片引擎，点击“生成角色图”。
4. 在候选卡片上下载 PNG、复制提示词或保存到作品库。
5. 从左侧“我的作品”查看、删除和导出备份。

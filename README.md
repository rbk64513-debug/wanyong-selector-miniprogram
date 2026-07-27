# 万用选择器 · 微信小程序

专治选择困难症的万用选择器小程序版。吃什么、穿什么、去哪玩、先做哪件事……把纠结交给运气。

## 功能

- 🧩 18 个内置场景：干饭、穿搭、娱乐、出行、学习工作、购物、健身、玄学工具（骰子/硬币/是与否）
- 🎰 三种抽取模式：天选一个（加权随机）、连抽不重复（2-6 个）、帮我排优先级
- ✏️ 选项完全可编辑：增删改、权重滑块（1-10）、启用开关、实时概率显示
- 🌟 自定义场景：自己的纠结自己建（如"今晚谁洗碗"）
- 📜 决定记录：自动保存最近 30 次，本地存储不上传
- 📳 出结果时手机震动反馈

## 如何打开（3 分钟上手）

1. 电脑下载并安装免费的 **微信开发者工具（稳定版）**：
   https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html
2. 打开微信开发者工具，扫码登录（用你自己的微信）
3. 点击 **导入项目**，选择本目录（`wanyong-selector-miniprogram`）
   - 项目已配置为 `touristappid`（测试号模式），**没有 AppID 也能直接打开**
4. 点击 **编译**，即可在模拟器中体验
5. 想在手机上玩：点击工具栏 **预览**，用微信扫码即可

## 正式发布（可选）

1. 前往 https://mp.weixin.qq.com 注册小程序账号（免费，个人主体即可）
2. 在「开发管理 → 开发设置」拿到你的 **AppID**
3. 把 `project.config.json` 里的 `"appid": "touristappid"` 改成你的 AppID
4. 在开发者工具点 **上传**，再到 mp.weixin.qq.com 提交审核、发布

## 数据说明

所有自定义场景、选项修改、决定记录均保存在手机本地（`wx.setStorageSync`），不联网、不上传。

## 目录结构

```
wanyong-selector-miniprogram/
├── app.js / app.json / app.wxss   # 小程序入口与全局配置
├── project.config.json            # 项目配置（测试号模式）
├── sitemap.json                   # 索引配置
├── data/presets.js                # 18 个内置场景
├── utils/draw.js                  # 加权随机抽取引擎
└── pages/index/                   # 主页面（全部功能）
```

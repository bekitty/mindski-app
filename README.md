# MindSki

双板和单板滑雪 3D 教学。[English](README.en.md)

### 👉 直接打开就能用：[mindski.pro](https://mindski.pro)

[![MindSki](src/share/cover.jpg)](https://mindski.pro)

双板从犁式到卡宾、蘑菇、粉雪，单板从单脚滑行到刻滑，每个动作都能转着看：哪块肌肉用力，力踩在哪里，常见错误怎么改。中英文都有，手机和电脑都能用。

动作和用力的数值是算出来的示意，不是实测，也还没经教练审核。你是教练，发现哪里不对，请提 [issue](https://github.com/bekitty/mindski-app/issues)。

## 在自己电脑上跑

需要 Node 22。

```
npm install
OFFLINE=1 npm run build
npx serve dist
```

不用任何账号和密钥。反馈框、“练会了”人数和“满天飞”排行榜要部署到 EdgeOne 才能用，见下面“反馈的后台设置”。统计只在 mindski.pro 上运行，你自己部署的网站不会给我们发数据。

想参与，先看 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可

- 代码：[MIT](LICENSE)。
- 课程文字、练习、小测试、图片和小片：[CC BY 4.0](LICENSE-CONTENT)，用的时候写明来自 MindSki，并附上 https://mindski.pro 。
- 人体模型和字体是别人的作品，各有许可，见 [src/CREDITS.txt](src/CREDITS.txt) 和 [licenses/](licenses/)。再分发时要保留署名。
- MindSki 这个名字和 logo 不在许可范围内。你可以说“基于 MindSki”，但自己的网站请换名字和 logo（`src/favicon.svg`、`src/share/` 里的图标和封面），再把 `tools/build-site.mjs` 里的网址和百度验证代码换成你自己的。

## 目录

- `src/`：网站源码。`pose.js` 算姿态和雪板怎样贴着雪，`snow.js` 按雪板的位置压出雪痕，`app.js` 是画面，`lessons.js` 是课程前六章的文字，`drills.js` 是上雪练习（中英文、来源和每个练习的 3D 动作参数），`lang.js` 是英文，`stage/` 是路线图小片。
- `src/test/`：“你是哪种滑手”小测试，地址 mindski.pro/test/。`quiz.js` 是题目、计分和十种结果的中英文；每题都要留一个高手能选的答案，`page.js` 是界面和结果图。
- `src/share/`：分享封面和图标。`src/share/lesson/` 是每节课的分享图。
- `src/urls.js`：每节课、每个错误和练习的网址；`src/link.js` 让网址跟着课程走，旧链接 `/#see=2,aframe` 也照样能打开。
- `src/feedback.js`：反馈框，课程页和小测试共用；`mindski.pro/#feedback` 会直接打开它。`edge-functions/api/feedback.js` 是接收反馈的接口，`src/inbox/` 是凭口令查看反馈的页面，地址 mindski.pro/inbox/。
- 首页：第一次打开 mindski.pro 先看路线图，点一个动作进课程；以后再打开，直接回到上次看的那一课和那一节（存在这台设备上，`mindski-last`）。课程链接始终打开那一课。详情页点 logo 回到首页，首页标着刚才看到哪，左上角同一个位置是“继续看”。两边之间的缩放动画是 `app.js` 的 `fly`。写在 `src/link.js`，检查在 `tests/home.mjs`。
- `src/share.js`：右上角的分享按钮，分享正在看的那一课、那个错误或练习的网址。手机调系统分享；微信里网页调不起分享，就提示点右上角，同时复制链接；电脑复制链接。检查在 `tests/share.mjs`。手机上还有“添加到主屏幕”：安卓能弹安装就弹，苹果按系统版本画出步骤，微信和抖音里先请人用浏览器打开；`mindski.pro/#add` 直接打开步骤。从主屏幕打开时是全屏，`<html>` 有 `app` 这个类。
- `src/manifest.json`：主屏幕上的名字、图标和打开方式。
- `src/ride.js`：单板的姿态和雪板，以及每个动作的参数（`RIDE`）。`pose.js` 的 `solve` 和 `pathAt` 遇到 `board` 的动作就交给它，双板的计算不受影响。右脚在前（`GOOFY`）是把算好的姿态左右镜像。
- `src/ride-lessons.js`：单板 14 课的文字、错误、练习、英文（`RIDE_EN`）和路线图（`TREE2`），还有 15 以后只为好玩的“满天飞”（`FUN`）。前刃和后刃是两种动作，肌肉、骨骼、受力各分两页。
- `src/board.js`：路线图上的“双板 / 单板”开关，和“满天飞”里的“咻”按钮。`mindski.pro/#snowboard` 直接打开单板路线图。以前的“我要单板”按钮已经撤掉，`edge-functions/api/board.js` 和 mindski.pro/inbox/ 上的人数留着。
- `src/sky.js`：“满天飞”小游戏，十跳一局。排行榜的接口是 `edge-functions/api/sky.js`，有本周和历史两张榜，每周一零点（北京时间）换新榜；分数按每一跳重新算，改计分规则时两边要一起改。名字不合适在 `mindski.pro/inbox/` 里拿掉。
- `src/learned.js`：“练会了”打卡。看完一个动作会停下来让人选：练会了、继续练、看下一个；路线图每格也能点。看完和练会分开记，都只存在这台设备上。`edge-functions/api/learned.js` 数每个动作多少人练会了，满 50 人网页才显示，全部数字在 mindski.pro/inbox/ 看。记录按动作在 `LEVELS` 里的位置存，**新动作只能加在 `LEVELS` 末尾**，顺序由 `TREE` 决定。
- `src/unpack.js`：解开人体模型。`src/body.json` 是原始模型，打包时由 `tools/pack-body.mjs` 压成 `body.bin`（约四分之一大），压完自动核对点、权重和面一个不差。
- `tools/`：打包脚本 `build-site.mjs`、字体裁剪 `subset-fonts.py`、人体模型生成 `build-body.mjs`，以及开发时手动用的截图和测量脚本。
- `tests/`：自动检查。
- `src/stats.js`：网站统计，用 PostHog。只有 mindski.pro 会统计，本地不会。数据先发到 `mindski.pro/api/m/`，由 `edge-functions/api/m/` 转给 PostHog。
- 加载画面在 `src/index.html` 的 `#load`，进度来自真实下载量。改了它，用 `node tools/boot.mjs` 限速拍下全过程来看。
- `dist/`：打包结果，只在本地和部署时生成，不进仓库。**网站只公开这个目录。**

## 改动流程

1. 从 `main` 开一个分支，只做一件事。
2. 本地运行 `npm install` 和 `npm test`。
3. 开 PR，自动检查通过并看过预览后，合并到 `main`。
4. mindski.pro 不从这个仓库直接发布，维护者会把合并的改动再放到网站上。

不直接在 `main` 上改。密码和密钥不放进仓库。

## 检查内容

- 文件齐全、不依赖外部网站、字体不缺字、发布目录没有多余文件、人体模型署名还在。
- 动作顺滑：关节加速度没有新的尖峰。有意改快动作时，看过画面后运行 `node tests/motion.cjs --update` 更新上限。
- 雪板和雪的接触：每个动作、每种错误逐点量，板刃不悬空，也不陷太深；拖杖的练习杖尖不离开雪面。
- 每个上雪练习都有英文、来源，动作顺滑。
- 常见错误和上雪练习互相能点到（`tests/pairs.mjs`）。对应关系只写在练习的 `cures` 里，两边的链接都从它算出来；没有合适的就不写。
- 跳跃的练习（`tests/hops.cjs`）：人离开雪面后重心只受重力，不能飘；落地的支撑力在合理范围里。新加跳跃用 `drills.js` 里的 `leap` 或 `across2`。
- 小测试每种结果都测得出来，有图、有英文，链接的 3D 错误真的存在；用浏览器从头答到结果。
- 反馈能提交、限制连续提交、没口令看不到，也能在列表里查看和删除。
- 统计记得全，不带反馈内容；统计服务断开时网站照常能用。
- 用浏览器打开手机中文、手机英文和电脑中文三种页面，没有报错；电脑页面还会点一遍面板、方向键和窗口变宽变窄。

本机 Chrome 不在 `/usr/bin/google-chrome` 时，用环境变量 `CHROME` 指定路径。

## 打开速度

- 首次打开的下载量由 `tests/static.mjs` 把关，上限 1200 KB，超了检查不通过。
- `dist/a/` 是网页真正引用的文件，名字带内容指纹，手机可以存一年；内容一变名字就变，不会用到旧的。课程页的脚本在打包时合成一个，新脚本照常写进 `src/index.html` 就行。
- 路线图的封面在人体模型下完以后提前取好，图没到时先垫一张写在脚本里的拇指图；小片等封面都到了、滑到时才下载。换了 `src/stage/` 的 jpg 要运行 `node tools/covers.mjs`。
- 打包时会把线上正在用的 `a/` 文件也带上，留 7 天，上线那一刻手里还是旧网页的人照样能打开。不想联网就加 `OFFLINE=1`。
- 没加载出来会自动换地址重试 3 次，次数和原因记在统计的 `retries`、`why` 里。`tests/retry.mjs` 检查这件事。

## 改小测试或分享封面

- 改了测试页文字，运行 `tools/quiz-fonts.py` 重新裁剪它的字体。
- 改了人物外观或动作，运行 `node tools/quiz-art.mjs` 重拍结果图，再运行 `node tools/share-art.mjs` 重做封面和图标。
- 改了 `src/favicon.svg`，运行 `node tools/icons.mjs` 重做 `favicon.ico` 和 `favicon-192.png`。Google 列出的图标格式里没有 SVG，所以网页用这两个。
- 网站标题和简介在 `tools/build-site.mjs` 开头。

## 网址

形式是 `/课程/部分/名字`，例如 `/steeps`、`/carving/muscles`、`/carving/mistakes/banking`。打包时每个网址生成一个页面，标题、简介和分享图是那节课自己的。

- 英文版每个网址多一层 `/en`，例如 `/en/carving`，分享出去标题和简介就是英文。打包时和中文页一起生成，英文取自 `lang.js`、`drills.js`、`ride-lessons.js`，缺了检查不通过。打开 `/en/` 就显示英文，换语言时网址一起换；中文网址仍然跟随浏览器或自己选过的语言。检查在 `tests/english.mjs`。
- 新课程、新错误：在 `src/urls.js` 起名，再把新网址加进 `tests/urls.txt`。练习的网址取自英文名。
- 改名或删除：公开过的网址要在 `src/urls.js` 的 `OLD` 里指到新网址，否则检查不通过。
- 新课程的分享图：`npm run build`，`node tools/quiz-art.mjs lesson13`，`node tools/share-art.mjs lesson`（13 换成阶段序号，两个脚本里的数量也要加）。

## 搜索和 AI 搜索

- 打包时把课程文字和链接直接写进每个网页，不跑脚本的爬虫也读得到；`app.js` 运行后换成正式的课程卡，内容是同一份。
- `sitemap.xml` 和 `robots.txt` 也由打包脚本生成，新课程自动加进去。

## 反馈的后台设置

反馈存在 EdgeOne 的 Blob 存储里（存储名 `feedback`，“我要单板”的计数是 `board`，“练会了”是 `learned`），第一次使用时自动创建，不用申请。免费版 1 GB，超出额度会暂停，不会扣费。

后台只要在环境变量里加 `FEEDBACK_KEY`，是查看反馈的口令，至少 16 位，不写进仓库。没设好时反馈框会提示没发出去。改完要重新部署一次才生效。

“满天飞”排行榜另外不收的名字，可以写在环境变量 `NAME_BLOCK` 里，用竖线隔开，不写也能用。

同一个网络地址每天大约最多提交 10 条，只存加密后的码，不存地址。

## 网站统计

- 别的脚本用 `window.track?.('名字', { 属性 })` 记一件事，不直接调用 PostHog。以后换服务，只改 `stats.js` 里的 `service`。
- 现在记的有：`site_loaded`、`left_while_loading`、`load_failed`、`lesson_viewed`、`lesson_time`、`quiz_started`、`quiz_answered`、`quiz_finished`、`quiz_shared`、`feedback_opened`、`feedback_sent`、`lesson_shared`（怎么分享的）、`home_add`（点了添加到主屏幕，看到的是哪一种）、`home_added`（安卓真的加上了，苹果测不到）、`app_opened`（从主屏幕打开）、`snowboard_opened`（打开“单板”）、`move_finished`（看完后选了继续练还是看下一个）、`move_learned`、`move_unlearned`。课程、章节和错误按中文名记。
- 不记反馈的内容和联系方式，`/inbox/` 不加载统计。浏览器开了“不跟踪”也不统计。
- 用自己的设备打开一次 `mindski.pro/#me`，这台设备以后就不算进数据。
- PostHog 的脚本版本固定在 `package.json` 里，升级后运行 `node tests/stats.mjs`。

## 第三方素材

见 `src/CREDITS.txt`，许可全文在 `licenses/`。人体模型是 CC BY 4.0，署名必须保留。
`tools/build-body.mjs` 另需 `npm install --no-save open-anatomy-3d @gltf-transform/core @gltf-transform/extensions meshoptimizer`。

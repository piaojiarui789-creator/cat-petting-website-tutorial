# 用 Cloudflare Pages 部署互动摸猫网站

[English](cloudflare-pages.md) · [한국어](cloudflare-pages.ko.md) · **简体中文**

本项目实际使用 Cloudflare Pages 的 **Direct Upload**。先在本地验证静态文件，再上传到独立 Pages 项目的生产分支 `main`。后续修复背景、阴影和手机声音时，仍部署到同一个 Pages 项目和网址。

## 1. 准备上传文件

先按[本地运行说明](../README.zh-CN.md#在自己电脑上跑出同一版)检查网站。Pages 发布目录的根部需要有这四项：

```text
index.html
style.css
cat.js
assets/
```

如果用 Git 克隆了仓库，可以在项目根目录运行下面的命令，生成一个可直接上传的 ZIP。

```sh
git archive --format=zip --output=ssei-pages.zip HEAD index.html style.css cat.js assets
```

如果是从 GitHub 下载 ZIP，解压后把上面四项复制到一个新目录，直接上传该目录即可。检查 `index.html` 是否就在上传目录的第一层，并保持 `assets/` 内的文件名和相对位置。参考照片和文档只用于阅读教程，发布包只需要运行文件。凭据、账户编号、登录缓存和本机路径也不属于发布包。

## 2. 第一次发布

在自己的 Cloudflare 账户中打开 **Workers & Pages**，从上传静态文件的入口创建 Pages 项目，选择 **Direct Upload**。输入自己的项目名，上传步骤 1 的 ZIP 或目录，然后部署。项目名可用时，生产地址通常是 `https://你的项目名.pages.dev/`。以控制台显示的实际地址为准。

本项目通过 Wrangler 完成同样的 Direct Upload。用自己的 Cloudflare 账户登录，再为一个**新**站点创建项目。将命令中的 `your-cat-site` 换成自己的项目名。

```sh
npx wrangler login
npx wrangler pages project create your-cat-site --production-branch main
```

如果当前版本的 Wrangler 尝试把新项目委派给 Workers，并提示使用 `--force` 才能直接创建 Pages 项目，就只在这次 `pages project create` 后加上 `--force`。本项目首次创建时用过这个参数，后续上传已有 Pages 项目时，无需再加。

## 3. 更新同一个网址

本项目修复手机背景和音频后，都把新版静态文件再次上传到现有项目的 `main`。用控制台时，在项目内新建一次生产部署即可。用 Wrangler 时，先重新生成发布包并解压，然后给 `pages deploy` 传入目录。

```sh
UPLOAD_DIR="$(mktemp -d)"
git archive HEAD index.html style.css cat.js assets | tar -xf - -C "$UPLOAD_DIR"
npx wrangler pages deploy "$UPLOAD_DIR" --project-name your-cat-site --branch main
```

示例命令打包的是已提交的 `HEAD`，所以先提交希望发布的修改。Wrangler 会返回这次部署的预览地址，日常分享用项目固定的生产地址。

## 4. 检查别人实际打开的版本

1. 用手机和桌面打开生产地址，确认窗户、坐垫、猫和柔影同时出现。
2. 切换正面和侧面，再切换月光和日光。
3. 在手机点 **골골송** 开声音，滑着摸时确认有呼噜，轻点猫时确认有喵声。
4. 点 **사진 저장**，确认下载的 PNG 里有背景和猫。检查页面底部的韩语说明也能打开。
5. 手机内置网页视图如果还留着旧页，关闭后重新打开生产地址，再看是否加载了新版本。

[Cloudflare Pages Direct Upload 官方文档](https://developers.cloudflare.com/pages/get-started/direct-upload/)

# Deploy the Cat-Petting Website on Cloudflare Pages

**English** · [한국어](cloudflare-pages.ko.md) · [简体中文](cloudflare-pages.zh-CN.md)

The live demo uses **Cloudflare Pages Direct Upload**. The site was checked locally, uploaded to the dedicated project's production branch, `main`, and then updated in the same project when the mobile background, shadows, and sound were fixed.

## 1. Prepare the upload

Follow the [local setup instructions](../README.md#run-the-same-version-locally) to check your copy. The root of the upload must contain:

```text
index.html
style.css
cat.js
assets/
```

If you cloned the repository with Git, run this from the project root to make an upload-ready ZIP:

```sh
git archive --format=zip --output=ssei-pages.zip HEAD index.html style.css cat.js assets
```

If you downloaded a ZIP from GitHub, extract it and copy the four entries above into a new folder. You can upload that folder directly. Keep `index.html` at the root and preserve all paths inside `assets/`. The reference photos and guides are for the tutorial. The release package contains only the runtime files, with no credentials, account IDs, login caches, or machine-specific paths.

## 2. Make the first deployment

In your Cloudflare account, open **Workers & Pages**, start a static asset upload, and choose **Direct Upload** for a new Pages project. Give it your own project name, upload the ZIP or folder from step 1, and deploy. An available name usually produces `https://your-project-name.pages.dev/`. Use the actual address shown in the dashboard.

The demo used Wrangler for the same Direct Upload workflow. Sign in to your own Cloudflare account and create a **new** project. Replace `your-cat-site` with your project name.

```sh
npx wrangler login
npx wrangler pages project create your-cat-site --production-branch main
```

If Wrangler attempts to delegate creation to Workers and suggests `--force` for a direct Pages project, add it to that one `pages project create` command. It was needed for the demo's first project creation. Later uploads to the existing Pages project use the regular deployment command.

## 3. Update the same URL

The mobile fixes were published to `main` in the existing project. In the dashboard, start a new production deployment from the project. With Wrangler, rebuild the upload directory and pass it to `pages deploy`:

```sh
UPLOAD_DIR="$(mktemp -d)"
git archive HEAD index.html style.css cat.js assets | tar -xf - -C "$UPLOAD_DIR"
npx wrangler pages deploy "$UPLOAD_DIR" --project-name your-cat-site --branch main
```

These commands package the committed files in `HEAD`. Commit the changes you want to publish before running them. Wrangler returns a URL for that particular deployment. Share the project's stable production URL for everyday use.

## 4. Verify the public result

1. Open the production URL on a phone and desktop. Check that the window, seat cushion, cat, and soft shadows all appear.
2. Switch between front and side views, then between moonlight and sunlight.
3. On a phone, enable **Purr** (**골골송**). Stroke the cat to hear the purr and tap it to hear the meow.
4. Select **Save photo** (**사진 저장**) and check that the downloaded PNG includes the background and cat. Check that the Korean feature notes are visible below the scene.
5. If an in-app browser still shows an old copy, close the old page, reopen the production URL, and confirm you are seeing the latest version.

[Cloudflare Pages Direct Upload documentation](https://developers.cloudflare.com/pages/get-started/direct-upload/)

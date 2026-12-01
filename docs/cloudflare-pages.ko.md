# Cloudflare Pages로 고양이 쓰다듬기 웹사이트 배포하기

[English](cloudflare-pages.md) · **한국어** · [简体中文](cloudflare-pages.zh-CN.md)

공개 데모는 **Cloudflare Pages Direct Upload**로 배포했습니다. 먼저 로컬에서 정적 파일을 확인하고, 별도 Pages 프로젝트의 운영 브랜치인 `main`에 업로드했습니다. 모바일 배경, 그림자, 소리를 수정한 뒤에도 같은 프로젝트와 주소를 사용했습니다.

## 1. 업로드 파일 준비하기

[로컬 실행 방법](../README.ko.md#로컬에서-같은-버전-실행하기)을 따라 사이트를 확인합니다. 업로드할 폴더의 최상위에 다음 네 항목이 있어야 합니다.

```text
index.html
style.css
cat.js
assets/
```

Git으로 저장소를 복제했다면 프로젝트의 최상위 폴더에서 아래 명령으로 업로드할 ZIP을 만들 수 있습니다.

```sh
git archive --format=zip --output=ssei-pages.zip HEAD index.html style.css cat.js assets
```

GitHub에서 ZIP을 내려받았다면 압축을 풀고 위 네 항목을 새 폴더에 복사합니다. 그 폴더를 그대로 업로드해도 됩니다. `index.html`은 첫 번째 폴더 수준에 두고, `assets/` 내부의 이름과 상대 경로는 그대로 둡니다. 참고 사진과 문서는 튜토리얼용입니다. 배포 패키지에는 실행에 필요한 파일만 담고, 인증 정보, 계정 ID, 로그인 캐시, 컴퓨터의 로컬 경로는 포함하지 않습니다.

## 2. 처음 배포하기

본인의 Cloudflare 계정에서 **Workers & Pages**를 열고, 정적 파일을 업로드하는 메뉴에서 새 Pages 프로젝트를 생성한 뒤 **Direct Upload**를 선택합니다. 원하는 프로젝트 이름을 정하고 1단계의 ZIP 또는 폴더를 업로드해 배포합니다. 사용 가능한 이름이면 일반적으로 `https://프로젝트이름.pages.dev/` 주소가 생깁니다. 실제 주소는 대시보드에서 확인합니다.

이 데모는 Wrangler로 같은 Direct Upload 작업을 했습니다. 본인의 Cloudflare 계정으로 로그인하고 **새** 프로젝트를 만듭니다. 명령의 `your-cat-site`를 자신의 프로젝트 이름으로 바꿉니다.

```sh
npx wrangler login
npx wrangler pages project create your-cat-site --production-branch main
```

Wrangler가 새 프로젝트 생성을 Workers로 넘기려 하면서 Pages로 직접 만들려면 `--force`를 사용하라고 안내한다면, 이번 `pages project create` 명령에만 `--force`를 붙입니다. 데모 프로젝트를 처음 만들 때는 이 옵션이 필요했고, 기존 프로젝트에 다시 업로드할 때는 일반 배포 명령을 사용했습니다.

## 3. 같은 주소에 업데이트하기

모바일 수정은 기존 프로젝트의 `main`에 배포했습니다. 대시보드에서는 해당 프로젝트에서 운영 배포를 하나 더 생성합니다. Wrangler를 사용한다면 업로드용 폴더를 다시 만들고 `pages deploy`에 그 폴더를 넘깁니다.

```sh
UPLOAD_DIR="$(mktemp -d)"
git archive HEAD index.html style.css cat.js assets | tar -xf - -C "$UPLOAD_DIR"
npx wrangler pages deploy "$UPLOAD_DIR" --project-name your-cat-site --branch main
```

이 예시는 커밋된 `HEAD` 파일을 묶습니다. 배포할 변경 사항을 먼저 커밋하세요. Wrangler는 이번 배포를 확인할 수 있는 주소를 반환합니다. 평소 공유할 때는 프로젝트의 고정 운영 주소를 사용합니다.

## 4. 공개 사이트 확인하기

1. 휴대폰과 데스크톱에서 운영 주소를 열어 창문과 쿠션, 고양이, 부드러운 그림자가 모두 나타나는지 확인합니다.
2. 정면과 옆모습을 바꾸고, 달빛과 햇빛을 전환합니다.
3. 휴대폰에서 **골골송**을 켭니다. 쓰다듬을 때 골골송이 나고, 가볍게 한 번 눌렀을 때 야옹 소리가 나는지 확인합니다.
4. **사진 저장**을 눌러 배경과 고양이가 함께 들어간 PNG가 저장되는지 확인합니다. 장면 아래의 한국어 기능 안내도 확인합니다.
5. 앱 안의 브라우저에서 이전 화면이 계속 나타나면 기존 페이지를 닫고 운영 주소를 다시 열어 최신 버전을 확인합니다.

[Cloudflare Pages Direct Upload 공식 문서](https://developers.cloudflare.com/pages/get-started/direct-upload/)

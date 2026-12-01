const $ = (id) => document.getElementById(id);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
const experience = $('experience');
const mediaPurr = $('purr-audio');
const meowAudio = $('meow-audio');
const appleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const useNativePurr = appleMobile || !window.AudioContext;
window.addEventListener('blur', () => {
  pointerId = null;
  tap = null;
  stopContact();
});
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const frontImage = new Image();
const restingImage = new Image();
const spriteWidth = 1536;
const spriteHeight = 1024;

function layer(w = spriteWidth, h = spriteHeight) {
  const element = document.createElement('canvas');
  element.width = w;
  element.height = h;
  return element;
}
const sideExpression = loadExpression('assets/ssei-lounging-relaxed.png', spriteWidth, spriteHeight, [
  { x: .824, y: .318, sourceX: .824, sourceY: .318, rx: .061, ry: .065 },
  { x: .915, y: .289, sourceX: .915, sourceY: .289, rx: .046, ry: .054 },
]);
const sideLean = loadExpression('assets/ssei-lounging-lean.png', spriteWidth, spriteHeight, [
  { x: .855, y: .367, sourceX: .858, sourceY: .321, rx: .122, ry: .149, sourceRy: .123 },
]);
let frontExpression, frontLean;
const body = layer();
const tail = layer();
const tailOutline = new Path2D(`M 0 454 H 253 Q 230 559 205 674
  Q 172 735 222 801 L 432 829 L 704 1024 H 0 Z`);
let alpha, frontAlpha, sideGroundShadow, frontGroundShadow;
frontImage.onload = () => {
  const mask = document.createElement('canvas');
  mask.width = 192;
  mask.height = 192;
  const maskContext = mask.getContext('2d');
  maskContext.drawImage(frontImage, 0, 0, mask.width, mask.height);
  frontAlpha = maskContext.getImageData(0, 0, mask.width, mask.height);
  frontExpression = loadExpression('assets/ssei-facing-relaxed.png', frontImage.naturalWidth, frontImage.naturalHeight, [
    { x: .418, y: .368, sourceX: .418, sourceY: .368, rx: .074, ry: .074 },
    { x: .632, y: .368, sourceX: .632, sourceY: .368, rx: .074, ry: .074 },
  ]);
  frontLean = loadExpression('assets/ssei-facing-lean.png', frontImage.naturalWidth, frontImage.naturalHeight, [
    { x: .527, y: .445, sourceX: .528, sourceY: .372, rx: .226, ry: .179, sourceRy: .147 },
  ]);
  frontGroundShadow = makeGroundShadow(frontImage, true);
  $('pose').disabled = false;
};
restingImage.onload = () => {
  const bodyContext = body.getContext('2d', { willReadFrequently: true });
  bodyContext.drawImage(restingImage, 0, 0);
  alpha = bodyContext.getImageData(0, 0, spriteWidth, spriteHeight).data;
  bodyContext.globalCompositeOperation = 'destination-out';
  bodyContext.fill(tailOutline);

  const tailContext = tail.getContext('2d');
  tailContext.clip(tailOutline);
  tailContext.drawImage(restingImage, 0, 0);
  sideGroundShadow = makeGroundShadow(body, false);
};
restingImage.src = 'assets/ssei-lounging.png';
frontImage.src = 'assets/ssei-facing.png';

const handImage = new Image();
const handSprite = document.createElement('canvas');
handImage.onload = () => {
  handSprite.width = handImage.naturalWidth;
  handSprite.height = handImage.naturalHeight;
  const handContext = handSprite.getContext('2d');
  handContext.drawImage(handImage, 0, 0);
  const fade = handContext.createLinearGradient(0, 0, handSprite.width, handSprite.height);
  fade.addColorStop(.77, '#fff');
  fade.addColorStop(.98, '#fff0');
  handContext.globalCompositeOperation = 'destination-in';
  handContext.fillStyle = fade;
  handContext.fillRect(0, 0, handSprite.width, handSprite.height);
};
handImage.src = 'assets/petting-hand.png';

const tailTip = { x: .185, y: .91 };

let width = 1, height = 1, pixelRatio = 1;
let night = false, front = false, sound = false;
let lastStroke = -Infinity, strength = 0, pressure = 0, tailBend = 0;
let strokeX = .5, strokeY = .5, pressureX = .5, pressureY = .5, wristAngle = 0;
let contact = null, pointerId = null, gesture = null, tailGrabX = null;
let tap = null;
let handOpacity = 0, handPosition = null;
let comfort = 0, comfortPeak = 0, lastGentlePet = -Infinity;
let audio, purr, purrLoading, previousTime = 0, purrLevel = 0;
let soundRequest = 0, pendingMedia = null, sampleUntil = 0;

new ResizeObserver(([entry]) => {
  width = entry.contentRect.width;
  height = entry.contentRect.height;
  pixelRatio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(width * pixelRatio));
  canvas.height = Math.max(1, Math.round(height * pixelRatio));
}).observe(canvas);

function catBox() {
  if (front) {
    const proportion = frontImage.naturalWidth / frontImage.naturalHeight || 1;
    const h = Math.min(height * .74, width * .76 / proportion);
    const w = h * proportion;
    return { x: (width - w) / 2, y: height * .58 - h * .52, w, h };
  }
  const w = Math.min(width * (width < 560 ? .82 : .77), height * 1.27);
  const h = w * spriteHeight / spriteWidth;
  return { x: (width - w) * .52, y: height * .54 - h * .48, w, h };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function drawSoftShadow(context, radius, color, offset, drawMask) {
  // Cast only the blurred shadow into view. The opaque mask stays off canvas.
  context.save();
  context.shadowColor = color;
  context.shadowBlur = radius * 2;
  context.shadowOffsetX = offset;
  drawMask();
  context.restore();
}

function makeGroundShadow(sprite, isFront) {
  const w = 420;
  const h = isFront ? 420 : 280;
  const pad = 86;
  const mask = layer(w + pad * 2, h + pad * 2);
  const paint = mask.getContext('2d');

  // Project the cat's silhouette down onto the cushion, away from the window.
  const ground = isFront ? .972 : .874;
  const slope = isFront ? 0 : -.205;
  const east = .25;
  const south = .155;
  paint.setTransform(1 + east * slope * h / w, (1 + south) * slope * h / w,
    -east, -south, pad + east * ground * h, pad + (1 + south) * ground * h);
  paint.drawImage(sprite, 0, 0, w, h);
  const cast = layer(mask.width, mask.height);
  const castContext = cast.getContext('2d');
  const offset = mask.width + pad;
  drawSoftShadow(castContext, 9, '#303125', offset, () => castContext.drawImage(mask, -offset, 0));
  drawSoftShadow(castContext, 3.5, '#30312591', offset, () => castContext.drawImage(mask, -offset, 0));

  const contact = layer(mask.width, mask.height);
  const near = contact.getContext('2d');
  const contour = isFront
    ? new Path2D('M .16 .827 C .22 .887 .30 .907 .357 .92 M .352 .935 C .385 .986 .475 .991 .502 .956 M .502 .956 C .54 .991 .617 .986 .654 .946 M .654 .939 C .74 .902 .804 .882 .847 .828')
    : new Path2D('M .18 .756 C .24 .817 .35 .822 .47 .803 C .61 .781 .724 .752 .813 .710 C .872 .687 .938 .678 .962 .649');
  near.setTransform(w, 0, 0, h, pad - offset, pad);
  near.lineCap = 'round';
  near.lineWidth = .041;
  drawSoftShadow(near, 6, '#25261a87', offset, () => near.stroke(contour));
  near.lineWidth = .014;
  drawSoftShadow(near, 2, '#25261a9c', offset, () => near.stroke(contour));

  return { cast, contact, pad, w, h };
}

function drawGroundShadow(box, shade) {
  if (!shade) return;
  const scaleX = box.w / shade.w;
  const scaleY = box.h / shade.h;
  const left = box.x - shade.pad * scaleX;
  const top = box.y - shade.pad * scaleY;
  const w = shade.cast.width * scaleX;
  const h = shade.cast.height * scaleY;
  ctx.save();
  ctx.globalAlpha = night ? .19 : .39;
  ctx.drawImage(shade.cast, left, top, w, h);
  ctx.globalAlpha = night ? .6 : .79;
  ctx.drawImage(shade.contact, left, top, w, h);
  ctx.restore();
}

function tailGroundShadow({ x, y, w, h }) {
  const sway = tailFlick * .039;
  const shift = sway - tailBend * .13;
  ctx.save();
  const offset = canvas.width + Math.ceil(w * pixelRatio);
  ctx.translate(x - offset / pixelRatio, y);
  ctx.scale(w, h);
  const contour = new Path2D(`M .047 .766 C ${.044 + shift * .18} .876
    ${.104 + shift * .64} .954 ${.220 + shift * .91} ${.969 - tailBend * .01}`);
  ctx.lineCap = 'round';
  ctx.lineWidth = .059;
  drawSoftShadow(ctx, Math.max(3, h * .021) * pixelRatio, night ? '#18192580' : '#292a1e7a', offset,
    () => ctx.stroke(contour));
  ctx.lineWidth = .019;
  drawSoftShadow(ctx, Math.max(1, h * .007) * pixelRatio, night ? '#1416246b' : '#27281ba1', offset,
    () => ctx.stroke(contour));
  ctx.restore();
}

function drawTail(box, breath) {
  const { x, y, w, h } = box;
  const sway = tailFlick * .039;
  if (Math.abs(tailBend) < .002 && Math.abs(sway) < .002) {
    ctx.drawImage(tail, x, y + breath, w, h);
    return;
  }
  // The upper rows stay anchored to the rump while the lower rows follow the hand.
  const row = 14;
  for (let sy = 450; sy < spriteHeight; sy += row) {
    const sourceHeight = Math.min(row + 2, spriteHeight - sy);
    const progress = (Math.max(0, sy - 680) / (spriteHeight - 680)) ** 1.4;
    ctx.drawImage(tail, 0, sy, 704, sourceHeight,
      x + (sway - tailBend * .13) * w * progress, y + breath + (sy / spriteHeight) * h - tailBend * h * .014 * progress,
      704 / spriteWidth * w, sourceHeight / spriteHeight * h + .2);
  }
}

function drawFur(image, box, breath, sourceWidth, sourceHeight) {
  const { x, y, w, h } = box;
  if (strength < .006 && headLift < .008 && Math.abs(earFlick) < .008) {
    ctx.drawImage(image, x, y + breath, w, h);
    return;
  }

  const strip = Math.ceil(sourceWidth / 47);
  const horizontalScale = w / sourceWidth;
  const verticalScale = h / sourceHeight;
  const center = clamp(pressureY, .10, .91);
  const headX = front ? .51 : .844;
  const earX = front ? (earSide < 0 ? .30 : .70) : (earSide < 0 ? .746 : .923);
  const boundaries = [0, .12, .29, .47, .62, center, 1].sort((a, b) => a - b);
  for (let sx = 0; sx < sourceWidth; sx += strip) {
    const sw = Math.min(strip + 2, sourceWidth - sx);
    const nx = (sx + sw * .5) / sourceWidth;
    const pressureWeight = Math.exp(-((nx - pressureX) ** 2) * 70) * strength;
    const lift = headLift * Math.exp(-((nx - headX) ** 2) * (front ? 14 : 35));
    const twitch = earFlick * Math.exp(-((nx - earX) ** 2) * 178);
    if (pressureWeight + lift + Math.abs(twitch) < .008) {
      ctx.drawImage(image, sx, 0, sw, sourceHeight,
        x + sx * horizontalScale, y + breath, sw * horizontalScale, h);
      continue;
    }

    // The brow and ears can move while the paws and the edge of the chest stay planted.
    const moved = boundaries.map(ny => {
      const dent = pressureWeight * .041 * Math.exp(-((ny - center) ** 2) * 33);
      const nudge = lift * .041 * (1 - smoothstep(.22, .66, ny));
      const flick = twitch * .033 * (1 - smoothstep(.055, .27, ny));
      return ny + dent - nudge - flick;
    });
    for (let row = 0; row < boundaries.length - 1; row++) {
      const sy = Math.round(boundaries[row] * sourceHeight);
      const sh = Math.round(boundaries[row + 1] * sourceHeight) - sy;
      if (sh <= 0) continue;
      const overlap = Math.min(2, sourceHeight - sy - sh);
      ctx.drawImage(image, sx, sy, sw, sh + overlap,
        x + sx * horizontalScale, y + breath + moved[row] * h,
        sw * horizontalScale, (moved[row + 1] - moved[row]) * h + overlap * verticalScale);
    }
  }
}

function loadExpression(file, w, h, eyes) {
  const image = new Image();
  const result = { patch: null, composite: null, base: null, opacity: -1, liftOpacity: -1 };
  image.onload = () => {
    const patch = layer(w, h);
    const patchContext = patch.getContext('2d');
    for (const eye of eyes) {
      const { x, y, sourceX, sourceY, rx, ry, sourceRx = rx, sourceRy = ry } = eye;
      const sw = Math.ceil(rx * w * 2);
      const sh = Math.ceil(ry * h * 2);
      const piece = layer(sw, sh);
      const pieceContext = piece.getContext('2d');
      pieceContext.drawImage(image,
        (sourceX - sourceRx) * image.naturalWidth, (sourceY - sourceRy) * image.naturalHeight,
        2 * sourceRx * image.naturalWidth, 2 * sourceRy * image.naturalHeight,
        0, 0, sw, sh);
      pieceContext.globalCompositeOperation = 'destination-in';
      pieceContext.scale(sw, sh);
      const feather = pieceContext.createRadialGradient(.5, .5, .27, .5, .5, .5);
      feather.addColorStop(0, '#fff');
      feather.addColorStop(1, '#fff0');
      pieceContext.fillStyle = feather;
      pieceContext.fillRect(0, 0, 1, 1);
      patchContext.drawImage(piece, x * w - sw / 2, y * h - sh / 2);
    }
    result.patch = patch;
    result.composite ??= layer(w, h);
  };
  image.src = file;
  return result;
}

function faceFrame(base, expression, lift) {
  const opacity = expression.patch ? Math.round(Math.max(comfort, blink) * 64) / 64 : 0;
  const liftOpacity = lift.patch ? Math.round(headLift * (1 - opacity * .65) * 48) / 64 : 0;
  if (opacity < .02 && liftOpacity < .02) return base;
  if (expression.base === base && expression.opacity === opacity && expression.liftOpacity === liftOpacity) {
    return expression.composite;
  }
  const composite = expression.composite ?? lift.composite;
  const painter = composite.getContext('2d');
  painter.clearRect(0, 0, composite.width, composite.height);
  painter.globalAlpha = 1;
  painter.drawImage(base, 0, 0);
  if (liftOpacity) {
    painter.globalAlpha = liftOpacity;
    painter.drawImage(lift.patch, 0, 0);
  }
  if (opacity) {
    painter.globalAlpha = opacity;
    painter.drawImage(expression.patch, 0, 0);
  }
  expression.composite = composite;
  expression.base = base;
  expression.opacity = opacity;
  expression.liftOpacity = liftOpacity;
  return composite;
}

function drawCat(box) {
  const breath = reducedMotion.matches ? 0 :
    Math.sin(breathPhase) * box.h * (.003 + comfort * .0016) + box.h * comfort * .002;
  if (front) {
    if (!frontAlpha) return;
    drawGroundShadow(box, frontGroundShadow);
    drawFur(faceFrame(frontImage, frontExpression, frontLean), box, breath, frontImage.naturalWidth, frontImage.naturalHeight);
    return;
  }
  if (!alpha) return;
  drawGroundShadow(box, sideGroundShadow);
  tailGroundShadow(box);
  if (Math.abs(tailBend) < .004 && Math.abs(tailFlick) < .004 &&
      strength < .004 && headLift < .008 && Math.abs(earFlick) < .008) {
    ctx.drawImage(faceFrame(restingImage, sideExpression, sideLean), box.x, box.y + breath, box.w, box.h);
  } else {
    drawTail(box, breath);
    drawFur(faceFrame(body, sideExpression, sideLean), box, breath, spriteWidth, spriteHeight);
  }
}

function drawHand(point) {
  if (!handImage.complete || !handImage.naturalWidth) return;
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.rotate(wristAngle);
  ctx.globalAlpha = handOpacity;
  const size = clamp(width * .104, 57, 106);
  ctx.shadowColor = night ? '#070b1290' : '#24231846';
  ctx.shadowBlur = 5 + (1 - strength) * 4;
  ctx.shadowOffsetY = 2 + (1 - strength) * 3;
  ctx.drawImage(handSprite, -size * .19, -size * .10, size, size);
  ctx.restore();
}

function frame(time) {
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const box = catBox();
  const elapsed = Math.min(time - previousTime, 45);
  const animate = !reducedMotion.matches;
  previousTime = time;
  if (gesture) advanceGesture(time, box);

  const active = time - lastStroke < 160;
  const contactPressure = active && contact && tailGrabX === null ? pressure : 0;
  if (contactPressure) {
    if (time - lastGentlePet > 160) comfortPeak = comfort;
    comfortPeak += (1 - comfortPeak) * (1 - Math.exp(-elapsed / 380));
    lastGentlePet = time;
  }
  const relaxation = Math.max(0, time - lastGentlePet - 480);
  comfort = comfortPeak * Math.exp(-relaxation / 525);
  strength += ((animate ? contactPressure : 0) - strength) * (1 - Math.exp(-elapsed / (active ? 33 : 95)));
  const follow = 1 - Math.exp(-elapsed / 23);
  pressureX += (strokeX - pressureX) * follow;
  pressureY += (strokeY - pressureY) * follow;
  const pull = tailGrabX !== null && contact ? clamp((tailGrabX - contact.x) / (box.w * .19), 0, 1) : 0;
  tailBend += ((animate ? pull : 0) - tailBend) * (1 - Math.exp(-elapsed / (pull > tailBend ? 37 : 118)));
  const forehead = contactPressure && (front ? strokeY < .42 : strokeX > .71 && strokeY < .40);
  if (forehead) lastHeadPet = time;
  const lean = animate && time - lastHeadPet < 185 ? 1 : 0;
  headLift = relaxToward(headLift, lean, elapsed, lean > headLift ? 185 : 295);
  breathPhase += elapsed / (1030 + comfort * 340);
  updateIdle(time, elapsed, animate && !active && !gesture && !document.hidden && !poseTransition);
  drawPose(box, time);

  handOpacity = animate ? handOpacity + (Number(Boolean(contact)) - handOpacity) * (1 - Math.exp(-elapsed / 36)) : Number(Boolean(contact));
  if (contact) {
    if (!handPosition || !animate) handPosition = { ...contact };
    handPosition.x += (contact.x - handPosition.x) * follow;
    handPosition.y += (contact.y - handPosition.y) * follow;
    wristAngle += (contact.angle - wristAngle) * follow;
  }
  if (handPosition && handOpacity > .025) drawHand(handPosition);
  const possibleTap = tap && time - tap.time < 350;
  updatePurr(Boolean(contactPressure) && !possibleTap, elapsed, time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function smoothstep(start, end, value) {
  const t = clamp((value - start) / (end - start), 0, 1);
  return t * t * (3 - 2 * t);
}

function relaxToward(value, target, elapsed, duration) {
  return target + (value - target) * Math.exp(-elapsed / duration);
}

const idleDurations = { blink: 1120, ear: 560, tail: 1320 };
let idleAction = null, nextIdle = 5200, lastIdle = '';
let blink = 0, earFlick = 0, tailFlick = 0, earSide = 1;
let headLift = 0, breathPhase = 0, purrEnergy = 0;
let lastHeadPet = -Infinity, poseTransition = null;

function updateIdle(time, elapsed, resting) {
  if (!resting) {
    idleAction = null;
    nextIdle = time + 4700;
  } else if (!idleAction && time >= nextIdle) {
    const available = (front ? ['blink', 'ear'] : ['blink', 'ear', 'tail']).filter(kind => kind !== lastIdle);
    const kind = available[Math.floor(Math.random() * available.length)];
    idleAction = { kind, start: time };
    lastIdle = kind;
    if (kind === 'ear') earSide = Math.random() < .5 ? -1 : 1;
  }
  let eyes = 0, ears = 0, tip = 0;
  if (idleAction) {
    const { kind, start } = idleAction;
    const progress = (time - start) / idleDurations[kind];
    if (progress >= 1) {
      idleAction = null;
      nextIdle = time + 4600 + Math.random() * 4000;
    } else {
      const envelope = Math.sin(progress * Math.PI) ** 2;
      if (kind === 'blink') eyes = smoothstep(0, .32, progress) * (1 - smoothstep(.56, 1, progress));
      if (kind === 'ear') ears = Math.sin(progress * Math.PI * 3) * envelope;
      if (kind === 'tail') tip = Math.sin(progress * Math.PI * 2) * envelope;
    }
  }
  blink = relaxToward(blink, eyes, elapsed, 55);
  earFlick = relaxToward(earFlick, ears, elapsed, 46);
  tailFlick = relaxToward(tailFlick, tip, elapsed, 75);
}

function setPurrEnabled(enabled) {
  sound = enabled;
  $('sound').setAttribute('aria-pressed', enabled);
  if (!enabled) {
    mediaPurr.loop = false;
    mediaPurr.pause();
    meowAudio.pause();
    if (mediaPurr.readyState) mediaPurr.currentTime = 0;
    sampleUntil = 0;
  }
}

function startNativePurr() {
  if (!sound || document.hidden || !mediaPurr.paused || pendingMedia !== null) return;
  const request = soundRequest;
  pendingMedia = request;
  mediaPurr.play().then(() => {
    if (pendingMedia === request) pendingMedia = null;
  }).catch(error => {
    if (pendingMedia === request) pendingMedia = null;
    if (error.name === 'AbortError' || request !== soundRequest || !sound || document.hidden) return;
    setPurrEnabled(false);
    $('notice').textContent = '소리가 재생되지 않았어요. 골골송을 다시 눌러 주세요.';
  });
}

function updatePurr(active, elapsed, time) {
  const audible = sound && !document.hidden && meowAudio.paused;
  if (useNativePurr) {
    mediaPurr.loop = audible && active;
    if (mediaPurr.loop) startNativePurr();
    return;
  }
  const preview = time < sampleUntil;
  const goal = audible ? Math.max(preview ? .70 : 0,
    active ? .39 + pressure * .20 + comfort * .30 : 0) : 0;
  purrEnergy = relaxToward(purrEnergy, goal, elapsed, goal > purrEnergy ? 420 : audible ? 670 : 95);
  if (!purr) return;
  const volume = purrEnergy < .005 ? 0 : purrEnergy * .86;
  if (Math.abs(volume - purrLevel) < .004 && (volume || !purrLevel)) return;
  purr.gain.setTargetAtTime(volume, audio.currentTime, .085);
  purrLevel = volume;
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  stopContact();
  gesture = null;
  tap = null;
  sampleUntil = 0;
  mediaPurr.loop = false;
  mediaPurr.pause();
  meowAudio.pause();
  purrEnergy = 0;
  if (purr) {
    purr.gain.setTargetAtTime(0, audio.currentTime, .085);
    purrLevel = 0;
  }
});

function drawPose(box, time) {
  if (!poseTransition) {
    drawCat(box);
    return;
  }
  const p = (time - poseTransition.start) / 430;
  if (p >= 1) {
    poseTransition = null;
    drawCat(box);
    return;
  }
  ctx.save();
  ctx.globalAlpha = 1 - smoothstep(0, .66, p);
  ctx.drawImage(poseTransition.previous, 0, 0, width, height);
  ctx.globalAlpha = smoothstep(.25, 1, p);
  drawCat(box);
  ctx.restore();
}

function advanceGesture(time, box) {
  const progress = clamp((time - gesture.time) / 720, 0, 1);
  if (progress === 1) {
    gesture = null;
    stopContact();
    return;
  }
  const fraction = .5 - Math.cos(progress * Math.PI) / 2;
  const zone = gesture.zone;
  let nx, ny;
  if (zone === 'tail') {
    tailGrabX = box.x + box.w * tailTip.x;
    nx = tailTip.x - fraction * .21;
    ny = tailTip.y - fraction * .045;
  } else if (front) {
    nx = .34 + fraction * .33;
    ny = (zone === 'head' ? .29 : .67) - Math.sin(fraction * Math.PI) * .026;
  } else if (zone === 'head') {
    nx = .741 + fraction * .156;
    ny = .215 + fraction * .048;
  } else {
    nx = .72 - fraction * .39;
    ny = .405 + fraction * .102 - Math.sin(fraction * Math.PI) * .065;
  }
  stroke(box.x + box.w * nx, box.y + box.h * ny, time, .36 + .57 * Math.sin(progress * Math.PI));
}

function catZone(x, y) {
  const box = catBox();
  const nx = (x - box.x) / box.w;
  const ny = (y - box.y) / box.h;
  if (tailGrabX !== null && nx > -.18 && nx < .29 && ny > .65 && ny < 1.08) return 'tail';
  if (nx < 0 || nx >= 1 || ny < 0 || ny >= 1) return null;

  const data = front ? frontAlpha?.data : alpha;
  if (!data) return null;
  const maskWidth = front ? frontAlpha.width : spriteWidth;
  const maskHeight = front ? frontAlpha.height : spriteHeight;
  const sx = Math.floor(nx * maskWidth);
  const sy = Math.floor(ny * maskHeight);
  if (data[(sy * maskWidth + sx) * 4 + 3] < 105) return null;
  return !front && tail.getContext('2d').isPointInPath(tailOutline, sx, sy) ? 'tail' : 'body';
}

function localPoint(event) {
  const box = canvas.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
}

function stroke(x, y, time, gesturePressure) {
  const box = catBox();
  strokeX = clamp((x - box.x) / box.w, 0, 1);
  strokeY = clamp((y - box.y) / box.h, 0, 1);
  const dx = contact ? x - contact.x : 0;
  const dy = contact ? y - contact.y : 0;
  const distance = Math.hypot(dx, dy);
  const speed = distance / Math.max(8, time - lastStroke);
  pressure = gesturePressure ?? clamp(.32 + Math.sqrt(speed) * .52, .32, .94);
  const face = (front || strokeX > .72) && strokeY < .43;
  const approach = tailGrabX !== null ? 1.54 : face ? -1.23 : 0;
  const angle = approach + clamp(dx * .012 + dy * .004, -.19, .19);
  if (!contact && (!handPosition || handOpacity < .15 || Math.hypot(x - handPosition.x, y - handPosition.y) > box.w * .22)) {
    pressureX = strokeX;
    pressureY = strokeY;
    handPosition = { x, y };
    wristAngle = angle;
  }
  contact = { x, y, angle };
  lastStroke = time;
}

function stopContact() {
  contact = null;
  tailGrabX = null;
  canvas.removeAttribute('data-touching');
}

function touchCat(event) {
  gesture = null;
  const { x, y } = localPoint(event);
  const zone = catZone(x, y);
  if (!zone) {
    stopContact();
    return;
  }
  tailGrabX = zone === 'tail' ? (tailGrabX ?? x) : null;
  canvas.setAttribute('data-touching', '');
  stroke(x, y, performance.now());
}

canvas.addEventListener('pointermove', (event) => {
  if (!event.isPrimary || (event.pointerType !== 'mouse' && event.pointerId !== pointerId)) return;
  if (tap && !isShortTap(event)) tap = null;
  touchCat(event);
});
canvas.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary) return;
  pointerId = event.pointerId;
  const { x, y } = localPoint(event);
  tap = catZone(x, y) === 'body' ? { x, y, time: performance.now() } : null;
  canvas.setPointerCapture(pointerId);
  touchCat(event);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) {
  canvas.addEventListener(type, (event) => {
    if (!event.isPrimary) return;
    if (event.type === 'pointerup' && tap && isShortTap(event)) playMeow();
    tap = null;
    pointerId = null;
    stopContact();
  });
}

function isShortTap(event) {
  const { x, y } = localPoint(event);
  return performance.now() - tap.time < 350 && Math.hypot(x - tap.x, y - tap.y) < 10;
}

function playMeow() {
  if (!sound || document.hidden || !meowAudio.paused) return;
  sampleUntil = 0;
  if (pendingMedia !== null) {
    soundRequest++;
    pendingMedia = null;
  }
  mediaPurr.loop = false;
  mediaPurr.pause();
  if (meowAudio.readyState) meowAudio.currentTime = 0;
  meowAudio.play().catch(error => {
    if (error.name !== 'AbortError' && sound && !document.hidden) {
      $('notice').textContent = '야옹 소리를 재생하지 못했어요. 다시 눌러 주세요.';
    }
  });
}

function pet(zone) {
  if (front && zone === 'tail') return;
  stopContact();
  gesture = { zone, time: performance.now() };
  if (useNativePurr && zone !== 'tail') startNativePurr();
  if (sound && audio && audio.state !== 'running') audio.resume().catch(() => {});
}
$('back').addEventListener('click', () => pet('back'));
$('head').addEventListener('click', () => pet('head'));
$('tail').addEventListener('click', () => pet('tail'));
document.addEventListener('keydown', (event) => {
  if (event.code === 'Escape') {
    if (experience.classList.contains('expanded')) setExpanded(false);
  }
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.code === 'KeyH') pet('head');
  if (event.code === 'KeyT') pet('tail');
  if (event.code === 'KeyM' && !event.repeat) playMeow();
  if (event.code === 'Space' && !event.target.closest('button, input')) {
    event.preventDefault();
    pet('back');
  }
});

$('pose').addEventListener('click', () => {
  if (!reducedMotion.matches) {
    const previous = layer(canvas.width, canvas.height);
    previous.getContext('2d').drawImage(canvas, 0, 0);
    poseTransition = { previous, start: performance.now() };
  }
  headLift = 0;
  lastHeadPet = -Infinity;
  front = !front;
  gesture = null;
  stopContact();
  handOpacity = 0;
  strength = 0;
  $('pose').textContent = front ? '옆모습 보기' : '정면 보기';
  $('pose').setAttribute('aria-pressed', front);
  $('back-label').textContent = front ? '가슴' : '등';
  $('tail').disabled = front;
  canvas.setAttribute('aria-label', front ? '정면을 바라보는 쎄이' : '창가에서 쉬고 있는 쎄이');
});

$('night').addEventListener('click', () => {
  night = !night;
  document.body.classList.toggle('night', night);
  $('night').setAttribute('aria-pressed', night);
  $('night').textContent = night ? '햇빛' : '달빛';
});
function tonePhotoLayer(context, brightness, saturation, drawLayer) {
  if ('filter' in context) {
    context.save();
    context.filter = `brightness(${brightness}) saturate(${saturation})`;
    drawLayer(context);
    context.restore();
    return;
  }
  const { width, height } = context.canvas;
  const layerContext = layer(width, height).getContext('2d');
  drawLayer(layerContext);
  const pixels = layerContext.getImageData(0, 0, width, height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const gray = .213 * data[i] + .715 * data[i + 1] + .072 * data[i + 2];
    for (let channel = 0; channel < 3; channel++) {
      data[i + channel] = brightness * (gray + saturation * (data[i + channel] - gray));
    }
  }
  layerContext.putImageData(pixels, 0, 0);
  context.drawImage(layerContext.canvas, 0, 0);
}

$('photo').addEventListener('click', async () => {
  const button = $('photo');
  button.disabled = true;
  const notice = $('notice');
  try {
    const background = $('scene-background');
    await background.decode();
    if (!canvas.width || !canvas.height || !(front ? frontAlpha : alpha)) {
      throw new Error('Scene is still loading');
    }
    const photo = document.createElement('canvas');
    photo.width = canvas.width;
    photo.height = canvas.height;
    const output = photo.getContext('2d');
    const { width: w, height: h } = photo;
    const ratio = Math.max(w / background.naturalWidth, h / background.naturalHeight);
    const imageWidth = background.naturalWidth * ratio;
    const imageHeight = background.naturalHeight * ratio;
    const [x, y] = getComputedStyle(background).objectPosition.split(' ').map(value => parseFloat(value) / 100);
    const paintBackground = painter => painter.drawImage(background, (w - imageWidth) * x,
      (h - imageHeight) * y, imageWidth, imageHeight);
    if (night) {
      tonePhotoLayer(output, .61, .46, paintBackground);
      const moonlight = output.createLinearGradient(0, 0, w, h);
      moonlight.addColorStop(0, '#6989ba45');
      moonlight.addColorStop(.9, '#1516388a');
      output.fillStyle = moonlight;
      output.fillRect(0, 0, w, h);
      tonePhotoLayer(output, .72, .73, painter => painter.drawImage(canvas, 0, 0));
    } else {
      paintBackground(output);
      output.drawImage(canvas, 0, 0);
    }
    const blob = await new Promise(resolve => photo.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('PNG unavailable');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '쎄이.png';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notice.textContent = '쎄이 사진을 내려받았어요.';
  } catch {
    notice.textContent = '사진을 저장하지 못했어요. 잠시 후 다시 눌러 주세요.';
  } finally {
    button.disabled = false;
  }
});

function loadPurr() {
  if (!purrLoading) {
    purrLoading = (async () => {
      const response = await fetch(mediaPurr.src);
      if (!response.ok) throw new Error('Purr audio could not be loaded');
      const buffer = await audio.decodeAudioData(await response.arrayBuffer());
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      source.buffer = buffer;
      source.loop = true;
      gain.gain.value = 0;
      source.connect(gain).connect(audio.destination);
      source.start();
      purr = gain;
    })().catch(error => {
      purrLoading = null;
      throw error;
    });
  }
  return purrLoading;
}

$('sound').addEventListener('click', async () => {
  const request = ++soundRequest;
  pendingMedia = null;
  $('notice').textContent = '';
  if (sound) {
    setPurrEnabled(false);
    return;
  }
  setPurrEnabled(true);
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch {
    // Some embedded browsers restrict audio session categories.
  }
  if (useNativePurr) {
    // Start native media in the tap handler to satisfy iPhone's playback policy.
    startNativePurr();
    return;
  }
  try {
    if (!audio) audio = new AudioContext();
    await Promise.all([audio.resume(), loadPurr()]);
    if (request !== soundRequest || !sound || document.hidden) return;
    sampleUntil = performance.now() + 1050;
    purrEnergy = Math.max(purrEnergy, .35);
  } catch {
    if (request !== soundRequest) return;
    setPurrEnabled(false);
    $('notice').textContent = '소리가 재생되지 않았어요. 골골송을 다시 눌러 주세요.';
  }
});

function setExpanded(active) {
  experience.classList.toggle('expanded', active);
  document.body.style.overflow = active ? 'hidden' : '';
  $('fullscreen').setAttribute('aria-pressed', active);
  $('fullscreen').textContent = active ? '전체 화면 종료' : '전체 화면';
}

$('fullscreen').addEventListener('click', async () => {
  if (experience.classList.contains('expanded')) {
    setExpanded(false);
  } else if (document.fullscreenElement === experience) {
    await document.exitFullscreen();
  } else {
    try {
      await experience.requestFullscreen();
    } catch {
      setExpanded(true);
    }
  }
});
document.addEventListener('fullscreenchange', () => {
  const active = document.fullscreenElement === experience;
  $('fullscreen').setAttribute('aria-pressed', active);
  $('fullscreen').textContent = active ? '전체 화면 종료' : '전체 화면';
});

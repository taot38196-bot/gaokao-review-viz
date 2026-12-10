// Gemini-chan 60fps Articulated Chibi Rig (Live2D-style procedural bone animation)
window.GeminiRig = (function () {
  function drawFourStar(ctx, x, y, r, rot, fill, stroke) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.beginPath();
    const inner = r * 0.32;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : inner;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); }
    ctx.restore();
  }

  function create(canvas) {
    const ctx = canvas.getContext('2d');
    const LOGICAL = 220; // crisp internal coordinate space (center X=110, ground Y=204)
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = LOGICAL * dpr;
    canvas.height = LOGICAL * dpr;

    // Secondary spring states
    let ahogeAng = 0, ahogeVel = 0;
    let earLTwitch = 0, earRTwitch = 0;
    let blinkVal = 0; // 0 = open, 1 = closed
    let blinkPhase = 0; // 0 = idle, 1 = closing, 2 = opening
    let nextBlink = 140;
    let nextEarTwitch = 110;
    let lookX = 0, lookY = 0;
    let targetLookX = 0, targetLookY = 0;

    // Track pointer anywhere on screen for subtle eye/head following
    window.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.45;
      const dx = (e.clientX - cx) / 180;
      const dy = (e.clientY - cy) / 180;
      targetLookX = Math.max(-1, Math.min(1, dx));
      targetLookY = Math.max(-1, Math.min(1, dy));
    }, { passive: true });

    function drawCatEar(side, twitch, droop) {
      // side: -1 left, +1 right
      ctx.save();
      ctx.translate(side * 34, -42);
      ctx.rotate(side * (0.28 + droop * 0.22) + twitch * side * 0.35);

      // Outer ear
      const g = ctx.createLinearGradient(0, -34, 0, 8);
      g.addColorStop(0, '#c084fc');
      g.addColorStop(0.55, '#818cf8');
      g.addColorStop(1, '#6366f1');
      ctx.beginPath();
      ctx.moveTo(-16, 8);
      ctx.quadraticCurveTo(-18, -16, 0, -34);
      ctx.quadraticCurveTo(18, -14, 16, 8);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#312e81';
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Inner pink ear
      ctx.beginPath();
      ctx.moveTo(-9, 4);
      ctx.quadraticCurveTo(-9, -11, 0, -23);
      ctx.quadraticCurveTo(9, -10, 9, 4);
      ctx.closePath();
      ctx.fillStyle = '#fbcfe8';
      ctx.fill();

      // Fluffy white inner tufts
      ctx.beginPath();
      ctx.moveTo(-7, 5);
      ctx.quadraticCurveTo(-2, -3, 2, 2);
      ctx.quadraticCurveTo(5, -4, 8, 5);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      ctx.restore();
    }

    function drawTail(t, mood, isWalking) {
      ctx.save();
      ctx.translate(16, 162);
      const speed = mood === 'cheer' ? 9 : (isWalking ? 7.5 : (mood === 'eat' ? 8 : 3.2));
      const amp = mood === 'cheer' ? 0.36 : (isWalking ? 0.28 : (mood === 'shy' ? 0.12 : 0.2));
      const baseRot = Math.sin(t * speed) * amp + (mood === 'cheer' ? -0.35 : 0);
      ctx.rotate(baseRot);

      const wagTip = Math.sin(t * speed - 0.9) * 14;
      const g = ctx.createLinearGradient(0, 0, 56, -42);
      g.addColorStop(0, '#6366f1');
      g.addColorStop(0.45, '#38bdf8');
      g.addColorStop(0.75, '#c084fc');
      g.addColorStop(1, '#f9a8d4');

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(24, 6, 48, -6 + wagTip * 0.4, 54, -34 + wagTip);
      ctx.bezierCurveTo(58, -50 + wagTip, 38, -56 + wagTip, 28, -40 + wagTip * 0.6);
      ctx.bezierCurveTo(22, -26, 16, -12, -2, -12);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#312e81';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Fluffy tip highlight
      ctx.beginPath();
      ctx.arc(41, -37 + wagTip * 0.8, 7, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fill();
      ctx.restore();
    }

    function drawHairBack(t, sway) {
      ctx.save();
      ctx.translate(110, 96);
      ctx.rotate(sway * 0.6);

      const g = ctx.createLinearGradient(0, -40, 0, 82);
      g.addColorStop(0, '#6366f1');
      g.addColorStop(0.55, '#a78bfa');
      g.addColorStop(1, '#f472b6');

      const waveL = Math.sin(t * 2.6) * 3.5;
      const waveR = Math.sin(t * 2.6 + 1.2) * 3.5;

      ctx.beginPath();
      ctx.moveTo(-48, -18);
      ctx.bezierCurveTo(-68, 12, -74 + waveL, 54, -52 + waveL, 74);
      ctx.quadraticCurveTo(-32, 66, -24, 76);
      ctx.quadraticCurveTo(0, 68, 24, 76);
      ctx.quadraticCurveTo(32, 66, 52 + waveR, 74);
      ctx.bezierCurveTo(74 + waveR, 54, 68, 12, 48, -18);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#312e81';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Side hair buns tucked behind ears
      [-46, 46].forEach((bx) => {
        ctx.beginPath();
        ctx.arc(bx, -18, 14, 0, Math.PI * 2);
        ctx.fillStyle = '#818cf8';
        ctx.fill();
        ctx.strokeStyle = '#312e81';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      });

      ctx.restore();
    }

    function drawLeg(x, swing, lift) {
      ctx.save();
      ctx.translate(x, 168);
      ctx.rotate(swing);

      // Cute stubby chibi leg
      ctx.beginPath();
      ctx.roundRect(-7.5, -2 - lift, 15, 24, 7);
      ctx.fillStyle = '#ffe8dc';
      ctx.fill();
      ctx.strokeStyle = '#4c1d95';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // White knitted leg warmer cuff
      ctx.beginPath();
      ctx.roundRect(-8.5, 11 - lift, 17, 9, 4);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Navy Mary Jane shoe
      ctx.beginPath();
      ctx.ellipse(1, 23 - lift, 10, 6.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#1e1b4b';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Iridescent strap
      ctx.beginPath();
      ctx.moveTo(-6, 20 - lift);
      ctx.lineTo(7, 20 - lift);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    }

    function drawArm(side, angle) {
      // side: -1 left, +1 right
      ctx.save();
      ctx.translate(110 + side * 20, 141);
      ctx.rotate(angle);

      // Detached flared idol sleeve (navy with white ruffle cuff & gold trim)
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(6, 0);
      ctx.lineTo(10, 19);
      ctx.lineTo(-10, 19);
      ctx.closePath();
      ctx.fillStyle = '#1e2952';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Gold sleeve trim
      ctx.beginPath();
      ctx.moveTo(-9, 15);
      ctx.lineTo(9, 15);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // White ruffle cuff
      ctx.beginPath();
      ctx.roundRect(-10.5, 17, 21, 6, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Little paw hand
      ctx.beginPath();
      ctx.arc(0, 26, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe8dc';
      ctx.fill();
      ctx.strokeStyle = '#4c1d95';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    }

    function drawTorso(breathY) {
      ctx.save();
      ctx.translate(110, 148 + breathY);

      // Skirt back white petticoat ruffle
      ctx.beginPath();
      ctx.moveTo(-24, 16);
      ctx.quadraticCurveTo(0, 28, 24, 16);
      ctx.lineTo(28, 23);
      ctx.quadraticCurveTo(0, 32, -28, 23);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Navy pleated skirt
      ctx.beginPath();
      ctx.moveTo(-16, 4);
      ctx.lineTo(16, 4);
      ctx.lineTo(25, 22);
      ctx.quadraticCurveTo(0, 26, -25, 22);
      ctx.closePath();
      ctx.fillStyle = '#1e2952';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.3;
      ctx.stroke();

      // Gold skirt trim
      ctx.beginPath();
      ctx.moveTo(-23, 19);
      ctx.quadraticCurveTo(0, 23, 23, 19);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Mandarin halter crop top
      ctx.beginPath();
      ctx.moveTo(-10, -14);
      ctx.lineTo(10, -14);
      ctx.lineTo(16, 6);
      ctx.lineTo(-16, 6);
      ctx.closePath();
      ctx.fillStyle = '#1e2952';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.3;
      ctx.stroke();

      // White chest diamond & iridescent star emblem
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(9, -3);
      ctx.lineTo(0, 4);
      ctx.lineTo(-9, -3);
      ctx.closePath();
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Purple iridescent waist sash + center Gemini star
      ctx.beginPath();
      ctx.roundRect(-16, 3, 32, 5.5, 3);
      ctx.fillStyle = '#a78bfa';
      ctx.fill();
      ctx.strokeStyle = '#312e81';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      drawFourStar(ctx, 0, 5.5, 6.5, 0, '#e0f2fe', '#6366f1');
      drawFourStar(ctx, 0, -4, 5, 0, '#f0abfc', '#4f46e5');

      ctx.restore();
    }

    function drawTaiyaki(x, y, chewPhase) {
      ctx.save();
      ctx.translate(x, y + Math.sin(chewPhase) * 2.5);
      ctx.rotate(-0.12 + Math.sin(chewPhase) * 0.08);
      // Crispy golden fish biscuit
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 9.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Tail fin
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(20, -6);
      ctx.lineTo(20, 6);
      ctx.closePath();
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.stroke();
      // Cute fish eye
      ctx.beginPath();
      ctx.arc(-7, -2, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = '#78350f';
      ctx.fill();
      ctx.restore();
    }

    function drawEye(cx, cy, irisTop, irisBot, mood, blink, lx, ly, t) {
      ctx.save();
      ctx.translate(cx, cy);

      if (mood === 'shy') {
        // Cute squinted > < eyes
        ctx.strokeStyle = '#4c1d95';
        ctx.lineWidth = 3.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const s = cx < 0 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(-9 * s, -7);
        ctx.lineTo(8 * s, 0);
        ctx.lineTo(-9 * s, 7);
        ctx.stroke();
        ctx.restore();
        return;
      }

      if (mood === 'eat' || blink > 0.82) {
        // Happy curved closed eye arc
        ctx.strokeStyle = '#312e81';
        ctx.lineWidth = 3.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-11, 2);
        ctx.quadraticCurveTo(0, mood === 'eat' ? -9 : -5, 11, 2);
        ctx.stroke();
        ctx.restore();
        return;
      }

      const openScale = Math.max(0.08, 1 - blink);
      ctx.scale(1, openScale);

      // Sclera
      ctx.beginPath();
      ctx.ellipse(0, 0, 12.5, 13.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      // Iris with pointer tracking
      const px = lx * 3.2;
      const py = ly * 2.4;
      const ig = ctx.createLinearGradient(px, py - 11, px, py + 11);
      ig.addColorStop(0, irisTop);
      ig.addColorStop(1, irisBot);
      ctx.beginPath();
      ctx.ellipse(px, py + 0.5, 10, 11.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = ig;
      ctx.fill();

      // Deep pupil
      ctx.beginPath();
      ctx.ellipse(px, py + 0.8, 5, 5.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(30, 16, 60, 0.55)';
      ctx.fill();

      // Star sparkle inside pupil when cheering
      if (mood === 'cheer') {
        drawFourStar(ctx, px, py + 0.5, 5.2, t * 2.5, '#ffffff', null);
      }

      // Luminous anime eye highlights
      ctx.beginPath();
      ctx.arc(px - 3.6, py - 4.2, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px + 3.8, py + 4.4, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fill();

      // Upper lash line
      ctx.beginPath();
      ctx.moveTo(-13.5, -2);
      ctx.quadraticCurveTo(0, -15, 13.5, -2);
      ctx.strokeStyle = '#312e81';
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.restore();
    }

    function drawHead(t, mood, sway, breathY, walkBob) {
      ctx.save();
      ctx.translate(110, 90 + breathY * 1.1 + walkBob * 0.4);
      ctx.rotate(sway + lookX * 0.06);

      // Ears (attached to head)
      const droop = mood === 'shy' ? 1 : 0;
      drawCatEar(-1, earLTwitch, droop);
      drawCatEar(1, earRTwitch, droop);

      // Curved spring-physics ahoge on crown
      ctx.save();
      ctx.translate(0, -52);
      ctx.rotate(ahogeAng);
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.bezierCurveTo(-10, -14, 10, -28, 22, -16);
      ctx.bezierCurveTo(10, -18, 2, -6, 6, 4);
      ctx.closePath();
      ctx.fillStyle = '#818cf8';
      ctx.fill();
      ctx.strokeStyle = '#312e81';
      ctx.lineWidth = 2.3;
      ctx.stroke();
      ctx.restore();

      // Head / face base (ultra-cute squishy chibi oval)
      ctx.beginPath();
      ctx.ellipse(0, 5, 48, 42, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#fff0e6';
      ctx.fill();
      ctx.strokeStyle = '#4c1d95';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Rosy cheeks
      const blushAlpha = mood === 'shy' ? 0.62 : (mood === 'cheer' || mood === 'eat' ? 0.42 : 0.28);
      [-28, 28].forEach((bx) => {
        ctx.beginPath();
        ctx.ellipse(bx, 18, 9.5, 5.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(244, 114, 182, ${blushAlpha})`;
        ctx.fill();
      });

      // Heterochromia eyes: viewer's left = rosy magenta-pink, viewer's right = golden-amber
      drawEye(-19, 8, '#be185d', '#f472b6', mood, blinkVal, lookX, lookY, t);
      drawEye(19, 8, '#b45309', '#fbbf24', mood, blinkVal, lookX, lookY, t);

      // Mouth (animated!)
      ctx.save();
      ctx.translate(0, 24);
      ctx.strokeStyle = '#6d28d9';
      ctx.lineWidth = 2.3;
      ctx.lineCap = 'round';
      if (mood === 'cheer') {
        // Joyful open smile with tiny fang
        ctx.beginPath();
        ctx.arc(0, -1, 7.5, 0, Math.PI);
        ctx.closePath();
        ctx.fillStyle = '#fb7185';
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(2, -1); ctx.lineTo(5, -1); ctx.lineTo(3.5, 2.5);
        ctx.closePath(); ctx.fill();
      } else if (mood === 'eat') {
        // Actively chewing mouth!
        const openAmt = 2 + Math.abs(Math.sin(t * 14)) * 5.5;
        ctx.beginPath();
        ctx.ellipse(0, 1, 5.5, openAmt, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#fb7185';
        ctx.fill();
        ctx.stroke();
      } else if (mood === 'shy') {
        // Wavy flustered cat mouth
        ctx.beginPath();
        ctx.moveTo(-7, 2);
        ctx.quadraticCurveTo(-3.5, -2, 0, 1);
        ctx.quadraticCurveTo(3.5, -2, 7, 2);
        ctx.stroke();
      } else {
        // Classic cute cat-mouth ω
        ctx.beginPath();
        ctx.moveTo(-7.5, 0);
        ctx.quadraticCurveTo(-3.8, 5, 0, 0.5);
        ctx.quadraticCurveTo(3.8, 5, 7.5, 0);
        ctx.stroke();
      }
      ctx.restore();

      // Front bangs + cheek-framing locks
      const hg = ctx.createLinearGradient(0, -48, 0, 26);
      hg.addColorStop(0, '#6366f1');
      hg.addColorStop(0.65, '#a78bfa');
      hg.addColorStop(1, '#e879f9');

      ctx.beginPath();
      ctx.moveTo(-48, 6);
      ctx.quadraticCurveTo(-52, -46, 0, -52);
      ctx.quadraticCurveTo(52, -46, 48, 6);
      ctx.lineTo(41, 22);
      ctx.quadraticCurveTo(39, -6, 30, -12);
      ctx.lineTo(24, 6);
      ctx.quadraticCurveTo(18, -12, 10, -14);
      ctx.lineTo(2, 7);
      ctx.quadraticCurveTo(-4, -12, -12, -14);
      ctx.lineTo(-22, 6);
      ctx.quadraticCurveTo(-28, -10, -35, -10);
      ctx.lineTo(-41, 22);
      ctx.closePath();
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.strokeStyle = '#312e81';
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Luminous hair halo highlight
      ctx.beginPath();
      ctx.moveTo(-26, -24);
      ctx.quadraticCurveTo(0, -34, 26, -24);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Prominent iridescent four-pointed Gemini star hairclip (viewer's right)
      const sg = ctx.createLinearGradient(22, -38, 52, -8);
      sg.addColorStop(0, '#67e8f9');
      sg.addColorStop(0.5, '#c084fc');
      sg.addColorStop(1, '#f472b6');
      drawFourStar(ctx, 37, -23, 17, 0.12, sg, '#312e81');
      drawFourStar(ctx, 25, -10, 7.5, -0.1, '#bae6fd', '#312e81');

      ctx.restore();
    }

    function render(state) {
      // state: { t, mood, isWalking, walkPhase, velX, velY, squashX, squashY, flipX }
      const { t, mood, isWalking, walkPhase, velX, velY, squashX, squashY, flipX } = state;

      // Update natural blinking
      nextBlink--;
      if (nextBlink <= 0 && blinkPhase === 0) {
        blinkPhase = 1;
        nextBlink = 130 + Math.floor(Math.random() * 170);
      }
      if (blinkPhase === 1) {
        blinkVal += 0.24;
        if (blinkVal >= 1) { blinkVal = 1; blinkPhase = 2; }
      } else if (blinkPhase === 2) {
        blinkVal -= 0.2;
        if (blinkVal <= 0) { blinkVal = 0; blinkPhase = 0; }
      }

      // Update independent cat-ear twitches
      nextEarTwitch--;
      if (nextEarTwitch <= 0) {
        if (Math.random() < 0.5) earLTwitch = 1;
        else earRTwitch = 1;
        nextEarTwitch = 95 + Math.floor(Math.random() * 140);
      }
      earLTwitch *= 0.82;
      earRTwitch *= 0.82;

      // Smooth eye tracking
      lookX += (targetLookX - lookX) * 0.14;
      lookY += (targetLookY - lookY) * 0.14;

      // Secondary spring physics for ahoge
      const targetAhoge = Math.max(-0.5, Math.min(0.5, -velX * 0.08 + Math.sin(t * 2.2) * 0.08));
      ahogeVel += (targetAhoge - ahogeAng) * 0.18 + Math.max(-0.25, Math.min(0.25, velY * 0.02));
      ahogeVel *= 0.78;
      ahogeAng += ahogeVel;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, LOGICAL, LOGICAL);

      // Soft ground shadow
      const walkBob = isWalking ? -Math.abs(Math.sin(walkPhase)) * 7 : 0;
      const shadowScale = Math.max(0.65, 1 + walkBob * 0.03);
      ctx.beginPath();
      ctx.ellipse(110, 198, 34 * shadowScale, 7.5 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
      ctx.fill();

      // Apply character root transform (mirror + jelly squish)
      ctx.translate(110, 196);
      ctx.scale(flipX * squashX, squashY);
      ctx.translate(-110, -196);

      const breathY = Math.sin(t * 2.4) * 1.8;
      const sway = isWalking
        ? Math.sin(walkPhase) * 0.055
        : Math.sin(t * 1.6) * 0.032;

      // 1. Tail (back)
      drawTail(t, mood, isWalking);

      // 2. Back hair
      drawHairBack(t, sway);

      // 3. Articulated alternating legs!
      let legLSwing = 0, legRSwing = 0, legLLift = 0, legRLift = 0;
      if (isWalking) {
        legLSwing = Math.sin(walkPhase) * 0.42;
        legRSwing = -Math.sin(walkPhase) * 0.42;
        legLLift = Math.max(0, Math.cos(walkPhase)) * 4.5;
        legRLift = Math.max(0, -Math.cos(walkPhase)) * 4.5;
      } else if (mood === 'cheer') {
        const hop = Math.abs(Math.sin(t * 8));
        legLSwing = 0.16 * hop;
        legRSwing = -0.16 * hop;
        legLLift = hop * 5;
        legRLift = hop * 5;
      }
      drawLeg(97, legLSwing, legLLift);
      drawLeg(123, legRSwing, legRLift);

      // 4. Torso & Dress
      ctx.save();
      ctx.translate(0, walkBob * 0.45);
      drawTorso(breathY);

      // 5. Articulated Arms!
      let armLAng = 0.25 + Math.sin(t * 2.4) * 0.06;
      let armRAng = -0.25 - Math.sin(t * 2.4) * 0.06;
      if (isWalking) {
        armLAng = -Math.sin(walkPhase) * 0.55;
        armRAng = Math.sin(walkPhase) * 0.55;
      } else if (mood === 'cheer') {
        armLAng = 2.45 + Math.sin(t * 11) * 0.25;
        armRAng = -2.45 - Math.sin(t * 11) * 0.25;
      } else if (mood === 'shy') {
        armLAng = 1.9 + Math.sin(t * 14) * 0.08;
        armRAng = -1.9 - Math.sin(t * 14) * 0.08;
      } else if (mood === 'eat') {
        armLAng = 1.15 + Math.sin(t * 14) * 0.12;
        armRAng = -1.15 - Math.sin(t * 14) * 0.12;
      } else {
        // Periodic cheerful right-hand wave in idle!
        const waveCycle = (t % 7);
        if (waveCycle > 5.2) {
          armRAng = -2.1 + Math.sin(t * 14) * 0.35;
        }
      }
      drawArm(-1, armLAng);
      drawArm(1, armRAng);

      // 6. Head + Ears + Eyes + Animated Mouth
      drawHead(t, mood, sway, breathY, walkBob);

      // 7. Held crispy taiyaki snack when eating
      if (mood === 'eat') {
        drawTaiyaki(110, 128 + breathY, t * 14);
      }

      ctx.restore();
      ctx.restore();
    }

    return { render };
  }

  return { create };
})();

// game.js - Core Game Logic, Particle Effects, and State Management

document.addEventListener("DOMContentLoaded", () => {
    // --- STATE MACHINE ---
    let state = "WELCOME"; // WELCOME, PLAYING, CINEMATIC, LETTER, CELEBRATION
    let score = 0;
    const targetScore = 10;
    
    // --- DOM ELEMENTS ---
    const screens = {
        welcome: document.getElementById("welcome-screen"),
        game: document.getElementById("game-screen"),
        cinematic: document.getElementById("cinematic-screen"),
        reward: document.getElementById("reward-screen"),
        celebrate: document.getElementById("celebration-overlay")
    };
    
    const audioBtn = document.getElementById("audio-toggle");
    const startBtn = document.getElementById("start-btn");
    const welcomeTypewriter = document.getElementById("welcome-typewriter");
    const scoreVal = document.getElementById("score-val");
    const progressBar = document.getElementById("progress-bar");
    const unlockText = document.getElementById("unlock-text");
    
    const cinematicText = document.getElementById("cinematic-text");
    const cinematicSub = document.getElementById("cinematic-sub");
    const goldenHeart = document.getElementById("golden-heart-container");
    
    const letterPanel = document.getElementById("letter-panel");
    const letterBody = document.getElementById("letter-body");
    const proposalBox = document.getElementById("proposal-box");
    const btnYes = document.getElementById("btn-yes");
    const btnDefinitely = document.getElementById("btn-definitely");
    
    // --- CANVAS SETUPS ---
    const bgCanvas = document.getElementById("bg-canvas");
    const bgCtx = bgCanvas.getContext("2d");
    
    const gameCanvas = document.getElementById("game-canvas");
    const gameCtx = gameCanvas.getContext("2d");
    const gameArena = document.querySelector(".game-arena");
    
    // Adjust canvas sizes
    function resizeCanvases() {
        bgCanvas.width = window.innerWidth;
        bgCanvas.height = window.innerHeight;
        
        if (gameArena) {
            gameCanvas.width = gameArena.clientWidth;
            gameCanvas.height = gameArena.clientHeight;
        }
    }
    window.addEventListener("resize", resizeCanvases);
    resizeCanvases();
    
    // --- BACKGROUND ENGINE (Stars, Petals, Hearts) ---
    const backgroundItems = {
        stars: [],
        petals: [],
        hearts: [],
        fireworks: [],
        isStarry: false
    };
    
    class BackgroundStar {
        constructor() {
            this.x = Math.random() * bgCanvas.width;
            this.y = Math.random() * bgCanvas.height;
            this.size = Math.random() * 2;
            this.opacity = Math.random();
            this.speed = 0.01 + Math.random() * 0.02;
        }
        update() {
            this.opacity += this.speed;
            if (this.opacity > 1 || this.opacity < 0.1) {
                this.speed = -this.speed;
            }
        }
        draw(ctx) {
            ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    class BackgroundPetal {
        constructor() {
            this.reset();
            this.y = Math.random() * bgCanvas.height; // spread initially
        }
        reset() {
            this.x = Math.random() * bgCanvas.width;
            this.y = -20;
            this.size = 6 + Math.random() * 10;
            this.speedY = 1 + Math.random() * 1.5;
            this.speedX = -0.5 + Math.random() * 1.0;
            this.angle = Math.random() * Math.PI;
            this.spinSpeed = -0.02 + Math.random() * 0.04;
            this.opacity = 0.6 + Math.random() * 0.4;
        }
        update() {
            this.y += this.speedY;
            this.x += this.speedX;
            this.angle += this.spinSpeed;
            if (this.y > bgCanvas.height + 20) {
                this.reset();
            }
        }
        draw(ctx) {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.angle);
            ctx.fillStyle = `rgba(255, 75, 114, ${this.opacity})`;
            // Draw a cute soft petal shape
            ctx.beginPath();
            ctx.ellipse(0, 0, this.size, this.size / 2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }
    
    class BackgroundHeart {
        constructor() {
            this.reset();
            this.y = bgCanvas.height + Math.random() * 200;
        }
        reset() {
            this.x = Math.random() * bgCanvas.width;
            this.y = bgCanvas.height + 20;
            this.size = 10 + Math.random() * 15;
            this.speedY = 0.8 + Math.random() * 1.2;
            this.wobble = Math.random() * Math.PI;
            this.wobbleSpeed = 0.01 + Math.random() * 0.02;
            this.opacity = 0.15 + Math.random() * 0.25;
            this.color = `hsla(${340 + Math.random() * 30}, 80%, 70%, ${this.opacity})`;
        }
        update() {
            this.y -= this.speedY;
            this.wobble += this.wobbleSpeed;
            this.x += Math.sin(this.wobble) * 0.5;
            if (this.y < -20) {
                this.reset();
            }
        }
        draw(ctx) {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.fillStyle = this.color;
            ctx.beginPath();
            // Heart drawing algorithm
            ctx.moveTo(0, -this.size / 4);
            ctx.bezierCurveTo(-this.size/2, -this.size, -this.size, -this.size/2, -this.size, 0);
            ctx.bezierCurveTo(-this.size, this.size/2, -this.size/4, this.size, 0, this.size * 1.2);
            ctx.bezierCurveTo(this.size/4, this.size, this.size, this.size/2, this.size, 0);
            ctx.bezierCurveTo(this.size, -this.size/2, this.size/2, -this.size, 0, -this.size / 4);
            ctx.fill();
            ctx.restore();
        }
    }

    // Custom Heart Fireworks
    class HeartFirework {
        constructor(x, y) {
            this.x = x;
            this.y = y;
            this.particles = [];
            const count = 30 + Math.floor(Math.random() * 20);
            const hue = Math.random() * 360;
            for (let i = 0; i < count; i++) {
                this.particles.push(new FireworkParticle(x, y, hue));
            }
        }
        update() {
            this.particles.forEach(p => p.update());
            this.particles = this.particles.filter(p => p.life > 0);
        }
        draw(ctx) {
            this.particles.forEach(p => p.draw(ctx));
        }
        isDead() {
            return this.particles.length === 0;
        }
    }

    class FireworkParticle {
        constructor(x, y, hue) {
            this.x = x;
            this.y = y;
            this.angle = Math.random() * Math.PI * 2;
            this.speed = 2 + Math.random() * 5;
            this.vx = Math.cos(this.angle) * this.speed;
            this.vy = Math.sin(this.angle) * this.speed - (0.5 + Math.random()); // slight upward launch bias
            this.size = 5 + Math.random() * 8;
            this.life = 1.0;
            this.decay = 0.015 + Math.random() * 0.02;
            this.color = `hsla(${hue + Math.random() * 30 - 15}, 90%, 65%, `;
        }
        update() {
            this.x += this.vx;
            this.y += this.vy;
            this.vy += 0.05; // gravity
            this.life -= this.decay;
        }
        draw(ctx) {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.fillStyle = this.color + this.life + ")";
            ctx.beginPath();
            // Draw tiny heart-shaped particle
            ctx.moveTo(0, -this.size / 4);
            ctx.bezierCurveTo(-this.size/2, -this.size, -this.size, -this.size/2, -this.size, 0);
            ctx.bezierCurveTo(-this.size, this.size/2, -this.size/4, this.size, 0, this.size * 1.1);
            ctx.bezierCurveTo(this.size/4, this.size, this.size, this.size/2, this.size, 0);
            ctx.bezierCurveTo(this.size, -this.size/2, this.size/2, -this.size, 0, -this.size / 4);
            ctx.fill();
            ctx.restore();
        }
    }
    
    // Instantiate background elements
    for (let i = 0; i < 60; i++) backgroundItems.stars.push(new BackgroundStar());
    for (let i = 0; i < 20; i++) backgroundItems.petals.push(new BackgroundPetal());
    for (let i = 0; i < 15; i++) backgroundItems.hearts.push(new BackgroundHeart());
    
    // Background animation loop
    function animateBackground() {
        bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        
        // Stars are always active, but more prominent in starry/cinematic modes
        backgroundItems.stars.forEach(star => {
            star.update();
            star.draw(bgCtx);
        });
        
        // Background hearts drift upwards (Welcome and Game states)
        if (state === "WELCOME" || state === "PLAYING") {
            backgroundItems.hearts.forEach(heart => {
                heart.update();
                heart.draw(bgCtx);
            });
        }
        
        // Rose petals drift down in all screens for premium romance atmosphere
        backgroundItems.petals.forEach(petal => {
            petal.update();
            petal.draw(bgCtx);
        });

        // Firework rendering
        backgroundItems.fireworks.forEach((fw, idx) => {
            fw.update();
            fw.draw(bgCtx);
        });
        backgroundItems.fireworks = backgroundItems.fireworks.filter(fw => !fw.isDead());
        
        requestAnimationFrame(animateBackground);
    }
    animateBackground();
    
    // --- GAME ENGINE (Canvas Catcher) ---
    let basket = {
        x: 0,
        width: 100,
        height: 20,
        yOffset: 45 // offset from bottom
    };
    
    let gameHearts = [];
    let gameParticles = [];
    let isDragging = false;
    let spawnTimer = 0;
    const spawnRate = 70; // Spawn heart every N frames
    const heartSpeeds = { min: 2.2, max: 4.5 };
    
    // Messages list
    const sweetMessages = [
        "Your smile makes my day brighter ❤️",
        "You are my favorite notification ❤️",
        "Thinking about you always makes me smile ❤️",
        "Every moment with you feels special ❤️",
        "Ammu Kutty, you're my happy place ❤️",
        "You make my heart skip a beat! 💓",
        "Forever wouldn't be long enough with you. ♾️",
        "Sakthivel loves you more than code! 💻✨",
        "You have the key to my heart 🗝️❤️",
        "You're my today and all of my tomorrows 🌅"
    ];
    
    const letterSnippets = {
        2: "Ammu Kutty, you became my favorite smile...",
        4: "Every moment with you in this game and in life feels so special...",
        6: "No matter how busy Sakthivel gets, you are his favorite notification...",
        8: "Thinking about you always, always makes me smile...",
        10: "Unlocking Sakthivel's Heart... 100% Caught! ❤️"
    };

    class GameHeart {
        constructor(canvasWidth) {
            this.x = 25 + Math.random() * (canvasWidth - 50);
            this.y = -30;
            this.size = 12 + Math.random() * 12;
            this.speed = heartSpeeds.min + Math.random() * (heartSpeeds.max - heartSpeeds.min);
            this.color = this.getRandomColor();
            this.isGolden = Math.random() < 0.15; // 15% chance golden
            if (this.isGolden) {
                this.color = "#ffd700";
                this.speed += 1.0;
            }
            this.wobble = Math.random() * Math.PI;
            this.wobbleSpeed = 0.02 + Math.random() * 0.03;
        }
        getRandomColor() {
            const colors = ['#ff4b72', '#e91e63', '#ff1744', '#f50057', '#d81b60'];
            return colors[Math.floor(Math.random() * colors.length)];
        }
        update() {
            this.y += this.speed;
            this.wobble += this.wobbleSpeed;
            this.x += Math.sin(this.wobble) * 0.6;
        }
        draw(ctx) {
            ctx.save();
            ctx.translate(this.x, this.y);
            
            // Neon heart glow
            ctx.shadowBlur = this.isGolden ? 18 : 10;
            ctx.shadowColor = this.isGolden ? 'rgba(255, 215, 0, 0.8)' : 'rgba(255, 75, 114, 0.8)';
            ctx.fillStyle = this.color;
            
            ctx.beginPath();
            ctx.moveTo(0, -this.size / 4);
            ctx.bezierCurveTo(-this.size/2, -this.size, -this.size, -this.size/2, -this.size, 0);
            ctx.bezierCurveTo(-this.size, this.size/2, -this.size/4, this.size, 0, this.size * 1.15);
            ctx.bezierCurveTo(this.size/4, this.size, this.size, this.size/2, this.size, 0);
            ctx.bezierCurveTo(this.size, -this.size/2, this.size/2, -this.size, 0, -this.size / 4);
            ctx.fill();
            ctx.restore();
        }
    }

    class GameParticle {
        constructor(x, y, isGolden) {
            this.x = x;
            this.y = y;
            this.angle = Math.random() * Math.PI * 2;
            this.speed = 1.5 + Math.random() * 3.5;
            this.vx = Math.cos(this.angle) * this.speed;
            this.vy = Math.sin(this.angle) * this.speed - 1; // expand up
            this.size = 2 + Math.random() * 4;
            this.color = isGolden ? "#ffd700" : `rgba(255, ${70 + Math.random()*80}, ${110 + Math.random()*30}, `;
            this.opacity = 1.0;
            this.decay = 0.03 + Math.random() * 0.03;
        }
        update() {
            this.x += this.vx;
            this.y += this.vy;
            this.vy += 0.05; // tiny gravity
            this.opacity -= this.decay;
        }
        draw(ctx) {
            ctx.fillStyle = this.color + this.opacity + ")";
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function spawnGameHeart() {
        gameHearts.push(new GameHeart(gameCanvas.width));
    }

    function createSparkleBurst(x, y, isGolden) {
        for (let i = 0; i < 15; i++) {
            gameParticles.push(new GameParticle(x, y, isGolden));
        }
    }

    // Keyboard & Mouse controllers
    let keys = {};
    window.addEventListener("keydown", e => keys[e.key] = true);
    window.addEventListener("keyup", e => keys[e.key] = false);

    // Mouse movement inside the arena
    gameArena.addEventListener("mousemove", e => {
        const rect = gameCanvas.getBoundingClientRect();
        basket.x = (e.clientX - rect.left) - basket.width / 2;
    });

    // Touch movement
    gameArena.addEventListener("touchstart", e => {
        isDragging = true;
        const rect = gameCanvas.getBoundingClientRect();
        basket.x = (e.touches[0].clientX - rect.left) - basket.width / 2;
    }, {passive: true});

    gameArena.addEventListener("touchmove", e => {
        if (!isDragging) return;
        const rect = gameCanvas.getBoundingClientRect();
        basket.x = (e.touches[0].clientX - rect.left) - basket.width / 2;
    }, {passive: true});

    gameArena.addEventListener("touchend", () => {
        isDragging = false;
    });

    // Display sweet float overlay message
    let msgTimeout = null;
    function showSweetMessage(msg) {
        const msgDiv = document.querySelector(".message-overlay");
        msgDiv.textContent = msg;
        msgDiv.classList.add("active");
        if (msgTimeout) clearTimeout(msgTimeout);
        msgTimeout = setTimeout(() => {
            msgDiv.classList.remove("active");
        }, 2200);
    }

    // Core Game loop
    function updateGame() {
        if (state !== "PLAYING") return;

        // Clear canvas
        gameCtx.clearRect(0, 0, gameCanvas.width, gameCanvas.height);

        // Constrain basket size dynamic based on canvas size
        if (gameCanvas.width < 500) {
            basket.width = 85;
        } else {
            basket.width = 115;
        }

        // Move basket using arrow keys
        if (keys["ArrowLeft"] || keys["a"] || keys["A"]) {
            basket.x -= 6.5;
        }
        if (keys["ArrowRight"] || keys["d"] || keys["D"]) {
            basket.x += 6.5;
        }

        // Clamp basket bounds
        if (basket.x < 0) basket.x = 0;
        if (basket.x > gameCanvas.width - basket.width) {
            basket.x = gameCanvas.width - basket.width;
        }

        // Draw Basket
        const basketY = gameCanvas.height - basket.yOffset;
        gameCtx.save();
        gameCtx.shadowBlur = 15;
        gameCtx.shadowColor = 'rgba(255, 75, 114, 0.4)';
        // Glassmorphic basket drawing
        gameCtx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        gameCtx.strokeStyle = 'rgba(255, 182, 193, 0.4)';
        gameCtx.lineWidth = 3;

        gameCtx.beginPath();
        // Drawing a smooth curved bowl
        gameCtx.moveTo(basket.x, basketY);
        gameCtx.lineTo(basket.x + basket.width, basketY);
        gameCtx.quadraticCurveTo(basket.x + basket.width - 5, basketY + basket.height, basket.x + basket.width - 15, basketY + basket.height);
        gameCtx.lineTo(basket.x + 15, basketY + basket.height);
        gameCtx.quadraticCurveTo(basket.x + 5, basketY + basket.height, basket.x, basketY);
        gameCtx.fill();
        gameCtx.stroke();

        // Draw a glowing golden/rose lip on basket
        gameCtx.strokeStyle = 'rgba(255, 75, 114, 0.8)';
        gameCtx.beginPath();
        gameCtx.moveTo(basket.x, basketY);
        gameCtx.lineTo(basket.x + basket.width, basketY);
        gameCtx.stroke();

        // Inner glowing heart inside the basket
        gameCtx.fillStyle = 'rgba(255, 75, 114, 0.7)';
        gameCtx.beginPath();
        const bx = basket.x + basket.width / 2;
        const by = basketY + basket.height / 2;
        const bsz = 8;
        gameCtx.moveTo(bx, by - bsz/4);
        gameCtx.bezierCurveTo(bx - bsz/2, by - bsz, bx - bsz, by - bsz/2, bx - bsz, by);
        gameCtx.bezierCurveTo(bx - bsz, by + bsz/2, bx - bsz/4, by + bsz, bx, by + bsz * 1.1);
        gameCtx.bezierCurveTo(bx + bsz/4, by + bsz, bx + bsz, by + bsz/2, bx + bsz, by);
        gameCtx.bezierCurveTo(bx + bsz, by - bsz/2, bx + bsz/2, by - bsz, bx, by - bsz/4);
        gameCtx.fill();

        gameCtx.restore();

        // Spawn Hearts
        spawnTimer++;
        if (spawnTimer >= spawnRate) {
            spawnGameHeart();
            spawnTimer = 0;
        }

        // Update & Draw Hearts
        gameHearts.forEach((heart, idx) => {
            heart.update();
            heart.draw(gameCtx);

            // Collisions
            const hY = heart.y + heart.size;
            // Check if heart meets basket height
            if (hY >= basketY && heart.y <= basketY + basket.height) {
                // Check X coordinates bounds
                if (heart.x >= basket.x - 10 && heart.x <= basket.x + basket.width + 10) {
                    // CATCH!
                    createSparkleBurst(heart.x, basketY, heart.isGolden);
                    gameHearts.splice(idx, 1);
                    
                    score++;
                    scoreVal.textContent = score;
                    
                    // Progressive bar update
                    const progressPercent = Math.min((score / targetScore) * 100, 100);
                    progressBar.style.width = `${progressPercent}%`;

                    // Audio play
                    try {
                        window.romanticSynth.playHeartCollect();
                    } catch (e) {
                        console.warn(e);
                    }

                    // Progressive message reveal
                    if (sweetMessages[score - 1]) {
                        showSweetMessage(sweetMessages[score - 1]);
                    } else {
                        showSweetMessage("You caught my heart! ❤️");
                    }

                    // Reveal letter snippet progression
                    let currentUnlock = "";
                    Object.keys(letterSnippets).forEach(scoreKey => {
                        if (score >= parseInt(scoreKey)) {
                            currentUnlock = letterSnippets[scoreKey];
                        }
                    });
                    if (currentUnlock) {
                        unlockText.style.opacity = 0;
                        setTimeout(() => {
                            unlockText.textContent = currentUnlock;
                            unlockText.style.opacity = 1;
                        }, 200);
                    }

                    // Win Condition check
                    if (score >= targetScore) {
                        setTimeout(() => {
                            triggerCinematicReveal();
                        }, 800);
                    }
                }
            }

            // Missed hearts
            if (heart.y > gameCanvas.height + 30) {
                gameHearts.splice(idx, 1);
            }
        });

        // Update & Draw particles
        gameParticles.forEach((particle, idx) => {
            particle.update();
            particle.draw(gameCtx);
            if (particle.opacity <= 0) {
                gameParticles.splice(idx, 1);
            }
        });

        requestAnimationFrame(updateGame);
    }

    // --- STATE HANDLERS ---
    function changeState(newState) {
        state = newState;
        
        // Hide all screens
        Object.keys(screens).forEach(key => {
            screens[key].classList.remove("active");
        });

        if (state === "WELCOME") {
            screens.welcome.classList.add("active");
        } else if (state === "PLAYING") {
            score = 0;
            scoreVal.textContent = "0";
            progressBar.style.width = "0%";
            unlockText.textContent = "Collect hearts to reveal Sakthivel's letter...";
            gameHearts = [];
            gameParticles = [];
            screens.game.classList.add("active");
            requestAnimationFrame(updateGame);
        } else if (state === "CINEMATIC") {
            screens.cinematic.classList.add("active");
        } else if (state === "LETTER") {
            screens.reward.classList.add("active");
        }
    }

    // Start Button Click
    startBtn.addEventListener("click", () => {
        try {
            // Init Audio
            window.romanticSynth.init();
            // Play Ambient loop
            window.romanticSynth.startGameMelody();
            audioBtn.classList.add("playing");
        } catch (e) {
            console.warn("Audio initialization bypassed or failed:", e);
        }
        
        // Transition state to game
        changeState("PLAYING");
    });

    // Mute Audio Toggle Button
    audioBtn.addEventListener("click", () => {
        try {
            const isMuted = window.romanticSynth.toggleMute();
            if (isMuted) {
                audioBtn.classList.remove("playing");
            } else {
                audioBtn.classList.add("playing");
                // If playing, ensure correct loop runs
                if (state === "PLAYING") {
                    window.romanticSynth.startGameMelody();
                } else if (state === "LETTER" || state === "CELEBRATION") {
                    window.romanticSynth.playLoveMelody();
                }
            }
        } catch (e) {
            console.warn("Audio toggle failed:", e);
        }
    });

    // Welcome Typewriter Animation
    const welcomeStr = "This little world was made especially for you...";
    let typeIdx = 0;
    function typeWelcome() {
        if (typeIdx < welcomeStr.length) {
            welcomeTypewriter.textContent += welcomeStr.charAt(typeIdx);
            typeIdx++;
            setTimeout(typeWelcome, 60);
        }
    }
    setTimeout(typeWelcome, 1500);

    // --- CINEMATIC HEART REVEAL SEQUENCE ---
    function triggerCinematicReveal() {
        changeState("CINEMATIC");
        try {
            window.romanticSynth.stopGameMelody();
        } catch (e) {
            console.warn(e);
        }
        
        // Step 1: Slow fade to pitch black
        cinematicText.textContent = "";
        cinematicSub.textContent = "";
        goldenHeart.style.display = "none";
        goldenHeart.classList.remove("unlocked");

        setTimeout(() => {
            // Type "Access Granted..."
            typewriteText(cinematicText, "Access Granted...", 75, () => {
                setTimeout(() => {
                    // Type "Opening Sakthivel's Heart ❤️"
                    typewriteText(cinematicSub, "Opening Sakthivel's Heart ❤️", 60, () => {
                        // Slowly reveal the glowing golden heart
                        setTimeout(() => {
                            goldenHeart.style.display = "block";
                            goldenHeart.style.opacity = 0;
                            let op = 0;
                            const fadeInt = setInterval(() => {
                                op += 0.05;
                                goldenHeart.style.opacity = op;
                                if (op >= 1) {
                                    clearInterval(fadeInt);
                                }
                            }, 30);
                        }, 500);
                    });
                }, 800);
            });
        }, 1200);
    }

    // Custom typewriter helper
    function typewriteText(element, text, speed, callback) {
        element.textContent = "";
        let idx = 0;
        function type() {
            if (idx < text.length) {
                element.textContent += text.charAt(idx);
                idx++;
                setTimeout(type, speed);
            } else if (callback) {
                callback();
            }
        }
        type();
    }

    // Click on Golden Heart Lock to open Sakthivel's Heart
    goldenHeart.addEventListener("click", () => {
        if (goldenHeart.classList.contains("unlocked")) return;
        
        // Start the beautiful "Anbe En Anbe" Tamil synth melody
        try {
            window.romanticSynth.playLoveMelody();
            window.romanticSynth.playWinSound();
            audioBtn.classList.add("playing");
        } catch (e) {
            console.warn(e);
        }

        // Lock unlock state
        goldenHeart.classList.add("unlocked");
        
        // Transition screen background into beautiful starry sky
        screens.cinematic.classList.add("starry");
        backgroundItems.isStarry = true;

        // Big confetti burst of hearts at the center
        for (let i = 0; i < 4; i++) {
            setTimeout(() => {
                const rx = window.innerWidth / 2 + (Math.random() * 200 - 100);
                const ry = window.innerHeight / 2 + (Math.random() * 200 - 100);
                backgroundItems.fireworks.push(new HeartFirework(rx, ry));
            }, i * 350);
        }

        // Fade out cinematic text, then open letter panel
        setTimeout(() => {
            let op = 1;
            const fadeInt = setInterval(() => {
                op -= 0.05;
                screens.cinematic.style.opacity = op;
                if (op <= 0) {
                    clearInterval(fadeInt);
                    changeState("LETTER");
                    revealLoveLetter();
                }
            }, 30);
        }, 2500);
    });

    // Letter reveal typewriter
    const loveLetterText = `Hi Ammu Kutty ❤️

I can create many things using code,
but I can never create someone as special as you.

Every heart you collected in this game represents a happy moment you brought into my life.

Among all the people in this world,
you became my favorite smile,
my favorite thought,
and my favorite person.

No matter how busy life becomes,
you will always have a special place in my heart.

Love You Forever ❤️

- Sakthivel`;

    function revealLoveLetter() {
        // Show letter panel wrapper
        letterPanel.classList.add("show");
        letterBody.textContent = "";

        setTimeout(() => {
            // Typewrite the actual handwritten letter in the panel
            typewriteText(letterBody, loveLetterText, 50, () => {
                // Fade in the proposal question & Yes / Definitely Yes buttons
                proposalBox.classList.add("show");
            });
        }, 1200);
    }

    // --- PROPOSAL AND SPECIAL ENDINGS ---
    btnYes.addEventListener("click", handleProposalYes);
    btnDefinitely.addEventListener("click", handleProposalYes);

    function handleProposalYes() {
        screens.celebrate.classList.add("active");
        
        // Constantly launch beautiful heart fireworks
        const fireworkInterval = setInterval(() => {
            const rx = Math.random() * bgCanvas.width;
            const ry = Math.random() * (bgCanvas.height * 0.7);
            backgroundItems.fireworks.push(new HeartFirework(rx, ry));
        }, 400);

        // Keep it for 30 seconds
        setTimeout(() => {
            clearInterval(fireworkInterval);
        }, 30000);
    }

    // Detect click outside letter/buttons to spawn heart fireworks
    window.addEventListener("mousedown", e => {
        // If click is not inside the buttons or the main letter panel
        const clickedLetter = letterPanel.contains(e.target);
        const clickedCelebrate = screens.celebrate.contains(e.target);
        const clickedAudio = audioBtn.contains(e.target);
        const clickedStart = startBtn.contains(e.target);

        if (!clickedLetter && !clickedCelebrate && !clickedAudio && !clickedStart && (state === "LETTER" || state === "WELCOME")) {
            // Launch beautiful heart firework at click location
            backgroundItems.fireworks.push(new HeartFirework(e.clientX, e.clientY));
            
            // Random tiny chime sound on background clicks
            try {
                if (window.romanticSynth && !window.romanticSynth.isMuted() && window.romanticSynth.ctx) {
                    const now = window.romanticSynth.ctx.currentTime;
                    const noteKeys = ['C5', 'E5', 'G5', 'A5'];
                    const randNote = noteKeys[Math.floor(Math.random() * noteKeys.length)];
                    window.romanticSynth.playPianoNote(window.romanticSynth.notes[randNote], now, 0.8, 0.25);
                }
            } catch (err) {
                console.warn(err);
            }
        }
    });

    // Touch equivalent for mobile background clicks
    window.addEventListener("touchstart", e => {
        if (e.touches.length > 0) {
            const touch = e.touches[0];
            const clickedLetter = letterPanel.contains(touch.target);
            const clickedCelebrate = screens.celebrate.contains(touch.target);
            const clickedAudio = audioBtn.contains(touch.target);
            const clickedStart = startBtn.contains(touch.target);

            if (!clickedLetter && !clickedCelebrate && !clickedAudio && !clickedStart && (state === "LETTER" || state === "WELCOME")) {
                backgroundItems.fireworks.push(new HeartFirework(touch.clientX, touch.clientY));
            }
        }
    }, {passive: true});
});

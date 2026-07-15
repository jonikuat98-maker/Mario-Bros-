const canvas = document.getElementById('gameCanvas');
        const ctx = canvas.getContext('2d');

        // --- Sistem Suara (Web Audio API 8-bit) ---
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

        function playJumpSound() {
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(300, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(600, audioCtx.currentTime + 0.1);
            gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
            gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.15);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.15);
        }

        function playCoinSound() {
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(1000, audioCtx.currentTime);
            osc.frequency.setValueAtTime(1300, audioCtx.currentTime + 0.05);
            gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
            gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.15);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.15);
        }

        function playStompSound() {
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(150, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.15);
            gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
            gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.15);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.15);
        }

        function playPowerupSound() {
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'square';
            let t = audioCtx.currentTime;
            osc.frequency.setValueAtTime(400, t);
            osc.frequency.setValueAtTime(500, t + 0.1);
            osc.frequency.setValueAtTime(600, t + 0.2);
            osc.frequency.setValueAtTime(700, t + 0.3);
            gain.gain.setValueAtTime(0.1, t);
            gain.gain.linearRampToValueAtTime(0, t + 0.4);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(t + 0.4);
        }

        function playDieSound() {
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sawtooth';
            let t = audioCtx.currentTime;
            osc.frequency.setValueAtTime(300, t);
            osc.frequency.linearRampToValueAtTime(50, t + 0.5);
            gain.gain.setValueAtTime(0.1, t);
            gain.gain.linearRampToValueAtTime(0, t + 0.5);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(t + 0.5);
        }

        function playWinSound() {
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'square';
            let t = audioCtx.currentTime;
            osc.frequency.setValueAtTime(523.25, t);
            osc.frequency.setValueAtTime(659.25, t + 0.15);
            osc.frequency.setValueAtTime(783.99, t + 0.3);
            osc.frequency.setValueAtTime(1046.50, t + 0.45);
            gain.gain.setValueAtTime(0.1, t);
            gain.gain.linearRampToValueAtTime(0.1, t + 0.6);
            gain.gain.linearRampToValueAtTime(0, t + 0.7);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(t + 0.7);
        }

        // --- Konstanta Fisika dan Game ---
        const GRAVITY = 0.2;
        const FRICTION = 0.82;
        const MAX_SPEED = 5.5;
        const JUMP_FORCE = -15;
        const TILE_SIZE = 40;
        let LEVEL_END = 4000;

        // --- State Input ---
        const keys = {
            left: false,
            right: false,
            up: false
        };

        window.addEventListener('keydown', e => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') keys.up = true;
        });

        window.addEventListener('keyup', e => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') keys.up = false;
        });

        // --- State Game ---
        let gameState = 'start'; // start, playing, gameover, won
        let currentLevel = 1;
        let score = 0;
        let lives = 3;
        let cameraX = 0;
        let frameCount = 0;
        let isLevelEnding = false;
        let flagY = 110;

        // --- Entitas Game ---
        let player;
        let platforms = [];
        let blocks = [];
        let enemies = [];
        let items = [];
        let particles = [];
        let decorations = [];

        // --- Fungsi Helper AABB Collision ---
        function checkCollision(rect1, rect2) {
            return (rect1.x < rect2.x + rect2.width &&
                rect1.x + rect1.width > rect2.x &&
                rect1.y < rect2.y + rect2.height &&
                rect1.height + rect1.y > rect2.y);
        }

        // --- Kelas Player ---
        class Player {
            constructor(x, y) {
                this.reset(x, y);
            }

            reset(x, y) {
                this.x = x;
                this.y = y;
                this.width = TILE_SIZE * 0.8;
                this.height = TILE_SIZE * 0.8;
                this.vx = 0;
                this.vy = 0;
                this.isGrounded = false;
                this.isBig = false;
                this.color = '#FF0000'; // Merah ala Mario
                this.invulnerableTimer = 0;
                this.facingRight = true;
                this.walkFrame = 0;
            }

            makeBig() {
                if (!this.isBig) {
                    this.y -= TILE_SIZE * 0.8; // Naikkan agar tidak nyangkut tanah
                    this.height = TILE_SIZE * 1.6;
                    this.isBig = true;
                    spawnFloatingText('POWER UP!', this.x, this.y);
                }
            }

            shrink() {
                if (this.isBig) {
                    this.y += TILE_SIZE * 0.8;
                    this.height = TILE_SIZE * 0.8;
                    this.isBig = false;
                    this.invulnerableTimer = 90; // 1.5 detik kebal
                    spawnFloatingText('OUCH!', this.x, this.y);
                }
            }

            update() {
                if (isLevelEnding) {
                    this.vx = 0;
                    this.walkFrame = 0;
                    let groundY = 500 - this.height;
                    
                    // Karakter turun perlahan
                    if (this.y < groundY) {
                        this.y += 3;
                    } else {
                        this.y = groundY;
                        this.facingRight = true; // hadap kanan saat sampai bawah
                    }

                    // Bendera turun
                    if (flagY < 460) {
                        flagY += 4;
                    } else if (this.y >= groundY) {
                        winGame();
                    }
                    return; // Hentikan update normal saat animasi finish
                }

                if (this.invulnerableTimer > 0) this.invulnerableTimer--;

                // Pergerakan horizontal
                if (keys.left) {
                    this.vx -= 0.8;
                    this.facingRight = false;
                    this.walkFrame++;
                } else if (keys.right) {
                    this.vx += 0.8;
                    this.facingRight = true;
                    this.walkFrame++;
                } else {
                    this.walkFrame = 0; // reset animasi jika diam
                }

                // Friksi & limit kecepatan
                this.vx *= FRICTION;
                if (this.vx > MAX_SPEED) this.vx = MAX_SPEED;
                if (this.vx < -MAX_SPEED) this.vx = -MAX_SPEED;
                if (Math.abs(this.vx) < 0.1) this.vx = 0;

                // Lompat
                if (keys.up && this.isGrounded) {
                    this.vy = JUMP_FORCE;
                    this.isGrounded = false;
                    playJumpSound();
                }

                // Gravitasi
                this.vy += GRAVITY;

                // Update X dan deteksi kolisi X
                this.x += this.vx;
                this.handleCollisions('x');

                // Update Y dan deteksi kolisi Y
                this.y += this.vy;
                this.isGrounded = false;
                this.handleCollisions('y');

                // Batas layar (mati jika jatuh)
                if (this.y > canvas.height + 100) {
                    die();
                }

                // Batas level / Menyentuh bendera
                if (this.x > LEVEL_END && !isLevelEnding) {
                    isLevelEnding = true;
                    this.x = LEVEL_END - this.width + 10; // Menempel pada tiang
                    this.vx = 0;
                    this.vy = 0;
                }
            }

            handleCollisions(axis) {
                let collidables = [...platforms, ...blocks];
                for (let obj of collidables) {
                    if (obj.isSolid === false) continue;
                    if (checkCollision(this, obj)) {
                        if (axis === 'x') {
                            if (this.vx > 0) { // nabrak dari kiri
                                this.x = obj.x - this.width;
                            } else if (this.vx < 0) { // nabrak dari kanan
                                this.x = obj.x + obj.width;
                            }
                            this.vx = 0;
                        } else if (axis === 'y') {
                            if (this.vy > 0) { // jatuh ke atas objek
                                this.y = obj.y - this.height;
                                this.isGrounded = true;
                                this.vy = 0;
                            } else if (this.vy < 0) { // lompat nabrak bawah objek
                                this.y = obj.y + obj.height;
                                this.vy = 0;
                                if (obj.hit) obj.hit();
                            }
                        }
                    }
                }
            }

            draw() {
                // Efek kedip saat kebal
                if (this.invulnerableTimer > 0 && Math.floor(frameCount / 5) % 2 === 0) return;

                // Gambar kotak karakter
                ctx.fillStyle = this.color;

                // Sedikit efek animasi berjalan (naik turun sedikit)
                let bounceY = 0;
                if (this.vx !== 0 && this.isGrounded) {
                    bounceY = Math.sin(this.walkFrame * 0.5) * 2;
                }

                ctx.fillRect(this.x, this.y + bounceY, this.width, this.height);

                // Outline
                ctx.strokeStyle = '#8B0000'; // Merah gelap
                ctx.lineWidth = 2;
                ctx.strokeRect(this.x, this.y + bounceY, this.width, this.height);

                // Gambar Muka (Mata & Baju)
                ctx.fillStyle = '#FFE4C4'; // Warna kulit
                let faceWidth = this.width * 0.7;
                let faceHeight = this.height * (this.isBig ? 0.3 : 0.5);
                let faceX = this.facingRight ? this.x + this.width - faceWidth : this.x;
                ctx.fillRect(faceX, this.y + 4 + bounceY, faceWidth, faceHeight);

                // Mata
                ctx.fillStyle = 'black';
                let eyeY = this.y + 8 + bounceY;
                if (this.facingRight) {
                    ctx.fillRect(this.x + this.width - 12, eyeY, 4, 6);
                } else {
                    ctx.fillRect(this.x + 8, eyeY, 4, 6);
                }

                // Topi
                ctx.fillStyle = this.color;
                ctx.fillRect(this.x - 2, this.y + bounceY, this.width + 4, 6);
                if (this.facingRight) ctx.fillRect(this.x + this.width, this.y + 4 + bounceY, 6, 4);
                else ctx.fillRect(this.x - 6, this.y + 4 + bounceY, 6, 4);
            }
        }

        // --- Kelas Blok (Misteri & Bata) ---
        class Block {
            constructor(x, y, type = 'mystery', item = 'coin') {
                this.x = x;
                this.y = y;
                this.width = TILE_SIZE;
                this.height = TILE_SIZE;
                this.type = type;
                this.item = item;
                this.isEmpty = false;
                this.bounceY = 0;
                this.markedForDeletion = false;
            }

            hit() {
                if (this.type === 'mystery' && !this.isEmpty) {
                    this.isEmpty = true;
                    this.bounceY = -12;
                    if (this.item === 'coin') {
                        score += 100;
                        spawnFloatingText('+100', this.x, this.y - 20);
                        // Animasi koin terbang
                        particles.push(new FlyingCoin(this.x + 10, this.y - 20));
                        playCoinSound();
                    } else if (this.item === 'mushroom') {
                        items.push(new Mushroom(this.x, this.y - TILE_SIZE));
                        playJumpSound();
                    }
                } else if (this.type === 'brick') {
                    if (player.isBig) {
                        this.markedForDeletion = true; // Hancur
                        spawnFloatingText('SMASH!', this.x, this.y);
                        playStompSound();
                    } else {
                        this.bounceY = -6; // Hanya mental
                        playStompSound();
                    }
                }
            }

            update() {
                if (this.bounceY < 0) {
                    this.bounceY += 2; // Kembali ke posisi semula
                } else {
                    this.bounceY = 0;
                }
            }

            draw() {
                ctx.save();
                ctx.translate(this.x, this.y + this.bounceY);

                if (this.type === 'brick') {
                    ctx.fillStyle = '#C84C0C'; // Bata oranye
                    ctx.fillRect(0, 0, this.width, this.height);
                    ctx.strokeStyle = '#000';
                    ctx.lineWidth = 1;
                    // Pola bata
                    ctx.beginPath();
                    ctx.moveTo(0, this.height / 2); ctx.lineTo(this.width, this.height / 2);
                    ctx.moveTo(this.width / 2, 0); ctx.lineTo(this.width / 2, this.height / 2);
                    ctx.moveTo(this.width / 4, this.height / 2); ctx.lineTo(this.width / 4, this.height);
                    ctx.moveTo(this.width * 0.75, this.height / 2); ctx.lineTo(this.width * 0.75, this.height);
                    ctx.stroke();
                    ctx.strokeRect(0, 0, this.width, this.height);
                } else {
                    if (this.isEmpty) {
                        ctx.fillStyle = '#8C5C38'; // Coklat kosong
                        ctx.fillRect(0, 0, this.width, this.height);
                        // Baut
                        ctx.fillStyle = '#000';
                        ctx.fillRect(4, 4, 4, 4); ctx.fillRect(this.width - 8, 4, 4, 4);
                        ctx.fillRect(4, this.height - 8, 4, 4); ctx.fillRect(this.width - 8, this.height - 8, 4, 4);
                    } else {
                        ctx.fillStyle = '#F8B800'; // Kuning misteri
                        ctx.fillRect(0, 0, this.width, this.height);
                        ctx.fillStyle = '#000';
                        ctx.font = 'bold 28px Arial';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        // Animasi kedip tanda tanya
                        if (Math.floor(frameCount / 15) % 2 === 0) {
                            ctx.fillStyle = '#D82800';
                        }
                        ctx.fillText('?', this.width / 2, this.height / 2 + 2);
                    }
                    ctx.strokeStyle = '#000';
                    ctx.strokeRect(0, 0, this.width, this.height);
                }
                ctx.restore();
            }
        }

        // --- Kelas Musuh (Goomba style) ---
        class Enemy {
            constructor(x, y) {
                this.x = x;
                this.y = y;
                this.width = TILE_SIZE * 0.8;
                this.height = TILE_SIZE * 0.8;
                this.vx = -1.2;
                this.vy = 0;
                this.markedForDeletion = false;
            }

            update() {
                this.vy += GRAVITY;
                this.x += this.vx;

                let collidables = [...platforms, ...blocks];
                // X Kolisi (Balik arah)
                for (let obj of collidables) {
                    if (checkCollision(this, obj)) {
                        // Hindari kolisi lantai membingungkan deteksi dinding
                        if (this.y + this.height > obj.y + 10) {
                            if (this.vx > 0) {
                                this.x = obj.x - this.width;
                                this.vx *= -1;
                            } else if (this.vx < 0) {
                                this.x = obj.x + obj.width;
                                this.vx *= -1;
                            }
                        }
                    }
                }

                // Y Kolisi
                this.y += this.vy;
                for (let obj of collidables) {
                    if (checkCollision(this, obj)) {
                        if (this.vy > 0) {
                            this.y = obj.y - this.height;
                            this.vy = 0;
                        }
                    }
                }

                // Interaksi dengan player
                if (!this.markedForDeletion && checkCollision(this, player)) {
                    // Jika player jatuh dari atas
                    if (player.vy > 0 && player.y + player.height < this.y + this.height * 0.5) {
                        this.markedForDeletion = true;
                        player.vy = -9; // Pantulan ringan
                        score += 200;
                        spawnFloatingText('+200', this.x, this.y);
                        playStompSound();
                    } else {
                        // Jika ditabrak dari samping
                        if (player.invulnerableTimer <= 0) {
                            if (player.isBig) {
                                player.shrink();
                            } else {
                                die();
                            }
                        }
                    }
                }

                // Hapus jika jatuh ke jurang
                if (this.y > canvas.height) this.markedForDeletion = true;
            }

            draw() {
                ctx.fillStyle = '#A0522D'; // Coklat

                // Animasi jalan
                let waddle = Math.sin(frameCount * 0.2) * 2;

                ctx.fillRect(this.x, this.y + waddle, this.width, this.height - waddle);
                ctx.strokeStyle = '#000';
                ctx.strokeRect(this.x, this.y + waddle, this.width, this.height - waddle);

                // Mata marah
                ctx.fillStyle = '#000';
                ctx.beginPath();
                ctx.moveTo(this.x + 4, this.y + 6 + waddle); ctx.lineTo(this.x + 12, this.y + 12 + waddle);
                ctx.moveTo(this.x + this.width - 4, this.y + 6 + waddle); ctx.lineTo(this.x + this.width - 12, this.y + 12 + waddle);
                ctx.stroke();

                ctx.fillRect(this.x + 8, this.y + 12 + waddle, 4, 4);
                ctx.fillRect(this.x + this.width - 12, this.y + 12 + waddle, 4, 4);
            }
        }

        class FlyingEnemy extends Enemy {
            constructor(x, y) {
                super(x, y);
                this.initialY = y - 50; // Terbang lebih tinggi
                this.y = this.initialY;
                this.vy = 0;
            }
            update() {
                this.x += this.vx * 1.5; // Bergerak lebih cepat
                this.y = this.initialY + Math.sin(frameCount * 0.05) * 40; // Terbang naik turun

                let collidables = [...platforms, ...blocks];
                for (let obj of collidables) {
                    if (obj.isSolid === false) continue;
                    if (checkCollision(this, obj)) {
                        if (this.vx > 0) { this.x = obj.x - this.width; this.vx *= -1; }
                        else if (this.vx < 0) { this.x = obj.x + obj.width; this.vx *= -1; }
                    }
                }

                // Interaksi dengan player
                if (!this.markedForDeletion && checkCollision(this, player)) {
                    if (player.vy > 0 && player.y + player.height < this.y + this.height * 0.5) {
                        this.markedForDeletion = true;
                        player.vy = -9;
                        score += 300;
                        spawnFloatingText('+300', this.x, this.y);
                        playStompSound();
                    } else if (player.invulnerableTimer <= 0) {
                        if (player.isBig) player.shrink();
                        else die();
                    }
                }
            }
            draw() {
                ctx.fillStyle = '#8A2BE2'; // Ungu
                ctx.fillRect(this.x, this.y, this.width, this.height);
                ctx.strokeStyle = '#000';
                ctx.strokeRect(this.x, this.y, this.width, this.height);

                // Sayap kelelawar
                ctx.fillStyle = '#4B0082';
                let flap = Math.sin(frameCount * 0.3) * 10;
                ctx.beginPath();
                ctx.moveTo(this.x, this.y + 10); ctx.lineTo(this.x - 15, this.y - flap); ctx.lineTo(this.x, this.y + 20);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(this.x + this.width, this.y + 10); ctx.lineTo(this.x + this.width + 15, this.y - flap); ctx.lineTo(this.x + this.width, this.y + 20);
                ctx.fill();

                // Mata
                ctx.fillStyle = '#FFF';
                ctx.fillRect(this.x + 4, this.y + 6, 8, 8);
                ctx.fillRect(this.x + this.width - 12, this.y + 6, 8, 8);
                ctx.fillStyle = '#F00';
                ctx.fillRect(this.x + (this.vx > 0 ? 8 : 4), this.y + 8, 4, 4);
                ctx.fillRect(this.x + this.width - (this.vx > 0 ? 8 : 12), this.y + 8, 4, 4);
            }
        }

        class JumpingEnemy extends Enemy {
            constructor(x, y) {
                super(x, y);
                this.jumpTimer = Math.random() * 60;
            }
            update() {
                this.vy += GRAVITY;
                this.x += this.vx * 0.8;

                let collidables = [...platforms, ...blocks];
                for (let obj of collidables) {
                    if (obj.isSolid === false) continue;
                    if (checkCollision(this, obj) && this.y + this.height > obj.y + 10) {
                        if (this.vx > 0) { this.x = obj.x - this.width; this.vx *= -1; }
                        else if (this.vx < 0) { this.x = obj.x + obj.width; this.vx *= -1; }
                    }
                }

                this.y += this.vy;
                let isGrounded = false;
                for (let obj of collidables) {
                    if (obj.isSolid === false) continue;
                    if (checkCollision(this, obj) && this.vy > 0) {
                        this.y = obj.y - this.height;
                        this.vy = 0;
                        isGrounded = true;
                    }
                }

                if (isGrounded) {
                    this.jumpTimer--;
                    if (this.jumpTimer <= 0) {
                        this.vy = -10;
                        this.jumpTimer = 60 + Math.random() * 60;
                    }
                }

                if (!this.markedForDeletion && checkCollision(this, player)) {
                    if (player.vy > 0 && player.y + player.height < this.y + this.height * 0.5) {
                        this.markedForDeletion = true;
                        player.vy = -9;
                        score += 250;
                        spawnFloatingText('+250', this.x, this.y);
                        playStompSound();
                    } else if (player.invulnerableTimer <= 0) {
                        if (player.isBig) player.shrink();
                        else die();
                    }
                }

                if (this.y > canvas.height) this.markedForDeletion = true;
            }
            draw() {
                ctx.fillStyle = '#32CD32'; // Hijau
                let stretch = this.vy !== 0 ? 5 : 0;
                ctx.fillRect(this.x + stretch/2, this.y - stretch, this.width - stretch, this.height + stretch);
                ctx.strokeStyle = '#006400';
                ctx.strokeRect(this.x + stretch/2, this.y - stretch, this.width - stretch, this.height + stretch);
                
                // Mata (Satu mata besar di tengah - cyclops)
                ctx.fillStyle = '#FFF';
                ctx.fillRect(this.x + 8, this.y + 6 - stretch, 16, 16);
                ctx.fillStyle = '#000';
                ctx.fillRect(this.x + 12 + (this.vx > 0 ? 4 : -4), this.y + 10 - stretch, 6, 6);
            }
        }

        // --- Kelas Item (Jamur & Koin) ---
        class Mushroom {
            constructor(x, y) {
                this.x = x;
                this.y = y;
                this.width = TILE_SIZE * 0.8;
                this.height = TILE_SIZE * 0.8;
                this.vx = 1.5;
                this.vy = -2; // Loncat kecil saat muncul
                this.markedForDeletion = false;
            }

            update() {
                this.vy += GRAVITY;
                this.x += this.vx;

                let collidables = [...platforms, ...blocks];
                for (let obj of collidables) {
                    if (obj.isSolid === false) continue;
                    if (checkCollision(this, obj) && this.y + this.height > obj.y + 10) {
                        if (this.vx > 0) { this.x = obj.x - this.width; this.vx *= -1; }
                        else if (this.vx < 0) { this.x = obj.x + obj.width; this.vx *= -1; }
                    }
                }

                this.y += this.vy;
                for (let obj of collidables) {
                    if (checkCollision(this, obj) && this.vy > 0) {
                        this.y = obj.y - this.height;
                        this.vy = 0;
                    }
                }

                if (checkCollision(this, player)) {
                    player.makeBig();
                    score += 1000;
                    spawnFloatingText('+1000', this.x, this.y);
                    this.markedForDeletion = true;
                    playPowerupSound();
                }
            }

            draw() {
                ctx.fillStyle = '#FF0000';
                ctx.fillRect(this.x, this.y, this.width, this.height / 2);
                ctx.fillStyle = '#F8D8B0';
                ctx.fillRect(this.x + this.width * 0.2, this.y + this.height / 2, this.width * 0.6, this.height / 2);
                // Polkadot
                ctx.fillStyle = '#FFF';
                ctx.fillRect(this.x + 4, this.y + 4, 6, 6);
                ctx.fillRect(this.x + 18, this.y + 2, 6, 6);
                ctx.fillRect(this.x + 22, this.y + 8, 4, 4);
                ctx.strokeStyle = '#000';
                ctx.strokeRect(this.x, this.y, this.width, this.height);
            }
        }

        class Coin {
            constructor(x, y) {
                this.x = x;
                this.y = y;
                this.width = 20;
                this.height = 30;
                this.markedForDeletion = false;
            }

            update() {
                if (checkCollision(this, player)) {
                    score += 50;
                    this.markedForDeletion = true;
                    playCoinSound();
                }
            }

            draw() {
                let bob = Math.sin(frameCount * 0.1) * 4;

                ctx.fillStyle = '#FFD700'; // Emas
                ctx.beginPath();
                ctx.ellipse(this.x + this.width / 2, this.y + this.height / 2 + bob, this.width / 2, this.height / 2, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.lineWidth = 2;
                ctx.strokeStyle = '#000';
                ctx.stroke();

                // Kilauan
                ctx.fillStyle = '#FFF';
                ctx.fillRect(this.x + this.width / 2 - 2, this.y + this.height / 2 - 6 + bob, 4, 12);
            }
        }

        class FlyingCoin {
            constructor(x, y) {
                this.x = x;
                this.y = y;
                this.vy = -10;
                this.life = 30;
                this.markedForDeletion = false;
            }
            update() {
                this.y += this.vy;
                this.vy += 0.5;
                this.life--;
                if (this.life <= 0) this.markedForDeletion = true;
            }
            draw() {
                ctx.fillStyle = '#FFD700';
                ctx.beginPath();
                ctx.arc(this.x, this.y, 10, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
        }

        // --- Efek Teks ---
        class FloatingText {
            constructor(text, x, y) {
                this.text = text;
                this.x = x;
                this.y = y;
                this.life = 45;
                this.markedForDeletion = false;
            }
            update() {
                this.y -= 1.5;
                this.life--;
                if (this.life <= 0) this.markedForDeletion = true;
            }
            draw() {
                ctx.fillStyle = `rgba(255, 255, 255, ${this.life / 45})`;
                ctx.font = 'bold 16px Arial';
                ctx.strokeStyle = `rgba(0, 0, 0, ${this.life / 45})`;
                ctx.lineWidth = 2;
                ctx.strokeText(this.text, this.x, this.y);
                ctx.fillText(this.text, this.x, this.y);
            }
        }

        function spawnFloatingText(text, x, y) {
            particles.push(new FloatingText(text, x, y));
        }

        // --- Fungsi Level Design ---
        function createGround(x, w) {
            platforms.push({
                x: x, y: 500, width: w, height: 100,
                draw: function () {
                    // Tanah
                    ctx.fillStyle = '#C84C0C';
                    ctx.fillRect(this.x, this.y + 20, this.width, this.height - 20);

                    // Rumput atas
                    ctx.fillStyle = '#00A800';
                    ctx.fillRect(this.x, this.y, this.width, 24);

                    // Border gelap
                    ctx.fillStyle = '#000';
                    ctx.fillRect(this.x, this.y + 24, this.width, 4);

                    // Pola rumput bergerigi
                    ctx.fillStyle = '#00A800';
                    for (let i = 0; i < this.width; i += 20) {
                        ctx.beginPath();
                        ctx.moveTo(this.x + i, this.y + 24);
                        ctx.lineTo(this.x + i + 10, this.y + 32);
                        ctx.lineTo(this.x + i + 20, this.y + 24);
                        ctx.fill();
                    }
                }
            });
        }

        function createPipe(x, y, h) {
            platforms.push({
                x: x, y: y, width: 60, height: h,
                draw: function () {
                    let pY = this.y;
                    let pH = this.height;
                    let pX = this.x;

                    // Badan pipa
                    ctx.fillStyle = '#00A800';
                    ctx.fillRect(pX + 4, pY + 24, 52, pH - 24);
                    // Bibir pipa
                    ctx.fillRect(pX, pY, 60, 24);

                    // Highlight hijau muda
                    ctx.fillStyle = '#5CEB5C';
                    ctx.fillRect(pX + 12, pY + 24, 12, pH - 24);
                    ctx.fillRect(pX + 8, pY, 12, 24);

                    // Outline hitam
                    ctx.strokeStyle = '#000';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(pX + 4, pY + 24, 52, pH - 24);
                    ctx.strokeRect(pX, pY, 60, 24);
                }
            });
        }

        // --- Core Game Logic ---
        function die() {
            lives--;
            updateHUD();
            playDieSound();
            if (lives <= 0) {
                gameState = 'gameover';
                document.getElementById('gameOverScreen').style.display = 'flex';
            } else {
                // Respawn di area aman terdekat atau awal
                player.reset(100, 300);
                cameraX = 0; // Kembalikan kamera
            }
        }

        function winGame() {
            gameState = 'won';
            document.getElementById('levelCompleteTitle').innerText = `MISSION COMPLETE!`;
            document.getElementById('finalScoreText').innerText = `Skor Sementara: ${score}`;
            document.getElementById('levelCompleteScreen').style.display = 'flex';
            playWinSound();
        }

        function nextLevel() {
            currentLevel++;
            resetGame(false);
        }

        function resetGame(fullReset = false) {
            if (fullReset) {
                score = 0;
                lives = 3;
                currentLevel = 1;
            }

            gameState = 'playing';
            isLevelEnding = false;
            flagY = 110;
            document.getElementById('gameOverScreen').style.display = 'none';
            document.getElementById('levelCompleteScreen').style.display = 'none';

            player = new Player(100, 300);
            cameraX = 0;

            platforms = [];
            blocks = [];
            enemies = [];
            items = [];
            particles = [];
            decorations = [];

            // Buat Dunia / Level secara prosedural berdasarkan currentLevel
            let levelLength = 3000 + (currentLevel * 1000);
            LEVEL_END = levelLength;

            let currentX = 0;
            while (currentX < levelLength + 500) {
                let w = 400 + Math.random() * 800;
                // Pastikan tanah menutupi area start dan area finish
                if (currentX === 0) w = 1100;
                if (currentX > levelLength - 500) w = 1500;

                createGround(currentX, w);

                if (currentX > 500 && currentX < levelLength - 500) {
                    // Pipa
                    if (Math.random() > 0.4) {
                        createPipe(currentX + w / 2 - 50 + Math.random() * 100, 350 + Math.random() * 70, 80 + Math.random() * 70);
                    }

                    // Blok
                    let numBlocks = Math.floor(Math.random() * (3 + currentLevel));
                    for (let i = 0; i < numBlocks; i++) {
                        let bx = currentX + 100 + Math.random() * (w - 200);
                        let type = Math.random() > 0.6 ? 'mystery' : 'brick';
                        let item = type === 'mystery' ? (Math.random() > 0.2 ? 'coin' : 'mushroom') : 'none';
                        blocks.push(new Block(bx, 340, type, item));
                    }

                    // Musuh (beragam tipe monster, semakin tinggi level semakin banyak)
                    let numEnemies = Math.floor(Math.random() * (1 + currentLevel));
                    for (let i = 0; i < numEnemies; i++) {
                        let ex = currentX + 200 + Math.random() * (w - 300);
                        let randType = Math.random();
                        if (randType < 0.33) {
                            enemies.push(new Enemy(ex, 450)); // Goomba coklat
                        } else if (randType < 0.66) {
                            enemies.push(new JumpingEnemy(ex, 450)); // Monster lompat hijau
                        } else {
                            enemies.push(new FlyingEnemy(ex, 400)); // Monster terbang ungu
                        }
                    }

                    // Koin
                    if (Math.random() > 0.5) {
                        let cx = currentX + 100 + Math.random() * (w - 300);
                        for (let i = 0; i < 3; i++) items.push(new Coin(cx + i * 40, 300));
                    }
                }

                // Jarak antar platform (gap), semakin tinggi level ada kemungkinan gap lebih lebar
                currentX += w + 100 + Math.random() * (50 + currentLevel * 20);
            }

            // Dekorasi Tiang Bendera Finish
            platforms.push({
                x: LEVEL_END, y: 100, width: 10, height: 400, isSolid: false,
                draw: function () {
                    ctx.fillStyle = '#D3D3D3'; ctx.fillRect(this.x, this.y, this.width, this.height);
                    ctx.fillStyle = '#000'; ctx.strokeRect(this.x, this.y, this.width, this.height);
                    // Bola emas di atas
                    ctx.fillStyle = '#FFD700'; ctx.beginPath(); ctx.arc(this.x + 5, this.y - 10, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    // Bendera (Y dinamis menggunakan flagY)
                    ctx.fillStyle = '#00A800';
                    ctx.beginPath(); ctx.moveTo(this.x + 10, flagY); ctx.lineTo(this.x + 70, flagY + 20); ctx.lineTo(this.x + 10, flagY + 40); ctx.fill(); ctx.stroke();
                }
            });

            // Hasilkan awan & bukit untuk background parallax
            let numDecorations = 5 + currentLevel * 3;
            for (let i = 0; i < numDecorations; i++) {
                decorations.push({
                    x: i * 600 + Math.random() * 300,
                    y: 50 + Math.random() * 150,
                    type: 'cloud'
                });
                decorations.push({
                    x: i * 700 + Math.random() * 400,
                    y: 500,
                    type: 'hill'
                });
            }

            updateHUD();
        }

        function updateHUD() {
            document.getElementById('levelDisplay').innerText = `LEVEL: ${currentLevel}`;
            document.getElementById('scoreDisplay').innerText = `SKOR: ${score.toString().padStart(6, '0')}`;
            document.getElementById('livesDisplay').innerText = `NYAWA: ${lives}`;
        }

        function drawBackground() {
            // Langit dihapus dengan warna solid CSS container, tapi kita bersihkan canvas
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            ctx.save();
            // Parallax pelan untuk background
            let bgScrollX = cameraX * 0.3;
            ctx.translate(-bgScrollX, 0);

            decorations.forEach(dec => {
                if (dec.type === 'cloud') {
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
                    ctx.beginPath();
                    ctx.arc(dec.x, dec.y, 30, 0, Math.PI * 2);
                    ctx.arc(dec.x + 40, dec.y - 10, 40, 0, Math.PI * 2);
                    ctx.arc(dec.x + 80, dec.y, 30, 0, Math.PI * 2);
                    ctx.fill();
                } else if (dec.type === 'hill') {
                    ctx.fillStyle = '#00A800';
                    ctx.beginPath();
                    ctx.arc(dec.x, dec.y, 100, Math.PI, 0);
                    ctx.fill();
                    ctx.strokeStyle = '#000';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    // Pola bukit
                    ctx.fillStyle = '#5CEB5C';
                    ctx.beginPath(); ctx.arc(dec.x - 40, dec.y - 40, 15, 0, Math.PI * 2); ctx.fill();
                    ctx.beginPath(); ctx.arc(dec.x + 30, dec.y - 20, 20, 0, Math.PI * 2); ctx.fill();
                }
            });
            ctx.restore();
        }

        // --- Main Game Loop ---
        function gameLoop() {
            frameCount++;

            if (gameState === 'playing') {
                // Update Entitas
                player.update();

                blocks.forEach(b => b.update());
                blocks = blocks.filter(b => !b.markedForDeletion);

                enemies.forEach(e => e.update());
                enemies = enemies.filter(e => !e.markedForDeletion);

                items.forEach(i => i.update());
                items = items.filter(i => !i.markedForDeletion);

                particles.forEach(p => p.update());
                particles = particles.filter(p => !p.markedForDeletion);

                // Update Kamera (mengikuti player dengan batas)
                let targetCamX = player.x - canvas.width / 2.5;
                if (targetCamX < 0) targetCamX = 0;
                // Batas maksimal kamera agar tidak tembus ujung level
                if (targetCamX > LEVEL_END - canvas.width + 200) targetCamX = LEVEL_END - canvas.width + 200;

                // Smoothing kamera
                cameraX += (targetCamX - cameraX) * 0.1;

                updateHUD();
            }

            // --- Proses Menggambar ---
            drawBackground();

            ctx.save();
            ctx.translate(-cameraX, 0);

            platforms.forEach(p => p.draw());
            blocks.forEach(b => b.draw());
            items.forEach(i => i.draw());
            enemies.forEach(e => e.draw());
            if (player) player.draw();
            particles.forEach(p => p.draw());

            ctx.restore();

            requestAnimationFrame(gameLoop);
        }

        function startGame() {
            if (audioCtx.state === 'suspended') audioCtx.resume();
            document.getElementById('startScreen').style.display = 'none';
            resetGame(true);
            gameState = 'playing';
        }

        // Mulai game
        document.getElementById('startScreen').style.display = 'flex';
        // resetGame(true); // dipanggil dari startGame()
        requestAnimationFrame(gameLoop);

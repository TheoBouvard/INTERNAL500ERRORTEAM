const canvas = document.getElementById('gameCanvas');
        const ctx = canvas.getContext('2d');
        const matrixCanvas = document.getElementById('matrixBg');
        const matrixCtx = matrixCanvas.getContext('2d');

        matrixCanvas.width = window.innerWidth;
        matrixCanvas.height = window.innerHeight;

        const matrixChars = '01アイウエオカキクケコサシスセソ';
        const fontSize = 14;
        const columns = matrixCanvas.width / fontSize;
        const drops = Array(Math.floor(columns)).fill(1);

        function drawMatrix() {
            matrixCtx.fillStyle = 'rgba(0, 0, 0, 0.05)';
            matrixCtx.fillRect(0, 0, matrixCanvas.width, matrixCanvas.height);
            matrixCtx.fillStyle = '#0F0';
            matrixCtx.font = fontSize + 'px monospace';

            for (let i = 0; i < drops.length; i++) {
                const text = matrixChars[Math.floor(Math.random() * matrixChars.length)];
                matrixCtx.fillText(text, i * fontSize, drops[i] * fontSize);
                if (drops[i] * fontSize > matrixCanvas.height && Math.random() > 0.975) {
                    drops[i] = 0;
                }
                drops[i]++;
            }
        }
        setInterval(drawMatrix, 50);

        const linuxLogo = new Image();
        linuxLogo.src = 'Linux-Logo.png';

        const windowsLogo = new Image();
        windowsLogo.src = 'windows.jpg';

        const gridSize = 25;
        const tileCount = 20;
        let snake = [{x: 10, y: 10}];
        let food = {x: 15, y: 15};
        let dx = 0;
        let dy = 0;
        let nextDx = 0;
        let nextDy = 0;
        let score = 0;
        let speed = 150;
        let gameLoop;
        let gameRunning = false;
        let gamePaused = false;
        let gameStarted = false;

        const crashMessages = ['BSOD.exe', 'Error404', 'Crashed!', 'Virus.exe', 'Updating...', 
                               'Restart!', 'Fatal Error', 'Memory Leak', 'System32', 'Cortana.exe'];

        function drawGame() {
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.strokeStyle = '#0a3d0a';
            ctx.lineWidth = 0.5;
            for (let i = 0; i <= tileCount; i++) {
                ctx.beginPath();
                ctx.moveTo(i * gridSize, 0);
                ctx.lineTo(i * gridSize, canvas.height);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(0, i * gridSize);
                ctx.lineTo(canvas.width, i * gridSize);
                ctx.stroke();
            }

            snake.forEach((segment, index) => {
                const gradient = ctx.createRadialGradient(
                    segment.x * gridSize + gridSize/2, 
                    segment.y * gridSize + gridSize/2, 
                    0,
                    segment.x * gridSize + gridSize/2, 
                    segment.y * gridSize + gridSize/2, 
                    gridSize
                );
                gradient.addColorStop(0, index === 0 ? '#00ff00' : '#00aa00');
                gradient.addColorStop(1, '#004400');
                
                ctx.fillStyle = gradient;
                ctx.fillRect(segment.x * gridSize + 1, segment.y * gridSize + 1, gridSize - 2, gridSize - 2);
                
                ctx.shadowBlur = 15;
                ctx.shadowColor = '#00ff00';
                ctx.strokeStyle = '#00ff00';
                ctx.lineWidth = 2;
                ctx.strokeRect(segment.x * gridSize + 1, segment.y * gridSize + 1, gridSize - 2, gridSize - 2);
                ctx.shadowBlur = 0;

                if (index === 0 && linuxLogo.complete) {
                    ctx.drawImage(linuxLogo, segment.x * gridSize + 1, segment.y * gridSize + 1, gridSize - 2, gridSize - 2);
                }
            });

            if (windowsLogo.complete) {
                ctx.shadowBlur = 20;
                ctx.shadowColor = '#0078d4';
                ctx.drawImage(windowsLogo, food.x * gridSize + 1, food.y * gridSize + 1, gridSize - 2, gridSize - 2);
                ctx.shadowBlur = 0;
            }
            
            ctx.shadowBlur = 20;
            ctx.shadowColor = '#ff0000';
            ctx.strokeStyle = '#ff0000';
            ctx.lineWidth = 2;
            ctx.strokeRect(food.x * gridSize, food.y * gridSize, gridSize, gridSize);
            ctx.shadowBlur = 0;
        }

        function moveSnake() {
            if (!gameRunning || gamePaused) return;

            dx = nextDx;
            dy = nextDy;

            const head = {x: snake[0].x + dx, y: snake[0].y + dy};

            if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
                endGame();
                return;
            }

            if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
                endGame();
                return;
            }

            snake.unshift(head);

            if (head.x === food.x && head.y === food.y) {
                score += 10;
                speed = Math.max(50, speed - 3);
                document.getElementById('score').textContent = score;
                document.getElementById('speed').textContent = Math.round((200 - speed) / 15);
                
                showCrashMessage(food.x * gridSize, food.y * gridSize);
                generateFood();
                
                clearInterval(gameLoop);
                gameLoop = setInterval(moveSnake, speed);
            } else {
                snake.pop();
            }

            drawGame();
        }

        function generateFood() {
            do {
                food = {
                    x: Math.floor(Math.random() * tileCount),
                    y: Math.floor(Math.random() * tileCount)
                };
            } while (snake.some(segment => segment.x === food.x && segment.y === food.y));
        }

        function showCrashMessage(x, y) {
            const message = document.createElement('div');
            message.className = 'crash-message';
            message.textContent = crashMessages[Math.floor(Math.random() * crashMessages.length)];
            const rect = canvas.getBoundingClientRect();
            message.style.left = (rect.left + x) + 'px';
            message.style.top = (rect.top + window.scrollY + y) + 'px';
            document.body.appendChild(message);
            setTimeout(() => message.remove(), 2000);
        }

        function endGame() {
            gameRunning = false;
            gameStarted = false;
            clearInterval(gameLoop);
            document.getElementById('finalScore').textContent = score;
            document.getElementById('gameOver').classList.add('active');
        }

        function startGame() {
            if (!gameStarted) {
                gameStarted = true;
                gameRunning = true;
                gamePaused = false;
                document.getElementById('startScreen').classList.remove('active');
                nextDx = 1;
                nextDy = 0;
                gameLoop = setInterval(moveSnake, speed);
            }
        }

        function togglePause() {
            if (!gameStarted || !gameRunning) return;
            
            gamePaused = !gamePaused;
            if (gamePaused) {
                document.getElementById('pauseScreen').classList.add('active');
            } else {
                document.getElementById('pauseScreen').classList.remove('active');
            }
        }

        function restartGame() {
            snake = [{x: 10, y: 10}];
            food = {x: 15, y: 15};
            dx = 0;
            dy = 0;
            nextDx = 0;
            nextDy = 0;
            score = 0;
            speed = 150;
            gameRunning = false;
            gamePaused = false;
            gameStarted = false;
            
            document.getElementById('score').textContent = score;
            document.getElementById('speed').textContent = 1;
            document.getElementById('gameOver').classList.remove('active');
            document.getElementById('startScreen').classList.add('active');
            
            clearInterval(gameLoop);
            drawGame();
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === ' ' || e.code === 'Space') {
                e.preventDefault();
                if (!gameStarted) {
                    startGame();
                } else {
                    togglePause();
                }
                return;
            }

            if (!gameRunning || gamePaused) return;
            
            switch(e.key) {
                case 'z':
                    if (dy === 0) { 
                        nextDx = 0; 
                        nextDy = -1; 
                    }
                    break;
                case 's':
                    if (dy === 0) { 
                        nextDx = 0; 
                        nextDy = 1; 
                    }
                    break;
                case 'q':
                    if (dx === 0) { 
                        nextDx = -1; 
                        nextDy = 0; 
                    }
                    break;
                case 'd':
                    if (dx === 0) { 
                        nextDx = 1; 
                        nextDy = 0; 
                    }
                    break;
            }
        });

        drawGame();
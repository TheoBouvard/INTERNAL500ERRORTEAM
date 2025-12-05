<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Linux Snake - Détruire Windows</title>
    <link rel="stylesheet" href="snake.css">
</head>
<body>
    <!-- Bouton de retour -->
    <a href="javascript:history.back()" class="back-button">
        <span>←</span>
        <span>Retour</span>
    </a>

    <canvas class="matrix-bg" id="matrixBg"></canvas>
    
    <div class="container">
        <div class="terminal-header">
            <div class="terminal-buttons">
                <div class="terminal-btn btn-close"></div>
                <div class="terminal-btn btn-minimize"></div>
                <div class="terminal-btn btn-maximize"></div>
            </div>
            <div class="terminal-title">
                <span class="penguin">🐧</span>
                <span>root@linux:~/snake$</span>
            </div>
        </div>

        <div class="game-container">
            <h1>🐧 LINUX SNAKE 🐧</h1>
            <p class="subtitle">$ sudo destroy --all windows.exe</p>
            
            <div class="stats">
                <div class="stat-item stat-score">
                    <span>🏆</span>
                    <span id="score">0</span>
                    <span>Windows</span>
                </div>
                <div class="stat-item stat-speed">
                    <span>⚡</span>
                    <span>v<span id="speed">1</span>.0</span>
                </div>
            </div>

            <canvas id="gameCanvas" width="500" height="500"></canvas>

            <div id="startScreen" class="overlay start-screen active">
                <h2>🚀 PRÊT À DÉMARRER ?</h2>
                <p>Appuyez sur ESPACE pour commencer</p>
                <p style="font-size: 14px; color: #888;">Utilisez les flèches pour contrôler Tux</p>
            </div>

            <div id="pauseScreen" class="overlay pause-screen">
                <h2>⏸️ PAUSE</h2>
                <p>Appuyez sur ESPACE pour reprendre</p>
            </div>

            <div id="gameOver" class="overlay game-over">
                <h2>⚠️ KERNEL PANIC! ⚠️</h2>
                <p>Segmentation fault (core dumped)</p>
                <p class="final-score"><span id="finalScore">0</span> Windows détruits</p>
                <button class="btn" onclick="restartGame()">$ sudo reboot</button>
            </div>

            <div class="controls">
                <p>$ use arrow keys to control Tux <span class="pause-indicator">| ESPACE = Pause</span></p>
                <div class="control-keys">
                    <div class="key">z</div>
                    <div class="key">s</div>
                    <div class="key">q</div>
                    <div class="key">d</div>
                    <div class="key">ESPACE</div>
                </div>
                <p class="mission">Mission: Détruire tous les Windows pour libérer le monde ! 🐧💻</p>
            </div>
        </div>
    </div>
    <script src="snake.js"></script>
</body>
</html>
<?php
/**
 * Village Numérique Résistant (NIRD)
 * Application pédagogique gamifiée pour réduire la dépendance aux Big Tech
 * Licence : AGPL v3
 * Contenu pédagogique : CC BY-SA 4.0
 */

echo "# INTERNAL500ERRORTEAM" >> README.md
git init
git add README.md
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/TheoBouvard/INTERNAL500ERRORTEAM.git
git push -u origin main
session_start();

// Configuration de la base de données MySQL
$db_host = 'mysql-internal500error.alwaysdata.net';
$db_name = 'internal500error_test';
$db_user = '444533_dorian';
$db_pass = 'Intern@l500error';

try {
    $pdo = new PDO("mysql:host=$db_host;dbname=$db_name;charset=utf8mb4", $db_user, $db_pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    die("Erreur de connexion : " . $e->getMessage());
}

// Fonction pour comparer les séquences
function sequencesMatch($s1, $s2) {
    if (count($s1) !== count($s2)) return false;
    for ($i = 0; $i < count($s1); $i++) {
        if ($s1[$i] !== $s2[$i]) return false;
    }
    return true;
}

// Initialisation de la base de données
function initDatabase($pdo) {
    $sql = "CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(100) NOT NULL UNIQUE,
        password_seq TEXT NOT NULL,
        pseudo VARCHAR(100) NOT NULL,
        email VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )";
    $pdo->exec($sql);
    
    $sql = "CREATE TABLE IF NOT EXISTS progress (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        epoch INT DEFAULT 1,
        autonomie INT DEFAULT 0,
        ethique INT DEFAULT 0,
        durabilite INT DEFAULT 0,
        budget INT DEFAULT 5000,
        choices JSON,
        completed BOOLEAN DEFAULT FALSE,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    )";
    $pdo->exec($sql);
    
    $sql = "CREATE TABLE IF NOT EXISTS contributions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        type VARCHAR(50),
        title VARCHAR(255),
        content TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    )";
    $pdo->exec($sql);
    
    $sql = "CREATE TABLE IF NOT EXISTS badges (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        badge_name VARCHAR(100),
        earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    )";
    $pdo->exec($sql);
}

initDatabase($pdo);

// Gestion de la déconnexion
if (isset($_GET['logout'])) {
    session_destroy();
    header('Location: index.php');
    exit;
}

// Gestion de l'inscription
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'register') {
    $username = trim($_POST['username']);
    $pseudo = trim($_POST['pseudo']);
    $passwordSeq = $_POST['password_seq'];
    
    $check = $pdo->prepare("SELECT id FROM users WHERE username = ?");
    $check->execute([$username]);
    
    if ($check->rowCount() > 0) {
        $error_message = "Ce nom d'utilisateur existe déjà.";
    } else {
        $stmt = $pdo->prepare("INSERT INTO users (username, password_seq, pseudo) VALUES (?, ?, ?)");
        $stmt->execute([$username, $passwordSeq, $pseudo]);
        $userId = $pdo->lastInsertId();
        
        $stmt = $pdo->prepare("INSERT INTO progress (user_id) VALUES (?)");
        $stmt->execute([$userId]);
        
        $_SESSION['user_id'] = $userId;
        $_SESSION['username'] = $username;
        $_SESSION['pseudo'] = $pseudo;
        header('Location: index.php');
        exit;
    }
}

// Gestion de la connexion
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'login') {
    $username = trim($_POST['username']);
    $passwordSeq = json_decode($_POST['password_seq'], true);
    
    $stmt = $pdo->prepare("SELECT id, username, pseudo, password_seq FROM users WHERE username = ?");
    $stmt->execute([$username]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$user) {
        $error_message = "Utilisateur inconnu.";
    } else {
        $storedSeq = json_decode($user["password_seq"], true);
        
        if (sequencesMatch($passwordSeq, $storedSeq)) {
            $_SESSION['user_id'] = $user['id'];
            $_SESSION['username'] = $user['username'];
            $_SESSION['pseudo'] = $user['pseudo'];
            header('Location: index.php');
            exit;
        } else {
            $error_message = "Mot de passe incorrect.";
        }
    }
}

// Gestion des requêtes API
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_GET['action'])) {
    header('Content-Type: application/json');
    $input = json_decode(file_get_contents('php://input'), true);
    
    switch($_GET['action']) {
        case 'get_user_info':
            if (isset($_SESSION['user_id'])) {
                echo json_encode([
                    'success' => true,
                    'user_id' => $_SESSION['user_id'],
                    'pseudo' => $_SESSION['pseudo']
                ]);
            } else {
                echo json_encode(['success' => false]);
            }
            exit;
            
        case 'save_progress':
            $stmt = $pdo->prepare("UPDATE progress SET epoch=?, autonomie=?, ethique=?, durabilite=?, budget=?, choices=? WHERE user_id=?");
            $stmt->execute([
                $input['epoch'],
                $input['autonomie'],
                $input['ethique'],
                $input['durabilite'],
                $input['budget'],
                json_encode($input['choices']),
                $input['user_id']
            ]);
            echo json_encode(['success' => true]);
            exit;
            
        case 'get_progress':
            $stmt = $pdo->prepare("SELECT * FROM progress WHERE user_id=?");
            $stmt->execute([$input['user_id']]);
            $progress = $stmt->fetch(PDO::FETCH_ASSOC);
            if ($progress) {
                $progress['choices'] = json_decode($progress['choices'], true);
            }
            echo json_encode($progress);
            exit;
            
        case 'add_badge':
            $stmt = $pdo->prepare("INSERT INTO badges (user_id, badge_name) VALUES (?, ?)");
            $stmt->execute([$input['user_id'], $input['badge_name']]);
            echo json_encode(['success' => true]);
            exit;
            
        case 'add_contribution':
            $stmt = $pdo->prepare("INSERT INTO contributions (user_id, type, title, content) VALUES (?, ?, ?, ?)");
            $stmt->execute([$input['user_id'], $input['type'], $input['title'], $input['content']]);
            echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()]);
            exit;
            
        case 'get_contributions':
            $stmt = $pdo->query("SELECT c.*, u.pseudo FROM contributions c JOIN users u ON c.user_id = u.id ORDER BY c.created_at DESC LIMIT 20");
            $contributions = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($contributions);
            exit;
/**
 * NIRD LASERGAME - Backend
 * Ajoutez ce code dans la section "Gestion des requêtes API" de index.php
 * Après le case 'get_contributions':
 */

        case 'save_laser_score':
        // Créer la table si elle n'existe pas
            $sql = "CREATE TABLE IF NOT EXISTS laser_scores (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT,
            pseudo VARCHAR(100),
            score INT,
            survived BOOLEAN,
            played_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )";
        $pdo->exec($sql);
    
        // Sauvegarder le score
        $stmt = $pdo->prepare("INSERT INTO laser_scores (user_id, pseudo, score, survived) VALUES (?, ?, ?, ?)");
        $stmt->execute([
            $input['user_id'],
            $input['pseudo'],
            $input['score'],
            $input['survived'] ? 1 : 0
    ]);
    
            echo json_encode(['success' => true]);
            exit;

        case 'get_laser_scores':
            // Récupérer le classement (meilleurs scores)
            $stmt = $pdo->query("
                SELECT user_id, pseudo, MAX(score) as score, survived
                FROM laser_scores 
                GROUP BY user_id 
                ORDER BY score DESC 
                LIMIT 50
            ");
            $scores = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($scores);
            exit;

    }
}

// Affichage de la page
$isLoggedIn = isset($_SESSION['user_id']);
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= $isLoggedIn ? 'NIRD - Jeu' : 'NIRD - Connexion' ?></title>
    <meta name="description" content="Application pédagogique pour réduire la dépendance aux Big Tech dans les établissements scolaires">
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <script src="script.js"></script>
    <div class="activation-overlay" id="activationOverlay">
        <div class="activation-message">
            ✓ CODE ACCEPTÉ<br><br>
            🐧 Chargement du jeu Snake...<br><br>
            <span style="font-size: 24px;">Redirection en cours</span>
        </div>
    </div>
    <div id="app">
        <?php if (!$isLoggedIn): ?>
        <!-- ÉCRAN D'AUTHENTIFICATION -->
        <section id="auth-screen" class="screen active">
            <header class="hero">
                <h1>🛡️ Village Numérique Résistant</h1>
                <p class="subtitle">De Libre à Captif… puis Libéré</p>
            </header>
            
            <div class="auth-container">
                <div class="auth-header">
                    <h1>🔐 Accès Sécurisé</h1>
                    <p>Rejoins la résistance numérique</p>
                </div>
                
                <?php if (isset($error_message)): ?>
                    <div class="error-message">
                        ⚠️ <?= htmlspecialchars($error_message) ?>
                    </div>
                <?php endif; ?>
                
                <div class="auth-tabs">
                    <button class="auth-tab active" onclick="switchTab('login')">Se connecter</button>
                    <button class="auth-tab" onclick="switchTab('register')">S'inscrire</button>
                </div>
                
                <!-- Formulaire de connexion -->
                <form method="post" class="auth-form active" id="login-form">
                    <input type="hidden" name="action" value="login">
                    
                    <div class="form-group">
                        <label>👤 Nom d'utilisateur</label>
                        <input type="text" name="username" required>
                    </div>
                    
                    <div class="form-group">
                        <label>🔢 Mot de passe (séquence de touches)</label>
                        <div class="sequence-display" id="login-sequence-display">
                            Clique sur les touches dans l'ordre de ton mot de passe
                        </div>
                        
                        <div class="numpad">
                            <?php for ($i = 1; $i <= 9; $i++): ?>
                                <button type="button" id="login-btn<?= $i ?>" onclick="pressKey('login', <?= $i ?>)"><?= $i ?></button>
                            <?php endfor; ?>
                        </div>
                        
                        <button type="button" class="reset-btn" onclick="resetPad('login')">🔄 Réinitialiser</button>
                    </div>
                    
                    <input type="hidden" id="login-password" name="password_seq">
                    
                    <button type="submit" class="btn-primary" onclick="savePassword('login')" style="width: 100%;">
                        🚀 Se connecter
                    </button>
                </form>
                
                <!-- Formulaire d'inscription -->
                <form method="post" class="auth-form" id="register-form">
                    <input type="hidden" name="action" value="register">
                    
                    <div class="form-group">
                        <label>👤 Nom d'utilisateur</label>
                        <input type="text" name="username" required>
                    </div>
                    
                    <div class="form-group">
                        <label>🎮 Pseudo dans le jeu</label>
                        <input type="text" name="pseudo" required>
                    </div>
                    
                    <div class="form-group">
                        <label>🔢 Crée ton mot de passe (séquence de touches)</label>
                        <div class="sequence-display" id="register-sequence-display">
                            Clique sur les touches pour créer ton mot de passe
                        </div>
                        
                        <div class="numpad">
                            <?php for ($i = 1; $i <= 9; $i++): ?>
                                <button type="button" id="register-btn<?= $i ?>" onclick="pressKey('register', <?= $i ?>)"><?= $i ?></button>
                            <?php endfor; ?>
                        </div>
                        
                        <button type="button" class="reset-btn" onclick="resetPad('register')">🔄 Réinitialiser</button>
                    </div>
                    
                    <input type="hidden" id="register-password" name="password_seq">
                    
                    <button type="submit" class="btn-primary" onclick="savePassword('register')" style="width: 100%;">
                        ✨ Créer mon compte
                    </button>
                </form>
            </div>
        </section>
        <?php else: ?>
        <!-- APPLICATION PRINCIPALE -->
        <section id="home-screen" class="screen active">
            <header class="hero">
                <h1>🛡️ Village Numérique Résistant</h1>
                <p class="subtitle">De Libre à Captif… puis Libéré</p>
                <p class="tagline">Traverse trois époques du numérique et reprends le contrôle !</p>
                <div style="text-align: right; margin-top: 20px;">
                    <span style="color: white; margin-right: 15px;">👤 <?= htmlspecialchars($_SESSION['pseudo']) ?></span>
                    <a href="?logout" style="color: white; text-decoration: none; background: rgba(255,255,255,0.2); padding: 10px 20px; border-radius: 8px; backdrop-filter: blur(10px);">
                        🚪 Déconnexion
                    </a>
                </div>
            </header>
            
            <div class="intro-container">
                <div class="timeline">
                    <div class="epoch epoch-1">
                        <span class="icon">🌿</span>
                        <h3>Ère du Libre</h3>
                        <p>Années 2000 - Autonomie totale</p>
                    </div>
                    <div class="epoch epoch-2">
                        <span class="icon">💼</span>
                        <h3>Ère de la Captivité</h3>
                        <p>2015-2025 - Dépendance imposée</p>
                    </div>
                    <div class="epoch epoch-3">
                        <span class="icon">🛡️</span>
                        <h3>Résistance NIRD</h3>
                        <p>2025+ - Reconquête numérique</p>
                    </div>
                </div>
                
                <div class="start-form">
                    <h2>Bienvenue <?= htmlspecialchars($_SESSION['pseudo']) ?> !</h2>
                    <button id="start-game" class="btn-primary">🚀 Démarrer l'aventure</button>
                </div>
                
                <div class="quick-links">
                    <button class="btn-secondary" onclick="showCommunity()">👥 Contributions</button>
                </div>
            </div>
        </section>

        <!-- Écran de jeu principal -->
        <section id="game-screen" class="screen">
            <div class="game-header">
                <div class="player-info">
                    <span id="player-name"></span>
                    <div class="badges" id="player-badges"></div>
                </div>
                <div class="epoch-indicator" id="epoch-indicator">Ère du Libre</div>
            </div>
            
            <div class="stats-bar">
                <div class="stat">
                    <label>🔓 Autonomie</label>
                    <div class="progress-bar"><div class="progress-fill" id="autonomie-bar"></div></div>
                    <span id="autonomie-value">0</span>
                </div>
                <div class="stat">
                    <label>⚖️ Éthique</label>
                    <div class="progress-bar"><div class="progress-fill" id="ethique-bar"></div></div>
                    <span id="ethique-value">0</span>
                </div>
                <div class="stat">
                    <label>♻️ Durabilité</label>
                    <div class="progress-bar"><div class="progress-fill" id="durabilite-bar"></div></div>
                    <span id="durabilite-value">0</span>
                </div>
                <div class="stat budget-stat">
                    <label>💰 Budget</label>
                    <span id="budget-value">5000€</span>
                </div>
            </div>
            
            <main id="game-content" class="game-content"></main>
            <div id="notification-overlay"></div>
        </section>

        <!-- Écran des résultats -->
        <section id="results-screen" class="screen">
            <div class="results-container">
                <h1>🎖️ Ton Profil de Résistant Numérique</h1>
                <div id="final-stats"></div>
                <div class="actions">
                    <button class="btn-primary" onclick="exportPDF()">📄 Télécharger ton certificat</button>
                    <button class="btn-secondary" onclick="restartGame()">🔄 Rejouer</button>
                    <button class="btn-secondary" onclick="showCommunity()">💬 Partager ton expérience</button>
                </div>
            </div>
        </section>

        <!-- Panneau communauté -->
        <section id="community-screen" class="screen">
            <button class="back-btn" onclick="goHome()">← Retour</button>
            <h1>👥 Contributions de la communauté</h1>
            
            <div class="contribution-form">
                <h3>Partage ton expérience</h3>
                <select id="contrib-type">
                    <option value="temoignage">Témoignage</option>
                    <option value="ressource">Ressource</option>
                    <option value="conseil">Conseil pratique</option>
                </select>
                <input type="text" id="contrib-title" placeholder="Titre">
                <textarea id="contrib-content" placeholder="Ton message..."></textarea>
                <button class="btn-primary" onclick="submitContribution()">📤 Publier</button>
            </div>
            
            <div id="contributions-list" class="contributions-list"></div>
        </section>
        <?php endif; ?>
    </div>

    <footer>
        <p>
            Village Numérique Résistant (NIRD) - Licence <a href="https://www.gnu.org/licenses/agpl-3.0.html" target="_blank">AGPL v3</a><br>
            Contenu pédagogique sous <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank">CC BY-SA 4.0</a><br>
             Hébergement UE | Données stockées en France
             ↑ ↑ ↓ ↓ ← → ← →
        </p>
    </footer>

    <script>
        <?php if ($isLoggedIn): ?>
        const sessionUserId = <?= $_SESSION['user_id'] ?>;
        const sessionPseudo = "<?= htmlspecialchars($_SESSION['pseudo']) ?>";
        <?php endif; ?>
    </script>
    <script>
    // Code Konami : ↑ ↑ ↓ ↓ ← → ← →
    (function() {
        const konamiCode = [
            'ArrowUp', 'ArrowUp', 
            'ArrowDown', 'ArrowDown', 
            'ArrowLeft', 'ArrowRight', 
            'ArrowLeft', 'ArrowRight',
        ];
        
        let konamiIndex = 0;
        let konamiTimeout = null;
        
        // Fonction pour réinitialiser la séquence après 2 secondes d'inactivité
        function resetKonamiSequence() {
            clearTimeout(konamiTimeout);
            konamiTimeout = setTimeout(() => {
                konamiIndex = 0;
                console.log('Séquence Konami réinitialisée');
            }, 2000);
        }
        
        // Écoute des touches
        document.addEventListener('keydown', function(e) {
            const key = e.key;
            
            // Vérifier si la touche pressée correspond à la séquence
            if (key === konamiCode[konamiIndex]) {
                konamiIndex++;
                resetKonamiSequence();
                
                console.log(`Konami: ${konamiIndex}/${konamiCode.length}`);
                
                // Si la séquence complète est entrée
                if (konamiIndex === konamiCode.length) {
                    activateKonamiCode();
                    konamiIndex = 0;
                    clearTimeout(konamiTimeout);
                }
            } else {
                // Mauvaise touche, réinitialiser
                if (konamiIndex > 0) {
                    console.log('Séquence incorrecte, réinitialisation');
                }
                konamiIndex = 0;
                clearTimeout(konamiTimeout);
            }
        });
        
        // Fonction d'activation du code Konami
        function activateKonamiCode() {
            console.log('🎮 CODE KONAMI ACTIVÉ !');
            
            // Afficher l'overlay
            const overlay = document.getElementById('activationOverlay');
            overlay.classList.add('active');
            
            // Son de succès (optionnel, nécessite un fichier audio ou utilise l'API Web Audio)
            playSuccessSound();
            
            // Redirection après 3 secondes
            setTimeout(() => {
                // Remplacez 'snake.php' par le chemin de votre jeu Snake
                window.location.href = 'snake.php';
            }, 3000);
        }
        
        // Fonction pour jouer un son de succès simple
        function playSuccessSound() {
            try {
                const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                
                // Créer une séquence de notes
                const notes = [
                    { freq: 523.25, time: 0 },     // C5
                    { freq: 659.25, time: 0.1 },   // E5
                    { freq: 783.99, time: 0.2 },   // G5
                    { freq: 1046.50, time: 0.3 }   // C6
                ];
                
                notes.forEach(note => {
                    const oscillator = audioContext.createOscillator();
                    const gainNode = audioContext.createGain();
                    
                    oscillator.connect(gainNode);
                    gainNode.connect(audioContext.destination);
                    
                    oscillator.frequency.value = note.freq;
                    oscillator.type = 'square';
                    
                    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime + note.time);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + note.time + 0.1);
                    
                    oscillator.start(audioContext.currentTime + note.time);
                    oscillator.stop(audioContext.currentTime + note.time + 0.1);
                });
            } catch (e) {
                console.log('Audio non disponible:', e);
            }
        }
        
        // Easter egg: afficher un message dans la console
        console.log('%c🎮 Essaye le code Konami !', 'font-size: 20px; color: #00ff00; font-weight: bold;');
        console.log('%c↑ ↑ ↓ ↓ ← → ← →', 'font-size: 16px; color: #00ff00;');
    })();
    </script>
</body>
</html>
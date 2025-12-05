/**
 * Village Numérique Résistant (NIRD) - Game Logic
 * Licence : AGPL v3
 */

// === GESTION DE L'AUTHENTIFICATION ===
const authSequences = {
    login: [],
    register: []
};

function switchTab(tab) {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
    
    event.target.classList.add('active');
    document.getElementById(tab + '-form').classList.add('active');
}

function pressKey(form, num) {
    authSequences[form].push(num);
    document.getElementById(form + '-btn' + num).disabled = true;
    updateSequenceDisplay(form);
}

function resetPad(form) {
    authSequences[form] = [];
    for (let i = 1; i <= 9; i++) {
        document.getElementById(form + '-btn' + i).disabled = false;
    }
    updateSequenceDisplay(form);
}

function updateSequenceDisplay(form) {
    const display = document.getElementById(form + '-sequence-display');
    if (authSequences[form].length === 0) {
        display.innerHTML = form === 'login' 
            ? 'Clique sur les touches dans l\'ordre de ton mot de passe'
            : 'Clique sur les touches pour créer ton mot de passe';
    } else {
        display.innerHTML = '';
        authSequences[form].forEach(() => {
            const dot = document.createElement('div');
            dot.className = 'sequence-dot';
            display.appendChild(dot);
        });
    }
}

function savePassword(form) {
    document.getElementById(form + '-password').value = JSON.stringify(authSequences[form]);
}

// === LOGIQUE DU JEU ===

// État global du jeu
const gameState = {
    userId: null,
    pseudo: '',
    epoch: 1,
    autonomie: 0,
    ethique: 0,
    durabilite: 0,
    budget: 5000,
    choices: [],
    completedActions: []
};

// Configuration des époques
const epochs = {
    1: {
        name: "L'Ère du Libre",
        icon: "🌿",
        theme: "libre",
        description: "Années 2000 - Construis un établissement autonome avec des solutions libres",
        actions: [
            { id: 'linux', name: '🐧 Installer Linux sur tous les postes', autonomie: 20, ethique: 10, durabilite: 15, budget: 0 },
            { id: 'libreoffice', name: '📝 Adopter LibreOffice', autonomie: 10, ethique: 5, durabilite: 5, budget: 0 },
            { id: 'gimp', name: '🎨 Équiper avec GIMP & Inkscape', autonomie: 10, ethique: 5, durabilite: 5, budget: 0 },
            { id: 'serveur', name: '🖥️ Installer un serveur local', autonomie: 15, ethique: 15, durabilite: 10, budget: -200 },
            { id: 'reconditionne', name: '♻️ Utiliser du matériel reconditionné', autonomie: 5, ethique: 10, durabilite: 20, budget: 500 },
            { id: 'club', name: '👥 Créer un club informatique', autonomie: 10, ethique: 15, durabilite: 5, budget: -100 }
        ]
    },
    2: {
        name: "L'Ère de la Captivité",
        icon: "💼",
        theme: "captif",
        description: "2015-2025 - Subis les contraintes des géants du numérique",
        penalties: [
            { name: '🪟 Migration forcée vers Windows 11', autonomie: -15, ethique: -10, durabilite: -20, budget: -2000, forced: true },
            { name: '☁️ Abonnement cloud obligatoire', autonomie: -10, ethique: -15, durabilite: -5, budget: -800, forced: true },
            { name: '📧 Suite Google Workspace', autonomie: -10, ethique: -20, durabilite: 0, budget: -600, forced: true },
            { name: '🗑️ Matériel obsolète à remplacer', autonomie: 0, ethique: 0, durabilite: -30, budget: -1500, forced: true },
            { name: '🔒 Licences expirées', autonomie: -5, ethique: 0, durabilite: 0, budget: -400, forced: false }
        ]
    },
    3: {
        name: "La Résistance NIRD",
        icon: "🛡️",
        theme: "resistance",
        description: "2025+ - Reprends le contrôle ! Nettoie ton établissement",
        actions: [
            { id: 'migrate_linux', name: '🔄 Migrer vers Linux', autonomie: 25, ethique: 15, durabilite: 20, budget: 500 },
            { id: 'repair_pc', name: '🔧 Réparer les vieux PC', autonomie: 10, ethique: 10, durabilite: 30, budget: 300 },
            { id: 'local_hosting', name: '🏠 Héberger localement', autonomie: 20, ethique: 25, durabilite: 15, budget: -300 },
            { id: 'cancel_subscriptions', name: '❌ Supprimer les abonnements', autonomie: 15, ethique: 20, durabilite: 5, budget: 1500 },
            { id: 'libre_suite', name: '📦 Suite complète libre', autonomie: 20, ethique: 15, durabilite: 10, budget: 0 },
            { id: 'formation', name: '🎓 Former les enseignants', autonomie: 15, ethique: 20, durabilite: 5, budget: -200 }
        ]
    }
};

// Badges disponibles
const badges = {
    'premier_pas': { name: '🌱 Premier pas', desc: 'Débuter l\'aventure' },
    'libriste': { name: '🐧 Libriste confirmé', desc: 'Installer 3 solutions libres' },
    'survivant': { name: '💪 Survivant', desc: 'Traverser l\'ère captive' },
    'resistant': { name: '🛡️ Résistant', desc: 'Compléter la résistance' },
    'autonome': { name: '🔓 Autonome', desc: 'Atteindre 80% d\'autonomie' },
    'durable': { name: '♻️ Éco-responsable', desc: 'Atteindre 80% de durabilité' }
};

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    // Si l'utilisateur est connecté, initialiser le jeu
    if (typeof sessionUserId !== 'undefined') {
        gameState.userId = sessionUserId;
        gameState.pseudo = sessionPseudo;
        
        const startBtn = document.getElementById('start-game');
        if (startBtn) {
            startBtn.addEventListener('click', startGame);
        }
        
        loadContributions();
    }
});

// Démarrage du jeu
async function startGame() {
    document.getElementById('player-name').textContent = `🎮 ${gameState.pseudo}`;
    
    await awardBadge('premier_pas');
    showScreen('game-screen');
    startEpoch1();
}

// Époque 1 : L'Ère du Libre
function startEpoch1() {
    gameState.epoch = 1;
    updateEpochIndicator();
    updateStats();
    
    const content = document.getElementById('game-content');
    content.className = 'game-content epoch-1';
    content.innerHTML = `
        <div class="epoch-intro">
            <h2>🌿 ${epochs[1].name}</h2>
            <p>${epochs[1].description}</p>
            <p class="highlight">Choisis tes solutions pour bâtir un établissement libre et autonome !</p>
        </div>
        
        <div class="actions-grid">
            ${epochs[1].actions.map(action => `
                <div class="action-card" data-action="${action.id}">
                    <h3>${action.name}</h3>
                    <div class="action-effects">
                        ${action.autonomie > 0 ? `<span class="effect-positive">🔓 +${action.autonomie}</span>` : ''}
                        ${action.ethique > 0 ? `<span class="effect-positive">⚖️ +${action.ethique}</span>` : ''}
                        ${action.durabilite > 0 ? `<span class="effect-positive">♻️ +${action.durabilite}</span>` : ''}
                        ${action.budget !== 0 ? `<span class="effect-${action.budget > 0 ? 'positive' : 'neutral'}">💰 ${action.budget > 0 ? '+' : ''}${action.budget}€</span>` : ''}
                    </div>
                    <button class="btn-action" onclick="selectAction(1, '${action.id}')">✅ Adopter</button>
                </div>
            `).join('')}
        </div>
        
        <div class="epoch-footer">
            <p>Complète au moins 4 actions pour passer à l'époque suivante</p>
            <button class="btn-primary" onclick="completeEpoch1()" id="next-epoch-btn" disabled>
                ➡️ Passer à l'époque suivante
            </button>
        </div>
    `;
}

// Sélection d'une action
function selectAction(epoch, actionId) {
    const action = epochs[epoch].actions.find(a => a.id === actionId);
    if (!action) return;
    
    if (gameState.completedActions.includes(actionId)) {
        showNotification('✅ Action déjà réalisée', 'info');
        return;
    }
    
    // Appliquer les effets
    gameState.autonomie += action.autonomie;
    gameState.ethique += action.ethique;
    gameState.durabilite += action.durabilite;
    gameState.budget += action.budget;
    gameState.completedActions.push(actionId);
    
    updateStats();
    saveProgress();
    
    // Désactiver le bouton
    const card = document.querySelector(`[data-action="${actionId}"]`);
    card.classList.add('completed');
    card.querySelector('button').disabled = true;
    card.querySelector('button').textContent = '✅ Adopté';
    
    showNotification(`✅ ${action.name} adopté !`, 'success');
    
    // Vérifier badges
    checkBadges();
    
    // Vérifier si on peut passer à l'époque suivante
    if (epoch === 1 && gameState.completedActions.length >= 4) {
        document.getElementById('next-epoch-btn').disabled = false;
    }
}

// Compléter l'époque 1
function completeEpoch1() {
    showNotification('🎉 Félicitations ! Ton établissement est autonome et libre !', 'success');
    setTimeout(() => {
        showNotification('⚠️ Mais attention... Les temps changent...', 'warning');
        setTimeout(() => startEpoch2(), 2000);
    }, 2000);
}

// Époque 2 : L'Ère de la Captivité
function startEpoch2() {
    gameState.epoch = 2;
    gameState.completedActions = [];
    updateEpochIndicator();
    
    const content = document.getElementById('game-content');
    content.className = 'game-content epoch-2';
    content.innerHTML = `
        <div class="epoch-intro dark">
            <h2>💼 ${epochs[2].name}</h2>
            <p>${epochs[2].description}</p>
            <p class="warning">Les géants du numérique imposent leurs règles...</p>
        </div>
        
        <div class="penalties-container">
            <h3>⚠️ Contraintes subies</h3>
            <div id="penalties-list"></div>
        </div>
        
        <div class="budget-alert" id="budget-crisis">
            <h3>💸 Crise budgétaire</h3>
            <p>Ton budget fond comme neige au soleil...</p>
            <div class="budget-tracker">
                <span id="budget-start">5000€</span>
                <div class="budget-bar-container">
                    <div class="budget-bar-fill" id="budget-bar-fill"></div>
                </div>
                <span id="budget-end">0€</span>
            </div>
        </div>
    `;
    
    // Appliquer les pénalités progressivement
    applyPenalties();
}

// Appliquer les pénalités de l'époque 2
function applyPenalties() {
    const penalties = epochs[2].penalties;
    let delay = 0;
    
    penalties.forEach((penalty, index) => {
        setTimeout(() => {
            showPopup(penalty.name);
            
            gameState.autonomie += penalty.autonomie;
            gameState.ethique += penalty.ethique;
            gameState.durabilite += penalty.durabilite;
            gameState.budget += penalty.budget;
            
            updateStats();
            
            const penaltiesList = document.getElementById('penalties-list');
            const penaltyCard = document.createElement('div');
            penaltyCard.className = 'penalty-card';
            penaltyCard.innerHTML = `
                <p><strong>${penalty.name}</strong></p>
                <div class="penalty-effects">
                    ${penalty.autonomie < 0 ? `<span class="effect-negative">🔓 ${penalty.autonomie}</span>` : ''}
                    ${penalty.ethique < 0 ? `<span class="effect-negative">⚖️ ${penalty.ethique}</span>` : ''}
                    ${penalty.durabilite < 0 ? `<span class="effect-negative">♻️ ${penalty.durabilite}</span>` : ''}
                    ${penalty.budget < 0 ? `<span class="effect-negative">💰 ${penalty.budget}€</span>` : ''}
                </div>
            `;
            penaltiesList.appendChild(penaltyCard);
            
            if (index === penalties.length - 1) {
                setTimeout(() => showCrisis(), 1000);
            }
        }, delay);
        delay += 1500;
    });
}

// Afficher la crise
function showCrisis() {
    const content = document.getElementById('game-content');
    const crisisDiv = document.createElement('div');
    crisisDiv.className = 'crisis-alert';
    crisisDiv.innerHTML = `
        <h2>🚨 ALERTE CRITIQUE</h2>
        <p>Le système est devenu dépendant.</p>
        <p>Autonomie : ${gameState.autonomie}% | Budget : ${gameState.budget}€</p>
        <p class="highlight">Pour stabiliser l'établissement, un changement radical est nécessaire.</p>
        <button class="btn-primary" onclick="startEpoch3()">🛡️ Rejoindre la Résistance NIRD</button>
    `;
    content.appendChild(crisisDiv);
}

// Époque 3 : La Résistance
function startEpoch3() {
    gameState.epoch = 3;
    gameState.completedActions = [];
    updateEpochIndicator();
    
    const content = document.getElementById('game-content');
    content.className = 'game-content epoch-3';
    content.innerHTML = `
        <div class="epoch-intro resistance">
            <h2>🛡️ ${epochs[3].name}</h2>
            <p>${epochs[3].description}</p>
            <p class="highlight">Chaque action nettoie ton établissement et restaure ton autonomie !</p>
        </div>
        
        <div class="actions-grid">
            ${epochs[3].actions.map(action => `
                <div class="action-card resistance" data-action="${action.id}">
                    <h3>${action.name}</h3>
                    <div class="action-effects">
                        ${action.autonomie > 0 ? `<span class="effect-positive">🔓 +${action.autonomie}</span>` : ''}
                        ${action.ethique > 0 ? `<span class="effect-positive">⚖️ +${action.ethique}</span>` : ''}
                        ${action.durabilite > 0 ? `<span class="effect-positive">♻️ +${action.durabilite}</span>` : ''}
                        ${action.budget !== 0 ? `<span class="effect-${action.budget > 0 ? 'positive' : 'neutral'}">💰 ${action.budget > 0 ? '+' : ''}${action.budget}€</span>` : ''}
                    </div>
                    <button class="btn-action" onclick="selectAction(3, '${action.id}')">🔧 Exécuter</button>
                </div>
            `).join('')}
        </div>
        
        <div class="victory-tracker">
            <p>Objectif : Atteindre 60 dans chaque jauge pour devenir un Village Numérique Résistant</p>
            <button class="btn-primary" onclick="checkVictory()">
                🎯 Vérifier mon statut
            </button>
        </div>
    `;
}

// Vérifier la victoire
function checkVictory() {
    const threshold = 60;
    if (gameState.autonomie >= threshold && gameState.ethique >= threshold && gameState.durabilite >= threshold) {
        celebrateVictory();
    } else {
        const missing = [];
        if (gameState.autonomie < threshold) missing.push(`Autonomie (${threshold - gameState.autonomie} points)`);
        if (gameState.ethique < threshold) missing.push(`Éthique (${threshold - gameState.ethique} points)`);
        if (gameState.durabilite < threshold) missing.push(`Durabilité (${threshold - gameState.durabilite} points)`);
        
        showNotification(`⚠️ Presque ! Il te manque : ${missing.join(', ')}`, 'info');
    }
}

// Célébrer la victoire
async function celebrateVictory() {
    showNotification('🎉 VICTOIRE ! Tu es maintenant un Village Numérique Résistant !', 'success');
    await awardBadge('resistant');
    
    setTimeout(() => {
        showResults();
    }, 2000);
}

// Afficher les résultats
function showResults() {
    const pcSaved = gameState.completedActions.filter(a => a.includes('repair') || a.includes('reconditionne')).length * 4;
    const subscriptionsCanceled = gameState.completedActions.filter(a => a.includes('cancel') || a.includes('subscription')).length;
    const carbonReduction = Math.floor(gameState.durabilite * 0.8);
    const sovereignty = Math.floor((gameState.autonomie + gameState.ethique) / 2);
    
    const statsHTML = `
        <div class="final-stats-grid">
            <div class="stat-card">
                <span class="stat-icon">🔓</span>
                <h3>Niveau d'autonomie</h3>
                <p class="stat-value">${gameState.autonomie}%</p>
            </div>
            <div class="stat-card">
                <span class="stat-icon">💻</span>
                <h3>Matériel sauvé</h3>
                <p class="stat-value">${pcSaved} PC</p>
            </div>
            <div class="stat-card">
                <span class="stat-icon">❌</span>
                <h3>Abonnements supprimés</h3>
                <p class="stat-value">${subscriptionsCanceled}</p>
            </div>
            <div class="stat-card">
                <span class="stat-icon">🌍</span>
                <h3>Empreinte carbone</h3>
                <p class="stat-value">-${carbonReduction}%</p>
            </div>
            <div class="stat-card">
                <span class="stat-icon">🏛️</span>
                <h3>Indice de souveraineté</h3>
                <p class="stat-value">${sovereignty}%</p>
            </div>
            <div class="stat-card">
                <span class="stat-icon">💰</span>
                <h3>Budget final</h3>
                <p class="stat-value">${gameState.budget}€</p>
            </div>
        </div>
        
        <div class="recommendations">
            <h3>💡 Conseils personnalisés</h3>
            ${generateRecommendations()}
        </div>
        
        <div class="badges-earned">
            <h3>🏆 Badges obtenus</h3>
            <div id="all-badges"></div>
        </div>
    `;
    
    document.getElementById('final-stats').innerHTML = statsHTML;
    showScreen('results-screen');
}

// Générer des recommandations
function generateRecommendations() {
    const recs = [];
    if (gameState.autonomie < 80) recs.push('<p>🔓 Continue de remplacer les solutions propriétaires par du libre</p>');
    if (gameState.ethique < 80) recs.push('<p>⚖️ Privilégie l\'hébergement local et européen</p>');
    if (gameState.durabilite < 80) recs.push('<p>♻️ Pense au reconditionnement et à la réparation</p>');
    if (recs.length === 0) recs.push('<p>✅ Excellent ! Tu maîtrises tous les aspects du numérique libre !</p>');
    return recs.join('');
}

// Mise à jour des statistiques
function updateStats() {
    // Limiter les valeurs
    gameState.autonomie = Math.max(0, Math.min(100, gameState.autonomie));
    gameState.ethique = Math.max(0, Math.min(100, gameState.ethique));
    gameState.durabilite = Math.max(0, Math.min(100, gameState.durabilite));
    
    document.getElementById('autonomie-bar').style.width = gameState.autonomie + '%';
    document.getElementById('autonomie-value').textContent = gameState.autonomie;
    
    document.getElementById('ethique-bar').style.width = gameState.ethique + '%';
    document.getElementById('ethique-value').textContent = gameState.ethique;
    
    document.getElementById('durabilite-bar').style.width = gameState.durabilite + '%';
    document.getElementById('durabilite-value').textContent = gameState.durabilite;
    
    document.getElementById('budget-value').textContent = gameState.budget + '€';
}

// Mise à jour de l'indicateur d'époque
function updateEpochIndicator() {
    const indicator = document.getElementById('epoch-indicator');
    indicator.textContent = `${epochs[gameState.epoch].icon} ${epochs[gameState.epoch].name}`;
    indicator.className = `epoch-indicator epoch-${gameState.epoch}`;
}

// Sauvegarder la progression
async function saveProgress() {
    try {
        await fetch('?action=save_progress', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: gameState.userId,
                epoch: gameState.epoch,
                autonomie: gameState.autonomie,
                ethique: gameState.ethique,
                durabilite: gameState.durabilite,
                budget: gameState.budget,
                choices: gameState.completedActions
            })
        });
    } catch (error) {
        console.error('Erreur sauvegarde:', error);
    }
}

// Attribuer un badge
async function awardBadge(badgeName) {
    if (!badges[badgeName]) return;
    
    try {
        await fetch('?action=add_badge', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: gameState.userId, badge_name: badgeName })
        });
        
        const badgeDiv = document.createElement('span');
        badgeDiv.className = 'badge';
        badgeDiv.textContent = badges[badgeName].name;
        badgeDiv.title = badges[badgeName].desc;
        document.getElementById('player-badges').appendChild(badgeDiv);
        
        showNotification(`🏆 Badge obtenu : ${badges[badgeName].name}`, 'success');
    } catch (error) {
        console.error('Erreur badge:', error);
    }
}

// Vérifier les badges
function checkBadges() {
    if (gameState.completedActions.length >= 3 && gameState.epoch === 1) {
        awardBadge('libriste');
    }
    if (gameState.autonomie >= 80) awardBadge('autonome');
    if (gameState.durabilite >= 80) awardBadge('durable');
}

// Afficher une notification
function showNotification(message, type = 'info') {
    const overlay = document.getElementById('notification-overlay');
    const notif = document.createElement('div');
    notif.className = `notification ${type}`;
    notif.textContent = message;
    overlay.appendChild(notif);
    
    setTimeout(() => notif.classList.add('show'), 100);
    setTimeout(() => {
        notif.classList.remove('show');
        setTimeout(() => notif.remove(), 300);
    }, 3000);
}

// Afficher un popup (époque 2)
function showPopup(message) {
    const popup = document.createElement('div');
    popup.className = 'popup-alert';
    popup.innerHTML = `
        <div class="popup-content">
            <p>${message}</p>
            <button onclick="this.parentElement.parentElement.remove()">❌</button>
        </div>
    `;
    document.body.appendChild(popup);
    
    setTimeout(() => popup.classList.add('show'), 100);
}

// Navigation
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

function goHome() {
    showScreen('home-screen');
}

function showResources() {
    showScreen('resources-screen');
}

function showCommunity() {
    showScreen('community-screen');
    loadContributions();
}

// Contributions communautaires
async function submitContribution() {
    const type = document.getElementById('contrib-type').value;
    const title = document.getElementById('contrib-title').value;
    const content = document.getElementById('contrib-content').value;
    
    if (!title || !content) {
        showNotification('⚠️ Remplis tous les champs', 'warning');
        return;
    }
    
    try {
        await fetch('?action=add_contribution', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: gameState.userId,
                type, title, content
            })
        });
        
        document.getElementById('contrib-title').value = '';
        document.getElementById('contrib-content').value = '';
        showNotification('✅ Contribution publiée !', 'success');
        loadContributions();
    } catch (error) {
        console.error('Erreur:', error);
    }
}

async function loadContributions() {
    try {
        const response = await fetch('?action=get_contributions', { method: 'POST' });
        const contributions = await response.json();
        
        const list = document.getElementById('contributions-list');
        if (!list) return;
        
        list.innerHTML = contributions.map(c => `
            <article class="contribution-card">
                <h4>${c.title}</h4>
                <p>${c.content}</p>
                <footer>Par ${c.pseudo} - ${new Date(c.created_at).toLocaleDateString('fr-FR')}</footer>
            </article>
        `).join('');
    } catch (error) {
        console.error('Erreur chargement:', error);
    }
}

// Export PDF
function exportPDF() {
    showNotification('📄 Export PDF en cours...', 'info');
    window.print();
}

function downloadPack() {
    showNotification('📥 Pack pédagogique téléchargeable en cours de génération...', 'info');
}

function restartGame() {
    if (confirm('Recommencer l\'aventure ? Ta progression sera réinitialisée.')) {
        location.reload();
    }
}
/**
 * NIRD LASERGAME - Extension de jeu
 * Ajoutez ce code à la fin de script.js
 */

const laserGame = {
    active: false,
    score: 0,
    health: 100,
    startTime: null,
    duration: 120000, // 2 minutes
    targets: [],
    enemies: [],
    bullets: [],
    enemyBullets: [],
    shields: [],
    cursor: null,
    gameOverlay: null,
    hasShield: false
};

// Initialisation du Lasergame
function initLaserGame() {
    // Créer le bouton de lancement
    const laserBtn = document.createElement('button');
    laserBtn.id = 'laser-game-btn';
    laserBtn.className = 'laser-game-launch-btn';
    laserBtn.innerHTML = '🎯 LASERGAME<br><span style="font-size: 0.8em;">Défends le Village Numérique !</span>';
    laserBtn.onclick = startLaserGame;
    
    // L'ajouter après le header
    const hero = document.querySelector('.hero');
    if (hero) {
        hero.appendChild(laserBtn);
    }
}

// Démarrer le jeu
function startLaserGame() {
    if (laserGame.active) return;
    
    laserGame.active = true;
    laserGame.score = 0;
    laserGame.health = 100;
    laserGame.startTime = Date.now();
    laserGame.targets = [];
    laserGame.enemies = [];
    laserGame.bullets = [];
    laserGame.enemyBullets = [];
    laserGame.shields = [];
    laserGame.hasShield = false;
    
    // Masquer le bouton
    document.getElementById('laser-game-btn').style.display = 'none';
    
    // Créer l'overlay du jeu
    createGameOverlay();
    
    // Changer le curseur
    document.body.style.cursor = 'none';
    createLaserCursor();
    
    // Créer les cibles (éléments de la page)
    createTargets();
    
    // Démarrer les ennemis
    spawnEnemies();
    
    // Démarrer les boucliers
    spawnShields();
    
    // Events
    document.addEventListener('mousemove', updateCursor);
    document.addEventListener('click', shootLaser);
    
    // Boucle de jeu
    laserGame.gameLoop = setInterval(updateGame, 16);
    
    // Timer de fin
    setTimeout(endLaserGame, laserGame.duration);
    
    // Son de démarrage
    playSound('start');
    showGameNotification('🎮 LASERGAME ACTIVÉ ! Défends-toi pendant 2 minutes !', 'success');
}

// Créer l'overlay du jeu
function createGameOverlay() {
    const overlay = document.createElement('div');
    overlay.id = 'laser-game-overlay';
    overlay.innerHTML = `
        <div class="laser-hud">
            <div class="laser-stat">
                <span>💚 VIE</span>
                <div class="laser-health-bar">
                    <div class="laser-health-fill" id="laser-health-fill"></div>
                </div>
                <span id="laser-health-value">100</span>
            </div>
            <div class="laser-stat">
                <span>🎯 SCORE</span>
                <span id="laser-score-value">0</span>
            </div>
            <div class="laser-stat">
                <span>⏱️ TEMPS</span>
                <span id="laser-time-value">2:00</span>
            </div>
            <div class="laser-stat">
                <span id="laser-shield-icon">🛡️</span>
                <span id="laser-shield-status">Aucun</span>
            </div>
        </div>
        <div id="laser-damage-overlay" class="laser-damage-overlay"></div>
    `;
    document.body.appendChild(overlay);
    laserGame.gameOverlay = overlay;
}

// Créer le curseur laser
function createLaserCursor() {
    const cursor = document.createElement('div');
    cursor.id = 'laser-cursor';
    cursor.innerHTML = `
        <div class="laser-crosshair">
            <div class="laser-crosshair-line laser-h"></div>
            <div class="laser-crosshair-line laser-v"></div>
            <div class="laser-center-dot"></div>
        </div>
    `;
    document.body.appendChild(cursor);
    laserGame.cursor = cursor;
}

// Mettre à jour la position du curseur
function updateCursor(e) {
    if (!laserGame.active) return;
    laserGame.cursor.style.left = e.clientX + 'px';
    laserGame.cursor.style.top = e.clientY + 'px';
}

// Créer les cibles
function createTargets() {
    // Cibler tous les éléments interactifs de la page
    const elements = document.querySelectorAll('.action-card, .epoch, .btn-primary, .btn-secondary, .resource-card, .contribution-card, .badge');
    
    elements.forEach((el, index) => {
        if (!el.classList.contains('laser-target')) {
            el.classList.add('laser-target');
            el.dataset.laserTargetId = index;
            el.dataset.laserHealth = '3';
            
            // Ajouter un indicateur de santé
            const healthBar = document.createElement('div');
            healthBar.className = 'laser-target-health';
            healthBar.innerHTML = '<div class="laser-target-health-fill"></div>';
            el.style.position = 'relative';
            el.appendChild(healthBar);
            
            laserGame.targets.push({
                id: index,
                element: el,
                health: 3,
                maxHealth: 3,
                points: 10
            });
        }
    });
}

// Tirer un laser
function shootLaser(e) {
    if (!laserGame.active) return;
    
    // Créer l'effet visuel du tir
    const shot = document.createElement('div');
    shot.className = 'laser-shot';
    shot.style.left = e.clientX + 'px';
    shot.style.top = e.clientY + 'px';
    document.body.appendChild(shot);
    
    setTimeout(() => shot.remove(), 300);
    
    // Son de tir
    playSound('shoot');
    
    // Créer un rayon laser
    createLaserBeam(e.clientX, e.clientY);
    
    // Vérifier les touches
    checkHit(e.clientX, e.clientY);
    
    // Vérifier si on touche un bouclier
    checkShieldHit(e.clientX, e.clientY);
}

// Créer un rayon laser visuel
function createLaserBeam(x, y) {
    const beam = document.createElement('div');
    beam.className = 'laser-beam';
    beam.style.left = x + 'px';
    beam.style.top = y + 'px';
    beam.style.height = (window.innerHeight - y) + 'px';
    document.body.appendChild(beam);
    
    setTimeout(() => beam.remove(), 100);
}

// Vérifier si on a touché une cible
function checkHit(x, y) {
    const clickedElement = document.elementFromPoint(x, y);
    
    // Vérifier cibles
    laserGame.targets.forEach(target => {
        if (target.element.contains(clickedElement) && target.health > 0) {
            hitTarget(target);
        }
    });
    
    // Vérifier ennemis
    laserGame.enemies.forEach(enemy => {
        if (enemy.element.contains(clickedElement) && enemy.health > 0) {
            hitEnemy(enemy);
        }
    });
}

// Toucher une cible
function hitTarget(target) {
    target.health--;
    laserGame.score += 5;
    
    // Effet visuel
    target.element.classList.add('laser-hit');
    setTimeout(() => target.element.classList.remove('laser-hit'), 100);
    
    // Mettre à jour la barre de santé
    const healthBar = target.element.querySelector('.laser-target-health-fill');
    if (healthBar) {
        healthBar.style.width = (target.health / target.maxHealth * 100) + '%';
    }
    
    if (target.health <= 0) {
        destroyTarget(target);
    }
    
    updateHUD();
    playSound('hit');
}

// Détruire une cible
function destroyTarget(target) {
    laserGame.score += target.points;
    target.element.classList.add('laser-destroyed');
    
    // Effet d'explosion
    createExplosion(target.element);
    
    setTimeout(() => {
        target.element.classList.remove('laser-destroyed', 'laser-target');
        const healthBar = target.element.querySelector('.laser-target-health');
        if (healthBar) healthBar.remove();
    }, 500);
    
    playSound('destroy');
    showFloatingScore(target.element, target.points);
}

// Créer une explosion
function createExplosion(element) {
    const rect = element.getBoundingClientRect();
    const explosion = document.createElement('div');
    explosion.className = 'laser-explosion';
    explosion.style.left = (rect.left + rect.width / 2) + 'px';
    explosion.style.top = (rect.top + rect.height / 2) + 'px';
    explosion.innerHTML = '💥';
    document.body.appendChild(explosion);
    
    setTimeout(() => explosion.remove(), 600);
}

// Afficher le score flottant
function showFloatingScore(element, points) {
    const rect = element.getBoundingClientRect();
    const scoreEl = document.createElement('div');
    scoreEl.className = 'laser-floating-score';
    scoreEl.textContent = '+' + points;
    scoreEl.style.left = (rect.left + rect.width / 2) + 'px';
    scoreEl.style.top = rect.top + 'px';
    document.body.appendChild(scoreEl);
    
    setTimeout(() => scoreEl.remove(), 1000);
}

// Générer des ennemis
function spawnEnemies() {
    if (!laserGame.active) return;
    
    const enemy = createEnemy();
    laserGame.enemies.push(enemy);
    
    // Spawner un ennemi toutes les 3-8 secondes
    const nextSpawn = 3000 + Math.random() * 5000;
    setTimeout(spawnEnemies, nextSpawn);
}

// Créer un ennemi
function createEnemy() {
    const enemy = document.createElement('div');
    enemy.className = 'laser-enemy';
    
    // Position aléatoire sur les bords
    const side = Math.floor(Math.random() * 4);
    let x, y;
    
    switch(side) {
        case 0: // Haut
            x = Math.random() * window.innerWidth;
            y = -50;
            break;
        case 1: // Droite
            x = window.innerWidth + 50;
            y = Math.random() * window.innerHeight;
            break;
        case 2: // Bas
            x = Math.random() * window.innerWidth;
            y = window.innerHeight + 50;
            break;
        case 3: // Gauche
            x = -50;
            y = Math.random() * window.innerHeight;
            break;
    }
    
    enemy.style.left = x + 'px';
    enemy.style.top = y + 'px';
    enemy.innerHTML = '👾';
    
    document.body.appendChild(enemy);
    
    const enemyObj = {
        element: enemy,
        x: x,
        y: y,
        health: 3,
        speed: 1 + Math.random(),
        lastShot: Date.now()
    };
    
    return enemyObj;
}

// Toucher un ennemi
function hitEnemy(enemy) {
    enemy.health--;
    enemy.element.classList.add('laser-hit');
    setTimeout(() => enemy.element.classList.remove('laser-hit'), 100);
    
    if (enemy.health <= 0) {
        destroyEnemy(enemy);
    }
    
    playSound('hit');
}

// Détruire un ennemi
function destroyEnemy(enemy) {
    laserGame.score += 20;
    createExplosion(enemy.element);
    showFloatingScore(enemy.element, 20);
    enemy.element.remove();
    
    const index = laserGame.enemies.indexOf(enemy);
    if (index > -1) {
        laserGame.enemies.splice(index, 1);
    }
    
    updateHUD();
    playSound('destroy');
}

// Boucle de jeu
function updateGame() {
    if (!laserGame.active) return;
    
    // Mettre à jour les ennemis
    laserGame.enemies.forEach(enemy => {
        // Se diriger vers le joueur (centre de l'écran)
        const targetX = window.innerWidth / 2;
        const targetY = window.innerHeight / 2;
        
        const dx = targetX - enemy.x;
        const dy = targetY - enemy.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        enemy.x += (dx / distance) * enemy.speed;
        enemy.y += (dy / distance) * enemy.speed;
        
        enemy.element.style.left = enemy.x + 'px';
        enemy.element.style.top = enemy.y + 'px';
        
        // Tirer sur le joueur
        if (Date.now() - enemy.lastShot > 2000) {
            enemyShoot(enemy);
            enemy.lastShot = Date.now();
        }
    });
    
    // Mettre à jour le timer
    updateTimer();
    
    // Mettre à jour les boucliers
    laserGame.shields.forEach(shield => {
        shield.angle += shield.rotationSpeed;
        shield.x += shield.vx;
        shield.y += shield.vy;
        
        // Rebondir sur les bords
        if (shield.x < 50 || shield.x > window.innerWidth - 50) {
            shield.vx *= -1;
        }
        if (shield.y < 50 || shield.y > window.innerHeight - 50) {
            shield.vy *= -1;
        }
        
        shield.element.style.left = shield.x + 'px';
        shield.element.style.top = shield.y + 'px';
        shield.element.style.transform = `translate(-50%, -50%) rotate(${shield.angle}deg)`;
    });
}

// L'ennemi tire
function enemyShoot(enemy) {
    const bullet = document.createElement('div');
    bullet.className = 'laser-enemy-bullet';
    bullet.style.left = enemy.x + 'px';
    bullet.style.top = enemy.y + 'px';
    document.body.appendChild(bullet);
    
    const targetX = window.innerWidth / 2;
    const targetY = window.innerHeight / 2;
    const angle = Math.atan2(targetY - enemy.y, targetX - enemy.x);
    
    laserGame.enemyBullets.push({
        element: bullet,
        x: enemy.x,
        y: enemy.y,
        vx: Math.cos(angle) * 5,
        vy: Math.sin(angle) * 5
    });
    
    playSound('enemy_shoot');
    
    // Animer le projectile
    animateEnemyBullet(laserGame.enemyBullets[laserGame.enemyBullets.length - 1]);
}

// Animer le projectile ennemi
function animateEnemyBullet(bullet) {
    const interval = setInterval(() => {
        if (!laserGame.active || !bullet.element.parentNode) {
            clearInterval(interval);
            return;
        }
        
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;
        bullet.element.style.left = bullet.x + 'px';
        bullet.element.style.top = bullet.y + 'px';
        
        // Vérifier collision avec le joueur (centre de l'écran)
        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight / 2;
        const distance = Math.sqrt(
            Math.pow(bullet.x - centerX, 2) + 
            Math.pow(bullet.y - centerY, 2)
        );
        
        if (distance < 100) {
            playerHit();
            bullet.element.remove();
            clearInterval(interval);
        }
        
        // Supprimer si hors écran
        if (bullet.x < -50 || bullet.x > window.innerWidth + 50 ||
            bullet.y < -50 || bullet.y > window.innerHeight + 50) {
            bullet.element.remove();
            clearInterval(interval);
        }
    }, 16);
}

// Le joueur est touché
function playerHit() {
    // Vérifier si le joueur a un bouclier
    if (laserGame.hasShield) {
        laserGame.hasShield = false;
        updateShieldStatus();
        
        // Effet visuel du bouclier qui absorbe
        const shieldEffect = document.createElement('div');
        shieldEffect.className = 'laser-shield-absorb';
        shieldEffect.innerHTML = '🛡️ BLOQUÉ !';
        shieldEffect.style.left = (window.innerWidth / 2) + 'px';
        shieldEffect.style.top = (window.innerHeight / 2) + 'px';
        document.body.appendChild(shieldEffect);
        
        setTimeout(() => shieldEffect.remove(), 1000);
        
        playSound('shield_block');
        showGameNotification('🛡️ Bouclier absorbé !', 'info');
        return;
    }
    
    laserGame.health -= 10;
    
    // Effet visuel
    const damageOverlay = document.getElementById('laser-damage-overlay');
    damageOverlay.classList.add('active');
    setTimeout(() => damageOverlay.classList.remove('active'), 200);
    
    updateHUD();
    playSound('damage');
    
    if (laserGame.health <= 0) {
        endLaserGame();
    }
}

// Mettre à jour le HUD
function updateHUD() {
    document.getElementById('laser-score-value').textContent = laserGame.score;
    document.getElementById('laser-health-value').textContent = laserGame.health;
    document.getElementById('laser-health-fill').style.width = laserGame.health + '%';
}

// Mettre à jour le statut du bouclier
function updateShieldStatus() {
    const icon = document.getElementById('laser-shield-icon');
    const status = document.getElementById('laser-shield-status');
    
    if (laserGame.hasShield) {
        icon.style.opacity = '1';
        icon.style.filter = 'drop-shadow(0 0 10px rgba(0, 150, 255, 0.8))';
        status.textContent = 'ACTIF';
        status.style.color = '#00BFFF';
    } else {
        icon.style.opacity = '0.3';
        icon.style.filter = 'none';
        status.textContent = 'Aucun';
        status.style.color = '#999';
    }
}

// Mettre à jour le timer
function updateTimer() {
    const elapsed = Date.now() - laserGame.startTime;
    const remaining = Math.max(0, laserGame.duration - elapsed);
    const minutes = Math.floor(remaining / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    
    document.getElementById('laser-time-value').textContent = 
        `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// Terminer le jeu
async function endLaserGame() {
    laserGame.active = false;
    
    // Nettoyer
    clearInterval(laserGame.gameLoop);
    document.removeEventListener('mousemove', updateCursor);
    document.removeEventListener('click', shootLaser);
    
    document.body.style.cursor = 'auto';
    
    if (laserGame.cursor) laserGame.cursor.remove();
    if (laserGame.gameOverlay) laserGame.gameOverlay.remove();
    
    // Nettoyer les ennemis et projectiles
    laserGame.enemies.forEach(e => e.element.remove());
    laserGame.enemyBullets.forEach(b => b.element.remove());
    laserGame.shields.forEach(s => s.element.remove());
    
    // Nettoyer les cibles
    document.querySelectorAll('.laser-target').forEach(el => {
        el.classList.remove('laser-target', 'laser-destroyed');
        const healthBar = el.querySelector('.laser-target-health');
        if (healthBar) healthBar.remove();
    });
    
    // Nettoyer les effets
    document.querySelectorAll('.laser-shot, .laser-beam, .laser-explosion, .laser-floating-score').forEach(el => el.remove());
    
    // Réafficher le bouton
    document.getElementById('laser-game-btn').style.display = 'flex';
    
    // Sauvegarder le score
    await saveLaserScore();
    
    // Afficher les résultats
    showLaserResults();
}

// Sauvegarder le score
async function saveLaserScore() {
    try {
        await fetch('?action=save_laser_score', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: gameState.userId,
                pseudo: gameState.pseudo,
                score: laserGame.score,
                survived: laserGame.health > 0
            })
        });
    } catch (error) {
        console.error('Erreur sauvegarde score:', error);
    }
}

// Afficher les résultats
async function showLaserResults() {
    try {
        const response = await fetch('?action=get_laser_scores', { method: 'POST' });
        const scores = await response.json();
        
        const survived = laserGame.health > 0;
        const resultHTML = `
            <div class="laser-results-modal">
                <div class="laser-results-content">
                    <h2>${survived ? '🎉 VICTOIRE !' : '💀 DÉFAITE'}</h2>
                    <p class="laser-final-score">Score: <strong>${laserGame.score}</strong></p>
                    <p>Vie restante: ${laserGame.health}%</p>
                    
                    <h3>🏆 CLASSEMENT</h3>
                    <div class="laser-leaderboard">
                        ${scores.slice(0, 10).map((s, i) => `
                            <div class="laser-score-row ${s.user_id === gameState.userId && s.score === laserGame.score ? 'highlight' : ''}">
                                <span class="rank">#${i + 1}</span>
                                <span class="pseudo">${s.pseudo}</span>
                                <span class="score">${s.score} pts</span>
                                ${s.survived ? '✅' : '💀'}
                            </div>
                        `).join('')}
                    </div>
                    
                    <div class="laser-results-actions">
                        <button class="btn-primary" onclick="closeLaserResults(); startLaserGame();">
                            🔄 Rejouer
                        </button>
                        <button class="btn-secondary" onclick="closeLaserResults()">
                            ✖️ Fermer
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        const modal = document.createElement('div');
        modal.id = 'laser-results-modal';
        modal.innerHTML = resultHTML;
        document.body.appendChild(modal);
        
    } catch (error) {
        console.error('Erreur affichage résultats:', error);
    }
}

// Fermer les résultats
function closeLaserResults() {
    const modal = document.getElementById('laser-results-modal');
    if (modal) modal.remove();
}

// Sons du jeu (effets visuels)
function playSound(type) {
    // Animation sonore visuelle
    const soundEl = document.createElement('div');
    soundEl.className = 'laser-sound-effect';
    
    switch(type) {
        case 'shoot':
            soundEl.textContent = '🔫';
            break;
        case 'hit':
            soundEl.textContent = '💥';
            break;
        case 'destroy':
            soundEl.textContent = '💣';
            break;
        case 'damage':
            soundEl.textContent = '😱';
            break;
        case 'shield_block':
            soundEl.textContent = '🛡️';
            soundEl.style.fontSize = '6em';
            break;
        case 'shield_pickup':
            soundEl.textContent = '✨';
            break;
    }
    
    document.body.appendChild(soundEl);
    setTimeout(() => soundEl.remove(), 500);
}

// Générer des boucliers
function spawnShields() {
    if (!laserGame.active) return;
    
    const shield = createShield();
    laserGame.shields.push(shield);
    
    // Spawner un bouclier toutes les 8-15 secondes
    const nextSpawn = 8000 + Math.random() * 7000;
    setTimeout(spawnShields, nextSpawn);
}

// Créer un bouclier
function createShield() {
    const shield = document.createElement('div');
    shield.className = 'laser-shield-powerup';
    
    // Position aléatoire
    const x = 100 + Math.random() * (window.innerWidth - 200);
    const y = 100 + Math.random() * (window.innerHeight - 200);
    
    shield.style.left = x + 'px';
    shield.style.top = y + 'px';
    shield.innerHTML = '🛡️';
    
    document.body.appendChild(shield);
    
    const shieldObj = {
        element: shield,
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        angle: 0,
        rotationSpeed: (Math.random() - 0.5) * 5
    };
    
    // Faire clignoter le bouclier après 10 secondes
    setTimeout(() => {
        if (shield.parentNode) {
            shield.classList.add('blinking');
        }
    }, 10000);
    
    // Supprimer le bouclier après 15 secondes s'il n'est pas récupéré
    setTimeout(() => {
        if (shield.parentNode) {
            shield.classList.add('fading');
            setTimeout(() => {
                shield.remove();
                const index = laserGame.shields.indexOf(shieldObj);
                if (index > -1) {
                    laserGame.shields.splice(index, 1);
                }
            }, 500);
        }
    }, 15000);
    
    return shieldObj;
}

// Vérifier si on touche un bouclier
function checkShieldHit(x, y) {
    const clickedElement = document.elementFromPoint(x, y);
    
    laserGame.shields.forEach(shield => {
        if (shield.element === clickedElement || shield.element.contains(clickedElement)) {
            pickupShield(shield);
        }
    });
}

// Ramasser un bouclier
function pickupShield(shield) {
    // Ne pas ramasser si on a déjà un bouclier
    if (laserGame.hasShield) {
        showGameNotification('⚠️ Tu as déjà un bouclier !', 'warning');
        return;
    }
    
    laserGame.hasShield = true;
    laserGame.score += 15;
    updateShieldStatus();
    updateHUD();
    
    // Effet visuel de ramassage
    const pickupEffect = document.createElement('div');
    pickupEffect.className = 'laser-shield-pickup-effect';
    pickupEffect.innerHTML = '🛡️ +BOUCLIER';
    pickupEffect.style.left = shield.x + 'px';
    pickupEffect.style.top = shield.y + 'px';
    document.body.appendChild(pickupEffect);
    
    setTimeout(() => pickupEffect.remove(), 1000);
    
    // Supprimer le bouclier
    shield.element.remove();
    const index = laserGame.shields.indexOf(shield);
    if (index > -1) {
        laserGame.shields.splice(index, 1);
    }
    
    playSound('shield_pickup');
    showGameNotification('🛡️ Bouclier activé ! Protège contre 1 tir', 'success');
}

// Notification de jeu
function showGameNotification(message, type) {
    const notif = document.createElement('div');
    notif.className = `laser-notification ${type}`;
    notif.textContent = message;
    document.body.appendChild(notif);
    
    setTimeout(() => notif.classList.add('show'), 100);
    setTimeout(() => {
        notif.classList.remove('show');
        setTimeout(() => notif.remove(), 300);
    }, 3000);
}

// Initialiser au chargement
document.addEventListener('DOMContentLoaded', () => {
    if (typeof sessionUserId !== 'undefined') {
        setTimeout(initLaserGame, 1000);
    }
});
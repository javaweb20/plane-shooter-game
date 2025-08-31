// Achievement.js - 成就系统
// 根据产品需求文档设计的13种成就系统

class AchievementSystem {
  constructor() {
    this.achievements = this.initializeAchievements();
    this.statistics = this.initializeStatistics();
    this.unlockedAchievements = [];
    this.newAchievements = [];
    
    this.loadAchievementData();
    this.createAchievementUI();
  }
  
  // 初始化成就数据
  initializeAchievements() {
    return {
      firstKill: {
        id: 'firstKill',
        name: '首次击杀',
        description: '击败第一个敌机',
        icon: '🎯',
        reward: 50,
        unlocked: false,
        progress: 0,
        target: 1,
        type: 'counter',
        category: 'combat'
      },
      comboMaster: {
        id: 'comboMaster',
        name: '连击大师',
        description: '达到50连击',
        icon: '🔥',
        reward: 200,
        unlocked: false,
        progress: 0,
        target: 50,
        type: 'max_value',
        category: 'combat'
      },
      bossKiller: {
        id: 'bossKiller',
        name: 'Boss杀手',
        description: '击败第一个Boss',
        icon: '👑',
        reward: 300,
        unlocked: false,
        progress: 0,
        target: 1,
        type: 'counter',
        category: 'combat'
      },
      survivor: {
        id: 'survivor',
        name: '生存专家',
        description: '单局存活10分钟',
        icon: '⏱️',
        reward: 400,
        unlocked: false,
        progress: 0,
        target: 600, // 600秒 = 10分钟
        type: 'max_value',
        category: 'survival'
      },
      collector: {
        id: 'collector',
        name: '收集家',
        description: '收集100个道具',
        icon: '📦',
        reward: 250,
        unlocked: false,
        progress: 0,
        target: 100,
        type: 'counter',
        category: 'collection'
      },
      sharpshooter: {
        id: 'sharpshooter',
        name: '神枪手',
        description: '命中率达到90%',
        icon: '🏹',
        reward: 350,
        unlocked: false,
        progress: 0,
        target: 90,
        type: 'percentage',
        category: 'skill'
      },
      bombExpert: {
        id: 'bombExpert',
        name: '爆破专家',
        description: '使用炸弹击败50个敌机',
        icon: '💣',
        reward: 300,
        unlocked: false,
        progress: 0,
        target: 50,
        type: 'counter',
        category: 'combat'
      },
      speedRunner: {
        id: 'speedRunner',
        name: '速通高手',
        description: '5分钟内通过10关',
        icon: '⚡',
        reward: 500,
        unlocked: false,
        progress: 0,
        target: 300, // 300秒 = 5分钟
        type: 'time_limit',
        category: 'speed'
      },
      perfectionist: {
        id: 'perfectionist',
        name: '完美主义者',
        description: '无伤通过一关',
        icon: '✨',
        reward: 400,
        unlocked: false,
        progress: 0,
        target: 1,
        type: 'flag',
        category: 'skill'
      },
      teamPlayer: {
        id: 'teamPlayer',
        name: '团队合作',
        description: '双人模式下共同击败Boss',
        icon: '🤝',
        reward: 600,
        unlocked: false,
        progress: 0,
        target: 1,
        type: 'counter',
        category: 'multiplayer'
      },
      shopaholic: {
        id: 'shopaholic',
        name: '购物狂',
        description: '购买所有商城物品',
        icon: '🛒',
        reward: 1000,
        unlocked: false,
        progress: 0,
        target: 20, // 假设总共20个不同的物品
        type: 'counter',
        category: 'collection'
      },
      levelMaster: {
        id: 'levelMaster',
        name: '关卡大师',
        description: '通过25关',
        icon: '🏆',
        reward: 800,
        unlocked: false,
        progress: 0,
        target: 25,
        type: 'counter',
        category: 'progression'
      },
      champion: {
        id: 'champion',
        name: '冠军',
        description: '通过全部50关',
        icon: '👑',
        reward: 2000,
        unlocked: false,
        progress: 0,
        target: 50,
        type: 'counter',
        category: 'progression'
      }
    };
  }
  
  // 初始化统计数据
  initializeStatistics() {
    return {
      enemiesKilled: 0,
      bossesKilled: 0,
      maxCombo: 0,
      currentCombo: 0,
      itemsCollected: 0,
      bombKills: 0,
      shotsFired: 0,
      shotsHit: 0,
      levelsCompleted: 0,
      perfectLevels: 0,
      multiplayerBossKills: 0,
      itemsPurchased: 0,
      totalPlayTime: 0,
      currentSessionTime: 0,
      currentSessionStartTime: 0,
      currentLevelStartTime: 0,
      currentLevelTime: 0,
      damageTaken: 0,
      currentLevelDamage: 0
    };
  }
  
  // 创建成就UI
  createAchievementUI() {
    const achievementHTML = `
      <div id="achievement-overlay" class="achievement-overlay" style="display: none;">
        <div class="achievement-container">
          <div class="achievement-header">
            <h2>🏆 成就系统</h2>
            <button id="achievement-close" class="achievement-close">✖</button>
          </div>
          
          <div class="achievement-stats">
            <div class="stat-item">
              <span class="stat-icon">🎯</span>
              <span class="stat-label">已解锁成就</span>
              <span class="stat-value" id="unlocked-count">0/13</span>
            </div>
            <div class="stat-item">
              <span class="stat-icon">💰</span>
              <span class="stat-label">获得奖励</span>
              <span class="stat-value" id="total-rewards">0</span>
            </div>
          </div>
          
          <div class="achievement-categories">
            <button class="category-filter active" data-category="all">全部</button>
            <button class="category-filter" data-category="combat">战斗</button>
            <button class="category-filter" data-category="skill">技巧</button>
            <button class="category-filter" data-category="collection">收集</button>
            <button class="category-filter" data-category="progression">进度</button>
          </div>
          
          <div class="achievement-content">
            <div id="achievement-list" class="achievement-list"></div>
          </div>
        </div>
      </div>
      
      <div id="achievement-notification" class="achievement-notification" style="display: none;">
        <div class="notification-content">
          <div class="notification-icon">🏆</div>
          <div class="notification-text">
            <div class="notification-title">成就解锁！</div>
            <div class="notification-name"></div>
            <div class="notification-reward"></div>
          </div>
        </div>
      </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', achievementHTML);
    this.addAchievementStyles();
    this.bindAchievementEvents();
  }
  
  addAchievementStyles() {
    const style = document.createElement('style');
    style.textContent = `
      .achievement-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.8);
        z-index: 1000;
        display: flex;
        justify-content: center;
        align-items: center;
      }
      
      .achievement-container {
        background: linear-gradient(135deg, #001122, #003366);
        border: 3px solid #FFD700;
        border-radius: 15px;
        width: 90%;
        max-width: 900px;
        max-height: 90%;
        overflow: hidden;
        box-shadow: 0 0 30px rgba(255, 215, 0, 0.5);
      }
      
      .achievement-header {
        background: linear-gradient(90deg, #FFD700, #FFA500);
        color: #001122;
        padding: 15px 20px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-weight: bold;
      }
      
      .achievement-header h2 {
        margin: 0;
        font-size: 24px;
      }
      
      .achievement-close {
        background: #ff4444;
        color: white;
        border: none;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        cursor: pointer;
        font-size: 16px;
        font-weight: bold;
      }
      
      .achievement-stats {
        background: #002244;
        padding: 15px 20px;
        display: flex;
        gap: 30px;
      }
      
      .stat-item {
        display: flex;
        align-items: center;
        gap: 8px;
        color: #FFD700;
        font-weight: bold;
      }
      
      .stat-icon {
        font-size: 20px;
      }
      
      .achievement-categories {
        background: #003366;
        padding: 10px 20px;
        display: flex;
        gap: 10px;
      }
      
      .category-filter {
        background: transparent;
        color: #FFD700;
        border: 1px solid #FFD700;
        padding: 8px 16px;
        border-radius: 20px;
        cursor: pointer;
        transition: all 0.3s;
      }
      
      .category-filter:hover {
        background: rgba(255, 215, 0, 0.1);
      }
      
      .category-filter.active {
        background: #FFD700;
        color: #001122;
      }
      
      .achievement-content {
        padding: 20px;
        max-height: 400px;
        overflow-y: auto;
      }
      
      .achievement-list {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
        gap: 15px;
      }
      
      .achievement-item {
        background: linear-gradient(135deg, #003366, #004488);
        border: 2px solid #666;
        border-radius: 10px;
        padding: 15px;
        transition: all 0.3s;
        position: relative;
      }
      
      .achievement-item.unlocked {
        border-color: #FFD700;
        background: linear-gradient(135deg, #004400, #006600);
      }
      
      .achievement-item.unlocked::before {
        content: '✓';
        position: absolute;
        top: 10px;
        right: 10px;
        background: #00ff88;
        color: #001122;
        width: 25px;
        height: 25px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 14px;
      }
      
      .achievement-header-item {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 10px;
      }
      
      .achievement-icon {
        font-size: 28px;
      }
      
      .achievement-info h3 {
        color: #FFD700;
        margin: 0;
        font-size: 16px;
      }
      
      .achievement-info p {
        color: #cccccc;
        margin: 5px 0 0 0;
        font-size: 14px;
      }
      
      .achievement-progress {
        margin: 10px 0;
      }
      
      .progress-bar {
        background: #333;
        height: 8px;
        border-radius: 4px;
        overflow: hidden;
        margin: 5px 0;
      }
      
      .progress-fill {
        background: linear-gradient(90deg, #FFD700, #FFA500);
        height: 100%;
        transition: width 0.3s;
      }
      
      .progress-text {
        color: #cccccc;
        font-size: 12px;
        display: flex;
        justify-content: space-between;
      }
      
      .achievement-reward {
        color: #FFD700;
        font-weight: bold;
        text-align: center;
        margin-top: 10px;
      }
      
      .achievement-notification {
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #FFD700, #FFA500);
        color: #001122;
        padding: 15px 20px;
        border-radius: 10px;
        box-shadow: 0 5px 20px rgba(255, 215, 0, 0.5);
        z-index: 10000;
        animation: slideInRight 0.5s ease-out;
        max-width: 300px;
      }
      
      .notification-content {
        display: flex;
        align-items: center;
        gap: 15px;
      }
      
      .notification-icon {
        font-size: 32px;
      }
      
      .notification-title {
        font-weight: bold;
        font-size: 16px;
        margin-bottom: 5px;
      }
      
      .notification-name {
        font-size: 14px;
        margin-bottom: 3px;
      }
      
      .notification-reward {
        font-size: 12px;
        opacity: 0.8;
      }
      
      @keyframes slideInRight {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
      
      @keyframes achievementGlow {
        0%, 100% { box-shadow: 0 0 10px rgba(255, 215, 0, 0.5); }
        50% { box-shadow: 0 0 20px rgba(255, 215, 0, 0.8); }
      }
      
      .achievement-item.new-unlock {
        animation: achievementGlow 2s ease-in-out;
      }
    `;
    document.head.appendChild(style);
  }
  
  bindAchievementEvents() {
    // 关闭成就面板
    document.getElementById('achievement-close').addEventListener('click', () => {
      this.closeAchievementPanel();
    });
    
    // 分类筛选
    document.querySelectorAll('.category-filter').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.filterAchievements(e.target.dataset.category);
      });
    });
  }
  
  // 更新统计数据
  updateStatistic(stat, value, operation = 'set') {
    switch (operation) {
      case 'add':
        this.statistics[stat] += value;
        break;
      case 'max':
        this.statistics[stat] = Math.max(this.statistics[stat], value);
        break;
      case 'set':
      default:
        this.statistics[stat] = value;
        break;
    }
    
    this.checkAchievements();
    this.saveAchievementData();
  }
  
  // 检查成就进度
  checkAchievements() {
    Object.values(this.achievements).forEach(achievement => {
      if (achievement.unlocked) return;
      
      let progress = 0;
      let shouldUnlock = false;
      
      switch (achievement.id) {
        case 'firstKill':
          progress = Math.min(this.statistics.enemiesKilled, achievement.target);
          shouldUnlock = this.statistics.enemiesKilled >= achievement.target;
          break;
          
        case 'comboMaster':
          progress = Math.min(this.statistics.maxCombo, achievement.target);
          shouldUnlock = this.statistics.maxCombo >= achievement.target;
          break;
          
        case 'bossKiller':
          progress = Math.min(this.statistics.bossesKilled, achievement.target);
          shouldUnlock = this.statistics.bossesKilled >= achievement.target;
          break;
          
        case 'survivor':
          progress = Math.min(this.statistics.currentSessionTime, achievement.target);
          shouldUnlock = this.statistics.currentSessionTime >= achievement.target;
          break;
          
        case 'collector':
          progress = Math.min(this.statistics.itemsCollected, achievement.target);
          shouldUnlock = this.statistics.itemsCollected >= achievement.target;
          break;
          
        case 'sharpshooter':
          if (this.statistics.shotsFired > 0) {
            const accuracy = (this.statistics.shotsHit / this.statistics.shotsFired) * 100;
            progress = Math.min(accuracy, achievement.target);
            shouldUnlock = accuracy >= achievement.target;
          }
          break;
          
        case 'bombExpert':
          progress = Math.min(this.statistics.bombKills, achievement.target);
          shouldUnlock = this.statistics.bombKills >= achievement.target;
          break;
          
        case 'speedRunner':
          // 检查是否在5分钟内通过了10关
          if (this.statistics.levelsCompleted >= 10) {
            progress = achievement.target - this.statistics.currentSessionTime;
            shouldUnlock = this.statistics.currentSessionTime <= achievement.target;
          }
          break;
          
        case 'perfectionist':
          progress = Math.min(this.statistics.perfectLevels, achievement.target);
          shouldUnlock = this.statistics.perfectLevels >= achievement.target;
          break;
          
        case 'teamPlayer':
          progress = Math.min(this.statistics.multiplayerBossKills, achievement.target);
          shouldUnlock = this.statistics.multiplayerBossKills >= achievement.target;
          break;
          
        case 'shopaholic':
          progress = Math.min(this.statistics.itemsPurchased, achievement.target);
          shouldUnlock = this.statistics.itemsPurchased >= achievement.target;
          break;
          
        case 'levelMaster':
          progress = Math.min(this.statistics.levelsCompleted, achievement.target);
          shouldUnlock = this.statistics.levelsCompleted >= achievement.target;
          break;
          
        case 'champion':
          progress = Math.min(this.statistics.levelsCompleted, achievement.target);
          shouldUnlock = this.statistics.levelsCompleted >= achievement.target;
          break;
      }
      
      achievement.progress = progress;
      
      if (shouldUnlock) {
        this.unlockAchievement(achievement.id);
      }
    });
  }
  
  // 解锁成就
  unlockAchievement(achievementId) {
    const achievement = this.achievements[achievementId];
    if (!achievement || achievement.unlocked) return;
    
    achievement.unlocked = true;
    this.unlockedAchievements.push(achievementId);
    this.newAchievements.push(achievementId);
    
    // 发放奖励
    if (window.shopSystem) {
      window.shopSystem.addCoins(achievement.reward);
    }
    
    // 显示通知
    this.showAchievementNotification(achievement);
    
    // 播放音效
    if (window.AudioManager) {
      window.AudioManager.playSound('achievement');
    }
    
    this.saveAchievementData();
  }
  
  // 显示成就通知
  showAchievementNotification(achievement) {
    const notification = document.getElementById('achievement-notification');
    const nameElement = notification.querySelector('.notification-name');
    const rewardElement = notification.querySelector('.notification-reward');
    
    nameElement.textContent = `${achievement.icon} ${achievement.name}`;
    rewardElement.textContent = `奖励: ${achievement.reward} 元宝`;
    
    notification.style.display = 'block';
    
    setTimeout(() => {
      notification.style.display = 'none';
    }, 4000);
  }
  
  // 打开成就面板
  openAchievementPanel() {
    document.getElementById('achievement-overlay').style.display = 'flex';
    this.updateAchievementPanel();
    
    // 暂停游戏
    if (window.gameLoop) {
      window.gamePaused = true;
    }
  }
  
  // 关闭成就面板
  closeAchievementPanel() {
    document.getElementById('achievement-overlay').style.display = 'none';
    
    // 恢复游戏
    if (window.gameLoop) {
      window.gamePaused = false;
    }
  }
  
  // 更新成就面板
  updateAchievementPanel() {
    const unlockedCount = this.unlockedAchievements.length;
    const totalRewards = this.unlockedAchievements.reduce((sum, id) => {
      return sum + this.achievements[id].reward;
    }, 0);
    
    document.getElementById('unlocked-count').textContent = `${unlockedCount}/13`;
    document.getElementById('total-rewards').textContent = totalRewards;
    
    this.renderAchievementList();
  }
  
  // 渲染成就列表
  renderAchievementList(category = 'all') {
    const container = document.getElementById('achievement-list');
    container.innerHTML = '';
    
    Object.values(this.achievements).forEach(achievement => {
      if (category !== 'all' && achievement.category !== category) return;
      
      const achievementElement = this.createAchievementElement(achievement);
      container.appendChild(achievementElement);
    });
  }
  
  // 创建成就元素
  createAchievementElement(achievement) {
    const div = document.createElement('div');
    div.className = `achievement-item ${achievement.unlocked ? 'unlocked' : ''}`;
    
    if (this.newAchievements.includes(achievement.id)) {
      div.classList.add('new-unlock');
    }
    
    let progressBar = '';
    let progressText = '';
    
    if (!achievement.unlocked) {
      const progressPercent = (achievement.progress / achievement.target) * 100;
      progressBar = `
        <div class="achievement-progress">
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${progressPercent}%"></div>
          </div>
          <div class="progress-text">
            <span>进度: ${Math.floor(achievement.progress)}/${achievement.target}</span>
            <span>${Math.floor(progressPercent)}%</span>
          </div>
        </div>
      `;
    }
    
    div.innerHTML = `
      <div class="achievement-header-item">
        <div class="achievement-icon">${achievement.icon}</div>
        <div class="achievement-info">
          <h3>${achievement.name}</h3>
          <p>${achievement.description}</p>
        </div>
      </div>
      ${progressBar}
      <div class="achievement-reward">
        💰 ${achievement.reward} 元宝
      </div>
    `;
    
    return div;
  }
  
  // 筛选成就
  filterAchievements(category) {
    // 更新按钮状态
    document.querySelectorAll('.category-filter').forEach(btn => {
      btn.classList.remove('active');
    });
    document.querySelector(`[data-category="${category}"]`).classList.add('active');
    
    this.renderAchievementList(category);
  }
  
  // 游戏事件处理
  onEnemyKilled(enemyType) {
    this.updateStatistic('enemiesKilled', 1, 'add');
  }
  
  onBossKilled(isMultiplayer = false) {
    this.updateStatistic('bossesKilled', 1, 'add');
    if (isMultiplayer) {
      this.updateStatistic('multiplayerBossKills', 1, 'add');
    }
  }
  
  onComboUpdate(combo) {
    this.updateStatistic('currentCombo', combo);
    this.updateStatistic('maxCombo', combo, 'max');
  }
  
  onItemCollected() {
    this.updateStatistic('itemsCollected', 1, 'add');
  }
  
  onBombKill() {
    this.updateStatistic('bombKills', 1, 'add');
  }
  
  onShotFired() {
    this.updateStatistic('shotsFired', 1, 'add');
  }
  
  onShotHit() {
    this.updateStatistic('shotsHit', 1, 'add');
  }
  
  onLevelCompleted(perfect = false) {
    this.updateStatistic('levelsCompleted', 1, 'add');
    if (perfect) {
      this.updateStatistic('perfectLevels', 1, 'add');
    }
  }
  
  onItemPurchased() {
    this.updateStatistic('itemsPurchased', 1, 'add');
  }
  
  onDamageTaken() {
    this.updateStatistic('damageTaken', 1, 'add');
    this.updateStatistic('currentLevelDamage', 1, 'add');
  }
  
  // 开始新游戏会话
  startGameSession() {
    this.statistics.currentSessionStartTime = Date.now();
    this.statistics.currentSessionTime = 0;
  }
  
  // 开始新关卡
  startLevel() {
    this.statistics.currentLevelStartTime = Date.now();
    this.statistics.currentLevelTime = 0;
    this.statistics.currentLevelDamage = 0;
  }
  
  // 更新游戏时间
  updateGameTime() {
    const now = Date.now();
    if (this.statistics.currentSessionStartTime > 0) {
      this.statistics.currentSessionTime = Math.floor((now - this.statistics.currentSessionStartTime) / 1000);
    }
    if (this.statistics.currentLevelStartTime > 0) {
      this.statistics.currentLevelTime = Math.floor((now - this.statistics.currentLevelStartTime) / 1000);
    }
    
    this.checkAchievements();
  }
  
  // 保存成就数据
  saveAchievementData() {
    const achievementData = {
      achievements: this.achievements,
      statistics: this.statistics,
      unlockedAchievements: this.unlockedAchievements
    };
    localStorage.setItem('planeShooterAchievements', JSON.stringify(achievementData));
  }
  
  // 加载成就数据
  loadAchievementData() {
    const savedData = localStorage.getItem('planeShooterAchievements');
    if (savedData) {
      const achievementData = JSON.parse(savedData);
      
      // 合并成就数据
      Object.keys(this.achievements).forEach(id => {
        if (achievementData.achievements[id]) {
          this.achievements[id] = { ...this.achievements[id], ...achievementData.achievements[id] };
        }
      });
      
      this.statistics = { ...this.statistics, ...achievementData.statistics };
      this.unlockedAchievements = achievementData.unlockedAchievements || [];
    }
  }
  
  // 重置成就数据
  resetAchievementData() {
    this.achievements = this.initializeAchievements();
    this.statistics = this.initializeStatistics();
    this.unlockedAchievements = [];
    this.newAchievements = [];
    this.saveAchievementData();
  }
  
  // 获取成就统计
  getAchievementStats() {
    return {
      total: Object.keys(this.achievements).length,
      unlocked: this.unlockedAchievements.length,
      totalRewards: this.unlockedAchievements.reduce((sum, id) => {
        return sum + this.achievements[id].reward;
      }, 0)
    };
  }
}

// 创建全局成就系统实例
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AchievementSystem;
} else {
  window.AchievementSystem = AchievementSystem;
  window.achievementSystem = new AchievementSystem();
}
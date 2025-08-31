// GameState.js - 游戏状态管理系统
// 根据技术架构文档设计的游戏状态管理

class GameState {
  constructor() {
    // 游戏基础状态
    this.currentState = 'menu'; // menu, playing, paused, gameOver, shop, achievements
    this.score = 0;
    this.level = 1;
    this.lives = 3;
    this.coins = 100; // 元宝
    this.experience = 0;
    this.playerLevel = 1;
    
    // 双人模式状态
    this.isMultiplayer = false;
    this.player2Score = 0;
    this.player2Lives = 3;
    this.player2Experience = 0;
    this.player2Level = 1;
    
    // 游戏进度状态
    this.currentWave = 1;
    this.enemiesKilled = 0;
    this.bossesKilled = 0;
    this.totalPlayTime = 0;
    this.sessionStartTime = 0;
    
    // 关卡状态
    this.levelProgress = {
      enemiesSpawned: 0,
      enemiesRequired: 10,
      bossSpawned: false,
      bossKilled: false,
      levelComplete: false
    };
    
    // 游戏设置
    this.gameSpeed = 1.0;
    this.difficulty = 'normal'; // easy, normal, hard, expert
    this.autoSave = true;
    
    // 统计数据
    this.statistics = {
      totalGamesPlayed: 0,
      totalScore: 0,
      highestScore: 0,
      totalPlayTime: 0,
      enemiesKilled: 0,
      bossesKilled: 0,
      bulletsShot: 0,
      bombsUsed: 0,
      skillsUsed: 0,
      coinsEarned: 0,
      coinsSpent: 0,
      achievementsUnlocked: 0,
      levelsCompleted: 0,
      multiplayerGames: 0
    };
    
    // 解锁状态
    this.unlocks = {
      levels: [1], // 已解锁的关卡
      weapons: ['basic'], // 已解锁的武器
      skills: [], // 已解锁的技能
      achievements: [], // 已解锁的成就
      difficulties: ['easy', 'normal'] // 已解锁的难度
    };
    
    // 临时状态（不保存）
    this.tempState = {
      isPaused: false,
      showingMenu: false,
      lastSaveTime: 0,
      frameCount: 0,
      fps: 60
    };
    
    this.loadGameState();
  }
  
  // 开始新游戏
  startNewGame(isMultiplayer = false) {
    this.currentState = 'playing';
    this.isMultiplayer = isMultiplayer;
    this.score = 0;
    this.level = 1;
    this.lives = 3;
    this.experience = 0;
    this.currentWave = 1;
    this.enemiesKilled = 0;
    this.sessionStartTime = Date.now();
    
    if (isMultiplayer) {
      this.player2Score = 0;
      this.player2Lives = 3;
      this.player2Experience = 0;
      this.statistics.multiplayerGames++;
    }
    
    this.resetLevelProgress();
    this.statistics.totalGamesPlayed++;
    
    // 触发游戏开始事件
    this.triggerEvent('gameStart', { isMultiplayer });
  }
  
  // 重置关卡进度
  resetLevelProgress() {
    this.levelProgress = {
      enemiesSpawned: 0,
      enemiesRequired: this.getEnemiesRequiredForLevel(this.level),
      bossSpawned: false,
      bossKilled: false,
      levelComplete: false
    };
  }
  
  // 获取关卡所需敌机数量
  getEnemiesRequiredForLevel(level) {
    return Math.min(10 + level * 2, 30); // 最多30个敌机
  }
  
  // 暂停游戏
  pauseGame() {
    if (this.currentState === 'playing') {
      this.currentState = 'paused';
      this.tempState.isPaused = true;
      this.triggerEvent('gamePause');
    }
  }
  
  // 恢复游戏
  resumeGame() {
    if (this.currentState === 'paused') {
      this.currentState = 'playing';
      this.tempState.isPaused = false;
      this.triggerEvent('gameResume');
    }
  }
  
  // 游戏结束
  gameOver() {
    this.currentState = 'gameOver';
    this.updatePlayTime();
    
    // 更新统计数据
    this.statistics.totalScore += this.score;
    if (this.score > this.statistics.highestScore) {
      this.statistics.highestScore = this.score;
    }
    
    this.triggerEvent('gameOver', { 
      score: this.score, 
      level: this.level,
      isMultiplayer: this.isMultiplayer 
    });
    
    this.saveGameState();
  }
  
  // 更新游戏时间
  updatePlayTime() {
    if (this.sessionStartTime > 0) {
      const sessionTime = Date.now() - this.sessionStartTime;
      this.totalPlayTime += sessionTime;
      this.statistics.totalPlayTime += sessionTime;
    }
  }
  
  // 添加分数
  addScore(points, player = 1) {
    if (player === 1) {
      this.score += points;
    } else if (player === 2 && this.isMultiplayer) {
      this.player2Score += points;
    }
    
    this.triggerEvent('scoreUpdate', { points, player, totalScore: this.getPlayerScore(player) });
  }
  
  // 获取玩家分数
  getPlayerScore(player = 1) {
    return player === 1 ? this.score : this.player2Score;
  }
  
  // 添加经验值
  addExperience(exp, player = 1) {
    if (player === 1) {
      this.experience += exp;
      this.checkLevelUp(1);
    } else if (player === 2 && this.isMultiplayer) {
      this.player2Experience += exp;
      this.checkLevelUp(2);
    }
  }
  
  // 检查升级
  checkLevelUp(player = 1) {
    const currentExp = player === 1 ? this.experience : this.player2Experience;
    const currentLevel = player === 1 ? this.playerLevel : this.player2Level;
    const expRequired = this.getExpRequiredForLevel(currentLevel + 1);
    
    if (currentExp >= expRequired) {
      if (player === 1) {
        this.playerLevel++;
        this.experience -= expRequired;
      } else {
        this.player2Level++;
        this.player2Experience -= expRequired;
      }
      
      this.triggerEvent('playerLevelUp', { player, newLevel: this.getPlayerLevel(player) });
    }
  }
  
  // 获取升级所需经验
  getExpRequiredForLevel(level) {
    return level * 100 + (level - 1) * 50; // 递增经验需求
  }
  
  // 获取玩家等级
  getPlayerLevel(player = 1) {
    return player === 1 ? this.playerLevel : this.player2Level;
  }
  
  // 失去生命
  loseLife(player = 1) {
    if (player === 1) {
      this.lives = Math.max(0, this.lives - 1);
    } else if (player === 2 && this.isMultiplayer) {
      this.player2Lives = Math.max(0, this.player2Lives - 1);
    }
    
    this.triggerEvent('lifeUpdate', { player, lives: this.getPlayerLives(player) });
    
    // 检查游戏结束
    if (this.isGameOver()) {
      this.gameOver();
    }
  }
  
  // 获取玩家生命数
  getPlayerLives(player = 1) {
    return player === 1 ? this.lives : this.player2Lives;
  }
  
  // 检查游戏是否结束
  isGameOver() {
    if (this.isMultiplayer) {
      return this.lives <= 0 && this.player2Lives <= 0;
    } else {
      return this.lives <= 0;
    }
  }
  
  // 添加元宝
  addCoins(amount) {
    this.coins += amount;
    this.statistics.coinsEarned += amount;
    this.triggerEvent('coinsUpdate', { amount, total: this.coins });
  }
  
  // 消费元宝
  spendCoins(amount) {
    if (this.coins >= amount) {
      this.coins -= amount;
      this.statistics.coinsSpent += amount;
      this.triggerEvent('coinsUpdate', { amount: -amount, total: this.coins });
      return true;
    }
    return false;
  }
  
  // 敌机被击杀
  enemyKilled(enemyType, player = 1) {
    this.enemiesKilled++;
    this.statistics.enemiesKilled++;
    this.levelProgress.enemiesSpawned++;
    
    // 根据敌机类型给予奖励
    const rewards = this.getEnemyRewards(enemyType);
    this.addScore(rewards.score, player);
    this.addExperience(rewards.exp, player);
    this.addCoins(rewards.coins);
    
    this.triggerEvent('enemyKilled', { enemyType, player, rewards });
    
    // 检查关卡进度
    this.checkLevelProgress();
  }
  
  // 获取敌机奖励
  getEnemyRewards(enemyType) {
    const baseRewards = {
      1: { score: 10, exp: 5, coins: 1 },   // 基础敌机
      2: { score: 15, exp: 8, coins: 2 },   // 快速敌机
      3: { score: 25, exp: 12, coins: 3 },  // 坦克敌机
      4: { score: 20, exp: 10, coins: 2 },  // 射击敌机
      5: { score: 30, exp: 15, coins: 4 },  // 追踪敌机
      6: { score: 35, exp: 18, coins: 5 },  // 爆炸敌机
      7: { score: 50, exp: 25, coins: 8 }   // 精英敌机
    };
    
    const rewards = baseRewards[enemyType] || baseRewards[1];
    
    // 根据难度调整奖励
    const difficultyMultiplier = this.getDifficultyMultiplier();
    return {
      score: Math.floor(rewards.score * difficultyMultiplier),
      exp: Math.floor(rewards.exp * difficultyMultiplier),
      coins: Math.floor(rewards.coins * difficultyMultiplier)
    };
  }
  
  // Boss被击杀
  bossKilled(player = 1) {
    this.bossesKilled++;
    this.statistics.bossesKilled++;
    this.levelProgress.bossKilled = true;
    
    // Boss奖励
    const bossRewards = {
      score: 500 * this.level,
      exp: 100 * this.level,
      coins: 50 * this.level
    };
    
    this.addScore(bossRewards.score, player);
    this.addExperience(bossRewards.exp, player);
    this.addCoins(bossRewards.coins);
    
    this.triggerEvent('bossKilled', { player, rewards: bossRewards });
    
    // 完成关卡
    this.completeLevel();
  }
  
  // 检查关卡进度
  checkLevelProgress() {
    if (!this.levelProgress.bossSpawned && 
        this.levelProgress.enemiesSpawned >= this.levelProgress.enemiesRequired) {
      this.levelProgress.bossSpawned = true;
      this.triggerEvent('bossSpawn', { level: this.level });
    }
  }
  
  // 完成关卡
  completeLevel() {
    this.levelProgress.levelComplete = true;
    this.statistics.levelsCompleted++;
    
    // 解锁下一关卡
    if (!this.unlocks.levels.includes(this.level + 1)) {
      this.unlocks.levels.push(this.level + 1);
    }
    
    // 关卡完成奖励
    const levelBonus = {
      score: 1000 * this.level,
      exp: 200 * this.level,
      coins: 100 * this.level
    };
    
    this.addScore(levelBonus.score);
    this.addExperience(levelBonus.exp);
    this.addCoins(levelBonus.coins);
    
    this.triggerEvent('levelComplete', { 
      level: this.level, 
      bonus: levelBonus,
      nextLevel: this.level + 1
    });
    
    // 进入下一关
    setTimeout(() => {
      this.nextLevel();
    }, 3000);
  }
  
  // 进入下一关
  nextLevel() {
    this.level++;
    this.currentWave = 1;
    this.resetLevelProgress();
    
    // 检查是否解锁新难度
    if (this.level === 10 && !this.unlocks.difficulties.includes('hard')) {
      this.unlocks.difficulties.push('hard');
    }
    if (this.level === 25 && !this.unlocks.difficulties.includes('expert')) {
      this.unlocks.difficulties.push('expert');
    }
    
    this.triggerEvent('levelStart', { level: this.level });
  }
  
  // 获取难度倍数
  getDifficultyMultiplier() {
    const multipliers = {
      easy: 0.8,
      normal: 1.0,
      hard: 1.5,
      expert: 2.0
    };
    return multipliers[this.difficulty] || 1.0;
  }
  
  // 设置难度
  setDifficulty(difficulty) {
    if (this.unlocks.difficulties.includes(difficulty)) {
      this.difficulty = difficulty;
      this.triggerEvent('difficultyChange', { difficulty });
      return true;
    }
    return false;
  }
  
  // 解锁成就
  unlockAchievement(achievementId) {
    if (!this.unlocks.achievements.includes(achievementId)) {
      this.unlocks.achievements.push(achievementId);
      this.statistics.achievementsUnlocked++;
      this.triggerEvent('achievementUnlocked', { achievementId });
    }
  }
  
  // 更新统计数据
  updateStatistic(stat, value) {
    if (this.statistics.hasOwnProperty(stat)) {
      this.statistics[stat] += value;
    }
  }
  
  // 获取游戏状态信息
  getGameInfo() {
    return {
      state: this.currentState,
      score: this.score,
      level: this.level,
      lives: this.lives,
      coins: this.coins,
      isMultiplayer: this.isMultiplayer,
      difficulty: this.difficulty,
      levelProgress: this.levelProgress,
      statistics: this.statistics
    };
  }
  
  // 事件系统
  triggerEvent(eventType, data = {}) {
    const event = new CustomEvent(`gameState:${eventType}`, { detail: data });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(event);
    }
    
    // 自动保存
    if (this.autoSave && Date.now() - this.tempState.lastSaveTime > 30000) {
      this.saveGameState();
      this.tempState.lastSaveTime = Date.now();
    }
  }
  
  // 保存游戏状态
  saveGameState() {
    const saveData = {
      score: this.score,
      level: this.level,
      lives: this.lives,
      coins: this.coins,
      experience: this.experience,
      playerLevel: this.playerLevel,
      totalPlayTime: this.totalPlayTime,
      difficulty: this.difficulty,
      statistics: this.statistics,
      unlocks: this.unlocks,
      gameSettings: {
        autoSave: this.autoSave
      }
    };
    
    localStorage.setItem('planeShooterGameState', JSON.stringify(saveData));
  }
  
  // 加载游戏状态
  loadGameState() {
    const savedData = localStorage.getItem('planeShooterGameState');
    if (savedData) {
      try {
        const data = JSON.parse(savedData);
        
        // 加载基础数据
        this.coins = data.coins || 100;
        this.totalPlayTime = data.totalPlayTime || 0;
        this.difficulty = data.difficulty || 'normal';
        this.playerLevel = data.playerLevel || 1;
        this.experience = data.experience || 0;
        
        // 加载统计数据
        this.statistics = { ...this.statistics, ...data.statistics };
        
        // 加载解锁数据
        this.unlocks = { ...this.unlocks, ...data.unlocks };
        
        // 加载设置
        if (data.gameSettings) {
          this.autoSave = data.gameSettings.autoSave !== undefined ? data.gameSettings.autoSave : true;
        }
        
      } catch (e) {
        console.warn('Failed to load game state:', e);
      }
    }
  }
  
  // 重置游戏状态
  resetGameState() {
    this.currentState = 'menu';
    this.score = 0;
    this.level = 1;
    this.lives = 3;
    this.coins = 100;
    this.experience = 0;
    this.playerLevel = 1;
    this.totalPlayTime = 0;
    this.difficulty = 'normal';
    
    this.statistics = {
      totalGamesPlayed: 0,
      totalScore: 0,
      highestScore: 0,
      totalPlayTime: 0,
      enemiesKilled: 0,
      bossesKilled: 0,
      bulletsShot: 0,
      bombsUsed: 0,
      skillsUsed: 0,
      coinsEarned: 0,
      coinsSpent: 0,
      achievementsUnlocked: 0,
      levelsCompleted: 0,
      multiplayerGames: 0
    };
    
    this.unlocks = {
      levels: [1],
      weapons: ['basic'],
      skills: [],
      achievements: [],
      difficulties: ['easy', 'normal']
    };
    
    this.saveGameState();
  }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GameState };
} else {
  window.GameState = GameState;
}
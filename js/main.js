// main.js - 主游戏文件
// 整合所有模块的主游戏逻辑

class PlaneShooterGame {
  constructor() {
    // 游戏画布和上下文
    this.canvas = null;
    this.ctx = null;
    
    // 游戏核心系统
    this.gameState = new GameState();
    this.renderer = null;
    this.audioManager = window.AudioManager;
    this.weaponSystem = new WeaponSystem();
    this.skillSystem = new SkillSystem();
    this.shopSystem = new ShopSystem();
    this.achievementSystem = new AchievementSystem();
    this.collisionDetector = window.collisionDetector;
    
    // 游戏对象
    this.player1 = null;
    this.player2 = null;
    this.enemies = [];
    this.bosses = [];
    this.bullets = [];
    this.enemyBullets = [];
    this.bombs = [];
    this.powerUps = [];
    
    // 游戏控制
    this.keys = {};
    this.gameLoop = null;
    this.lastTime = 0;
    this.deltaTime = 0;
    
    // 敌机生成器
    this.enemySpawner = null;
    
    // 游戏设置
    this.gameSpeed = 1.0;
    this.isPaused = false;
    
    this.init();
  }
  
  // 初始化游戏
  init() {
    this.setupCanvas();
    this.setupEventListeners();
    this.setupUI();
    
    // 初始化渲染器
    this.renderer = new Renderer(this.canvas, this.ctx);
    
    // 初始化敌机生成器
    this.enemySpawner = new EnemySpawner();
    
    // 显示主菜单
    this.showMainMenu();
    
    console.log('飞机射击游戏初始化完成');
    console.log('操作说明：');
    console.log('- 单人模式：按 SPACE 键或 F1 键');
    console.log('- 双人模式：按 M 键或 F2 键');
    console.log('- 商城：按 S 键');
    console.log('- 成就：按 A 键');
  }
  
  // 设置画布
  setupCanvas() {
    this.canvas = document.getElementById('gameCanvas');
    if (!this.canvas) {
      // 如果没有画布，创建一个
      this.canvas = document.createElement('canvas');
      this.canvas.id = 'gameCanvas';
      this.canvas.width = 800;
      this.canvas.height = 600;
      document.body.appendChild(this.canvas);
    }
    
    this.ctx = this.canvas.getContext('2d');
    
    // 设置全局画布引用
    window.canvas = this.canvas;
    window.ctx = this.ctx;
  }
  
  // 设置事件监听器
  setupEventListeners() {
    // 键盘事件
    document.addEventListener('keydown', (e) => this.handleKeyDown(e));
    document.addEventListener('keyup', (e) => this.handleKeyUp(e));
    
    // 游戏状态事件
    window.addEventListener('gameState:gameStart', (e) => this.onGameStart(e.detail));
    window.addEventListener('gameState:gameOver', (e) => this.onGameOver(e.detail));
    window.addEventListener('gameState:levelComplete', (e) => this.onLevelComplete(e.detail));
    window.addEventListener('gameState:bossSpawn', (e) => this.onBossSpawn(e.detail));
    
    // 窗口事件
    window.addEventListener('blur', () => this.pauseGame());
    window.addEventListener('focus', () => this.resumeGame());
    
    // 防止右键菜单
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  
  // 设置UI
  setupUI() {
    // 确保UI容器存在
    if (!document.getElementById('gameUI')) {
      const uiContainer = document.createElement('div');
      uiContainer.id = 'gameUI';
      uiContainer.style.position = 'absolute';
      uiContainer.style.top = '0';
      uiContainer.style.left = '0';
      uiContainer.style.width = '100%';
      uiContainer.style.height = '100%';
      uiContainer.style.pointerEvents = 'none';
      document.body.appendChild(uiContainer);
    }
  }
  
  // 显示主菜单
  showMainMenu() {
    this.gameState.currentState = 'menu';
    this.audioManager.playMusic('menu');
    
    // 显示说明界面，隐藏游戏画布
    document.getElementById('gameInstructions').style.display = 'flex';
    document.getElementById('gameCanvas').style.display = 'none';
    document.getElementById('gameUI').style.display = 'none';
    
    // 停止游戏循环
    this.stopGameLoop();
  }
  
  // 开始游戏
  startGame(isMultiplayer = false) {
    this.gameState.startNewGame(isMultiplayer);
    
    // 创建玩家
    this.player1 = new Player(this.canvas.width / 2 - 25, this.canvas.height - 100, false);
    
    if (isMultiplayer) {
      this.player2 = new Player(this.canvas.width / 2 + 25, this.canvas.height - 100, true);
    }
    
    // 重置游戏对象
    this.enemies = [];
    this.bosses = [];
    this.bullets = [];
    this.enemyBullets = [];
    this.bombs = [];
    this.powerUps = [];
    
    // 开始游戏循环
    this.startGameLoop();
    
    // 播放游戏音乐
    this.audioManager.playMusic('game');
    
    console.log(`游戏开始 - ${isMultiplayer ? '双人模式' : '单人模式'}`);
  }
  
  // 开始游戏循环
  startGameLoop() {
    this.lastTime = performance.now();
    this.gameLoop = requestAnimationFrame((time) => this.update(time));
  }
  
  // 停止游戏循环
  stopGameLoop() {
    if (this.gameLoop) {
      cancelAnimationFrame(this.gameLoop);
      this.gameLoop = null;
    }
  }
  
  // 主更新循环
  update(currentTime) {
    this.deltaTime = (currentTime - this.lastTime) * this.gameSpeed;
    this.lastTime = currentTime;
    
    if (this.gameState.currentState === 'playing' && !this.isPaused) {
      this.updateGame();
      this.render();
    }
    
    this.gameLoop = requestAnimationFrame((time) => this.update(time));
  }
  
  // 更新游戏逻辑
  updateGame() {
    // 更新玩家
    this.updatePlayers();
    
    // 更新敌机
    this.updateEnemies();
    
    // 更新子弹
    this.updateBullets();
    
    // 更新炮弹
    this.updateBombs();
    
    // 更新武器系统
    this.weaponSystem.update();
    
    // 更新技能系统
    this.skillSystem.updateSkillCooldowns();
    
    // 生成敌机
    this.spawnEnemies();
    
    // 检测碰撞
    this.checkCollisions();
    
    // 清理屏幕外的对象
    this.cleanupObjects();
    
    // 更新渲染器
    this.renderer.update();
    
    // 重置碰撞检测统计
    this.collisionDetector.resetStats();
  }
  
  // 更新玩家
  updatePlayers() {
    if (this.player1) {
      this.updatePlayer(this.player1, 1);
    }
    
    if (this.player2) {
      this.updatePlayer(this.player2, 2);
    }
  }
  
  // 更新单个玩家
  updatePlayer(player, playerNum) {
    // 处理玩家输入
    this.handlePlayerInput(player, playerNum);
    
    // 更新玩家状态
    player.update();
    
    // 检查边界
    player.x = Math.max(0, Math.min(this.canvas.width - player.width, player.x));
    player.y = Math.max(0, Math.min(this.canvas.height - player.height, player.y));
  }
  
  // 处理玩家输入
  handlePlayerInput(player, playerNum) {
    const controls = playerNum === 1 ? 
      { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', shoot: ' ', bomb: 'ShiftLeft' } :
      { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', shoot: 'KeyF', bomb: 'KeyG' };
    
    // 移动
    if (this.keys[controls.left]) {
      player.moveLeft();
    }
    if (this.keys[controls.right]) {
      player.moveRight();
    }
    if (this.keys[controls.up]) {
      player.moveUp();
    }
    if (this.keys[controls.down]) {
      player.moveDown();
    }
    
    // 射击
    if (this.keys[controls.shoot]) {
      const newBullets = player.shoot();
      if (newBullets.length > 0) {
        this.bullets.push(...newBullets);
        this.audioManager.playSound('playerShoot');
        this.gameState.updateStatistic('bulletsShot', newBullets.length);
      }
    }
    
    // 炮弹
    if (this.keys[controls.bomb]) {
      const bomb = player.shootBomb();
      if (bomb) {
        this.bombs.push(bomb);
        this.audioManager.playSound('bomb');
        this.gameState.updateStatistic('bombsUsed', 1);
      }
    }
  }
  
  // 更新敌机
  updateEnemies() {
    // 更新普通敌机
    this.enemies.forEach(enemy => {
      enemy.move();
      
      // 敌机射击
      if (enemy.canShoot && Math.random() < 0.01) {
        const bullet = enemy.shoot();
        if (bullet) {
          this.enemyBullets.push(bullet);
        }
      }
    });
    
    // 更新Boss
    this.bosses.forEach(boss => {
      boss.move();
      boss.update();
      
      // Boss攻击
      const attacks = boss.attack();
      if (attacks.length > 0) {
        this.enemyBullets.push(...attacks);
      }
    });
  }
  
  // 更新子弹
  updateBullets() {
    // 更新玩家子弹
    this.bullets.forEach(bullet => bullet.move());
    
    // 更新敌机子弹
    this.enemyBullets.forEach(bullet => bullet.move());
  }
  
  // 更新炮弹
  updateBombs() {
    this.bombs.forEach(bomb => {
      bomb.move();
      
      // 检查炮弹爆炸
      if (bomb.shouldExplode()) {
        this.explodeBomb(bomb);
      }
    });
  }
  
  // 炮弹爆炸
  explodeBomb(bomb) {
    // 创建爆炸效果
    this.renderer.createExplosion(bomb.x + bomb.width / 2, bomb.y + bomb.height / 2, bomb.explosionRadius);
    
    // 检查爆炸范围内的敌机
    const explosion = {
      x: bomb.x + bomb.width / 2,
      y: bomb.y + bomb.height / 2,
      radius: bomb.explosionRadius
    };
    
    const hitTargets = this.collisionDetector.checkBombExplosionCollisions(explosion, this.enemies.concat(this.bosses));
    
    hitTargets.forEach(hit => {
      const damage = Math.floor(bomb.damage * hit.damageMultiplier);
      this.damageEnemy(hit.target, damage, bomb.owner === 'player2' ? 2 : 1);
    });
    
    // 移除炮弹
    const bombIndex = this.bombs.indexOf(bomb);
    if (bombIndex > -1) {
      this.bombs.splice(bombIndex, 1);
    }
  }
  
  // 生成敌机
  spawnEnemies() {
    if (this.gameState.levelProgress.levelComplete) return;
    
    // 检查是否需要生成Boss
    if (!this.gameState.levelProgress.bossSpawned && 
        this.gameState.levelProgress.enemiesSpawned >= this.gameState.levelProgress.enemiesRequired) {
      this.spawnBoss();
      return;
    }
    
    // 生成普通敌机
    if (this.enemies.length < 10 && Math.random() < 0.02) {
      const enemy = this.enemySpawner.spawnEnemy(this.gameState.level);
      if (enemy) {
        this.enemies.push(enemy);
      }
    }
  }
  
  // 生成Boss
  spawnBoss() {
    if (this.bosses.length === 0) {
      const boss = new Boss(this.canvas.width / 2 - 50, 50, this.gameState.level);
      this.bosses.push(boss);
      this.gameState.levelProgress.bossSpawned = true;
      
      // 播放Boss音乐
      this.audioManager.playMusic('boss');
      
      console.log(`Boss出现 - 关卡 ${this.gameState.level}`);
    }
  }
  
  // 检测碰撞
  checkCollisions() {
    // 玩家子弹与敌机碰撞
    const bulletEnemyCollisions = this.collisionDetector.checkBulletEnemyCollisions(
      this.bullets, 
      this.enemies.concat(this.bosses)
    );
    
    bulletEnemyCollisions.forEach(collision => {
      this.handleBulletEnemyCollision(collision.bullet, collision.enemy);
    });
    
    // 玩家与敌机碰撞
    const players = [this.player1, this.player2].filter(p => p);
    const playerEnemyCollisions = this.collisionDetector.checkPlayerEnemyCollisions(
      players, 
      this.enemies.concat(this.bosses)
    );
    
    playerEnemyCollisions.forEach(collision => {
      this.handlePlayerEnemyCollision(collision.player, collision.enemy);
    });
    
    // 玩家与敌机子弹碰撞
    const playerBulletCollisions = this.collisionDetector.checkPlayerBulletCollisions(
      players, 
      this.enemyBullets
    );
    
    playerBulletCollisions.forEach(collision => {
      this.handlePlayerBulletCollision(collision.player, collision.bullet);
    });
    
    // 武器系统碰撞检测
    const weaponHits = this.weaponSystem.checkCollisions(this.enemies, this.bosses);
    weaponHits.forEach(hit => {
      this.damageEnemy(hit.target, hit.damage, hit.owner === 'player2' ? 2 : 1);
    });
  }
  
  // 处理子弹与敌机碰撞
  handleBulletEnemyCollision(bullet, enemy) {
    // 伤害敌机
    const playerNum = bullet.owner === 'player2' ? 2 : 1;
    this.damageEnemy(enemy, bullet.damage, playerNum);
    
    // 移除子弹（除非有穿透）
    if (!bullet.penetration) {
      const bulletIndex = this.bullets.indexOf(bullet);
      if (bulletIndex > -1) {
        this.bullets.splice(bulletIndex, 1);
      }
    }
    
    // 创建击中粒子效果
    this.renderer.createParticles(bullet.x, bullet.y, 5, '#ffff00');
  }
  
  // 处理玩家与敌机碰撞
  handlePlayerEnemyCollision(player, enemy) {
    // 玩家受伤
    this.damagePlayer(player, 1);
    
    // 敌机也受伤
    this.damageEnemy(enemy, enemy.health, player.isPlayer2 ? 2 : 1);
    
    // 创建碰撞效果
    this.renderer.createExplosion(player.x + player.width / 2, player.y + player.height / 2, 20);
  }
  
  // 处理玩家与敌机子弹碰撞
  handlePlayerBulletCollision(player, bullet) {
    // 玩家受伤
    this.damagePlayer(player, bullet.damage || 1);
    
    // 移除子弹
    const bulletIndex = this.enemyBullets.indexOf(bullet);
    if (bulletIndex > -1) {
      this.enemyBullets.splice(bulletIndex, 1);
    }
  }
  
  // 伤害敌机
  damageEnemy(enemy, damage, playerNum = 1) {
    enemy.takeDamage(damage);
    
    if (enemy.health <= 0) {
      this.killEnemy(enemy, playerNum);
    } else {
      this.audioManager.playSound(enemy.type === 'boss' ? 'bossHit' : 'enemyHit');
    }
  }
  
  // 击杀敌机
  killEnemy(enemy, playerNum = 1) {
    // 播放死亡音效
    this.audioManager.playSound(enemy.type === 'boss' ? 'bossDie' : 'enemyDie');
    
    // 创建爆炸效果
    this.renderer.createExplosion(
      enemy.x + enemy.width / 2, 
      enemy.y + enemy.height / 2, 
      enemy.type === 'boss' ? 50 : 30
    );
    
    // 更新游戏状态
    if (enemy.type === 'boss') {
      this.gameState.bossKilled(playerNum);
      
      // 移除Boss
      const bossIndex = this.bosses.indexOf(enemy);
      if (bossIndex > -1) {
        this.bosses.splice(bossIndex, 1);
      }
    } else {
      this.gameState.enemyKilled(enemy.enemyType || 1, playerNum);
      
      // 移除敌机
      const enemyIndex = this.enemies.indexOf(enemy);
      if (enemyIndex > -1) {
        this.enemies.splice(enemyIndex, 1);
      }
    }
    
    // 更新成就系统
    this.achievementSystem.handleGameEvent('enemyKilled', { enemyType: enemy.enemyType || enemy.type });
  }
  
  // 伤害玩家
  damagePlayer(player, damage) {
    if (player.shield) {
      // 护盾吸收伤害
      player.shield = false;
      player.shieldTime = 0;
      this.audioManager.playSound('shield');
      return;
    }
    
    player.takeDamage(damage);
    this.audioManager.playSound('playerHit');
    
    if (player.health <= 0) {
      this.killPlayer(player);
    }
  }
  
  // 玩家死亡
  killPlayer(player) {
    this.audioManager.playSound('playerDie');
    
    // 失去生命
    const playerNum = player.isPlayer2 ? 2 : 1;
    this.gameState.loseLife(playerNum);
    
    // 重置玩家位置和状态
    player.reset();
    player.x = this.canvas.width / 2 + (player.isPlayer2 ? 25 : -25);
    player.y = this.canvas.height - 100;
    
    // 创建爆炸效果
    this.renderer.createExplosion(player.x + player.width / 2, player.y + player.height / 2, 40);
  }
  
  // 清理屏幕外的对象
  cleanupObjects() {
    // 清理子弹
    this.bullets = this.bullets.filter(bullet => 
      Collision.isOnScreen(bullet, this.canvas.width, this.canvas.height)
    );
    
    this.enemyBullets = this.enemyBullets.filter(bullet => 
      Collision.isOnScreen(bullet, this.canvas.width, this.canvas.height)
    );
    
    // 清理敌机
    this.enemies = this.enemies.filter(enemy => 
      Collision.isOnScreen(enemy, this.canvas.width, this.canvas.height)
    );
    
    // 清理炮弹
    this.bombs = this.bombs.filter(bomb => 
      Collision.isOnScreen(bomb, this.canvas.width, this.canvas.height) && !bomb.exploded
    );
  }
  
  // 渲染游戏
  render() {
    // 清空画布
    this.renderer.clear();
    
    // 绘制背景
    this.renderer.drawBackground();
    
    // 绘制游戏对象
    this.enemies.forEach(enemy => this.renderer.drawEnemy(enemy));
    this.bosses.forEach(boss => this.renderer.drawBoss(boss));
    this.bullets.forEach(bullet => this.renderer.drawBullet(bullet));
    this.enemyBullets.forEach(bullet => this.renderer.drawBullet(bullet));
    this.bombs.forEach(bomb => this.renderer.drawBomb(bomb));
    
    // 绘制玩家
    if (this.player1) {
      this.renderer.drawPlayer(this.player1);
    }
    if (this.player2) {
      this.renderer.drawPlayer(this.player2);
    }
    
    // 绘制武器效果
    this.weaponSystem.draw(this.ctx);
    
    // 绘制粒子效果
    this.renderer.drawParticles();
    
    // 绘制爆炸效果
    this.renderer.explosions.forEach(explosion => this.renderer.drawExplosion(explosion));
    
    // 绘制UI
    this.renderer.drawUI(this.gameState.getGameInfo());
    
    // 绘制技能冷却
    const skillStatus = this.skillSystem.getSkillStatus();
    this.renderer.drawSkillCooldowns(skillStatus);
  }
  
  // 键盘按下事件
  handleKeyDown(e) {
    this.keys[e.code] = true;
    
    // 菜单状态下的按键处理
    if (this.gameState.currentState === 'menu') {
      switch (e.code) {
        case 'Space':
        case 'F1':
          this.startGame(false);
          // 隐藏说明界面，显示游戏画布
          document.getElementById('gameInstructions').style.display = 'none';
          document.getElementById('gameCanvas').style.display = 'block';
          document.getElementById('gameUI').style.display = 'block';
          break;
        case 'KeyM':
        case 'F2':
          this.startGame(true);
          // 隐藏说明界面，显示游戏画布
          document.getElementById('gameInstructions').style.display = 'none';
          document.getElementById('gameCanvas').style.display = 'block';
          document.getElementById('gameUI').style.display = 'block';
          break;
        case 'KeyS':
          this.showShop();
          break;
        case 'KeyA':
          this.showAchievements();
          break;
      }
    }
    
    // 游戏中的按键处理
    if (this.gameState.currentState === 'playing') {
      switch (e.code) {
        case 'Escape':
          this.togglePause();
          break;
        case 'Digit1':
        case 'Digit2':
        case 'Digit3':
        case 'Digit4':
          this.useSkill(parseInt(e.code.slice(-1)) - 1);
          break;
        case 'KeyQ':
          this.weaponSystem.useSuperWeapon('laser', this.player1);
          break;
        case 'KeyE':
          this.weaponSystem.useSuperWeapon('missile', this.player1);
          break;
        case 'KeyR':
          this.weaponSystem.useSuperWeapon('plasma', this.player1);
          break;
      }
    }
    
    e.preventDefault();
  }
  
  // 键盘释放事件
  handleKeyUp(e) {
    this.keys[e.code] = false;
  }
  
  // 使用技能
  useSkill(skillIndex) {
    const skillNames = ['timeControl', 'energyShield', 'rapidFire', 'magnetField'];
    const skillName = skillNames[skillIndex];
    
    if (skillName && this.skillSystem.useSkill(skillName, this.player1)) {
      this.gameState.updateStatistic('skillsUsed', 1);
      console.log(`使用技能: ${skillName}`);
    }
  }
  
  // 切换暂停
  togglePause() {
    if (this.isPaused) {
      this.resumeGame();
    } else {
      this.pauseGame();
    }
  }
  
  // 暂停游戏
  pauseGame() {
    this.isPaused = true;
    this.gameState.pauseGame();
    this.audioManager.pauseMusic();
  }
  
  // 恢复游戏
  resumeGame() {
    this.isPaused = false;
    this.gameState.resumeGame();
    this.audioManager.resumeMusic();
  }
  
  // 显示商城
  showShop() {
    this.gameState.currentState = 'shop';
    this.shopSystem.showShop();
  }
  
  // 显示成就
  showAchievements() {
    this.gameState.currentState = 'achievements';
    this.achievementSystem.showAchievementPanel();
  }
  
  // 游戏开始事件处理
  onGameStart(detail) {
    console.log('游戏开始事件:', detail);
  }
  
  // 游戏结束事件处理
  onGameOver(detail) {
    console.log('游戏结束事件:', detail);
    this.stopGameLoop();
    this.audioManager.playMusic('gameOver');
    
    // 显示游戏结束界面
    setTimeout(() => {
      this.showGameOverScreen(detail);
    }, 2000);
  }
  
  // 关卡完成事件处理
  onLevelComplete(detail) {
    console.log('关卡完成事件:', detail);
    this.audioManager.playMusic('victory');
  }
  
  // Boss出现事件处理
  onBossSpawn(detail) {
    console.log('Boss出现事件:', detail);
    this.renderer.addScreenShake(10);
  }
  
  // 显示游戏结束界面
  showGameOverScreen(detail) {
    this.renderer.clear();
    this.renderer.drawBackground();
    
    this.ctx.save();
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = '48px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('游戏结束', this.canvas.width / 2, this.canvas.height / 2 - 100);
    
    this.ctx.font = '24px Arial';
    this.ctx.fillText(`最终分数: ${detail.score}`, this.canvas.width / 2, this.canvas.height / 2 - 40);
    this.ctx.fillText(`到达关卡: ${detail.level}`, this.canvas.width / 2, this.canvas.height / 2);
    
    if (detail.isMultiplayer) {
      this.ctx.fillText(`P2分数: ${this.gameState.player2Score}`, this.canvas.width / 2, this.canvas.height / 2 + 40);
    }
    
    this.ctx.fillText('按 SPACE 返回主菜单', this.canvas.width / 2, this.canvas.height / 2 + 100);
    this.ctx.restore();
    
    // 监听返回主菜单
    const returnToMenu = (e) => {
      if (e.code === 'Space') {
        document.removeEventListener('keydown', returnToMenu);
        this.showMainMenu();
      }
    };
    document.addEventListener('keydown', returnToMenu);
  }
  
  // 获取游戏信息
  getGameInfo() {
    return {
      gameState: this.gameState.getGameInfo(),
      collisionStats: this.collisionDetector.getCollisionStats(),
      renderInfo: this.renderer.getRenderInfo(),
      audioInfo: this.audioManager.getAudioInfo(),
      weaponStatus: this.weaponSystem.getCooldownStatus(),
      skillStatus: this.skillSystem.getSkillStatus()
    };
  }
}

// 游戏初始化
let game = null;

// 页面加载完成后初始化游戏
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGame);
} else {
  initGame();
}

function initGame() {
  try {
    game = new PlaneShooterGame();
    window.game = game; // 全局访问
    console.log('飞机射击游戏加载完成！');
  } catch (error) {
    console.error('游戏初始化失败:', error);
  }
}

// 全局函数供HTML按钮调用
function startSinglePlayer() {
  if (window.game && window.game.gameState.currentState === 'menu') {
    window.game.startGame(false);
    // 隐藏说明界面，显示游戏画布
    document.getElementById('gameInstructions').style.display = 'none';
    document.getElementById('gameCanvas').style.display = 'block';
    document.getElementById('gameUI').style.display = 'block';
  }
}

function startMultiplayer() {
  if (window.game && window.game.gameState.currentState === 'menu') {
    window.game.startGame(true);
    // 隐藏说明界面，显示游戏画布
    document.getElementById('gameInstructions').style.display = 'none';
    document.getElementById('gameCanvas').style.display = 'block';
    document.getElementById('gameUI').style.display = 'block';
  }
}

function openShop() {
  if (window.game && window.game.gameState.currentState === 'menu') {
    window.game.showShop();
  }
}

function showAchievements() {
  if (window.game && window.game.gameState.currentState === 'menu') {
    window.game.showAchievements();
  }
}

// 导出游戏类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PlaneShooterGame };
} else {
  window.PlaneShooterGame = PlaneShooterGame;
  // 导出全局函数
  window.startSinglePlayer = startSinglePlayer;
  window.startMultiplayer = startMultiplayer;
  window.openShop = openShop;
  window.showAchievements = showAchievements;
}
// 获取canvas元素和上下文
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 获取音频元素
const bgMusic = document.getElementById('bgMusic');
const shootSound = document.getElementById('shootSound');
const explosionSound = document.getElementById('explosionSound');
const hitSound = document.getElementById('hitSound');

// 游戏状态
let gameStarted = false;
let gamePaused = false;

// 定义飞机类
class Player {
  constructor() {
    this.x = canvas.width / 2;
    this.y = canvas.height - 60;
    this.width = 50;
    this.height = 50;
    this.speed = 5;
    this.lives = 3;
    this.invincible = false; // 无敌状态（碰撞后短暂无敌）
    this.invincibleTime = 0; // 无敌时间计时器
    this.bombCount = 30; // 炮弹数量，初始为30个
    this.bombCooldown = 0; // 炮弹冷却时间
    this.shieldTime = 0; // 防护罩持续时间
    
    // 加载玩家飞机图像
    this.image = new Image();
    this.image.src = 'images/player-plane.svg';
  }
  
  move(dx, dy) {
    if (this.x + dx >= 0 && this.x + dx <= canvas.width - this.width) {
      this.x += dx;
    }
    if (this.y + dy >= 0 && this.y + dy <= canvas.height - this.height) {
      this.y += dy;
    }
  }
  
  draw() {
    // 绘制飞机图像
    if (this.invincible && Math.floor(Date.now() / 100) % 2 === 0) {
      // 无敌状态时半透明效果
      ctx.globalAlpha = 0.5;
    }
    
    ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
    ctx.globalAlpha = 1.0; // 恢复透明度
    
    // 如果处于无敌状态，绘制无敌保护圈
    if (this.invincible) {
      ctx.strokeStyle = '#00ffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width * 0.7, 0, Math.PI * 2);
      ctx.stroke();
    }
    
    // 如果有防护罩，绘制防护罩效果
    if (this.shieldTime > 0) {
      ctx.beginPath();
      ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width * 1.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 100, 255, 0.3)';
      ctx.fill();
      
      ctx.beginPath();
      ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width * 1.2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0, 200, 255, 0.8)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  
  // 发射炮弹
  fireBomb() {
    if (this.bombCount > 0 && this.bombCooldown <= 0) {
      this.bombCount--;
      this.bombCooldown = 180; // 3秒冷却时间
      return new Bomb(this.x + this.width / 2 - 25, this.y - 50);
    }
    return null;
  }
  
  // 使用超级炸弹
  fireSuperBomb() {
    if (hasSuperBomb) {
      // 创建超级炸弹爆炸效果
      const superBombExplosion = document.createElement('div');
      superBombExplosion.className = 'super-bomb-explosion';
      superBombExplosion.style.position = 'absolute';
      superBombExplosion.style.top = '0';
      superBombExplosion.style.left = '0';
      superBombExplosion.style.width = '100%';
      superBombExplosion.style.height = '100%';
      superBombExplosion.style.backgroundImage = 'url("images/super-bomb-explosion.svg")';
      superBombExplosion.style.backgroundSize = 'cover';
      superBombExplosion.style.zIndex = '100';
      document.querySelector('.game-container').appendChild(superBombExplosion);
      
      // 清除所有敌机并加分
      const enemyCount = enemies.length;
      enemies.forEach(enemy => {
        score += enemy.type === 2 ? 50 : (enemy.type === 1 ? 20 : 10);
      });
      enemies = [];
      
      // 清除所有敌机子弹
      enemyBullets = [];
      
      // 对Boss造成伤害
      if (bossActive && currentBoss) {
        // 对Boss造成大量伤害，但不直接击杀
        const bossDamage = Math.ceil(currentBoss.maxHealth / 3); // 造成Boss最大生命值1/3的伤害
        currentBoss.health -= bossDamage;
        
        // 如果Boss被击败
        if (currentBoss.health <= 0) {
          // 创建大爆炸效果
          for (let k = 0; k < 5; k++) {
            setTimeout(() => {
              createExplosion(
                currentBoss.x + Math.random() * currentBoss.width,
                currentBoss.y + Math.random() * currentBoss.height
              );
            }, k * 200);
          }
          
          // 加分
          score += currentLevel * 20;
          
          // 完成关卡
          levelCompleted = true;
          bossActive = false;
          currentBoss = null;
          
          // 延迟进入下一关
          setTimeout(nextLevel, 2000);
        }
      }
      
      // 播放超级爆炸音效
      if (explosionSound.readyState >= 2) {
        explosionSound.currentTime = 0;
        explosionSound.play().catch(e => console.log('无法播放音效:', e));
      }
      
      // 移除超级炸弹状态
      hasSuperBomb = false;
      
      // 移除爆炸效果
      setTimeout(() => {
        superBombExplosion.remove();
      }, 800);
      
      return enemyCount; // 返回清除的敌机数量
    }
    return 0;
  }
  
  // 更新无敌状态和炮弹冷却时间
  update() {
    // 更新无敌状态
    if (this.invincible) {
      this.invincibleTime--;
      if (this.invincibleTime <= 0) {
        this.invincible = false;
      }
    }
    
    // 更新防护罩状态
    if (this.shieldTime > 0) {
      this.shieldTime--;
    }
    
    // 更新炮弹冷却时间
    if (this.bombCooldown > 0) {
      this.bombCooldown--;
    }
  }
  
  // 设置无敌状态
  setInvincible(duration) {
    this.invincible = true;
    this.invincibleTime = duration;
  }
}

// 定义子弹类
class Bullet {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 5;
    this.height = 15;
    this.speed = 7;
  }
  move() {
    this.y -= this.speed;
  }
  draw() {
    // 绘制子弹
    ctx.fillStyle = 'yellow';
    ctx.fillRect(this.x, this.y, this.width, this.height);
    
    // 绘制子弹尾部火焰效果
    ctx.fillStyle = 'orange';
    ctx.beginPath();
    ctx.moveTo(this.x, this.y + this.height);
    ctx.lineTo(this.x + this.width, this.y + this.height);
    ctx.lineTo(this.x + this.width / 2, this.y + this.height + 5);
    ctx.fill();
  }
}

// 定义炮弹类
class Bomb {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 50;
    this.height = 50;
    this.speed = 5;
    this.exploded = false;
    this.explosionRadius = 0;
    this.maxExplosionRadius = 150;
    this.explosionSpeed = 10;
    this.hitBoss = false; // 标记是否已击中Boss，避免重复伤害
    
    // 加载炮弹图像
    this.image = new Image();
    this.image.src = 'images/bomb.svg';
  }
  
  move() {
    if (!this.exploded) {
      this.y -= this.speed;
    }
  }
  
  explode() {
    this.exploded = true;
    
    // 播放爆炸音效
    if (explosionSound.readyState >= 2) {
      explosionSound.currentTime = 0;
      explosionSound.play().catch(e => console.log('无法播放音效:', e));
    }
    
    // 创建爆炸效果
    const explosion = document.createElement('div');
    explosion.className = 'explosion';
    explosion.style.left = `${this.x + this.width / 2 - 100}px`;
    explosion.style.top = `${this.y + this.height / 2 - 100}px`;
    
    // 使用大型爆炸效果
    explosion.innerHTML = `
      <img src="images/bomb-explosion.svg" width="200" height="200" style="animation: explode 0.5s forwards;">
    `;
    
    document.querySelector('.game-container').appendChild(explosion);
    
    // 定时移除爆炸元素
    setTimeout(() => {
      explosion.remove();
    }, 500);
  }
  
  draw() {
    if (!this.exploded) {
      // 绘制炮弹
      ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
    } else {
      // 绘制爆炸范围
      ctx.beginPath();
      ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.explosionRadius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 100, 0, 0.3)';
      ctx.fill();
      
      // 扩大爆炸范围
      this.explosionRadius += this.explosionSpeed;
    }
  }
  
  // 检查是否击中敌机
  checkHit(enemy) {
    if (this.exploded) {
      // 计算敌机中心点到爆炸中心的距离
      const dx = (enemy.x + enemy.width / 2) - (this.x + this.width / 2);
      const dy = (enemy.y + enemy.height / 2) - (this.y + this.height / 2);
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      // 如果距离小于爆炸半径，则击中
      return distance < this.explosionRadius;
    }
    return false;
  }
  
  // 检查爆炸是否结束
  isExplosionComplete() {
    return this.exploded && this.explosionRadius >= this.maxExplosionRadius;
  }
}

// 定义敌机类
class Enemy {
  constructor(level = 1) {
    this.width = 50;
    this.height = 50;
    this.x = Math.random() * (canvas.width - this.width);
    this.y = -this.height;
    this.speed = Math.random() * 3 + 1;
    this.type = Math.floor(Math.random() * 3); // 敌机类型：0-普通，1-快速，2-大型
    
    // 根据类型设置属性
    if (this.type === 1) { // 快速敌机
      this.width = 30;
      this.height = 30;
      this.speed = Math.random() * 2 + 3;
    } else if (this.type === 2) { // 大型敌机
      this.width = 80;
      this.height = 80;
      this.speed = Math.random() * 1 + 0.5;
      this.health = 3 + Math.floor(level / 3); // 大型敌机生命值随关卡增加
    }
    
    // 加载敌机图像
    this.image = new Image();
    if (this.type === 0) {
      this.image.src = 'images/enemy-plane.svg';
    } else if (this.type === 1) {
      this.image.src = 'images/fast-enemy-plane.svg';
    } else {
      this.image.src = 'images/big-enemy-plane.svg';
    }
  }
  
  move() {
    this.y += this.speed;
  }
  
  draw() {
    // 绘制敌机图像
    ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
    
    // 如果是大型敌机且有生命值，绘制生命值指示器
    if (this.type === 2 && this.health) {
      ctx.fillStyle = 'white';
      ctx.fillRect(this.x, this.y - 10, this.width, 5);
      ctx.fillStyle = 'green';
      ctx.fillRect(this.x, this.y - 10, this.width * (this.health / (3 + Math.floor(currentLevel / 3))), 5);
    }
  }
}

// 定义Boss类
class Boss {
  constructor(level) {
    this.width = 120;
    this.height = 120;
    this.x = canvas.width / 2 - this.width / 2;
    this.y = -this.height;
    this.targetY = 100; // Boss的目标位置
    this.speed = 1 + level * 0.2; // Boss速度随关卡增加
    this.health = 10 + level * 5; // Boss生命值随关卡增加
    this.maxHealth = this.health;
    this.level = level;
    this.attackCooldown = 0;
    this.attackRate = Math.max(60 - level * 5, 20); // 攻击频率随关卡增加
    this.movementPattern = 0; // 移动模式
    this.movementTimer = 0;
    this.movementDirection = 1; // 1为右，-1为左
    
    // 加载Boss图像
    this.image = new Image();
    this.image.src = 'images/big-enemy-plane.svg'; // 暂时使用大型敌机图像
  }
  
  move() {
    // 初始下降到目标位置
    if (this.y < this.targetY) {
      this.y += this.speed;
    } else {
      // 根据关卡选择不同的移动模式
      this.movementTimer++;
      
      if (this.level <= 3) {
        // 简单的左右移动
        this.x += this.speed * this.movementDirection;
        if (this.x <= 0 || this.x >= canvas.width - this.width) {
          this.movementDirection *= -1;
        }
      } else if (this.level <= 6) {
        // 左右移动加上小幅度上下移动
        this.x += this.speed * 1.2 * this.movementDirection;
        this.y += Math.sin(this.movementTimer / 20) * 2;
        if (this.x <= 0 || this.x >= canvas.width - this.width) {
          this.movementDirection *= -1;
        }
      } else {
        // 复杂的移动模式
        this.x += this.speed * 1.5 * this.movementDirection;
        this.y = this.targetY + Math.sin(this.movementTimer / 15) * 50;
        if (this.x <= 0 || this.x >= canvas.width - this.width) {
          this.movementDirection *= -1;
        }
      }
    }
    
    // 攻击冷却
    if (this.attackCooldown > 0) {
      this.attackCooldown--;
    }
  }
  
  attack() {
    // 确保攻击冷却时间正确减少
    if (this.attackCooldown <= 0) {
      this.attackCooldown = this.attackRate;
      
      try {
        // 根据关卡选择不同的攻击模式
        if (this.level <= 3) {
          // 简单的单发攻击
          return [new EnemyBullet(this.x + this.width / 2, this.y + this.height)];
        } else if (this.level <= 6) {
          // 三发散射
          return [
            new EnemyBullet(this.x + this.width / 2, this.y + this.height, -1),
            new EnemyBullet(this.x + this.width / 2, this.y + this.height, 0),
            new EnemyBullet(this.x + this.width / 2, this.y + this.height, 1)
          ];
        } else {
          // 五发散射加速弹
          return [
            new EnemyBullet(this.x + this.width / 2, this.y + this.height, -2, true),
            new EnemyBullet(this.x + this.width / 2, this.y + this.height, -1, true),
            new EnemyBullet(this.x + this.width / 2, this.y + this.height, 0, true),
            new EnemyBullet(this.x + this.width / 2, this.y + this.height, 1, true),
            new EnemyBullet(this.x + this.width / 2, this.y + this.height, 2, true)
          ];
        }
      } catch (error) {
        console.error('Boss攻击出错:', error);
        return [];
      }
    } else {
      this.attackCooldown--;
      return [];
    }
  }
  
  draw() {
    // 绘制Boss图像
    ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
    
    // 绘制Boss生命值
    const healthBarWidth = this.width * 1.5;
    const healthBarX = this.x - (healthBarWidth - this.width) / 2;
    
    // 外框
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(healthBarX - 2, this.y - 20, healthBarWidth + 4, 14);
    
    // 背景
    ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
    ctx.fillRect(healthBarX, this.y - 18, healthBarWidth, 10);
    
    // 生命值
    ctx.fillStyle = 'rgba(255, 0, 0, 0.7)';
    ctx.fillRect(healthBarX, this.y - 18, healthBarWidth * (this.health / this.maxHealth), 10);
    
    // Boss等级
    ctx.fillStyle = 'white';
    ctx.font = '16px Arial';
    ctx.fillText(`BOSS Lv.${this.level}`, this.x + this.width / 2 - 40, this.y - 25);
  }
}

// 定义敌机子弹类
class EnemyBullet {
  constructor(x, y, angle = 0, accelerating = false) {
    this.x = x - 5; // 居中调整
    this.y = y;
    this.width = 10;
    this.height = 20;
    this.baseSpeed = 5;
    this.speed = this.baseSpeed;
    this.angle = angle; // 子弹角度，0为直下，正负值为偏移
    this.accelerating = accelerating;
  }
  
  move() {
    this.y += this.speed;
    this.x += this.angle * 2; // 根据角度调整水平移动
    
    // 加速子弹
    if (this.accelerating) {
      this.speed += 0.1;
    }
  }
  
  draw() {
    // 绘制敌机子弹
    ctx.fillStyle = '#ff3333';
    ctx.beginPath();
    ctx.moveTo(this.x + this.width / 2, this.y);
    ctx.lineTo(this.x + this.width, this.y + this.height);
    ctx.lineTo(this.x, this.y + this.height);
    ctx.closePath();
    ctx.fill();
    
    // 绘制子弹尾部火焰效果
    ctx.fillStyle = 'rgba(255, 150, 0, 0.7)';
    ctx.beginPath();
    ctx.moveTo(this.x, this.y + this.height);
    ctx.lineTo(this.x + this.width, this.y + this.height);
    ctx.lineTo(this.x + this.width / 2, this.y + this.height + 10);
    ctx.closePath();
    ctx.fill();
  }
}

// 创建爆炸效果函数
function createExplosion(x, y) {
  // 创建爆炸元素
  const explosion = document.createElement('div');
  explosion.className = 'explosion';
  explosion.style.left = `${x - 50}px`;
  explosion.style.top = `${y - 50}px`;
  
  // 添加SVG内容
  explosion.innerHTML = `
    <img src="images/explosion.svg" width="100" height="100" style="animation: explode 0.5s forwards;">
  `;
  
  // 添加到游戏容器
  document.querySelector('.game-container').appendChild(explosion);
  
  // 播放爆炸音效
  if (explosionSound.readyState >= 2) { // 确保音频已加载
    explosionSound.currentTime = 0;
    explosionSound.play().catch(e => console.log('无法播放音效:', e));
  }
  
  // 定时移除爆炸元素
  setTimeout(() => {
    explosion.remove();
  }, 500);
}

// 定义道具类
class Item {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.width = 30;
    this.height = 30;
    this.speed = 2;
    this.type = type; // 道具类型：0-补血包，1-无敌防护罩，2-超级炸弹
    
    // 加载道具图像
    this.image = new Image();
    if (this.type === 0) {
      this.image.src = 'images/health-item.svg';
    } else if (this.type === 1) {
      this.image.src = 'images/shield-item.svg';
    } else if (this.type === 2) {
      this.image.src = 'images/super-bomb-item.svg';
    }
  }
  
  move() {
    this.y += this.speed;
  }
  
  draw() {
    ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
  }
}

// 游戏状态变量
let player = new Player();
let bullets = [];
let bombs = []; // 炮弹数组
let items = []; // 道具数组
let enemies = [];
let enemyBullets = []; // 敌机子弹数组
let score = 0;
let highScore = localStorage.getItem('highScore') || 0; // 从本地存储获取最高分
let gameOver = false;
let level = 1; // 游戏难度级别
let enemySpawnRate = 0.02; // 敌机生成概率
let itemSpawnRate = 0.005; // 道具生成概率
let keysPressed = {}; // 存储按下的键
let hasSuperBomb = false; // 是否拥有超级炸弹

// 关卡系统变量
let currentLevel = 1; // 当前关卡
let maxLevel = 10; // 最大关卡数
let levelEnemyCount = 0; // 当前关卡已生成的敌机数量
let levelMaxEnemies = 10; // 当前关卡需要消灭的敌机数量
let bossActive = false; // 当前关卡Boss是否已生成
let currentBoss = null; // 当前关卡Boss
let levelCompleted = false; // 当前关卡是否已完成
let levelStartTime = 0; // 关卡开始时间
let levelTransition = false; // 是否处于关卡过渡状态
let levelTransitionTime = 0; // 关卡过渡开始时间
let levelTransitionDuration = 3000; // 关卡过渡持续时间（毫秒）

// 监听键盘按下事件
document.addEventListener('keydown', (e) => {
  if (!gameStarted || gameOver) return;
  
  keysPressed[e.key] = true;
  
  // 暂停游戏
  if (e.key === 'p' || e.key === 'Escape') {
    gamePaused = !gamePaused;
    if (!gamePaused) {
      // 继续游戏循环
      requestAnimationFrame(gameLoop);
    }
  }
  
  // 发射子弹
  if ((e.key === ' ' || e.key === 'j') && !gamePaused) {
    bullets.push(new Bullet(player.x + player.width / 2 - 2.5, player.y));
    
    // 播放射击音效
    if (shootSound.readyState >= 2) { // 确保音频已加载
      shootSound.currentTime = 0;
      shootSound.play().catch(e => console.log('无法播放音效:', e));
    }
  }
  
  // 发射炮弹（按B键）
  if (e.key === 'b' && !gamePaused) {
    const bomb = player.fireBomb();
    if (bomb) {
      bombs.push(bomb);
      
      // 播放特殊音效（使用爆炸音效）
      if (explosionSound.readyState >= 2) {
        explosionSound.currentTime = 0;
        explosionSound.play().catch(e => console.log('无法播放音效:', e));
      }
    }
  }
  
  // 使用超级炸弹（按X键）
  if (e.key === 'x' && !gamePaused && hasSuperBomb) {
    const enemiesDestroyed = player.fireSuperBomb();
    if (enemiesDestroyed > 0) {
      // 显示清除敌机数量的提示
      const notification = document.createElement('div');
      notification.textContent = `摧毁了 ${enemiesDestroyed} 架敌机！`;
      notification.style.position = 'absolute';
      notification.style.top = '50%';
      notification.style.left = '50%';
      notification.style.transform = 'translate(-50%, -50%)';
      notification.style.color = '#ffff00';
      notification.style.fontSize = '24px';
      notification.style.fontWeight = 'bold';
      notification.style.textShadow = '0 0 10px #ff0000';
      notification.style.zIndex = '101';
      document.querySelector('.game-container').appendChild(notification);
      
      // 2秒后移除提示
      setTimeout(() => {
        notification.remove();
      }, 2000);
    }
  }
});

// 监听键盘释放事件
document.addEventListener('keyup', (e) => {
  keysPressed[e.key] = false;
});

// 处理持续按键的移动
function handleMovement() {
  if (keysPressed['w'] || keysPressed['ArrowUp']) {
    player.move(0, -player.speed);
  }
  if (keysPressed['s'] || keysPressed['ArrowDown']) {
    player.move(0, player.speed);
  }
  if (keysPressed['a'] || keysPressed['ArrowLeft']) {
    player.move(-player.speed, 0);
  }
  if (keysPressed['d'] || keysPressed['ArrowRight']) {
    player.move(player.speed, 0);
  }
}

// 游戏循环
function gameLoop() {
  if (gameOver || !gameStarted || gamePaused) return;

  // 清空画布
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // 处理关卡过渡
  if (levelTransition) {
    const elapsedTime = Date.now() - levelTransitionTime;
    if (elapsedTime < levelTransitionDuration) {
      // 显示关卡过渡信息
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      ctx.fillStyle = 'white';
      ctx.font = '36px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`第 ${currentLevel} 关`, canvas.width / 2, canvas.height / 2 - 20);
      
      if (currentLevel > 1) {
        ctx.font = '24px Arial';
        ctx.fillText('恭喜通过上一关！', canvas.width / 2, canvas.height / 2 + 20);
      }
      
      ctx.font = '18px Arial';
      ctx.fillText(`准备迎战 BOSS ${currentLevel}`, canvas.width / 2, canvas.height / 2 + 60);
      
      ctx.textAlign = 'left'; // 重置文本对齐
      requestAnimationFrame(gameLoop);
      return;
    } else {
      levelTransition = false;
    }
  }
  
  // 处理玩家移动
  handleMovement();
  
  // 更新玩家状态（无敌状态和炮弹冷却）
  player.update();

  // 绘制玩家飞机
  player.draw();

  // 更新并绘制子弹
  for (let i = bullets.length - 1; i >= 0; i--) {
    bullets[i].move();
    bullets[i].draw();
    if (bullets[i].y < 0) {
      bullets.splice(i, 1); // 删除飞出屏幕的子弹
    }
  }
  
  // 更新并绘制炮弹
  for (let i = bombs.length - 1; i >= 0; i--) {
    const bomb = bombs[i];
    bomb.move();
    bomb.draw();
    
    // 如果炮弹飞出屏幕顶部，则引爆
    if (bomb.y < 0 && !bomb.exploded) {
      bomb.explode();
    }
    
    // 如果炮弹爆炸完成，则移除
    if (bomb.isExplosionComplete()) {
      bombs.splice(i, 1);
    }
  }
  
  // 更新并绘制敌机子弹
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    enemyBullets[i].move();
    enemyBullets[i].draw();
    
    // 如果子弹超出屏幕，移除子弹
    if (enemyBullets[i].y > canvas.height || 
        enemyBullets[i].x < 0 || 
        enemyBullets[i].x > canvas.width) {
      enemyBullets.splice(i, 1);
      continue;
    }
    
    // 检查敌机子弹是否击中玩家
    if (!player.invincible && player.shieldTime <= 0 && 
        enemyBullets[i].x < player.x + player.width &&
        enemyBullets[i].x + enemyBullets[i].width > player.x &&
        enemyBullets[i].y < player.y + player.height &&
        enemyBullets[i].y + enemyBullets[i].height > player.y) {
      // 播放爆炸音效
      if (explosionSound.readyState >= 2) {
        explosionSound.currentTime = 0;
        explosionSound.play().catch(e => console.log('无法播放音效:', e));
      }
      
      // 创建爆炸效果
      createExplosion(player.x + player.width / 2, player.y + player.height / 2);
      
      // 减少生命值
      player.lives--;
      
      // 移除子弹
      enemyBullets.splice(i, 1);
      
      // 设置玩家短暂无敌状态
      player.setInvincible(120); // 约2秒无敌时间
      
      // 如果生命值为0，游戏结束
      if (player.lives <= 0) {
        gameOver = true;
        document.getElementById('gameOver').style.display = 'block';
        bgMusic.pause();
      }
      
      continue;
    }
  }

  // 关卡逻辑
  if (!levelCompleted) {
    if (!bossActive) {
      // 根据难度级别调整敌机生成概率
      enemySpawnRate = 0.02 + (currentLevel - 1) * 0.005;
      
      // 生成普通敌机，直到达到关卡敌机数量
      if (levelEnemyCount < levelMaxEnemies && Math.random() < enemySpawnRate) {
        enemies.push(new Enemy(currentLevel)); // 随机生成敌机，传入当前关卡
        levelEnemyCount++;
      }
      
      // 当消灭足够数量的敌机后，生成Boss
      if (levelEnemyCount >= levelMaxEnemies && enemies.length === 0) {
        currentBoss = new Boss(currentLevel);
        bossActive = true;
        
        // 显示Boss出现提示
        const bossNotification = document.createElement('div');
        bossNotification.textContent = `警告：BOSS ${currentLevel} 出现！`;
        bossNotification.style.position = 'absolute';
        bossNotification.style.top = '50%';
        bossNotification.style.left = '50%';
        bossNotification.style.transform = 'translate(-50%, -50%)';
        bossNotification.style.color = '#ff0000';
        bossNotification.style.fontSize = '32px';
        bossNotification.style.fontWeight = 'bold';
        bossNotification.style.textShadow = '0 0 10px #ffffff';
        bossNotification.style.zIndex = '101';
        document.querySelector('.game-container').appendChild(bossNotification);
        
        // 3秒后移除提示
        setTimeout(() => {
          bossNotification.remove();
        }, 3000);
      }
    } else if (currentBoss) {
      // 更新和绘制Boss
      currentBoss.move();
      currentBoss.draw();
      
      // Boss攻击
      const newBullets = currentBoss.attack();
      if (newBullets.length > 0) {
        // 将Boss发射的子弹添加到敌机子弹数组
        enemyBullets.push(...newBullets);
      }
      
      // 检查Boss是否与玩家碰撞
      if (!player.invincible && player.shieldTime <= 0 && 
          player.x < currentBoss.x + currentBoss.width &&
          player.x + player.width > currentBoss.x &&
          player.y < currentBoss.y + currentBoss.height &&
          player.y + player.height > currentBoss.y) {
        // 播放爆炸音效
        if (explosionSound.readyState >= 2) {
          explosionSound.currentTime = 0;
          explosionSound.play().catch(e => console.log('无法播放音效:', e));
        }
        
        // 创建爆炸效果
        createExplosion(player.x + player.width / 2, player.y + player.height / 2);
        
        // 减少生命值
        player.lives--;
        
        // 设置玩家短暂无敌状态
        player.setInvincible(120); // 约2秒无敌时间
        
        // 如果生命值为0，游戏结束
        if (player.lives <= 0) {
          gameOver = true;
          document.getElementById('gameOver').style.display = 'block';
          bgMusic.pause();
        }
      }
      
      // 检查Boss是否被子弹击中
      for (let j = bullets.length - 1; j >= 0; j--) {
        if (bullets[j].x < currentBoss.x + currentBoss.width &&
            bullets[j].x + bullets[j].width > currentBoss.x &&
            bullets[j].y < currentBoss.y + currentBoss.height &&
            bullets[j].y + bullets[j].height > currentBoss.y) {
          // 播放击中音效
          if (hitSound.readyState >= 2) {
            hitSound.currentTime = 0;
            hitSound.play().catch(e => console.log('无法播放音效:', e));
          }
          
          // 移除子弹
          bullets.splice(j, 1);
          
          // 减少Boss生命值
          currentBoss.health--;
          
          // 如果Boss被击败
          if (currentBoss.health <= 0) {
            // 创建大爆炸效果
            for (let k = 0; k < 5; k++) {
              setTimeout(() => {
                createExplosion(
                  currentBoss.x + Math.random() * currentBoss.width,
                  currentBoss.y + Math.random() * currentBoss.height
                );
              }, k * 200);
            }
            
            // 加分
            score += currentLevel * 20;
            
            // 完成关卡
            levelCompleted = true;
            bossActive = false;
            currentBoss = null;
            
            // 延迟进入下一关
            setTimeout(nextLevel, 2000);
          }
        }
      }
      
      // 检查Boss是否被炮弹击中
      for (let j = bombs.length - 1; j >= 0; j--) {
        const bomb = bombs[j];
        
        // 如果炮弹未爆炸，检查直接碰撞
        if (!bomb.exploded && 
            bomb.x < currentBoss.x + currentBoss.width &&
            bomb.x + bomb.width > currentBoss.x &&
            bomb.y < currentBoss.y + currentBoss.height &&
            bomb.y + bomb.height > currentBoss.y) {
          // 引爆炮弹
          bomb.explode();
        }
        
        // 检查爆炸范围是否击中Boss
        if (bomb.exploded && !bomb.hitBoss && 
            Math.hypot(bomb.x - currentBoss.x - currentBoss.width/2, 
                     bomb.y - currentBoss.y - currentBoss.height/2) < bomb.explosionRadius) {
          // 标记炮弹已击中Boss，避免重复伤害
          bomb.hitBoss = true;
          
          // 对Boss造成伤害
          currentBoss.health -= 5; // 炮弹对Boss造成5点伤害
          
          // 如果Boss被击败
          if (currentBoss.health <= 0) {
            // 创建大爆炸效果
            for (let k = 0; k < 5; k++) {
              setTimeout(() => {
                createExplosion(
                  currentBoss.x + Math.random() * currentBoss.width,
                  currentBoss.y + Math.random() * currentBoss.height
                );
              }, k * 200);
            }
            
            // 加分
            score += currentLevel * 20;
            
            // 完成关卡
            levelCompleted = true;
            bossActive = false;
            currentBoss = null;
            
            // 延迟进入下一关
            setTimeout(nextLevel, 2000);
          }
        }
      }
    }
  }
  
  // 随机生成道具
  if (Math.random() < itemSpawnRate) {
    const itemType = Math.floor(Math.random() * 3); // 0-补血包，1-无敌防护罩，2-超级炸弹
    const x = Math.random() * (canvas.width - 30);
    const y = -30;
    items.push(new Item(x, y, itemType));
  }
  
  // 更新并绘制道具
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    item.move();
    item.draw();
    
    // 删除超出屏幕的道具
    if (item.y > canvas.height) {
      items.splice(i, 1);
      continue;
    }
    
    // 检测玩家与道具的碰撞
    if (
      player.x < item.x + item.width &&
      player.x + player.width > item.x &&
      player.y < item.y + item.height &&
      player.y + player.height > item.y
    ) {
      // 根据道具类型执行不同效果
      switch (item.type) {
        case 0: // 补血包
          player.lives++;
          // 显示补血提示
          const healthNotification = document.createElement('div');
          healthNotification.textContent = '+1 生命';
          healthNotification.style.position = 'absolute';
          healthNotification.style.top = '50%';
          healthNotification.style.left = '50%';
          healthNotification.style.transform = 'translate(-50%, -50%)';
          healthNotification.style.color = '#00ff00';
          healthNotification.style.fontSize = '24px';
          healthNotification.style.fontWeight = 'bold';
          healthNotification.style.textShadow = '0 0 10px #000000';
          healthNotification.style.zIndex = '101';
          document.querySelector('.game-container').appendChild(healthNotification);
          
          // 2秒后移除提示
          setTimeout(() => {
            healthNotification.remove();
          }, 2000);
          break;
          
        case 1: // 无敌防护罩
          player.shieldTime = 300; // 5秒防护罩
          // 显示防护罩提示
          const shieldNotification = document.createElement('div');
          shieldNotification.textContent = '获得防护罩！';
          shieldNotification.style.position = 'absolute';
          shieldNotification.style.top = '50%';
          shieldNotification.style.left = '50%';
          shieldNotification.style.transform = 'translate(-50%, -50%)';
          shieldNotification.style.color = '#00ffff';
          shieldNotification.style.fontSize = '24px';
          shieldNotification.style.fontWeight = 'bold';
          shieldNotification.style.textShadow = '0 0 10px #000000';
          shieldNotification.style.zIndex = '101';
          document.querySelector('.game-container').appendChild(shieldNotification);
          
          // 2秒后移除提示
          setTimeout(() => {
            shieldNotification.remove();
          }, 2000);
          break;
          
        case 2: // 超级炸弹
          hasSuperBomb = true;
          // 显示超级炸弹提示
          const bombNotification = document.createElement('div');
          bombNotification.textContent = '获得超级炸弹！按X键使用';
          bombNotification.style.position = 'absolute';
          bombNotification.style.top = '50%';
          bombNotification.style.left = '50%';
          bombNotification.style.transform = 'translate(-50%, -50%)';
          bombNotification.style.color = '#ff9900';
          bombNotification.style.fontSize = '24px';
          bombNotification.style.fontWeight = 'bold';
          bombNotification.style.textShadow = '0 0 10px #000000';
          bombNotification.style.zIndex = '101';
          document.querySelector('.game-container').appendChild(bombNotification);
          
          // 2秒后移除提示
          setTimeout(() => {
            bombNotification.remove();
          }, 2000);
          break;
      }
      
      // 播放道具获取音效
      if (shootSound.readyState >= 2) {
        shootSound.currentTime = 0;
        shootSound.play().catch(e => console.log('无法播放音效:', e));
      }
      
      // 移除道具
      items.splice(i, 1);
    }
  }
  
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    enemy.move();
    enemy.draw();

    // 碰撞检测
    if (enemy.y > canvas.height) {
      enemies.splice(i, 1); // 删除超出屏幕的敌机
      continue;
    }
    
    // 子弹击中敌机
    let enemyHit = false;
    for (let j = bullets.length - 1; j >= 0; j--) {
      const bullet = bullets[j];
      if (
        bullet.x < enemy.x + enemy.width &&
        bullet.x + bullet.width > enemy.x &&
        bullet.y < enemy.y + enemy.height &&
        bullet.y + bullet.height > enemy.y
      ) {
        // 移除子弹
        bullets.splice(j, 1);
        
        // 处理大型敌机的生命值
        if (enemy.type === 2 && enemy.health > 1) {
          enemy.health--;
          // 创建小型爆炸效果
          createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
        } else {
          // 移除敌机
          enemies.splice(i, 1);
          enemyHit = true;
          
          // 根据敌机类型增加分数
          let points = 10; // 普通敌机
          if (enemy.type === 1) points = 20; // 快速敌机
          if (enemy.type === 2) points = 50; // 大型敌机
          
          score += points;
          
          // 创建爆炸效果
          createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
          
          // 更新最高分
          if (score > highScore) {
            highScore = score;
            localStorage.setItem('highScore', highScore);
          }
          
          // 根据分数提高难度
          level = Math.floor(score / 200) + 1;
        }
        break;
      }
    }
    
    if (enemyHit) continue;
    
    // 炮弹击中敌机
    for (let j = bombs.length - 1; j >= 0; j--) {
      const bomb = bombs[j];
      
      // 如果炮弹未爆炸，检查直接碰撞
      if (!bomb.exploded && 
          bomb.x < enemy.x + enemy.width &&
          bomb.x + bomb.width > enemy.x &&
          bomb.y < enemy.y + enemy.height &&
          bomb.y + bomb.height > enemy.y) {
        // 引爆炮弹
        bomb.explode();
      }
      
      // 检查爆炸范围是否击中敌机
      if (bomb.checkHit(enemy)) {
        // 移除敌机
        enemies.splice(i, 1);
        enemyHit = true;
        
        // 根据敌机类型增加分数（炮弹得分更高）
        let points = 15; // 普通敌机
        if (enemy.type === 1) points = 30; // 快速敌机
        if (enemy.type === 2) points = 75; // 大型敌机
        
        score += points;
        
        // 创建爆炸效果
        createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
        
        // 更新最高分
        if (score > highScore) {
          highScore = score;
          localStorage.setItem('highScore', highScore);
        }
        
        // 根据分数提高难度
        level = Math.floor(score / 200) + 1;
        
        break;
      }
    }
    
    if (enemyHit) continue;

    // 玩家与敌机碰撞
    if (
      !player.invincible &&
      player.shieldTime <= 0 && // 防护罩状态下不会受到伤害
      player.x < enemy.x + enemy.width &&
      player.x + player.width > enemy.x &&
      player.y < enemy.y + enemy.height &&
      player.y + player.height > enemy.y
    ) {
      player.lives--;
      enemies.splice(i, 1);
      
      // 创建爆炸效果
      createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
      
      // 设置玩家短暂无敌状态
      player.setInvincible(120); // 约2秒无敌时间
      
      if (player.lives <= 0) {
        gameOver = true;
        document.getElementById('gameOver').style.display = 'block';
        document.getElementById('gameOver').innerHTML = '<h2>游戏结束</h2><p>最终得分: ' + score + '</p><p>最终关卡: ' + currentLevel + '/10</p><p>点击重新开始</p>';
        
        // 停止背景音乐
        bgMusic.pause();
      }
    }
  }

  // 显示游戏信息
  ctx.fillStyle = 'white';
  ctx.font = '20px Arial';
  ctx.fillText(`分数: ${score}`, 10, 30);
  ctx.fillText(`最高分: ${highScore}`, 10, 60);
  ctx.fillText(`生命: ${player.lives}`, 10, 90);
  ctx.fillText(`关卡: ${currentLevel}/10`, 10, 120);
  ctx.fillText(`炮弹: ${player.bombCount}`, 10, 150);
  
  // 如果炮弹在冷却中，显示冷却进度
  if (player.bombCooldown > 0) {
    const cooldownPercent = player.bombCooldown / 180;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fillRect(10, 160, 100, 10);
    ctx.fillStyle = 'rgba(0, 255, 255, 0.7)';
    ctx.fillRect(10, 160, 100 * (1 - cooldownPercent), 10);
  }
  
  // 显示超级炸弹状态
  if (hasSuperBomb) {
    ctx.fillStyle = '#ff9900';
    ctx.fillText('超级炸弹可用 (X)', 10, 190);
  }
  
  // 显示防护罩状态
  if (player.shieldTime > 0) {
    const shieldPercent = player.shieldTime / 300;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fillRect(10, 210, 100, 10);
    ctx.fillStyle = 'rgba(0, 200, 255, 0.7)';
    ctx.fillRect(10, 210, 100 * shieldPercent, 10);
    ctx.fillStyle = '#00ffff';
    ctx.fillText('防护罩:', 10, 230);
  }
  
  // 显示Boss信息
  if (bossActive && currentBoss) {
    ctx.fillStyle = '#ff0000';
    ctx.font = '20px Arial';
    ctx.fillText(`BOSS ${currentLevel}`, canvas.width - 150, 30);
    
    // 显示Boss生命值
    const bossHealthPercent = currentBoss.health / currentBoss.maxHealth;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fillRect(canvas.width - 150, 40, 140, 15);
    ctx.fillStyle = 'rgba(255, 0, 0, 0.7)';
    ctx.fillRect(canvas.width - 150, 40, 140 * bossHealthPercent, 15);
  }
  
  // 显示关卡进度
  if (!bossActive && !levelCompleted) {
    const progressPercent = levelEnemyCount / levelMaxEnemies;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fillRect(canvas.width - 150, 30, 140, 15);
    ctx.fillStyle = 'rgba(0, 255, 0, 0.7)';
    ctx.fillRect(canvas.width - 150, 30, 140 * progressPercent, 15);
    ctx.fillStyle = 'white';
    ctx.font = '16px Arial';
    ctx.fillText(`敌机: ${levelEnemyCount}/${levelMaxEnemies}`, canvas.width - 150, 60);
  }

  requestAnimationFrame(gameLoop); // 继续下一个帧
}

// 初始化游戏
function initGame() {
  // 隐藏游戏说明，显示画布
  document.getElementById('gameInstructions').style.display = 'none';
  canvas.style.display = 'block';
  
  // 重置游戏状态
  gameStarted = true;
  gamePaused = false;
  gameOver = false;
  player = new Player();
  bullets = [];
  bombs = [];
  items = [];
  enemies = [];
  enemyBullets = [];
  score = 0;
  level = 1;
  enemySpawnRate = 0.02;
  itemSpawnRate = 0.005;
  hasSuperBomb = false;
  
  // 初始化关卡系统
  currentLevel = 1;
  levelEnemyCount = 0;
  levelMaxEnemies = 10 + (currentLevel - 1) * 5; // 每关敌机数量递增
  bossActive = false;
  currentBoss = null;
  levelCompleted = false;
  levelStartTime = Date.now();
  levelTransition = false;
  
  // 播放背景音乐
  if (bgMusic.readyState >= 2) { // 确保音频已加载
    bgMusic.volume = 0.5; // 设置音量
    bgMusic.play().catch(e => console.log('无法播放背景音乐:', e));
  }
  
  // 启动游戏循环
  requestAnimationFrame(gameLoop);
}

// 进入下一关
function nextLevel() {
  currentLevel++;
  if (currentLevel > maxLevel) {
    // 通关游戏
    gameOver = true;
    document.getElementById('gameOver').style.display = 'block';
    document.getElementById('gameOver').innerHTML = '<h2>恭喜通关！</h2><p>最终得分: ' + score + '</p><p>最终关卡: 10/10</p><p>点击重新开始</p>';
    bgMusic.pause();
    return;
  }
  
  // 重置关卡状态
  levelEnemyCount = 0;
  levelMaxEnemies = 10 + (currentLevel - 1) * 5; // 每关敌机数量递增
  bossActive = false;
  currentBoss = null;
  levelCompleted = false;
  levelStartTime = Date.now();
  
  // 清空敌机和敌机子弹
  enemies = [];
  enemyBullets = [];
  
  // 关卡过渡
  levelTransition = true;
  levelTransitionTime = Date.now();
  
  // 奖励玩家
  player.lives = Math.min(player.lives + 1, 5); // 每关奖励一条命，最多5条
  player.bombCount = Math.min(player.bombCount + 2, 10); // 每关奖励2个炮弹，最多10个
}

// 重新开始游戏
document.getElementById('gameOver').addEventListener('click', () => {
  document.getElementById('gameOver').style.display = 'none';
  initGame();
});

// 开始游戏按钮
document.getElementById('startGame').addEventListener('click', initGame);

// 添加键盘快捷键开始游戏
document.addEventListener('keydown', (e) => {
  if (!gameStarted && (e.key === 'Enter' || e.key === ' ')) {
    initGame();
  }
});

// 预加载音频
function preloadAudio() {
  // 尝试加载音频文件
  const audioFiles = [
    { element: bgMusic, src: 'sounds/background.mp3' },
    { element: shootSound, src: 'sounds/shoot.mp3' },
    { element: explosionSound, src: 'sounds/explosion.mp3' },
    { element: hitSound, src: 'sounds/hit.mp3' }
  ];
  
  // 由于我们没有实际的音频文件，这里只是设置一个错误处理
  audioFiles.forEach(audio => {
    audio.element.addEventListener('error', () => {
      console.log(`无法加载音频: ${audio.src}`);
    });
  });
}

// 调用预加载
preloadAudio();

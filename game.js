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
let gameMode = 'single'; // 'single' 或 'multiplayer'
let player2 = null;

// 定义飞机类
class Player {
  constructor(isPlayer2 = false) {
    this.isPlayer2 = isPlayer2;
    this.x = isPlayer2 ? canvas.width / 4 : canvas.width * 3 / 4;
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
    this.score = 0; // 个人分数
    this.color = isPlayer2 ? '#00ff88' : '#ffffff'; // 玩家2为绿色
    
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
    ctx.save();
    
    // 绘制飞机图像
    if (this.invincible && Math.floor(Date.now() / 100) % 2 === 0) {
      // 无敌状态时半透明效果
      ctx.globalAlpha = 0.5;
    }
    
    // 为玩家2添加颜色滤镜
    if (this.isPlayer2) {
      ctx.fillStyle = this.color;
      ctx.globalAlpha = 0.3;
      ctx.fillRect(this.x - 2, this.y - 2, this.width + 4, this.height + 4);
      ctx.globalAlpha = 1.0;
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
  constructor(x, y, angle = 0, owner = 'player1') {
    this.x = x;
    this.y = y;
    this.width = 5;
    this.height = 15;
    this.speed = 7;
    this.damage = weapons.damage;
    this.penetration = weapons.penetration;
    this.angle = angle; // 散射角度
    this.hasHit = false; // 是否已命中（用于穿透）
    this.owner = owner; // 'player1' 或 'player2'
  }
  move() {
    this.y -= this.speed;
    this.x += this.angle * 2; // 根据角度移动
  }
  draw() {
    // 根据武器等级改变子弹颜色
    let color = 'yellow';
    if (weapons.damage > 2) color = '#ff6600';
    if (weapons.damage > 4) color = '#ff0066';
    if (weapons.penetration) color = '#9932cc';
    
    // 绘制子弹
    ctx.fillStyle = color;
    ctx.fillRect(this.x, this.y, this.width, this.height);
    
    // 绘制子弹尾部火焰效果
    ctx.fillStyle = weapons.penetration ? '#8a2be2' : 'orange';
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
    this.level = level;
    
    // 增加新敌机类型的生成概率
    let typeRandom = Math.random();
    if (level >= 3 && typeRandom < 0.1) {
      this.type = 3; // 射击型敌机
    } else if (level >= 5 && typeRandom < 0.15) {
      this.type = 4; // 追踪型敌机
    } else if (level >= 7 && typeRandom < 0.08) {
      this.type = 5; // 护盾型敌机
    } else if (level >= 8 && typeRandom < 0.05) {
      this.type = 6; // 分裂型敌机
    } else {
      this.type = Math.floor(Math.random() * 3); // 原有类型：0-普通，1-快速，2-大型
    }
    
    this.setupEnemyType();
  }
  
  setupEnemyType() {
    // 根据类型设置属性
    switch(this.type) {
      case 0: // 普通敌机
        this.setupNormalEnemy();
        break;
      case 1: // 快速敌机
        this.setupFastEnemy();
        break;
      case 2: // 大型敌机
        this.setupLargeEnemy();
        break;
      case 3: // 射击型敌机
        this.setupShooterEnemy();
        break;
      case 4: // 追踪型敌机
        this.setupSeekerEnemy();
        break;
      case 5: // 护盾型敌机
        this.setupShieldEnemy();
        break;
      case 6: // 分裂型敌机
        this.setupSplitterEnemy();
        break;
    }
    
    // 加载敌机图像
    this.loadImage();
  }
  
  setupNormalEnemy() {
    // 保持原有属性
  }
  
  setupFastEnemy() {
    this.width = 30;
    this.height = 30;
    this.speed = Math.random() * 2 + 3;
  }
  
  setupLargeEnemy() {
    this.width = 80;
    this.height = 80;
    this.speed = Math.random() * 1 + 0.5;
    this.health = 3 + Math.floor(this.level / 3);
  }
  
  setupShooterEnemy() {
    this.width = 45;
    this.height = 45;
    this.speed = Math.random() * 2 + 1.5;
    this.health = 2;
    this.shootCooldown = 0;
    this.shootRate = 90; // 1.5秒射击一次
    this.color = '#ff6600';
  }
  
  setupSeekerEnemy() {
    this.width = 40;
    this.height = 40;
    this.speed = Math.random() * 1 + 2;
    this.health = 2;
    this.targetX = player.x;
    this.seekSpeed = 0.02;
    this.color = '#ff0066';
  }
  
  setupShieldEnemy() {
    this.width = 60;
    this.height = 60;
    this.speed = Math.random() * 1 + 1;
    this.health = 4;
    this.shield = 2; // 护盾值
    this.maxShield = 2;
    this.color = '#0066ff';
  }
  
  setupSplitterEnemy() {
    this.width = 55;
    this.height = 55;
    this.speed = Math.random() * 1.5 + 1;
    this.health = 3;
    this.hasSplit = false;
    this.color = '#9932cc';
  }
  
  loadImage() {
    this.image = new Image();
    const imageMap = {
      0: 'images/enemy-plane.svg',
      1: 'images/fast-enemy-plane.svg',
      2: 'images/big-enemy-plane.svg',
      3: 'images/enemy-plane.svg', // 射击型用普通图像
      4: 'images/fast-enemy-plane.svg', // 追踪型用快速图像
      5: 'images/big-enemy-plane.svg', // 护盾型用大型图像
      6: 'images/enemy-plane.svg' // 分裂型用普通图像
    };
    this.image.src = imageMap[this.type] || 'images/enemy-plane.svg';
  }
  
  move() {
    switch(this.type) {
      case 4: // 追踪型敌机
        this.moveSeeker();
        break;
      default:
        this.y += this.speed;
        break;
    }
    
    // 更新射击冷却
    if (this.shootCooldown > 0) {
      this.shootCooldown--;
    }
  }
  
  moveSeeker() {
    // 追踪玩家
    const dx = player.x + player.width / 2 - (this.x + this.width / 2);
    const dy = player.y - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance > 0) {
      this.x += (dx / distance) * this.speed * this.seekSpeed * 10;
      this.y += (dy / distance) * this.speed * this.seekSpeed * 5 + this.speed;
    } else {
      this.y += this.speed;
    }
  }
  
  // 敌机攻击
  attack() {
    if (this.type === 3 && this.shootCooldown <= 0) { // 射击型敌机
      this.shootCooldown = this.shootRate;
      return [new EnemyBullet(this.x + this.width / 2, this.y + this.height)];
    }
    return [];
  }
  
  // 分裂效果
  split() {
    if (this.type === 6 && !this.hasSplit) {
      this.hasSplit = true;
      const splitEnemies = [];
      
      // 创建两个小敌机
      for (let i = 0; i < 2; i++) {
        const smallEnemy = new Enemy(this.level);
        smallEnemy.type = 1; // 变成快速敌机
        smallEnemy.x = this.x + (i * 20) - 10;
        smallEnemy.y = this.y;
        smallEnemy.setupFastEnemy();
        smallEnemy.loadImage();
        splitEnemies.push(smallEnemy);
      }
      
      return splitEnemies;
    }
    return [];
  }
  
  takeDamage(damage) {
    if (this.type === 5 && this.shield > 0) { // 护盾型敌机
      this.shield -= damage;
      if (this.shield <= 0) {
        this.health -= Math.abs(this.shield);
        this.shield = 0;
      }
    } else if (this.health !== undefined) {
      this.health -= damage;
    }
    
    return this.health <= 0;
  }
  
  draw() {
    // 绘制敌机图像
    ctx.save();
    
    // 根据类型添加特殊效果
    if (this.color) {
      ctx.fillStyle = this.color;
      ctx.globalAlpha = 0.3;
      ctx.fillRect(this.x - 2, this.y - 2, this.width + 4, this.height + 4);
      ctx.globalAlpha = 1;
    }
    
    ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
    
    // 绘制生命值条
    if (this.health && this.health > 1) {
      const maxHealth = this.type === 2 ? (3 + Math.floor(this.level / 3)) : 
                       this.type === 5 ? 4 : 
                       this.type === 6 ? 3 : 2;
      
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(this.x, this.y - 12, this.width, 6);
      ctx.fillStyle = 'red';
      ctx.fillRect(this.x, this.y - 12, this.width * (this.health / maxHealth), 6);
    }
    
    // 绘制护盾条
    if (this.type === 5 && this.shield > 0) {
      ctx.fillStyle = 'rgba(0, 100, 255, 0.7)';
      ctx.fillRect(this.x, this.y - 20, this.width, 4);
      ctx.fillStyle = 'cyan';
      ctx.fillRect(this.x, this.y - 20, this.width * (this.shield / this.maxShield), 4);
      
      // 护盾视觉效果
      ctx.strokeStyle = 'rgba(0, 200, 255, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width * 0.6, 0, Math.PI * 2);
      ctx.stroke();
    }
    
    // 追踪型敌机的追踪线
    if (this.type === 4) {
      ctx.strokeStyle = 'rgba(255, 0, 100, 0.5)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(this.x + this.width / 2, this.y + this.height);
      ctx.lineTo(player.x + player.width / 2, player.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    
    ctx.restore();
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

// 新增游戏数据
let gold = 0; // 元宝数量
let combo = 0; // 连击数
let comboTimer = 0; // 连击计时器
let treasureChestActive = false; // 宝箱是否激活
let particles = []; // 粒子效果数组

// 武器装备系统
let weapons = {
  damage: 1,
  fireRate: 1,
  penetration: false,
  spread: false
};

// 特殊技能系统
let skills = {
  timeSlowdown: { 
    active: false, 
    duration: 0, 
    cooldown: 0, 
    maxCooldown: 1800, // 30秒冷却
    effectDuration: 300, // 5秒持续时间
    unlocked: false 
  },
  shield: { 
    active: false, 
    duration: 0, 
    cooldown: 0, 
    maxCooldown: 1200, // 20秒冷却
    effectDuration: 600, // 10秒持续时间
    unlocked: false 
  },
  rapidFire: { 
    active: false, 
    duration: 0, 
    cooldown: 0, 
    maxCooldown: 900, // 15秒冷却
    effectDuration: 180, // 3秒持续时间
    unlocked: false 
  },
  magnetField: { 
    active: false, 
    duration: 0, 
    cooldown: 0, 
    maxCooldown: 2400, // 40秒冷却
    effectDuration: 420, // 7秒持续时间
    unlocked: false 
  }
};

// 超级武器系统
let superWeapons = {
  laserBeam: {
    available: false,
    charging: false,
    chargeTime: 0,
    maxChargeTime: 180, // 3秒充能
    damage: 50,
    width: 20,
    unlocked: false
  },
  missiles: {
    available: false,
    count: 0,
    maxCount: 5,
    cooldown: 0,
    maxCooldown: 60, // 1秒间隔
    unlocked: false
  },
  plasmaWave: {
    available: false,
    waves: [],
    cooldown: 0,
    maxCooldown: 1800, // 30秒冷却
    unlocked: false
  }
};

// 成就系统
let achievements = {
  // 基础成就
  firstKill: { unlocked: false, name: "初次击杀", description: "击败你的第一个敌机", reward: 50 },
  comboMaster: { unlocked: false, name: "连击大师", description: "达成20连击", reward: 100 },
  bossSlayer: { unlocked: false, name: "Boss杀手", description: "击败第一个Boss", reward: 200 },
  goldCollector: { unlocked: false, name: "收藏家", description: "收集100个元宝", reward: 150 },
  
  // 击杀类成就
  destroyer: { unlocked: false, name: "毁灭者", description: "击败100个敌机", reward: 300 },
  exterminator: { unlocked: false, name: "终结者", description: "击败500个敌机", reward: 500 },
  
  // 生存类成就
  survivor: { unlocked: false, name: "生存专家", description: "不死亡通过3关", reward: 250 },
  immortal: { unlocked: false, name: "不朽战士", description: "不死亡通过5关", reward: 400 },
  
  // 特殊成就
  sharpShooter: { unlocked: false, name: "神枪手", description: "命中率达到90%", reward: 300 },
  speedRunner: { unlocked: false, name: "速通王", description: "10分钟内通过5关", reward: 350 },
  treasureHunter: { unlocked: false, name: "寻宝专家", description: "开启10个宝箱", reward: 200 },
  
  // 武器成就
  weaponMaster: { unlocked: false, name: "武器大师", description: "获得所有武器升级", reward: 500 },
  bombExpert: { unlocked: false, name: "爆破专家", description: "使用炸弹击败50个敌机", reward: 250 }
};

// 游戏统计
let gameStats = {
  totalEnemiesKilled: 0,
  totalBossesKilled: 0,
  totalGoldCollected: 0,
  totalShotsFireed: 0,
  totalShotsHit: 0,
  maxCombo: 0,
  chestsOpened: 0,
  bombKills: 0,
  levelsCompletedWithoutDying: 0,
  gameStartTime: 0,
  hasAllWeapons: false
};

// 挑战任务系统
let challenges = {
  daily: {
    killChallenge: { target: 50, progress: 0, reward: 100, completed: false, name: "击败50个敌机" },
    comboChallenge: { target: 15, progress: 0, reward: 150, completed: false, name: "达成15连击" },
    goldChallenge: { target: 200, progress: 0, reward: 80, completed: false, name: "收集200元宝" }
  },
  weekly: {
    bossChallenge: { target: 5, progress: 0, reward: 500, completed: false, name: "击败5个Boss" },
    survivalChallenge: { target: 3, progress: 0, reward: 300, completed: false, name: "连续通过3关不死亡" }
  }
};

// 商城系统
let shop = {
  items: {
    extraLife: { 
      name: "额外生命", 
      price: 150, 
      description: "增加1条生命",
      category: "health",
      icon: "❤️"
    },
    superHealth: { 
      name: "超级血量包", 
      price: 400, 
      description: "增加3条生命",
      category: "health",
      icon: "💖"
    },
    laserWeapon: { 
      name: "激光武器", 
      price: 800, 
      description: "解锁激光束超级武器",
      category: "weapon",
      icon: "⚡",
      unlocks: "laserBeam"
    },
    missileWeapon: { 
      name: "追踪导弹", 
      price: 600, 
      description: "解锁追踪导弹系统",
      category: "weapon",
      icon: "🚀",
      unlocks: "missiles"
    },
    plasmaWeapon: { 
      name: "等离子炮", 
      price: 1000, 
      description: "解锁等离子波武器",
      category: "weapon",
      icon: "💥",
      unlocks: "plasmaWave"
    },
    timeSkill: { 
      name: "时间操控", 
      price: 500, 
      description: "解锁时间减缓技能",
      category: "skill",
      icon: "⏰",
      unlocks: "timeSlowdown"
    },
    shieldSkill: { 
      name: "能量护盾", 
      price: 350, 
      description: "解锁护盾技能",
      category: "skill",
      icon: "🛡️",
      unlocks: "shield"
    },
    rapidFireSkill: { 
      name: "快速射击", 
      price: 450, 
      description: "解锁快速射击技能",
      category: "skill",
      icon: "🔥",
      unlocks: "rapidFire"
    },
    magnetSkill: { 
      name: "磁场控制", 
      price: 750, 
      description: "解锁磁场领域技能",
      category: "skill",
      icon: "🌪️",
      unlocks: "magnetField"
    },
    superBombs: { 
      name: "超级炸弹包", 
      price: 200, 
      description: "获得3个超级炸弹",
      category: "consumable",
      icon: "💣"
    },
    bombPack: { 
      name: "炸弹补给包", 
      price: 100, 
      description: "获得10枚普通炸弹",
      category: "consumable",
      icon: "🧨"
    }
  },
  isOpen: false
};

// 关卡系统变量
let currentLevel = 1; // 当前关卡
let maxLevel = 50; // 最大关卡数 (10组，每组5关)
let currentStage = 1; // 当前组数 (1-10)
let currentSubLevel = 1; // 当前组内关卡 (1-5)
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
  
  // 发射子弹 - 玩家1
  if ((e.key === ' ') && !gamePaused) {
    // 散射子弹
    if (weapons.spread) {
      bullets.push(new Bullet(player.x + player.width / 2 - 2.5, player.y, -1));
      bullets.push(new Bullet(player.x + player.width / 2 - 2.5, player.y, 0));
      bullets.push(new Bullet(player.x + player.width / 2 - 2.5, player.y, 1));
      gameStats.totalShotsFireed += 3;
    } else {
      bullets.push(new Bullet(player.x + player.width / 2 - 2.5, player.y));
      gameStats.totalShotsFireed++;
    }
    
    // 播放射击音效
    audioManager.play('shoot');
  }
  
  // 发射子弹 - 玩家2
  if (e.key === 'u' && !gamePaused && player2) {
    bullets.push(new Bullet(player2.x + player2.width / 2 - 2.5, player2.y, 0, 'player2'));
    gameStats.totalShotsFireed++;
    
    // 播放射击音效
    audioManager.play('shoot');
  }
  
  // 发射炮弹（按B键）
  if (e.key === 'b' && !gamePaused) {
    const bomb = player.fireBomb();
    if (bomb) {
      bombs.push(bomb);
      
      // 播放特殊音效
      audioManager.play('explosion');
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
  
  // 技能快捷键
  if (e.key === '1' && !gamePaused) { // 时间减缓
    activateSkill('timeSlowdown');
  }
  if (e.key === '2' && !gamePaused) { // 护盾
    activateSkill('shield');
  }
  if (e.key === '3' && !gamePaused) { // 快速射击
    activateSkill('rapidFire');
  }
  if (e.key === '4' && !gamePaused) { // 磁场
    activateSkill('magnetField');
  }
  
  // 超级武器快捷键（改为非冲突按键）
  if (e.key === 'z' && !gamePaused) { // 激光束
    activateSuperWeapon('laserBeam');
  }
  if (e.key === 'c' && !gamePaused) { // 导弹
    activateSuperWeapon('missiles');
  }
  if (e.key === 'v' && !gamePaused) { // 等离子波
    activateSuperWeapon('plasmaWave');
  }
  
  // 商城快捷键
  if (e.key === 'm' && !gameStarted) { // M键打开商城（仅在游戏未开始时）
    toggleShop();
  }
  
  // 游戏模式选择
  if (e.key === 'f1' && !gameStarted) { // F1单人模式
    setGameMode('single');
  }
  if (e.key === 'f2' && !gameStarted) { // F2双人模式
    setGameMode('multiplayer');
  }
});

// 监听键盘释放事件
document.addEventListener('keyup', (e) => {
  keysPressed[e.key] = false;
});

// 处理持续按键的移动
function handleMovement() {
  // 玩家1控制 (WASD 和 方向键)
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
  
  // 玩家2控制 (IJKL键)
  if (player2) {
    if (keysPressed['i']) {
      player2.move(0, -player2.speed);
    }
    if (keysPressed['k']) {
      player2.move(0, player2.speed);
    }
    if (keysPressed['j']) {
      player2.move(-player2.speed, 0);
    }
    if (keysPressed['l']) {
      player2.move(player2.speed, 0);
    }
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
  if (player2) {
    player2.update();
  }

  // 绘制玩家飞机
  player.draw();
  if (player2) {
    player2.draw();
  }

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
    
    // 检查敌机子弹是否击中玩家1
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
      
      // 检查游戏结束条件
      checkGameOver();
      
      continue;
    }
    
    // 检查敌机子弹是否击中玩家2
    if (player2 && !player2.invincible && player2.shieldTime <= 0 && 
        enemyBullets[i].x < player2.x + player2.width &&
        enemyBullets[i].x + enemyBullets[i].width > player2.x &&
        enemyBullets[i].y < player2.y + player2.height &&
        enemyBullets[i].y + enemyBullets[i].height > player2.y) {
      // 播放爆炸音效
      if (explosionSound.readyState >= 2) {
        explosionSound.currentTime = 0;
        explosionSound.play().catch(e => console.log('无法播放音效:', e));
      }
      
      // 创建爆炸效果
      createExplosion(player2.x + player2.width / 2, player2.y + player2.height / 2);
      
      // 减少生命值
      player2.lives--;
      
      // 移除子弹
      enemyBullets.splice(i, 1);
      
      // 设置玩家短暂无敌状态
      player2.setInvincible(120); // 约2秒无敌时间
      
      // 检查游戏结束条件
      checkGameOver();
      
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
      
      // 检查Boss是否与玩家1碰撞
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
        
        // 检查游戏结束条件
        checkGameOver();
      }
      
      // 检查Boss是否与玩家2碰撞
      if (player2 && !player2.invincible && player2.shieldTime <= 0 && 
          player2.x < currentBoss.x + currentBoss.width &&
          player2.x + player2.width > currentBoss.x &&
          player2.y < currentBoss.y + currentBoss.height &&
          player2.y + player2.height > currentBoss.y) {
        // 播放爆炸音效
        if (explosionSound.readyState >= 2) {
          explosionSound.currentTime = 0;
          explosionSound.play().catch(e => console.log('无法播放音效:', e));
        }
        
        // 创建爆炸效果
        createExplosion(player2.x + player2.width / 2, player2.y + player2.height / 2);
        
        // 减少生命值
        player2.lives--;
        
        // 设置玩家短暂无敌状态
        player2.setInvincible(120); // 约2秒无敌时间
        
        // 检查游戏结束条件
        checkGameOver();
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
    
    // 检测玩家1与道具的碰撞
    let itemCollected = false;
    if (
      player.x < item.x + item.width &&
      player.x + player.width > item.x &&
      player.y < item.y + item.height &&
      player.y + player.height > item.y
    ) {
      itemCollected = true;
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
      
    }
    
    // 检测玩家2与道具的碰撞
    if (player2 && !itemCollected &&
      player2.x < item.x + item.width &&
      player2.x + player2.width > item.x &&
      player2.y < item.y + item.height &&
      player2.y + player2.height > item.y
    ) {
      itemCollected = true;
      // 根据道具类型执行不同效果
      switch (item.type) {
        case 0: // 补血包
          player2.lives++;
          // 显示补血提示
          const healthNotification2 = document.createElement('div');
          healthNotification2.textContent = 'P2 +1 生命';
          healthNotification2.style.position = 'absolute';
          healthNotification2.style.top = '50%';
          healthNotification2.style.left = '50%';
          healthNotification2.style.transform = 'translate(-50%, -50%)';
          healthNotification2.style.color = '#00ff88';
          healthNotification2.style.fontSize = '24px';
          healthNotification2.style.fontWeight = 'bold';
          healthNotification2.style.textShadow = '0 0 10px #000000';
          healthNotification2.style.zIndex = '101';
          document.querySelector('.game-container').appendChild(healthNotification2);
          
          // 2秒后移除提示
          setTimeout(() => {
            healthNotification2.remove();
          }, 2000);
          break;
          
        case 1: // 无敌防护罩
          player2.shieldTime = 300; // 5秒防护罩
          // 显示防护罩提示
          const shieldNotification2 = document.createElement('div');
          shieldNotification2.textContent = 'P2 获得防护罩！';
          shieldNotification2.style.position = 'absolute';
          shieldNotification2.style.top = '50%';
          shieldNotification2.style.left = '50%';
          shieldNotification2.style.transform = 'translate(-50%, -50%)';
          shieldNotification2.style.color = '#00ffff';
          shieldNotification2.style.fontSize = '24px';
          shieldNotification2.style.fontWeight = 'bold';
          shieldNotification2.style.textShadow = '0 0 10px #000000';
          shieldNotification2.style.zIndex = '101';
          document.querySelector('.game-container').appendChild(shieldNotification2);
          
          // 2秒后移除提示
          setTimeout(() => {
            shieldNotification2.remove();
          }, 2000);
          break;
          
        case 2: // 超级炸弹
          hasSuperBomb = true;
          // 显示超级炸弹提示
          const bombNotification2 = document.createElement('div');
          bombNotification2.textContent = 'P2 获得超级炸弹！按X键使用';
          bombNotification2.style.position = 'absolute';
          bombNotification2.style.top = '50%';
          bombNotification2.style.left = '50%';
          bombNotification2.style.transform = 'translate(-50%, -50%)';
          bombNotification2.style.color = '#ff9900';
          bombNotification2.style.fontSize = '24px';
          bombNotification2.style.fontWeight = 'bold';
          bombNotification2.style.textShadow = '0 0 10px #000000';
          bombNotification2.style.zIndex = '101';
          document.querySelector('.game-container').appendChild(bombNotification2);
          
          // 2秒后移除提示
          setTimeout(() => {
            bombNotification2.remove();
          }, 2000);
          break;
      }
    }
    
    // 如果道具被任一玩家收集，移除道具
    if (itemCollected) {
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
    
    // 处理射击型敌机的攻击
    if (enemy.type === 3) {
      const newBullets = enemy.attack();
      if (newBullets.length > 0) {
        enemyBullets.push(...newBullets);
      }
    }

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
        // 使用新的伤害系统
        const isDead = enemy.takeDamage ? enemy.takeDamage(bullet.damage) : true;
        
        if (!isDead) {
          // 敌机受伤但未死亡
          createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
          
          // 穿透子弹不被移除
          if (!bullet.penetration) {
            bullets.splice(j, 1);
          } else {
            bullet.hasHit = true;
          }
        } else {
          // 移除子弹（非穿透）
          if (!bullet.penetration) {
            bullets.splice(j, 1);
          } else {
            bullet.hasHit = true;
          }
          
          // 处理分裂型敌机
          if (enemy.type === 6) {
            const splitEnemies = enemy.split();
            enemies.push(...splitEnemies);
          }
          
          // 移除敌机
          enemies.splice(i, 1);
          enemyHit = true;
          
          // 根据敌机类型增加分数
          const pointsMap = {
            0: 10,   // 普通敌机
            1: 20,   // 快速敌机
            2: 50,   // 大型敌机
            3: 30,   // 射击型敌机
            4: 40,   // 追踪型敌机
            5: 60,   // 护盾型敌机
            6: 35    // 分裂型敌机
          };
          let points = pointsMap[enemy.type] || 10;
          
          // 根据子弹的owner给对应玩家加分
          if (bullet.owner === 'player2' && player2) {
            player2.score += points;
          } else {
            player.score += points;
          }
          
          // 更新总分（用于兼容性）
          score = player.score + (player2 ? player2.score : 0);
          
          // 更新统计数据
          gameStats.totalEnemiesKilled++;
          gameStats.totalShotsHit++;
          
          // 更新挑战进度
          if (!challenges.daily.killChallenge.completed) {
            challenges.daily.killChallenge.progress++;
            if (challenges.daily.killChallenge.progress >= challenges.daily.killChallenge.target) {
              completeChallenge('daily', 'killChallenge');
            }
          }
          
          // 增加连击
          addCombo();
          
          // 创建爆炸效果和粒子
          createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
          
          // 创建积分粒子效果
          for (let k = 0; k < 5; k++) {
            particles.push(new Particle(
              enemy.x + enemy.width / 2,
              enemy.y + enemy.height / 2,
              '#ffff00'
            ));
          }
          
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

    // 玩家1与敌机碰撞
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
      
      // 检查游戏结束条件
      checkGameOver();
      continue;
    }
    
    // 玩家2与敌机碰撞
    if (player2 &&
      !player2.invincible &&
      player2.shieldTime <= 0 && // 防护罩状态下不会受到伤害
      player2.x < enemy.x + enemy.width &&
      player2.x + player2.width > enemy.x &&
      player2.y < enemy.y + enemy.height &&
      player2.y + player2.height > enemy.y
    ) {
      player2.lives--;
      enemies.splice(i, 1);
      
      // 创建爆炸效果
      createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
      
      // 设置玩家短暂无敌状态
      player2.setInvincible(120); // 约2秒无敌时间
      
      // 检查游戏结束条件
      checkGameOver();
    }
  }

  // 更新粒子效果
  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    particles[i].draw();
    if (particles[i].isDead()) {
      particles.splice(i, 1);
    }
  }
  
  // 更新连击计时器
  if (comboTimer > 0) {
    comboTimer--;
    if (comboTimer === 0) {
      combo = 0;
    }
  }
  
  // 更新技能和超级武器状态
  updateSkillsAndWeapons();
  
  // 更新和绘制导弹
  updateMissiles();
  
  // 更新和绘制等离子波
  updatePlasmaWaves();
  
  // 更新UI显示
  updateUI();
  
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
  // 隐藏游戏说明，显示画布和UI
  document.getElementById('gameInstructions').style.display = 'none';
  canvas.style.display = 'block';
  document.getElementById('gameUI').style.display = 'block';
  
  // 重置游戏状态
  gameStarted = true;
  gamePaused = false;
  gameOver = false;
  player = new Player();
  // 如果是双人模式，重新创建玩家2
  if (gameMode === 'multiplayer') {
    player2 = new Player(true);
  }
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
  
  // 重置新变量
  gold = 0;
  combo = 0;
  comboTimer = 0;
  treasureChestActive = false;
  particles = [];
  
  // 重置武器系统
  weapons = {
    damage: 1,
    fireRate: 1,
    penetration: false,
    spread: false
  };
  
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
  // 显示宝箱
  window.currentTreasureChest = new TreasureChest();
  window.currentTreasureChest.show();
  
  currentLevel++;
  if (currentLevel > maxLevel) {
    // 通关游戏
    gameOver = true;
    document.getElementById('gameOver').style.display = 'block';
    document.getElementById('gameOver').innerHTML = '<h2>恭喜通关！</h2><p>最终得分: ' + score + '</p><p>最终关卡: 50/50</p><p>元宝总数: ' + gold + '</p><p>点击重新开始</p>';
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

// 音效系统
class AudioManager {
  constructor() {
    this.audioContext = null;
    this.sounds = {};
    this.muted = false;
    
    // 初始化音频上下文
    this.initAudioContext();
    
    // 创建合成音效
    this.createSyntheticSounds();
  }
  
  initAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (error) {
      console.log('Web Audio API不支持，使用静默模式');
    }
  }
  
  // 创建合成音效
  createSyntheticSounds() {
    if (!this.audioContext) return;
    
    // 射击音效
    this.sounds.shoot = () => this.playBeep(800, 0.1, 'square');
    
    // 爆炸音效
    this.sounds.explosion = () => {
      this.playNoise(0.3);
      this.playBeep(150, 0.2, 'sawtooth');
    };
    
    // 击中音效
    this.sounds.hit = () => this.playBeep(600, 0.15, 'triangle');
    
    // 道具获取音效
    this.sounds.item = () => this.playBeep(1200, 0.2, 'sine');
    
    // 背景音效（简单的环境音）
    this.sounds.background = () => {
      // 播放低频环境音
      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);
      
      oscillator.frequency.setValueAtTime(60, this.audioContext.currentTime);
      gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
      
      oscillator.start();
      oscillator.stop(this.audioContext.currentTime + 2);
    };
  }
  
  // 播放蜂鸣音
  playBeep(frequency, duration, waveType = 'sine') {
    if (!this.audioContext || this.muted) return;
    
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
    oscillator.type = waveType;
    
    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
    
    oscillator.start();
    oscillator.stop(this.audioContext.currentTime + duration);
  }
  
  // 播放噪音效果
  playNoise(duration) {
    if (!this.audioContext || this.muted) return;
    
    const bufferSize = this.audioContext.sampleRate * duration;
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const output = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    
    const source = this.audioContext.createBufferSource();
    const gainNode = this.audioContext.createGain();
    
    source.buffer = buffer;
    source.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
    
    source.start();
  }
  
  // 播放音效
  play(soundName) {
    if (this.sounds[soundName]) {
      this.sounds[soundName]();
    }
  }
  
  // 切换静音
  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}

// 创建音频管理器实例
const audioManager = new AudioManager();

// 粒子效果类
class Particle {
  constructor(x, y, color = '#ffff00') {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 10;
    this.vy = (Math.random() - 0.5) * 10 - 5;
    this.life = 60;
    this.maxLife = 60;
    this.color = color;
    this.size = Math.random() * 4 + 2;
  }
  
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.3; // 重力
    this.life--;
  }
  
  draw() {
    const alpha = this.life / this.maxLife;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  
  isDead() {
    return this.life <= 0;
  }
}

// 宝箱系统
class TreasureChest {
  constructor() {
    this.rewards = this.generateRewards();
  }
  
  generateRewards() {
    const rewards = [];
    
    // 元宝奖励 (保证有)
    const goldAmount = Math.floor(Math.random() * 50) + 20;
    rewards.push({
      type: 'gold',
      amount: goldAmount,
      text: `+${goldAmount} 元宝`,
      color: '#ffd700'
    });
    
    // 积分奖励 (保证有)
    const scoreBonus = Math.floor(Math.random() * 100) + 50;
    rewards.push({
      type: 'score',
      amount: scoreBonus,
      text: `+${scoreBonus} 积分`,
      color: '#00ff00'
    });
    
    // 随机武器装备 (50%几率)
    if (Math.random() < 0.5) {
      const weaponUpgrades = [
        { type: 'damage', text: '武器伤害 +1', color: '#ff4500' },
        { type: 'fireRate', text: '射速 +20%', color: '#ff6600' },
        { type: 'penetration', text: '穿透子弹', color: '#9932cc' },
        { type: 'spread', text: '散射子弹', color: '#ff1493' }
      ];
      
      const randomWeapon = weaponUpgrades[Math.floor(Math.random() * weaponUpgrades.length)];
      rewards.push({
        type: 'weapon',
        upgrade: randomWeapon.type,
        text: randomWeapon.text,
        color: randomWeapon.color
      });
    }
    
    // 额外奖励 (30%几率)
    if (Math.random() < 0.3) {
      const extraRewards = [
        { type: 'life', amount: 1, text: '+1 生命', color: '#ff0066' },
        { type: 'bomb', amount: 3, text: '+3 炮弹', color: '#ff8c00' },
        { type: 'superBomb', amount: 1, text: '超级炸弹', color: '#ff4500' }
      ];
      
      const randomExtra = extraRewards[Math.floor(Math.random() * extraRewards.length)];
      rewards.push(randomExtra);
    }
    
    return rewards;
  }
  
  show() {
    treasureChestActive = true;
    
    // 创建宝箱UI
    const chestElement = document.createElement('div');
    chestElement.className = 'treasure-chest';
    chestElement.innerHTML = `
      <h2>🎁 宝箱奖励 🎁</h2>
      <div id="rewardsList"></div>
      <button onclick="collectRewards()">收取奖励</button>
    `;
    
    document.querySelector('.game-container').appendChild(chestElement);
    
    // 显示奖励列表
    const rewardsList = document.getElementById('rewardsList');
    this.rewards.forEach(reward => {
      const rewardElement = document.createElement('div');
      rewardElement.className = `reward-item ${reward.type}`;
      rewardElement.style.color = reward.color;
      rewardElement.textContent = reward.text;
      rewardsList.appendChild(rewardElement);
    });
    
    // 暂停游戏
    gamePaused = true;
  }
  
  collect() {
    this.rewards.forEach(reward => {
      switch(reward.type) {
        case 'gold':
          gold += reward.amount;
          gameStats.totalGoldCollected += reward.amount;
          
          // 更新挑战进度
          if (!challenges.daily.goldChallenge.completed) {
            challenges.daily.goldChallenge.progress += reward.amount;
            if (challenges.daily.goldChallenge.progress >= challenges.daily.goldChallenge.target) {
              completeChallenge('daily', 'goldChallenge');
            }
          }
          
          this.createParticles(canvas.width / 2, canvas.height / 2, '#ffd700');
          break;
        case 'score':
          score += reward.amount;
          this.createParticles(canvas.width / 2, canvas.height / 2, '#00ff00');
          break;
        case 'weapon':
          this.upgradeWeapon(reward.upgrade);
          this.createParticles(canvas.width / 2, canvas.height / 2, reward.color);
          break;
        case 'life':
          player.lives += reward.amount;
          this.createParticles(canvas.width / 2, canvas.height / 2, '#ff0066');
          break;
        case 'bomb':
          player.bombCount += reward.amount;
          this.createParticles(canvas.width / 2, canvas.height / 2, '#ff8c00');
          break;
        case 'superBomb':
          hasSuperBomb = true;
          this.createParticles(canvas.width / 2, canvas.height / 2, '#ff4500');
          break;
      }
    });
    
    // 更新宝箱统计
    gameStats.chestsOpened++;
    
    // 播放奖励音效
    audioManager.play('item');
    
    // 检查成就
    checkAchievements();
    
    // 隐藏宝箱并恢复游戏
    const chestElement = document.querySelector('.treasure-chest');
    if (chestElement) {
      chestElement.remove();
    }
    
    treasureChestActive = false;
    gamePaused = false;
    
    // 继续游戏循环
    requestAnimationFrame(gameLoop);
  }
  
  upgradeWeapon(upgradeType) {
    switch(upgradeType) {
      case 'damage':
        weapons.damage += 1;
        break;
      case 'fireRate':
        weapons.fireRate *= 1.2;
        break;
      case 'penetration':
        weapons.penetration = true;
        break;
      case 'spread':
        weapons.spread = true;
        break;
    }
  }
  
  createParticles(x, y, color) {
    for (let i = 0; i < 20; i++) {
      particles.push(new Particle(x, y, color));
    }
  }
}

// 追踪导弹类
class HomingMissile {
  constructor(x, y, target) {
    this.x = x;
    this.y = y;
    this.width = 8;
    this.height = 20;
    this.speed = 4;
    this.target = target;
    this.damage = 25;
    this.turnSpeed = 0.1;
    this.active = true;
  }
  
  move() {
    if (!this.target || !this.active) {
      this.y -= this.speed;
      return;
    }
    
    // 计算到目标的距离和角度
    const dx = this.target.x + this.target.width / 2 - this.x;
    const dy = this.target.y + this.target.height / 2 - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance > 10) {
      // 追踪目标
      this.x += (dx / distance) * this.speed * 0.8;
      this.y += (dy / distance) * this.speed * 0.8;
    } else {
      // 击中目标
      this.explode();
    }
  }
  
  explode() {
    this.active = false;
    createExplosion(this.x, this.y);
    audioManager.play('explosion');
    
    // 对目标造成伤害
    if (this.target) {
      const isDead = this.target.takeDamage ? this.target.takeDamage(this.damage) : true;
      if (isDead) {
        // 从敌机数组中移除目标
        const index = enemies.indexOf(this.target);
        if (index > -1) {
          enemies.splice(index, 1);
          score += 100; // 导弹击杀奖励
        }
      }
    }
  }
  
  draw() {
    if (!this.active) return;
    
    ctx.fillStyle = '#ff6600';
    ctx.fillRect(this.x - this.width / 2, this.y - this.height / 2, this.width, this.height);
    
    // 绘制火焰尾迹
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.moveTo(this.x - this.width / 4, this.y + this.height / 2);
    ctx.lineTo(this.x + this.width / 4, this.y + this.height / 2);
    ctx.lineTo(this.x, this.y + this.height / 2 + 8);
    ctx.fill();
  }
  
  checkCollision(enemy) {
    return this.active &&
           this.x < enemy.x + enemy.width &&
           this.x + this.width > enemy.x &&
           this.y < enemy.y + enemy.height &&
           this.y + this.height > enemy.y;
  }
}

// 全局函数供按钮调用
function collectRewards() {
  if (window.currentTreasureChest) {
    window.currentTreasureChest.collect();
  }
}

// 更新UI显示
function updateUI() {
  if (gameMode === 'single') {
    // 单人模式显示
    document.getElementById('scoreDisplay').textContent = score;
    document.getElementById('levelDisplay').textContent = currentLevel;
    document.getElementById('livesDisplay').textContent = player.lives;
    document.getElementById('bombDisplay').textContent = player.bombCount;
    document.getElementById('goldDisplay').textContent = gold;
  } else {
    // 双人模式显示
    const totalScore = player.score + (player2 ? player2.score : 0);
    document.getElementById('scoreDisplay').textContent = `P1: ${player.score} | P2: ${player2 ? player2.score : 0} | 总计: ${totalScore}`;
    document.getElementById('levelDisplay').textContent = currentLevel;
    document.getElementById('livesDisplay').textContent = `P1: ${player.lives} | P2: ${player2 ? player2.lives : 0}`;
    document.getElementById('bombDisplay').textContent = `P1: ${player.bombCount} | P2: ${player2 ? player2.bombCount : 0}`;
    document.getElementById('goldDisplay').textContent = gold;
  }
  
  // 显示连击
  if (combo > 1) {
    const comboDisplay = document.getElementById('comboDisplay');
    comboDisplay.textContent = `连击 x${combo}`;
    comboDisplay.style.display = 'block';
  } else {
    document.getElementById('comboDisplay').style.display = 'none';
  }
}

// 增加连击
function addCombo() {
  combo++;
  comboTimer = 180; // 3秒连击时间
  
  // 更新最大连击记录
  if (combo > gameStats.maxCombo) {
    gameStats.maxCombo = combo;
  }
  
  // 连击奖励
  if (combo >= 5) {
    score += combo * 2; // 连击奖励积分
    if (combo >= 10) {
      gold += Math.floor(combo / 10); // 高连击奖励元宝
    }
  }
  
  // 检查连击成就
  checkAchievements();
  
  // 更新挑战进度
  if (combo >= challenges.daily.comboChallenge.target && !challenges.daily.comboChallenge.completed) {
    completeChallenge('daily', 'comboChallenge');
  }
}

// 成就检查系统
function checkAchievements() {
  // 首次击杀
  if (!achievements.firstKill.unlocked && gameStats.totalEnemiesKilled >= 1) {
    unlockAchievement('firstKill');
  }
  
  // 连击大师
  if (!achievements.comboMaster.unlocked && combo >= 20) {
    unlockAchievement('comboMaster');
  }
  
  // 毁灭者
  if (!achievements.destroyer.unlocked && gameStats.totalEnemiesKilled >= 100) {
    unlockAchievement('destroyer');
  }
  
  // 终结者
  if (!achievements.exterminator.unlocked && gameStats.totalEnemiesKilled >= 500) {
    unlockAchievement('exterminator');
  }
  
  // 收藏家
  if (!achievements.goldCollector.unlocked && gameStats.totalGoldCollected >= 100) {
    unlockAchievement('goldCollector');
  }
  
  // 神枪手
  if (!achievements.sharpShooter.unlocked && gameStats.totalShotsFireed > 0) {
    const accuracy = gameStats.totalShotsHit / gameStats.totalShotsFireed;
    if (accuracy >= 0.9 && gameStats.totalShotsFireed >= 100) {
      unlockAchievement('sharpShooter');
    }
  }
  
  // 寻宝专家
  if (!achievements.treasureHunter.unlocked && gameStats.chestsOpened >= 10) {
    unlockAchievement('treasureHunter');
  }
  
  // 爆破专家
  if (!achievements.bombExpert.unlocked && gameStats.bombKills >= 50) {
    unlockAchievement('bombExpert');
  }
  
  // 武器大师
  if (!achievements.weaponMaster.unlocked && gameStats.hasAllWeapons) {
    unlockAchievement('weaponMaster');
  }
}

// 解锁成就
function unlockAchievement(achievementId) {
  const achievement = achievements[achievementId];
  if (!achievement.unlocked) {
    achievement.unlocked = true;
    
    // 奖励元宝
    gold += achievement.reward;
    
    // 显示成就通知
    showAchievementNotification(achievement);
    
    // 播放成就音效
    audioManager.play('item');
    
    // 创建庆祝粒子
    for (let i = 0; i < 30; i++) {
      particles.push(new Particle(
        canvas.width / 2,
        canvas.height / 2,
        '#ffd700'
      ));
    }
  }
}

// 显示成就通知
function showAchievementNotification(achievement) {
  const notification = document.createElement('div');
  notification.className = 'achievement-notification';
  notification.innerHTML = `
    <h3>🏆 成就解锁！</h3>
    <h4>${achievement.name}</h4>
    <p>${achievement.description}</p>
    <p class="reward">奖励：${achievement.reward} 元宝</p>
  `;
  
  notification.style.position = 'absolute';
  notification.style.top = '20px';
  notification.style.right = '20px';
  notification.style.background = 'linear-gradient(45deg, #ffd700, #ffb347)';
  notification.style.border = '3px solid #ff8c00';
  notification.style.borderRadius = '15px';
  notification.style.padding = '20px';
  notification.style.color = '#8b4513';
  notification.style.fontWeight = 'bold';
  notification.style.boxShadow = '0 0 30px rgba(255, 215, 0, 0.7)';
  notification.style.zIndex = '1001';
  notification.style.animation = 'achievementSlide 0.5s ease-out';
  
  document.querySelector('.game-container').appendChild(notification);
  
  // 5秒后移除通知
  setTimeout(() => {
    notification.remove();
  }, 5000);
}

// 完成挑战
function completeChallenge(type, challengeId) {
  const challenge = challenges[type][challengeId];
  if (!challenge.completed) {
    challenge.completed = true;
    gold += challenge.reward;
    
    // 显示挑战完成通知
    const notification = document.createElement('div');
    notification.textContent = `挑战完成：${challenge.name} - 奖励 ${challenge.reward} 元宝`;
    notification.style.position = 'absolute';
    notification.style.top = '50px';
    notification.style.left = '50%';
    notification.style.transform = 'translateX(-50%)';
    notification.style.background = 'rgba(0, 255, 0, 0.8)';
    notification.style.color = 'white';
    notification.style.padding = '10px 20px';
    notification.style.borderRadius = '5px';
    notification.style.zIndex = '1000';
    
    document.querySelector('.game-container').appendChild(notification);
    
    setTimeout(() => {
      notification.remove();
    }, 3000);
  }
}

// 激活技能
function activateSkill(skillName) {
  const skill = skills[skillName];
  
  if (!skill.unlocked || skill.active || skill.cooldown > 0) {
    return false;
  }
  
  skill.active = true;
  skill.duration = skill.effectDuration;
  skill.cooldown = skill.maxCooldown;
  
  // 播放技能音效
  audioManager.play('item');
  
  // 创建技能激活效果
  for (let i = 0; i < 15; i++) {
    particles.push(new Particle(
      player.x + player.width / 2,
      player.y + player.height / 2,
      getSkillColor(skillName)
    ));
  }
  
  // 显示技能激活通知
  showSkillNotification(skillName);
  
  return true;
}

// 激活超级武器
function activateSuperWeapon(weaponName) {
  const weapon = superWeapons[weaponName];
  
  if (!weapon.unlocked || weapon.cooldown > 0) {
    return false;
  }
  
  switch(weaponName) {
    case 'laserBeam':
      if (!weapon.charging && !weapon.available) {
        weapon.charging = true;
        weapon.chargeTime = weapon.maxChargeTime;
        showWeaponNotification('激光束充能中...');
      } else if (weapon.available) {
        fireLaserBeam();
      }
      break;
      
    case 'missiles':
      if (weapon.available && weapon.count > 0) {
        fireMissile();
      }
      break;
      
    case 'plasmaWave':
      if (weapon.available) {
        firePlasmaWave();
      }
      break;
  }
  
  return true;
}

// 获取技能颜色
function getSkillColor(skillName) {
  const colors = {
    timeSlowdown: '#00ffff',
    shield: '#0066ff',
    rapidFire: '#ff6600',
    magnetField: '#9932cc'
  };
  return colors[skillName] || '#ffffff';
}

// 显示技能通知
function showSkillNotification(skillName) {
  const skillNames = {
    timeSlowdown: '时间减缓',
    shield: '护盾激活',
    rapidFire: '快速射击',
    magnetField: '磁场领域'
  };
  
  const notification = document.createElement('div');
  notification.textContent = `${skillNames[skillName]} 激活！`;
  notification.style.position = 'absolute';
  notification.style.top = '100px';
  notification.style.left = '50%';
  notification.style.transform = 'translateX(-50%)';
  notification.style.background = 'rgba(0, 255, 255, 0.8)';
  notification.style.color = 'white';
  notification.style.padding = '10px 20px';
  notification.style.borderRadius = '5px';
  notification.style.zIndex = '1000';
  notification.style.fontSize = '18px';
  notification.style.fontWeight = 'bold';
  
  document.querySelector('.game-container').appendChild(notification);
  
  setTimeout(() => {
    notification.remove();
  }, 2000);
}

// 显示武器通知
function showWeaponNotification(message) {
  const notification = document.createElement('div');
  notification.textContent = message;
  notification.style.position = 'absolute';
  notification.style.top = '120px';
  notification.style.left = '50%';
  notification.style.transform = 'translateX(-50%)';
  notification.style.background = 'rgba(255, 100, 0, 0.8)';
  notification.style.color = 'white';
  notification.style.padding = '10px 20px';
  notification.style.borderRadius = '5px';
  notification.style.zIndex = '1000';
  notification.style.fontSize = '16px';
  notification.style.fontWeight = 'bold';
  
  document.querySelector('.game-container').appendChild(notification);
  
  setTimeout(() => {
    notification.remove();
  }, 1500);
}

// 发射激光束
function fireLaserBeam() {
  const weapon = superWeapons.laserBeam;
  weapon.available = false;
  weapon.cooldown = 600; // 10秒冷却
  
  // 创建激光束效果
  const laser = {
    x: player.x + player.width / 2 - weapon.width / 2,
    y: 0,
    width: weapon.width,
    height: canvas.height,
    damage: weapon.damage,
    duration: 120, // 2秒持续时间
    active: true
  };
  
  // 检查激光束击中的敌机
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    if (enemy.x < laser.x + laser.width && enemy.x + enemy.width > laser.x) {
      // 击中敌机
      const isDead = enemy.takeDamage ? enemy.takeDamage(laser.damage) : true;
      if (isDead) {
        enemies.splice(i, 1);
        score += 100; // 激光击杀奖励
        createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
      }
    }
  }
  
  // 绘制激光束效果
  drawLaserBeam(laser);
  
  audioManager.play('explosion');
}

// 发射导弹
function fireMissile() {
  const weapon = superWeapons.missiles;
  if (weapon.count <= 0) return;
  
  weapon.count--;
  weapon.cooldown = weapon.maxCooldown;
  
  // 找到最近的敌机作为目标
  let target = null;
  let minDistance = Infinity;
  
  enemies.forEach(enemy => {
    const distance = Math.sqrt(
      Math.pow(enemy.x - player.x, 2) + Math.pow(enemy.y - player.y, 2)
    );
    if (distance < minDistance) {
      minDistance = distance;
      target = enemy;
    }
  });
  
  if (target) {
    const missile = new HomingMissile(
      player.x + player.width / 2,
      player.y,
      target
    );
    
    // 添加到特殊武器数组（需要创建）
    if (!window.missiles) window.missiles = [];
    window.missiles.push(missile);
  }
}

// 发射等离子波
function firePlasmaWave() {
  const weapon = superWeapons.plasmaWave;
  weapon.available = false;
  weapon.cooldown = weapon.maxCooldown;
  
  // 创建等离子波
  const wave = {
    x: 0,
    y: player.y,
    width: canvas.width,
    height: 50,
    speed: 3,
    damage: 30,
    color: '#ff00ff'
  };
  
  weapon.waves.push(wave);
  audioManager.play('explosion');
}

// 检查游戏结束条件
function checkGameOver() {
  if (gameMode === 'single') {
    // 单人模式：玩家1死亡即游戏结束
    if (player.lives <= 0) {
      gameOver = true;
      document.getElementById('gameOver').style.display = 'block';
      document.getElementById('gameOver').innerHTML = '<h2>游戏结束</h2><p>最终得分: ' + score + '</p><p>最终关卡: ' + currentLevel + '/50</p><p>点击重新开始</p>';
      bgMusic.pause();
    }
  } else {
    // 双人模式：两个玩家都死亡才游戏结束
    if (player.lives <= 0 && player2.lives <= 0) {
      gameOver = true;
      document.getElementById('gameOver').style.display = 'block';
      const totalScore = player.score + player2.score;
      document.getElementById('gameOver').innerHTML = '<h2>游戏结束</h2><p>玩家1得分: ' + player.score + '</p><p>玩家2得分: ' + player2.score + '</p><p>总得分: ' + totalScore + '</p><p>最终关卡: ' + currentLevel + '/50</p><p>点击重新开始</p>';
      bgMusic.pause();
    }
  }
}

// 设置游戏模式
function setGameMode(mode) {
  gameMode = mode;
  if (mode === 'multiplayer') {
    player2 = new Player(true);
    showNotification('双人模式已激活！玩家2使用IJKL移动，U键射击');
  } else {
    player2 = null;
    showNotification('单人模式已激活！');
  }
  updateGameModeDisplay();
}

// 更新游戏模式显示
function updateGameModeDisplay() {
  const modeText = gameMode === 'multiplayer' ? '双人模式' : '单人模式';
  // 在游戏说明中更新模式显示
  const instructions = document.getElementById('gameInstructions');
  const modeDisplay = instructions.querySelector('.mode-display') || document.createElement('div');
  modeDisplay.className = 'mode-display';
  modeDisplay.innerHTML = `<h3>当前模式: ${modeText}</h3>`;
  if (!instructions.querySelector('.mode-display')) {
    instructions.insertBefore(modeDisplay, instructions.querySelector('button'));
  }
}

// 切换商城
function toggleShop() {
  shop.isOpen = !shop.isOpen;
  if (shop.isOpen) {
    showShop();
  } else {
    hideShop();
  }
}

// 显示商城
function showShop() {
  const shopElement = document.createElement('div');
  shopElement.id = 'shopInterface';
  shopElement.className = 'shop-interface';
  
  let shopHTML = `
    <div class="shop-header">
      <h2>🛒 游戏商城</h2>
      <p>当前元宝: <span class="gold-amount">${gold}</span> 💰</p>
      <button onclick="hideShop()" class="close-shop">✖ 关闭</button>
    </div>
    <div class="shop-categories">
      <button onclick="filterShop('all')" class="category-btn active">全部</button>
      <button onclick="filterShop('health')" class="category-btn">生命</button>
      <button onclick="filterShop('weapon')" class="category-btn">武器</button>
      <button onclick="filterShop('skill')" class="category-btn">技能</button>
      <button onclick="filterShop('consumable')" class="category-btn">消耗品</button>
    </div>
    <div class="shop-items">
  `;
  
  Object.entries(shop.items).forEach(([itemId, item]) => {
    const canAfford = gold >= item.price;
    const alreadyOwned = (item.unlocks && 
      (skills[item.unlocks]?.unlocked || superWeapons[item.unlocks]?.unlocked));
    
    shopHTML += `
      <div class="shop-item" data-category="${item.category}">
        <div class="item-icon">${item.icon}</div>
        <div class="item-info">
          <h4>${item.name}</h4>
          <p>${item.description}</p>
          <div class="item-price">💰 ${item.price}</div>
        </div>
        <button 
          onclick="purchaseItem('${itemId}')" 
          class="purchase-btn ${canAfford && !alreadyOwned ? '' : 'disabled'}"
          ${!canAfford || alreadyOwned ? 'disabled' : ''}
        >
          ${alreadyOwned ? '已拥有' : canAfford ? '购买' : '金币不足'}
        </button>
      </div>
    `;
  });
  
  shopHTML += `</div>`;
  shopElement.innerHTML = shopHTML;
  
  document.querySelector('.game-container').appendChild(shopElement);
}

// 隐藏商城
function hideShop() {
  shop.isOpen = false;
  const shopElement = document.getElementById('shopInterface');
  if (shopElement) {
    shopElement.remove();
  }
}

// 筛选商城物品
function filterShop(category) {
  const items = document.querySelectorAll('.shop-item');
  const buttons = document.querySelectorAll('.category-btn');
  
  buttons.forEach(btn => btn.classList.remove('active'));
  event.target.classList.add('active');
  
  items.forEach(item => {
    if (category === 'all' || item.dataset.category === category) {
      item.style.display = 'flex';
    } else {
      item.style.display = 'none';
    }
  });
}

// 购买物品
function purchaseItem(itemId) {
  const item = shop.items[itemId];
  
  if (gold < item.price) {
    showNotification('元宝不足！');
    return;
  }
  
  // 检查是否已拥有
  if (item.unlocks && 
      (skills[item.unlocks]?.unlocked || superWeapons[item.unlocks]?.unlocked)) {
    showNotification('您已拥有此物品！');
    return;
  }
  
  // 扣除金币
  gold -= item.price;
  gameStats.totalGoldCollected -= item.price; // 更新统计
  
  // 应用物品效果
  switch(item.category) {
    case 'health':
      if (itemId === 'extraLife') {
        player.lives++;
        if (player2) player2.lives++;
      } else if (itemId === 'superHealth') {
        player.lives += 3;
        if (player2) player2.lives += 3;
      }
      break;
      
    case 'weapon':
      if (item.unlocks && superWeapons[item.unlocks]) {
        superWeapons[item.unlocks].unlocked = true;
        superWeapons[item.unlocks].available = true;
        if (itemId === 'missileWeapon') {
          superWeapons.missiles.count = superWeapons.missiles.maxCount;
        }
      }
      break;
      
    case 'skill':
      if (item.unlocks && skills[item.unlocks]) {
        skills[item.unlocks].unlocked = true;
      }
      break;
      
    case 'consumable':
      if (itemId === 'superBombs') {
        // 给玩家3个超级炸弹的使用次数
        hasSuperBomb = true;
        // 可以添加超级炸弹数量跟踪
      } else if (itemId === 'bombPack') {
        player.bombCount += 10;
        if (player2) player2.bombCount += 10;
      }
      break;
  }
  
  showNotification(`成功购买 ${item.name}！`);
  audioManager.play('item');
  
  // 刷新商城显示
  hideShop();
  showShop();
}

// 显示通知
function showNotification(message) {
  const notification = document.createElement('div');
  notification.textContent = message;
  notification.style.position = 'absolute';
  notification.style.top = '80px';
  notification.style.left = '50%';
  notification.style.transform = 'translateX(-50%)';
  notification.style.background = 'rgba(0, 0, 0, 0.8)';
  notification.style.color = 'white';
  notification.style.padding = '10px 20px';
  notification.style.borderRadius = '5px';
  notification.style.zIndex = '1002';
  notification.style.fontSize = '16px';
  
  document.querySelector('.game-container').appendChild(notification);
  
  setTimeout(() => {
    notification.remove();
  }, 3000);
}

// 更新技能和超级武器状态
function updateSkillsAndWeapons() {
  // 更新技能冷却和持续时间
  Object.values(skills).forEach(skill => {
    if (skill.active && skill.duration > 0) {
      skill.duration--;
      if (skill.duration <= 0) {
        skill.active = false;
      }
    }
    if (skill.cooldown > 0) {
      skill.cooldown--;
    }
  });
  
  // 更新超级武器冷却
  Object.values(superWeapons).forEach(weapon => {
    if (weapon.cooldown > 0) {
      weapon.cooldown--;
    }
    
    // 更新激光束充能
    if (weapon.charging && weapon.chargeTime > 0) {
      weapon.chargeTime--;
      if (weapon.chargeTime <= 0) {
        weapon.charging = false;
        weapon.available = true;
        showWeaponNotification('激光束充能完成！按Z键发射');
      }
    }
  });
}

// 更新导弹
function updateMissiles() {
  if (!window.missiles) window.missiles = [];
  
  for (let i = window.missiles.length - 1; i >= 0; i--) {
    const missile = window.missiles[i];
    missile.move();
    missile.draw();
    
    // 检查导弹是否超出屏幕或已失效
    if (!missile.active || missile.y < 0 || missile.y > canvas.height) {
      window.missiles.splice(i, 1);
    }
  }
}

// 更新等离子波
function updatePlasmaWaves() {
  const weapon = superWeapons.plasmaWave;
  
  for (let i = weapon.waves.length - 1; i >= 0; i--) {
    const wave = weapon.waves[i];
    wave.y -= wave.speed;
    
    // 绘制等离子波
    ctx.save();
    ctx.fillStyle = wave.color;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(wave.x, wave.y, wave.width, wave.height);
    
    // 添加发光效果
    ctx.shadowColor = wave.color;
    ctx.shadowBlur = 20;
    ctx.strokeStyle = wave.color;
    ctx.lineWidth = 3;
    ctx.strokeRect(wave.x, wave.y, wave.width, wave.height);
    ctx.restore();
    
    // 检查等离子波是否击中敌机
    for (let j = enemies.length - 1; j >= 0; j--) {
      const enemy = enemies[j];
      if (enemy.y < wave.y + wave.height && 
          enemy.y + enemy.height > wave.y) {
        // 击中敌机
        const isDead = enemy.takeDamage ? enemy.takeDamage(wave.damage) : true;
        if (isDead) {
          enemies.splice(j, 1);
          score += 150; // 等离子波击杀奖励
          createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
        }
      }
    }
    
    // 移除超出屏幕的等离子波
    if (wave.y + wave.height < 0) {
      weapon.waves.splice(i, 1);
    }
  }
}

// 绘制激光束
function drawLaserBeam(laser) {
  if (!laser.active) return;
  
  ctx.save();
  
  // 主激光束
  const gradient = ctx.createLinearGradient(laser.x, 0, laser.x + laser.width, 0);
  gradient.addColorStop(0, 'rgba(255, 0, 0, 0.3)');
  gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.8)');
  gradient.addColorStop(1, 'rgba(255, 0, 0, 0.3)');
  
  ctx.fillStyle = gradient;
  ctx.fillRect(laser.x, laser.y, laser.width, laser.height);
  
  // 外围发光效果
  ctx.shadowColor = '#ff0000';
  ctx.shadowBlur = 30;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(laser.x, laser.y, laser.width, laser.height);
  
  ctx.restore();
  
  // 更新激光束持续时间
  laser.duration--;
  if (laser.duration <= 0) {
    laser.active = false;
  }
}

// 预加载音频（保持兼容性）
function preloadAudio() {
  console.log('音效系统已加载（使用Web Audio API合成音效）');
}

// 调用预加载
preloadAudio();

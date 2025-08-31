// Enemy.js - 敌机类和Boss类
// 根据技术架构文档设计的敌机系统

class Enemy {
  constructor(x, y, type = 0, level = 1) {
    this.x = x !== undefined ? x : Math.random() * (canvas.width - 50);
    this.y = y !== undefined ? y : -50;
    this.level = level;
    this.type = type; // 0-6: 普通、快速、大型、射击型、追踪型、护盾型、分裂型
    
    // 基础属性
    this.width = 50;
    this.height = 50;
    this.speed = Math.random() * 3 + 1;
    this.health = 1;
    this.maxHealth = 1;
    
    // 攻击相关
    this.lastShot = 0;
    this.shootCooldown = 1000;
    
    // 特殊属性
    this.hasShield = false;
    this.shieldHealth = 0;
    this.maxShield = 0;
    this.hasSplit = false;
    this.color = null;
    
    this.setupEnemyType();
    this.loadImage();
  }
  
  setupEnemyType() {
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
  }
  
  setupNormalEnemy() {
    // 保持默认属性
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
    this.maxHealth = this.health;
  }
  
  setupShooterEnemy() {
    this.width = 45;
    this.height = 45;
    this.speed = Math.random() * 2 + 1.5;
    this.health = 2;
    this.maxHealth = 2;
    this.shootCooldown = 90; // 1.5秒射击一次
    this.color = '#ff6600';
  }
  
  setupSeekerEnemy() {
    this.width = 40;
    this.height = 40;
    this.speed = Math.random() * 1 + 2;
    this.health = 2;
    this.maxHealth = 2;
    this.seekSpeed = 0.02;
    this.color = '#ff0066';
  }
  
  setupShieldEnemy() {
    this.width = 60;
    this.height = 60;
    this.speed = Math.random() * 1 + 1;
    this.health = 4;
    this.maxHealth = 4;
    this.hasShield = true;
    this.shieldHealth = 2;
    this.maxShield = 2;
    this.color = '#0066ff';
  }
  
  setupSplitterEnemy() {
    this.width = 55;
    this.height = 55;
    this.speed = Math.random() * 1.5 + 1;
    this.health = 3;
    this.maxHealth = 3;
    this.hasSplit = false;
    this.color = '#9932cc';
  }
  
  loadImage() {
    this.image = new Image();
    const imageMap = {
      0: 'images/enemy-plane.svg',
      1: 'images/fast-enemy-plane.svg',
      2: 'images/big-enemy-plane.svg',
      3: 'images/enemy-plane.svg',
      4: 'images/fast-enemy-plane.svg',
      5: 'images/big-enemy-plane.svg',
      6: 'images/enemy-plane.svg'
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
    if (this.lastShot > 0) {
      this.lastShot--;
    }
  }
  
  moveSeeker() {
    // 追踪最近的玩家
    let targetPlayer = window.player1;
    if (window.gameMode === 'multiplayer' && window.player2) {
      const dist1 = Math.sqrt(Math.pow(this.x - window.player1.x, 2) + Math.pow(this.y - window.player1.y, 2));
      const dist2 = Math.sqrt(Math.pow(this.x - window.player2.x, 2) + Math.pow(this.y - window.player2.y, 2));
      if (dist2 < dist1) {
        targetPlayer = window.player2;
      }
    }
    
    const dx = targetPlayer.x + targetPlayer.width / 2 - (this.x + this.width / 2);
    const dy = targetPlayer.y - this.y;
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
    if (this.type === 3 && this.lastShot <= 0) { // 射击型敌机
      this.lastShot = this.shootCooldown;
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
        const smallEnemy = new Enemy(this.x + (i * 20) - 10, this.y, 1, this.level);
        splitEnemies.push(smallEnemy);
      }
      
      return splitEnemies;
    }
    return [];
  }
  
  // 受到伤害
  takeDamage(damage) {
    if (this.type === 5 && this.shieldHealth > 0) { // 护盾型敌机
      this.shieldHealth -= damage;
      if (this.shieldHealth <= 0) {
        this.health -= Math.abs(this.shieldHealth);
        this.shieldHealth = 0;
      }
    } else {
      this.health -= damage;
    }
    
    return this.health <= 0;
  }
  
  // 绘制敌机
  draw(ctx) {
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
    if (this.health > 1 || this.maxHealth > 1) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(this.x, this.y - 12, this.width, 6);
      ctx.fillStyle = 'red';
      ctx.fillRect(this.x, this.y - 12, this.width * (this.health / this.maxHealth), 6);
    }
    
    // 绘制护盾条
    if (this.type === 5 && this.shieldHealth > 0) {
      ctx.fillStyle = 'rgba(0, 100, 255, 0.7)';
      ctx.fillRect(this.x, this.y - 20, this.width, 4);
      ctx.fillStyle = 'cyan';
      ctx.fillRect(this.x, this.y - 20, this.width * (this.shieldHealth / this.maxShield), 4);
      
      // 护盾视觉效果
      ctx.strokeStyle = 'rgba(0, 200, 255, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width * 0.6, 0, Math.PI * 2);
      ctx.stroke();
    }
    
    // 追踪型敌机的追踪线
    if (this.type === 4 && window.player1) {
      let targetPlayer = window.player1;
      if (window.gameMode === 'multiplayer' && window.player2) {
        const dist1 = Math.sqrt(Math.pow(this.x - window.player1.x, 2) + Math.pow(this.y - window.player1.y, 2));
        const dist2 = Math.sqrt(Math.pow(this.x - window.player2.x, 2) + Math.pow(this.y - window.player2.y, 2));
        if (dist2 < dist1) {
          targetPlayer = window.player2;
        }
      }
      
      ctx.strokeStyle = 'rgba(255, 0, 100, 0.5)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(this.x + this.width / 2, this.y + this.height);
      ctx.lineTo(targetPlayer.x + targetPlayer.width / 2, targetPlayer.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    
    ctx.restore();
  }
  
  // 获取边界框（用于碰撞检测）
  getBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height
    };
  }
  
  // 获取分数值
  getScoreValue() {
    const baseScore = [10, 20, 50, 30, 25, 40, 35];
    return baseScore[this.type] || 10;
  }
}

// Boss类
class Boss {
  constructor(level) {
    this.width = 120;
    this.height = 120;
    this.x = canvas.width / 2 - this.width / 2;
    this.y = -this.height;
    this.targetY = 100;
    this.speed = 1 + level * 0.2;
    this.health = 20 + level * 5;
    this.maxHealth = this.health;
    this.level = level;
    this.phase = 1;
    
    // 攻击系统
    this.lastShot = 0;
    this.shootCooldown = Math.max(60 - level * 5, 20);
    
    // 移动系统
    this.movePattern = 0;
    this.moveTimer = 0;
    this.moveDirection = 1;
    
    // 加载Boss图像
    this.image = new Image();
    this.image.src = 'images/big-enemy-plane.svg';
  }
  
  move() {
    // 初始下降到目标位置
    if (this.y < this.targetY) {
      this.y += this.speed;
    } else {
      // 根据关卡选择不同的移动模式
      this.moveTimer++;
      
      if (this.level <= 3) {
        // 简单的左右移动
        this.x += this.speed * this.moveDirection;
        if (this.x <= 0 || this.x >= canvas.width - this.width) {
          this.moveDirection *= -1;
        }
      } else if (this.level <= 6) {
        // 左右移动加上小幅度上下移动
        this.x += this.speed * 1.2 * this.moveDirection;
        this.y += Math.sin(this.moveTimer / 20) * 2;
        if (this.x <= 0 || this.x >= canvas.width - this.width) {
          this.moveDirection *= -1;
        }
      } else {
        // 复杂的移动模式
        this.x += this.speed * 1.5 * this.moveDirection;
        this.y = this.targetY + Math.sin(this.moveTimer / 15) * 50;
        if (this.x <= 0 || this.x >= canvas.width - this.width) {
          this.moveDirection *= -1;
        }
      }
    }
    
    // 更新攻击冷却
    if (this.lastShot > 0) {
      this.lastShot--;
    }
  }
  
  attack() {
    if (this.lastShot <= 0) {
      this.lastShot = this.shootCooldown;
      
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
    }
    return [];
  }
  
  // 受到伤害
  takeDamage(damage) {
    this.health -= damage;
    
    // 阶段变化
    const healthPercent = this.health / this.maxHealth;
    if (healthPercent <= 0.5 && this.phase === 1) {
      this.phase = 2;
      this.shootCooldown = Math.max(this.shootCooldown * 0.7, 15); // 攻击更频繁
    }
    
    return this.health <= 0;
  }
  
  draw(ctx) {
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
    const healthPercent = this.health / this.maxHealth;
    ctx.fillStyle = healthPercent > 0.5 ? 'red' : (healthPercent > 0.25 ? 'orange' : 'yellow');
    ctx.fillRect(healthBarX, this.y - 18, healthBarWidth * healthPercent, 10);
    
    // Boss名称
    ctx.fillStyle = 'white';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`Boss Level ${this.level}`, this.x + this.width / 2, this.y - 25);
    
    // 阶段2的特殊效果
    if (this.phase === 2) {
      ctx.strokeStyle = 'red';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width * 0.7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  
  // 获取边界框（用于碰撞检测）
  getBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height
    };
  }
  
  // 获取分数值
  getScoreValue() {
    return this.level * 100;
  }
}

// 敌机子弹类
class EnemyBullet {
  constructor(x, y, angle = 0, fast = false) {
    this.x = x;
    this.y = y;
    this.width = 6;
    this.height = 12;
    this.speed = fast ? 6 : 4;
    this.angle = angle;
    this.damage = 1;
  }
  
  move() {
    this.y += this.speed;
    this.x += this.angle * 2;
  }
  
  draw(ctx) {
    ctx.fillStyle = '#ff4444';
    ctx.fillRect(this.x, this.y, this.width, this.height);
    
    // 绘制子弹尾部效果
    ctx.fillStyle = '#ff8888';
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x + this.width, this.y);
    ctx.lineTo(this.x + this.width / 2, this.y - 5);
    ctx.fill();
  }
  
  // 获取边界框（用于碰撞检测）
  getBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height
    };
  }
}

// 敌机生成器
class EnemySpawner {
  constructor() {
    this.spawnTimer = 0;
    this.spawnRate = 120; // 2秒
    this.maxEnemies = 10;
  }
  
  update(level, enemies) {
    this.spawnTimer++;
    
    // 根据关卡调整生成速度和最大数量
    const adjustedSpawnRate = Math.max(this.spawnRate - level * 5, 30);
    const adjustedMaxEnemies = Math.min(this.maxEnemies + Math.floor(level / 3), 20);
    
    if (this.spawnTimer >= adjustedSpawnRate && enemies.length < adjustedMaxEnemies) {
      this.spawnTimer = 0;
      return this.spawnEnemy(level);
    }
    
    return null;
  }
  
  spawnEnemy(level) {
    // 根据关卡决定敌机类型概率
    let type = 0;
    const random = Math.random();
    
    if (level >= 8 && random < 0.05) {
      type = 6; // 分裂型
    } else if (level >= 7 && random < 0.08) {
      type = 5; // 护盾型
    } else if (level >= 5 && random < 0.15) {
      type = 4; // 追踪型
    } else if (level >= 3 && random < 0.1) {
      type = 3; // 射击型
    } else if (random < 0.3) {
      type = 2; // 大型
    } else if (random < 0.6) {
      type = 1; // 快速
    } else {
      type = 0; // 普通
    }
    
    return new Enemy(undefined, undefined, type, level);
  }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Enemy, Boss, EnemyBullet, EnemySpawner };
} else {
  window.Enemy = Enemy;
  window.Boss = Boss;
  window.EnemyBullet = EnemyBullet;
  window.EnemySpawner = EnemySpawner;
}
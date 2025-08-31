// Player.js - 玩家类和相关功能
// 根据技术架构文档设计的玩家系统

class Player {
  constructor(x, y, isPlayer2 = false) {
    this.x = x || (isPlayer2 ? canvas.width / 4 : canvas.width * 3 / 4);
    this.y = y || canvas.height - 60;
    this.width = 40;
    this.height = 40;
    this.speed = 5;
    this.lives = 3;
    this.health = 1;
    this.maxHealth = 1;
    this.score = 0;
    this.bombs = 3;
    this.isPlayer2 = isPlayer2;
    
    // 状态管理
    this.invulnerable = false;
    this.invulnerabilityTime = 0;
    this.shield = false;
    this.shieldTime = 0;
    this.rapidFire = false;
    this.rapidFireTime = 0;
    this.magnetField = false;
    this.magnetFieldTime = 0;
    
    // 射击相关
    this.lastShot = 0;
    this.shootCooldown = 200;
    
    // 炮弹系统
    this.bombCount = 30;
    this.bombCooldown = 0;
    
    // 视觉效果
    this.color = isPlayer2 ? '#00ff88' : '#ffffff';
    
    // 加载玩家飞机图像
    this.image = new Image();
    this.image.src = 'images/player-plane.svg';
  }
  
  // 移动控制
  move(dx, dy) {
    if (this.x + dx >= 0 && this.x + dx <= canvas.width - this.width) {
      this.x += dx;
    }
    if (this.y + dy >= 0 && this.y + dy <= canvas.height - this.height) {
      this.y += dy;
    }
  }
  
  // 向左移动
  moveLeft() {
    this.x = Math.max(0, this.x - this.speed);
  }
  
  // 向右移动
  moveRight() {
    this.x = Math.min(canvas.width - this.width, this.x + this.speed);
  }
  
  // 向上移动
  moveUp() {
    this.y = Math.max(0, this.y - this.speed);
  }
  
  // 向下移动
  moveDown() {
    this.y = Math.min(canvas.height - this.height, this.y + this.speed);
  }
  
  // 射击
  shoot() {
    const now = Date.now();
    const cooldown = this.rapidFire ? this.shootCooldown / 2 : this.shootCooldown;
    
    if (now - this.lastShot >= cooldown) {
      this.lastShot = now;
      const owner = this.isPlayer2 ? 'player2' : 'player1';
      
      // 根据武器等级创建不同的子弹
      const bullets = [];
      const centerX = this.x + this.width / 2;
      const centerY = this.y;
      
      // 基础子弹
      bullets.push(new Bullet(centerX - 2, centerY, 0, owner));
      
      // 散射子弹（根据武器等级）
      if (window.weapons && window.weapons.spread > 1) {
        for (let i = 1; i < window.weapons.spread; i++) {
          bullets.push(new Bullet(centerX - 2, centerY, -i * 0.5, owner));
          bullets.push(new Bullet(centerX - 2, centerY, i * 0.5, owner));
        }
      }
      
      return bullets;
    }
    return [];
  }
  
  // 发射炮弹
  shootBomb() {
    if (this.bombCount > 0 && this.bombCooldown <= 0) {
      this.bombCount--;
      this.bombCooldown = 180; // 3秒冷却时间
      return new Bomb(this.x + this.width / 2 - 25, this.y - 50, this.isPlayer2 ? 'player2' : 'player1');
    }
    return null;
  }
  
  // 发射炮弹（别名）
  fireBomb() {
    return this.shootBomb();
  }
  
  // 使用技能
  useSkill(skillName) {
    const now = Date.now();
    
    switch (skillName) {
      case 'timeControl':
        if (window.skills && window.skills.timeControl.cooldownRemaining <= 0) {
          window.skills.timeControl.lastUsed = now;
          // 时间减缓效果
          window.gameSpeed = 0.5;
          setTimeout(() => {
            window.gameSpeed = 1;
          }, 5000);
          return true;
        }
        break;
        
      case 'energyShield':
        if (window.skills && window.skills.energyShield.cooldownRemaining <= 0) {
          window.skills.energyShield.lastUsed = now;
          this.shield = true;
          this.shieldTime = 300; // 5秒护盾
          return true;
        }
        break;
        
      case 'rapidFire':
        if (window.skills && window.skills.rapidFire.cooldownRemaining <= 0) {
          window.skills.rapidFire.lastUsed = now;
          this.rapidFire = true;
          this.rapidFireTime = 600; // 10秒快速射击
          return true;
        }
        break;
        
      case 'magnetField':
        if (window.skills && window.skills.magnetField.cooldownRemaining <= 0) {
          window.skills.magnetField.lastUsed = now;
          this.magnetField = true;
          this.magnetFieldTime = 480; // 8秒磁场
          return true;
        }
        break;
    }
    return false;
  }
  
  // 更新状态
  update() {
    // 更新无敌状态
    if (this.invulnerable) {
      this.invulnerabilityTime--;
      if (this.invulnerabilityTime <= 0) {
        this.invulnerable = false;
      }
    }
    
    // 更新护盾状态
    if (this.shieldTime > 0) {
      this.shieldTime--;
      if (this.shieldTime <= 0) {
        this.shield = false;
      }
    }
    
    // 更新快速射击状态
    if (this.rapidFireTime > 0) {
      this.rapidFireTime--;
      if (this.rapidFireTime <= 0) {
        this.rapidFire = false;
      }
    }
    
    // 更新磁场状态
    if (this.magnetFieldTime > 0) {
      this.magnetFieldTime--;
      if (this.magnetFieldTime <= 0) {
        this.magnetField = false;
      }
    }
    
    // 更新炮弹冷却时间
    if (this.bombCooldown > 0) {
      this.bombCooldown--;
    }
  }
  
  // 受到伤害
  takeDamage(damage = 1) {
    if (this.invulnerable || this.shield) {
      return false; // 无敌或有护盾时不受伤害
    }
    
    this.health -= damage;
    if (this.health <= 0) {
      this.health = 0;
      this.lives--;
      if (this.lives > 0) {
        this.health = this.maxHealth; // 重置生命值
      }
    }
    this.setInvincible(120); // 2秒无敌时间
    return true;
  }
  
  // 设置无敌状态
  setInvincible(duration) {
    this.invulnerable = true;
    this.invulnerabilityTime = duration;
  }
  
  // 绘制玩家
  draw(ctx) {
    ctx.save();
    
    // 绘制飞机图像
    if (this.invulnerable && Math.floor(Date.now() / 100) % 2 === 0) {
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
    if (this.invulnerable) {
      ctx.strokeStyle = '#00ffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width * 0.7, 0, Math.PI * 2);
      ctx.stroke();
    }
    
    // 如果有护盾，绘制护盾效果
    if (this.shield) {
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
    
    // 磁场效果
    if (this.magnetField) {
      ctx.beginPath();
      ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width * 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 0, 0.5)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 10]);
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
  
  // 重置玩家状态
  reset() {
    this.lives = 3;
    this.health = this.maxHealth;
    this.score = 0;
    this.bombs = 3;
    this.bombCount = 30;
    this.invulnerable = false;
    this.invulnerabilityTime = 0;
    this.shield = false;
    this.shieldTime = 0;
    this.rapidFire = false;
    this.rapidFireTime = 0;
    this.magnetField = false;
    this.magnetFieldTime = 0;
    this.bombCooldown = 0;
    this.lastShot = 0;
  }
}

// 导出Player类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Player;
} else {
  window.Player = Player;
}
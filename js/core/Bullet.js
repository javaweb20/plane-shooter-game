// Bullet.js - 子弹和炮弹类
// 根据技术架构文档设计的弹药系统

class Bullet {
  constructor(x, y, angle = 0, owner = 'player1') {
    this.x = x;
    this.y = y;
    this.width = 4;
    this.height = 10;
    this.speed = 7;
    this.angle = angle; // 散射角度
    this.owner = owner; // 'player1' | 'player2' | 'enemy'
    this.hasHit = false; // 是否已命中（用于穿透）
    
    // 从武器系统获取属性
    this.damage = window.weapons ? window.weapons.damage : 1;
    this.piercing = window.weapons ? window.weapons.penetration : false;
  }
  
  move() {
    this.y -= this.speed;
    this.x += this.angle * 2; // 根据角度移动
  }
  
  draw(ctx) {
    // 根据武器等级改变子弹颜色
    let color = 'yellow';
    if (this.damage > 2) color = '#ff6600';
    if (this.damage > 4) color = '#ff0066';
    if (this.piercing) color = '#9932cc';
    
    // 绘制子弹
    ctx.fillStyle = color;
    ctx.fillRect(this.x, this.y, this.width, this.height);
    
    // 绘制子弹尾部火焰效果
    ctx.fillStyle = this.piercing ? '#8a2be2' : 'orange';
    ctx.beginPath();
    ctx.moveTo(this.x, this.y + this.height);
    ctx.lineTo(this.x + this.width, this.y + this.height);
    ctx.lineTo(this.x + this.width / 2, this.y + this.height + 5);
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
  
  // 检查是否超出屏幕
  isOffScreen() {
    return this.y < -this.height || this.y > canvas.height + this.height ||
           this.x < -this.width || this.x > canvas.width + this.width;
  }
  
  // 重置子弹（用于对象池）
  reset(x, y, angle = 0, owner = 'player1') {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.owner = owner;
    this.hasHit = false;
    this.damage = window.weapons ? window.weapons.damage : 1;
    this.piercing = window.weapons ? window.weapons.penetration : false;
  }
}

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
    this.damage = 5; // 炮弹伤害
    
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
    if (this.exploded) return;
    
    this.exploded = true;
    
    // 播放爆炸音效
    if (window.AudioManager) {
      window.AudioManager.playSound('explosion');
    }
    
    // 创建爆炸效果
    this.createExplosionEffect();
  }
  
  createExplosionEffect() {
    const explosion = document.createElement('div');
    explosion.className = 'explosion';
    explosion.style.position = 'absolute';
    explosion.style.left = `${this.x + this.width / 2 - 100}px`;
    explosion.style.top = `${this.y + this.height / 2 - 100}px`;
    explosion.style.width = '200px';
    explosion.style.height = '200px';
    explosion.style.pointerEvents = 'none';
    explosion.style.zIndex = '10';
    
    // 使用大型爆炸效果
    explosion.innerHTML = `
      <img src="images/bomb-explosion.svg" width="200" height="200" style="animation: explode 0.5s forwards;">
    `;
    
    const gameContainer = document.querySelector('.game-container') || document.body;
    gameContainer.appendChild(explosion);
    
    // 定时移除爆炸元素
    setTimeout(() => {
      if (explosion.parentNode) {
        explosion.parentNode.removeChild(explosion);
      }
    }, 500);
  }
  
  draw(ctx) {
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
  
  // 检查是否击中目标
  checkHit(target) {
    if (this.exploded) {
      // 计算目标中心点到爆炸中心的距离
      const dx = (target.x + target.width / 2) - (this.x + this.width / 2);
      const dy = (target.y + target.height / 2) - (this.y + this.height / 2);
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
  
  // 获取边界框（用于碰撞检测）
  getBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height
    };
  }
  
  // 检查是否超出屏幕
  isOffScreen() {
    return !this.exploded && (this.y < -this.height || this.y > canvas.height + this.height);
  }
}

// 追踪导弹类
class HomingMissile {
  constructor(x, y, owner = 'player1') {
    this.x = x;
    this.y = y;
    this.width = 8;
    this.height = 20;
    this.speed = 4;
    this.owner = owner;
    this.damage = 3;
    this.target = null;
    this.turnSpeed = 0.1;
    this.angle = -Math.PI / 2; // 初始向上
    this.lifeTime = 600; // 10秒生命周期
    this.hasExploded = false;
    
    // 寻找最近的敌机作为目标
    this.findTarget();
  }
  
  findTarget() {
    if (!window.enemies || window.enemies.length === 0) return;
    
    let closestDistance = Infinity;
    let closestEnemy = null;
    
    window.enemies.forEach(enemy => {
      const distance = Math.sqrt(
        Math.pow(enemy.x - this.x, 2) + Math.pow(enemy.y - this.y, 2)
      );
      if (distance < closestDistance) {
        closestDistance = distance;
        closestEnemy = enemy;
      }
    });
    
    this.target = closestEnemy;
  }
  
  move() {
    this.lifeTime--;
    
    // 如果目标不存在或已死亡，寻找新目标
    if (!this.target || !window.enemies.includes(this.target)) {
      this.findTarget();
    }
    
    // 追踪目标
    if (this.target) {
      const targetX = this.target.x + this.target.width / 2;
      const targetY = this.target.y + this.target.height / 2;
      
      const desiredAngle = Math.atan2(targetY - this.y, targetX - this.x);
      
      // 平滑转向
      let angleDiff = desiredAngle - this.angle;
      while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
      while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;
      
      this.angle += angleDiff * this.turnSpeed;
    }
    
    // 移动
    this.x += Math.cos(this.angle) * this.speed;
    this.y += Math.sin(this.angle) * this.speed;
  }
  
  draw(ctx) {
    ctx.save();
    
    // 移动到导弹中心
    ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
    ctx.rotate(this.angle + Math.PI / 2);
    
    // 绘制导弹
    ctx.fillStyle = '#ff6600';
    ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
    
    // 绘制导弹头部
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.moveTo(0, -this.height / 2);
    ctx.lineTo(-this.width / 2, -this.height / 2 + 5);
    ctx.lineTo(this.width / 2, -this.height / 2 + 5);
    ctx.fill();
    
    // 绘制尾焰
    ctx.fillStyle = '#ffaa00';
    ctx.beginPath();
    ctx.moveTo(-this.width / 4, this.height / 2);
    ctx.lineTo(this.width / 4, this.height / 2);
    ctx.lineTo(0, this.height / 2 + 10);
    ctx.fill();
    
    ctx.restore();
    
    // 绘制追踪线（调试用）
    if (this.target) {
      ctx.strokeStyle = 'rgba(255, 100, 0, 0.3)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(this.x + this.width / 2, this.y + this.height / 2);
      ctx.lineTo(this.target.x + this.target.width / 2, this.target.y + this.target.height / 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  
  // 爆炸
  explode() {
    if (this.hasExploded) return;
    
    this.hasExploded = true;
    
    // 创建小型爆炸效果
    if (window.createExplosion) {
      window.createExplosion(this.x, this.y);
    }
    
    // 播放爆炸音效
    if (window.AudioManager) {
      window.AudioManager.playSound('hit');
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
  
  // 检查是否应该移除
  shouldRemove() {
    return this.hasExploded || this.lifeTime <= 0 || this.isOffScreen();
  }
  
  // 检查是否超出屏幕
  isOffScreen() {
    return this.x < -this.width || this.x > canvas.width + this.width ||
           this.y < -this.height || this.y > canvas.height + this.height;
  }
}

// 子弹对象池
class BulletPool {
  constructor(maxSize = 100) {
    this.pool = [];
    this.maxSize = maxSize;
  }
  
  get() {
    if (this.pool.length > 0) {
      return this.pool.pop();
    }
    return new Bullet(0, 0);
  }
  
  release(bullet) {
    if (this.pool.length < this.maxSize) {
      this.pool.push(bullet);
    }
  }
  
  clear() {
    this.pool = [];
  }
}

// 粒子效果类（用于子弹击中效果）
class Particle {
  constructor(x, y, color = '#ffff00') {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 6;
    this.vy = (Math.random() - 0.5) * 6;
    this.life = 30;
    this.maxLife = 30;
    this.color = color;
    this.size = Math.random() * 3 + 1;
  }
  
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.1; // 重力
    this.life--;
  }
  
  draw(ctx) {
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

// 创建击中粒子效果
function createHitParticles(x, y, color = '#ffff00', count = 5) {
  const particles = [];
  for (let i = 0; i < count; i++) {
    particles.push(new Particle(x, y, color));
  }
  return particles;
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Bullet, Bomb, HomingMissile, BulletPool, Particle, createHitParticles };
} else {
  window.Bullet = Bullet;
  window.Bomb = Bomb;
  window.HomingMissile = HomingMissile;
  window.BulletPool = BulletPool;
  window.Particle = Particle;
  window.createHitParticles = createHitParticles;
}
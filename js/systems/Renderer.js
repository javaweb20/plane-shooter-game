// Renderer.js - 渲染系统
// 根据技术架构文档设计的渲染系统

class Renderer {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.particles = [];
    this.explosions = [];
    this.backgroundStars = [];
    this.backgroundOffset = 0;
    this.shakeIntensity = 0;
    this.shakeDecay = 0.9;
    
    // 渲染设置
    this.enableParticles = true;
    this.enableShake = true;
    this.enableBloom = true;
    this.particlePool = [];
    
    // 初始化背景星星
    this.initializeStars();
    
    // 加载渲染设置
    this.loadRenderSettings();
  }
  
  // 初始化背景星星
  initializeStars() {
    for (let i = 0; i < 100; i++) {
      this.backgroundStars.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        size: Math.random() * 2 + 1,
        speed: Math.random() * 2 + 1,
        opacity: Math.random() * 0.8 + 0.2
      });
    }
  }
  
  // 清除画布
  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
  
  // 绘制背景
  drawBackground() {
    // 绘制渐变背景
    const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
    gradient.addColorStop(0, '#000011');
    gradient.addColorStop(0.5, '#000033');
    gradient.addColorStop(1, '#000055');
    
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    // 绘制移动的星星
    this.drawStars();
  }
  
  // 绘制星星
  drawStars() {
    this.ctx.save();
    
    this.backgroundStars.forEach(star => {
      this.ctx.globalAlpha = star.opacity;
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      this.ctx.fill();
      
      // 移动星星
      star.y += star.speed;
      if (star.y > this.canvas.height) {
        star.y = -star.size;
        star.x = Math.random() * this.canvas.width;
      }
    });
    
    this.ctx.restore();
  }
  
  // 绘制玩家
  drawPlayer(player) {
    this.ctx.save();
    
    // 应用屏幕震动
    if (this.shakeIntensity > 0) {
      const shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      const shakeY = (Math.random() - 0.5) * this.shakeIntensity;
      this.ctx.translate(shakeX, shakeY);
      this.shakeIntensity *= this.shakeDecay;
    }
    
    // 绘制护盾效果
    if (player.shield) {
      this.drawShieldEffect(player);
    }
    
    // 绘制磁场效果
    if (player.magnetField) {
      this.drawMagnetFieldEffect(player);
    }
    
    // 绘制玩家飞机
    this.ctx.fillStyle = player.isPlayer2 ? '#00ff00' : '#0099ff';
    
    // 绘制飞机主体
    this.ctx.beginPath();
    this.ctx.moveTo(player.x + player.width / 2, player.y);
    this.ctx.lineTo(player.x, player.y + player.height);
    this.ctx.lineTo(player.x + player.width / 4, player.y + player.height * 0.8);
    this.ctx.lineTo(player.x + player.width * 0.75, player.y + player.height * 0.8);
    this.ctx.lineTo(player.x + player.width, player.y + player.height);
    this.ctx.closePath();
    this.ctx.fill();
    
    // 绘制飞机翅膀
    this.ctx.fillStyle = player.isPlayer2 ? '#00cc00' : '#0077cc';
    this.ctx.fillRect(player.x + player.width * 0.1, player.y + player.height * 0.3, player.width * 0.8, player.height * 0.2);
    
    // 绘制引擎尾焰
    if (player.thrust) {
      this.drawThrustEffect(player);
    }
    
    // 绘制无敌闪烁效果
    if (player.invulnerable && Math.floor(Date.now() / 100) % 2) {
      this.ctx.globalAlpha = 0.5;
      this.ctx.fillStyle = '#ffffff';
      this.ctx.fillRect(player.x, player.y, player.width, player.height);
    }
    
    this.ctx.restore();
  }
  
  // 绘制护盾效果
  drawShieldEffect(player) {
    const centerX = player.x + player.width / 2;
    const centerY = player.y + player.height / 2;
    const radius = Math.max(player.width, player.height) * 0.8;
    
    this.ctx.save();
    this.ctx.globalAlpha = 0.6;
    
    // 创建径向渐变
    const gradient = this.ctx.createRadialGradient(centerX, centerY, radius * 0.5, centerX, centerY, radius);
    gradient.addColorStop(0, 'rgba(0, 255, 255, 0.8)');
    gradient.addColorStop(1, 'rgba(0, 255, 255, 0)');
    
    this.ctx.fillStyle = gradient;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    this.ctx.fill();
    
    // 绘制护盾边框
    this.ctx.strokeStyle = '#00ffff';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([5, 5]);
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    this.ctx.stroke();
    this.ctx.setLineDash([]);
    
    this.ctx.restore();
  }
  
  // 绘制磁场效果
  drawMagnetFieldEffect(player) {
    const centerX = player.x + player.width / 2;
    const centerY = player.y + player.height / 2;
    const time = Date.now() * 0.01;
    
    this.ctx.save();
    this.ctx.globalAlpha = 0.4;
    this.ctx.strokeStyle = '#ff00ff';
    this.ctx.lineWidth = 1;
    
    // 绘制磁场线
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + time;
      const radius1 = 30 + Math.sin(time + i) * 10;
      const radius2 = 60 + Math.sin(time + i + 1) * 15;
      
      const x1 = centerX + Math.cos(angle) * radius1;
      const y1 = centerY + Math.sin(angle) * radius1;
      const x2 = centerX + Math.cos(angle) * radius2;
      const y2 = centerY + Math.sin(angle) * radius2;
      
      this.ctx.beginPath();
      this.ctx.moveTo(x1, y1);
      this.ctx.lineTo(x2, y2);
      this.ctx.stroke();
    }
    
    this.ctx.restore();
  }
  
  // 绘制引擎尾焰
  drawThrustEffect(player) {
    this.ctx.save();
    
    const thrustX = player.x + player.width / 2;
    const thrustY = player.y + player.height;
    const thrustLength = 20 + Math.random() * 10;
    
    // 创建尾焰渐变
    const gradient = this.ctx.createLinearGradient(thrustX, thrustY, thrustX, thrustY + thrustLength);
    gradient.addColorStop(0, player.isPlayer2 ? '#00ff00' : '#0099ff');
    gradient.addColorStop(0.5, '#ffaa00');
    gradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
    
    this.ctx.fillStyle = gradient;
    this.ctx.beginPath();
    this.ctx.moveTo(thrustX, thrustY);
    this.ctx.lineTo(thrustX - 8, thrustY + thrustLength);
    this.ctx.lineTo(thrustX + 8, thrustY + thrustLength);
    this.ctx.closePath();
    this.ctx.fill();
    
    this.ctx.restore();
  }
  
  // 绘制敌机
  drawEnemy(enemy) {
    this.ctx.save();
    
    // 根据敌机类型选择颜色
    const colors = {
      1: '#ff4444', // 基础敌机
      2: '#ff8844', // 快速敌机
      3: '#44ff44', // 坦克敌机
      4: '#4444ff', // 射击敌机
      5: '#ff44ff', // 追踪敌机
      6: '#ffff44', // 爆炸敌机
      7: '#44ffff'  // 精英敌机
    };
    
    this.ctx.fillStyle = colors[enemy.type] || '#ff4444';
    
    // 绘制敌机主体
    this.ctx.beginPath();
    this.ctx.moveTo(enemy.x + enemy.width / 2, enemy.y + enemy.height);
    this.ctx.lineTo(enemy.x, enemy.y);
    this.ctx.lineTo(enemy.x + enemy.width / 4, enemy.y + enemy.height * 0.2);
    this.ctx.lineTo(enemy.x + enemy.width * 0.75, enemy.y + enemy.height * 0.2);
    this.ctx.lineTo(enemy.x + enemy.width, enemy.y);
    this.ctx.closePath();
    this.ctx.fill();
    
    // 绘制生命值条
    if (enemy.maxHealth > 1) {
      this.drawHealthBar(enemy);
    }
    
    this.ctx.restore();
  }
  
  // 绘制Boss
  drawBoss(boss) {
    this.ctx.save();
    
    // Boss特殊渲染
    this.ctx.fillStyle = '#ff0000';
    this.ctx.strokeStyle = '#ffff00';
    this.ctx.lineWidth = 2;
    
    // 绘制Boss主体
    this.ctx.fillRect(boss.x, boss.y, boss.width, boss.height);
    this.ctx.strokeRect(boss.x, boss.y, boss.width, boss.height);
    
    // 绘制Boss装饰
    this.ctx.fillStyle = '#ffaa00';
    this.ctx.fillRect(boss.x + boss.width * 0.2, boss.y + boss.height * 0.3, boss.width * 0.6, boss.height * 0.4);
    
    // 绘制Boss生命值条
    this.drawBossHealthBar(boss);
    
    this.ctx.restore();
  }
  
  // 绘制生命值条
  drawHealthBar(entity) {
    const barWidth = entity.width;
    const barHeight = 4;
    const barX = entity.x;
    const barY = entity.y - 8;
    
    // 背景
    this.ctx.fillStyle = '#333333';
    this.ctx.fillRect(barX, barY, barWidth, barHeight);
    
    // 生命值
    const healthPercent = entity.health / entity.maxHealth;
    const healthColor = healthPercent > 0.6 ? '#00ff00' : healthPercent > 0.3 ? '#ffff00' : '#ff0000';
    
    this.ctx.fillStyle = healthColor;
    this.ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
    
    // 边框
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(barX, barY, barWidth, barHeight);
  }
  
  // 绘制Boss生命值条
  drawBossHealthBar(boss) {
    const barWidth = this.canvas.width * 0.8;
    const barHeight = 20;
    const barX = (this.canvas.width - barWidth) / 2;
    const barY = 20;
    
    // 背景
    this.ctx.fillStyle = '#333333';
    this.ctx.fillRect(barX, barY, barWidth, barHeight);
    
    // 生命值
    const healthPercent = boss.health / boss.maxHealth;
    const gradient = this.ctx.createLinearGradient(barX, barY, barX + barWidth, barY);
    gradient.addColorStop(0, '#ff0000');
    gradient.addColorStop(0.5, '#ff8800');
    gradient.addColorStop(1, '#ffff00');
    
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
    
    // 边框
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(barX, barY, barWidth, barHeight);
    
    // Boss名称
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = '16px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('BOSS', this.canvas.width / 2, barY - 5);
  }
  
  // 绘制子弹
  drawBullet(bullet) {
    this.ctx.save();
    
    // 根据子弹所有者设置颜色
    if (bullet.owner === 'player1') {
      this.ctx.fillStyle = '#00ffff';
    } else if (bullet.owner === 'player2') {
      this.ctx.fillStyle = '#00ff00';
    } else {
      this.ctx.fillStyle = '#ff4444';
    }
    
    // 绘制子弹尾迹
    if (this.enableBloom) {
      this.ctx.shadowColor = this.ctx.fillStyle;
      this.ctx.shadowBlur = 10;
    }
    
    this.ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
    
    this.ctx.restore();
  }
  
  // 绘制炮弹
  drawBomb(bomb) {
    this.ctx.save();
    
    this.ctx.fillStyle = '#ffaa00';
    this.ctx.strokeStyle = '#ff4400';
    this.ctx.lineWidth = 2;
    
    // 绘制炮弹
    this.ctx.beginPath();
    this.ctx.arc(bomb.x + bomb.width / 2, bomb.y + bomb.height / 2, bomb.width / 2, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.stroke();
    
    // 绘制爆炸范围预览
    if (bomb.showRange) {
      this.ctx.globalAlpha = 0.3;
      this.ctx.strokeStyle = '#ff0000';
      this.ctx.setLineDash([5, 5]);
      this.ctx.beginPath();
      this.ctx.arc(bomb.x + bomb.width / 2, bomb.y + bomb.height / 2, bomb.explosionRadius, 0, Math.PI * 2);
      this.ctx.stroke();
      this.ctx.setLineDash([]);
    }
    
    this.ctx.restore();
  }
  
  // 绘制爆炸效果
  drawExplosion(explosion) {
    this.ctx.save();
    
    const progress = explosion.frame / explosion.maxFrames;
    const radius = explosion.radius * (1 + progress * 2);
    const alpha = 1 - progress;
    
    // 创建爆炸渐变
    const gradient = this.ctx.createRadialGradient(
      explosion.x, explosion.y, 0,
      explosion.x, explosion.y, radius
    );
    gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    gradient.addColorStop(0.3, `rgba(255, 200, 0, ${alpha * 0.8})`);
    gradient.addColorStop(0.6, `rgba(255, 100, 0, ${alpha * 0.6})`);
    gradient.addColorStop(1, `rgba(255, 0, 0, 0)`);
    
    this.ctx.fillStyle = gradient;
    this.ctx.beginPath();
    this.ctx.arc(explosion.x, explosion.y, radius, 0, Math.PI * 2);
    this.ctx.fill();
    
    explosion.frame++;
    
    this.ctx.restore();
  }
  
  // 绘制粒子效果
  drawParticles() {
    if (!this.enableParticles) return;
    
    this.ctx.save();
    
    this.particles.forEach((particle, index) => {
      const alpha = particle.life / particle.maxLife;
      this.ctx.globalAlpha = alpha;
      this.ctx.fillStyle = particle.color;
      
      this.ctx.beginPath();
      this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      this.ctx.fill();
      
      // 更新粒子
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.life--;
      
      // 移除死亡粒子
      if (particle.life <= 0) {
        this.particles.splice(index, 1);
      }
    });
    
    this.ctx.restore();
  }
  
  // 创建粒子效果
  createParticles(x, y, count = 10, color = '#ffffff') {
    if (!this.enableParticles) return;
    
    for (let i = 0; i < count; i++) {
      const particle = {
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 10,
        size: Math.random() * 3 + 1,
        life: Math.random() * 30 + 30,
        maxLife: 60,
        color: color
      };
      
      this.particles.push(particle);
    }
  }
  
  // 创建爆炸效果
  createExplosion(x, y, radius = 30) {
    const explosion = {
      x: x,
      y: y,
      radius: radius,
      frame: 0,
      maxFrames: 30
    };
    
    this.explosions.push(explosion);
    
    // 创建爆炸粒子
    this.createParticles(x, y, 20, '#ff8800');
    
    // 屏幕震动
    this.addScreenShake(radius / 5);
  }
  
  // 添加屏幕震动
  addScreenShake(intensity) {
    if (this.enableShake) {
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    }
  }
  
  // 更新渲染系统
  update() {
    // 更新爆炸效果
    this.explosions = this.explosions.filter(explosion => {
      return explosion.frame < explosion.maxFrames;
    });
    
    // 限制粒子数量
    if (this.particles.length > 500) {
      this.particles.splice(0, this.particles.length - 500);
    }
  }
  
  // 绘制UI元素
  drawUI(gameState) {
    this.ctx.save();
    
    // 绘制分数
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = '20px Arial';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(`Score: ${gameState.score}`, 10, 30);
    
    // 绘制关卡
    this.ctx.fillText(`Level: ${gameState.level}`, 10, 60);
    
    // 绘制生命值
    this.ctx.fillText(`Lives: ${gameState.lives}`, 10, 90);
    
    // 绘制元宝
    if (gameState.coins !== undefined) {
      this.ctx.fillText(`Coins: ${gameState.coins}`, 10, 120);
    }
    
    // 绘制双人模式信息
    if (gameState.isMultiplayer) {
      this.ctx.textAlign = 'right';
      this.ctx.fillText(`P2 Score: ${gameState.player2Score}`, this.canvas.width - 10, 30);
      this.ctx.fillText(`P2 Lives: ${gameState.player2Lives}`, this.canvas.width - 10, 60);
    }
    
    this.ctx.restore();
  }
  
  // 绘制技能冷却UI
  drawSkillCooldowns(skillStatus) {
    const skillNames = Object.keys(skillStatus);
    const skillSize = 40;
    const skillSpacing = 50;
    const startX = this.canvas.width - (skillNames.length * skillSpacing) - 10;
    const startY = this.canvas.height - 60;
    
    this.ctx.save();
    
    skillNames.forEach((skillName, index) => {
      const skill = skillStatus[skillName];
      if (!skill.unlocked) return;
      
      const x = startX + index * skillSpacing;
      const y = startY;
      
      // 绘制技能背景
      this.ctx.fillStyle = skill.ready ? '#00ff00' : '#666666';
      this.ctx.fillRect(x, y, skillSize, skillSize);
      
      // 绘制冷却进度
      if (!skill.ready) {
        this.ctx.fillStyle = '#ff0000';
        const cooldownHeight = skillSize * (1 - skill.percentage);
        this.ctx.fillRect(x, y, skillSize, cooldownHeight);
      }
      
      // 绘制技能边框
      this.ctx.strokeStyle = '#ffffff';
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(x, y, skillSize, skillSize);
      
      // 绘制技能名称
      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = '10px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(skillName.substring(0, 4), x + skillSize / 2, y + skillSize + 15);
    });
    
    this.ctx.restore();
  }
  
  // 设置渲染选项
  setRenderOption(option, value) {
    switch (option) {
      case 'particles':
        this.enableParticles = value;
        break;
      case 'shake':
        this.enableShake = value;
        break;
      case 'bloom':
        this.enableBloom = value;
        break;
    }
    this.saveRenderSettings();
  }
  
  // 保存渲染设置
  saveRenderSettings() {
    const settings = {
      enableParticles: this.enableParticles,
      enableShake: this.enableShake,
      enableBloom: this.enableBloom
    };
    localStorage.setItem('planeShooterRenderSettings', JSON.stringify(settings));
  }
  
  // 加载渲染设置
  loadRenderSettings() {
    const savedSettings = localStorage.getItem('planeShooterRenderSettings');
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      this.enableParticles = settings.enableParticles !== undefined ? settings.enableParticles : true;
      this.enableShake = settings.enableShake !== undefined ? settings.enableShake : true;
      this.enableBloom = settings.enableBloom !== undefined ? settings.enableBloom : true;
    }
  }
  
  // 重置渲染设置
  resetRenderSettings() {
    this.enableParticles = true;
    this.enableShake = true;
    this.enableBloom = true;
    this.saveRenderSettings();
  }
  
  // 获取渲染信息
  getRenderInfo() {
    return {
      particleCount: this.particles.length,
      explosionCount: this.explosions.length,
      starCount: this.backgroundStars.length,
      shakeIntensity: this.shakeIntensity,
      settings: {
        enableParticles: this.enableParticles,
        enableShake: this.enableShake,
        enableBloom: this.enableBloom
      }
    };
  }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Renderer };
} else {
  window.Renderer = Renderer;
}
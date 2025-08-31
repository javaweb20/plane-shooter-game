// Weapon.js - 武器系统和超级武器
// 根据产品需求文档设计的武器系统

class WeaponSystem {
  constructor() {
    this.weapons = {
      damage: 1,
      spread: 1,
      penetration: false,
      laser: false,
      missile: false,
      plasma: false
    };
    
    this.superWeapons = {
      laser: { cooldown: 0, maxCooldown: 3000, active: false },
      missile: { cooldown: 0, maxCooldown: 5000, active: false },
      plasma: { cooldown: 0, maxCooldown: 4000, active: false }
    };
    
    this.activeLasers = [];
    this.activeMissiles = [];
    this.activePlasmaWaves = [];
    
    this.loadWeaponData();
  }
  
  // 更新武器系统
  update() {
    // 更新超级武器冷却
    Object.keys(this.superWeapons).forEach(weaponType => {
      if (this.superWeapons[weaponType].cooldown > 0) {
        this.superWeapons[weaponType].cooldown--;
      }
    });
    
    // 更新激光束
    this.updateLasers();
    
    // 更新追踪导弹
    this.updateMissiles();
    
    // 更新等离子波
    this.updatePlasmaWaves();
  }
  
  // 使用超级武器
  useSuperWeapon(type, player) {
    if (!this.weapons[type] || this.superWeapons[type].cooldown > 0) {
      return false;
    }
    
    switch (type) {
      case 'laser':
        return this.fireLaser(player);
      case 'missile':
        return this.fireMissile(player);
      case 'plasma':
        return this.firePlasma(player);
    }
    
    return false;
  }
  
  // 激光束武器
  fireLaser(player) {
    if (!this.weapons.laser || this.superWeapons.laser.cooldown > 0) {
      return false;
    }
    
    const laser = new LaserBeam(player.x + player.width / 2, player.y, player.isPlayer2 ? 'player2' : 'player1');
    this.activeLasers.push(laser);
    
    this.superWeapons.laser.cooldown = this.superWeapons.laser.maxCooldown;
    
    // 播放激光音效
    if (window.AudioManager) {
      window.AudioManager.playSound('laser');
    }
    
    return true;
  }
  
  // 追踪导弹
  fireMissile(player) {
    if (!this.weapons.missile || this.superWeapons.missile.cooldown > 0) {
      return false;
    }
    
    // 发射3枚追踪导弹
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        const missile = new HomingMissile(
          player.x + player.width / 2 + (i - 1) * 20,
          player.y,
          player.isPlayer2 ? 'player2' : 'player1'
        );
        this.activeMissiles.push(missile);
      }, i * 200);
    }
    
    this.superWeapons.missile.cooldown = this.superWeapons.missile.maxCooldown;
    
    // 播放导弹音效
    if (window.AudioManager) {
      window.AudioManager.playSound('missile');
    }
    
    return true;
  }
  
  // 等离子波
  firePlasma(player) {
    if (!this.weapons.plasma || this.superWeapons.plasma.cooldown > 0) {
      return false;
    }
    
    const plasma = new PlasmaWave(player.y - 30, player.isPlayer2 ? 'player2' : 'player1');
    this.activePlasmaWaves.push(plasma);
    
    this.superWeapons.plasma.cooldown = this.superWeapons.plasma.maxCooldown;
    
    // 播放等离子音效
    if (window.AudioManager) {
      window.AudioManager.playSound('plasma');
    }
    
    return true;
  }
  
  // 更新激光束
  updateLasers() {
    this.activeLasers = this.activeLasers.filter(laser => {
      laser.update();
      return !laser.shouldRemove();
    });
  }
  
  // 更新追踪导弹
  updateMissiles() {
    this.activeMissiles = this.activeMissiles.filter(missile => {
      missile.move();
      return !missile.shouldRemove();
    });
  }
  
  // 更新等离子波
  updatePlasmaWaves() {
    this.activePlasmaWaves = this.activePlasmaWaves.filter(plasma => {
      plasma.update();
      return !plasma.shouldRemove();
    });
  }
  
  // 绘制所有武器效果
  draw(ctx) {
    // 绘制激光束
    this.activeLasers.forEach(laser => laser.draw(ctx));
    
    // 绘制追踪导弹
    this.activeMissiles.forEach(missile => missile.draw(ctx));
    
    // 绘制等离子波
    this.activePlasmaWaves.forEach(plasma => plasma.draw(ctx));
  }
  
  // 检查武器碰撞
  checkCollisions(enemies, bosses = []) {
    const hits = [];
    
    // 检查激光束碰撞
    this.activeLasers.forEach(laser => {
      const laserHits = laser.checkCollisions(enemies.concat(bosses));
      hits.push(...laserHits);
    });
    
    // 检查追踪导弹碰撞
    this.activeMissiles.forEach((missile, index) => {
      enemies.concat(bosses).forEach(target => {
        if (window.Collision && window.Collision.checkCollision(missile.getBounds(), target.getBounds())) {
          hits.push({ target, damage: missile.damage, weapon: 'missile', owner: missile.owner });
          missile.explode();
        }
      });
    });
    
    // 检查等离子波碰撞
    this.activePlasmaWaves.forEach(plasma => {
      const plasmaHits = plasma.checkCollisions(enemies.concat(bosses));
      hits.push(...plasmaHits);
    });
    
    return hits;
  }
  
  // 获取武器冷却状态
  getCooldownStatus() {
    const status = {};
    Object.keys(this.superWeapons).forEach(weaponType => {
      const weapon = this.superWeapons[weaponType];
      status[weaponType] = {
        ready: weapon.cooldown <= 0,
        cooldown: weapon.cooldown,
        maxCooldown: weapon.maxCooldown,
        percentage: weapon.cooldown > 0 ? (weapon.maxCooldown - weapon.cooldown) / weapon.maxCooldown : 1
      };
    });
    return status;
  }
  
  // 保存武器数据
  saveWeaponData() {
    localStorage.setItem('planeShooterWeapons', JSON.stringify(this.weapons));
  }
  
  // 加载武器数据
  loadWeaponData() {
    const savedData = localStorage.getItem('planeShooterWeapons');
    if (savedData) {
      this.weapons = { ...this.weapons, ...JSON.parse(savedData) };
    }
  }
  
  // 重置武器数据
  resetWeaponData() {
    this.weapons = {
      damage: 1,
      spread: 1,
      penetration: false,
      laser: false,
      missile: false,
      plasma: false
    };
    this.saveWeaponData();
  }
}

// 激光束类
class LaserBeam {
  constructor(x, y, owner = 'player1') {
    this.x = x;
    this.y = y;
    this.width = 8;
    this.height = canvas.height;
    this.owner = owner;
    this.damage = 5;
    this.duration = 120; // 2秒持续时间
    this.maxDuration = 120;
    this.hitTargets = new Set(); // 避免重复伤害
    
    // 视觉效果
    this.pulsePhase = 0;
    this.particles = [];
    
    this.createInitialParticles();
  }
  
  createInitialParticles() {
    for (let i = 0; i < 20; i++) {
      this.particles.push({
        x: this.x + Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        life: Math.random() * 30 + 30,
        maxLife: 60
      });
    }
  }
  
  update() {
    this.duration--;
    this.pulsePhase += 0.2;
    
    // 更新粒子
    this.particles.forEach(particle => {
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.life--;
    });
    
    // 移除死亡粒子并添加新粒子
    this.particles = this.particles.filter(p => p.life > 0);
    
    if (this.particles.length < 15) {
      this.particles.push({
        x: this.x + Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        life: 60,
        maxLife: 60
      });
    }
  }
  
  draw(ctx) {
    ctx.save();
    
    const alpha = this.duration / this.maxDuration;
    const pulse = Math.sin(this.pulsePhase) * 0.3 + 0.7;
    
    // 绘制激光束主体
    const gradient = ctx.createLinearGradient(this.x, 0, this.x + this.width, 0);
    gradient.addColorStop(0, `rgba(255, 0, 0, ${alpha * 0.3})`);
    gradient.addColorStop(0.5, `rgba(255, 255, 255, ${alpha * pulse})`);
    gradient.addColorStop(1, `rgba(255, 0, 0, ${alpha * 0.3})`);
    
    ctx.fillStyle = gradient;
    ctx.fillRect(this.x - this.width / 2, 0, this.width, this.height);
    
    // 绘制激光束核心
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha * pulse})`;
    ctx.fillRect(this.x - 2, 0, 4, this.height);
    
    // 绘制发光效果
    ctx.shadowColor = '#ff0000';
    ctx.shadowBlur = 20 * alpha;
    ctx.fillStyle = `rgba(255, 100, 100, ${alpha * 0.5})`;
    ctx.fillRect(this.x - this.width / 2, 0, this.width, this.height);
    
    // 绘制粒子效果
    this.particles.forEach(particle => {
      const particleAlpha = (particle.life / particle.maxLife) * alpha;
      ctx.fillStyle = `rgba(255, 200, 200, ${particleAlpha})`;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, 2, 0, Math.PI * 2);
      ctx.fill();
    });
    
    ctx.restore();
  }
  
  checkCollisions(targets) {
    const hits = [];
    
    targets.forEach(target => {
      if (this.hitTargets.has(target)) return;
      
      const targetBounds = target.getBounds();
      if (targetBounds.x < this.x + this.width / 2 && 
          targetBounds.x + targetBounds.width > this.x - this.width / 2) {
        hits.push({ target, damage: this.damage, weapon: 'laser', owner: this.owner });
        this.hitTargets.add(target);
      }
    });
    
    return hits;
  }
  
  shouldRemove() {
    return this.duration <= 0;
  }
}

// 等离子波类
class PlasmaWave {
  constructor(y, owner = 'player1') {
    this.y = y;
    this.width = canvas.width;
    this.height = 60;
    this.owner = owner;
    this.damage = 4;
    this.speed = 3;
    this.hitTargets = new Set();
    
    // 视觉效果
    this.wavePhase = 0;
    this.particles = [];
    
    this.createWaveParticles();
  }
  
  createWaveParticles() {
    for (let i = 0; i < 30; i++) {
      this.particles.push({
        x: Math.random() * this.width,
        y: this.y + Math.random() * this.height,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 2,
        life: Math.random() * 40 + 20,
        maxLife: 60,
        size: Math.random() * 3 + 1
      });
    }
  }
  
  update() {
    this.y -= this.speed;
    this.wavePhase += 0.3;
    
    // 更新粒子
    this.particles.forEach(particle => {
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.life--;
    });
    
    // 移除死亡粒子并添加新粒子
    this.particles = this.particles.filter(p => p.life > 0);
    
    if (this.particles.length < 25) {
      this.particles.push({
        x: Math.random() * this.width,
        y: this.y + Math.random() * this.height,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 2,
        life: 60,
        maxLife: 60,
        size: Math.random() * 3 + 1
      });
    }
  }
  
  draw(ctx) {
    ctx.save();
    
    // 绘制等离子波主体
    const gradient = ctx.createLinearGradient(0, this.y, 0, this.y + this.height);
    gradient.addColorStop(0, 'rgba(147, 50, 204, 0)');
    gradient.addColorStop(0.5, 'rgba(147, 50, 204, 0.8)');
    gradient.addColorStop(1, 'rgba(147, 50, 204, 0)');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, this.y, this.width, this.height);
    
    // 绘制波浪效果
    ctx.strokeStyle = 'rgba(200, 100, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    
    for (let x = 0; x <= this.width; x += 10) {
      const waveY = this.y + this.height / 2 + Math.sin((x / 50) + this.wavePhase) * 15;
      if (x === 0) {
        ctx.moveTo(x, waveY);
      } else {
        ctx.lineTo(x, waveY);
      }
    }
    ctx.stroke();
    
    // 绘制发光效果
    ctx.shadowColor = '#9932cc';
    ctx.shadowBlur = 15;
    ctx.fillStyle = 'rgba(147, 50, 204, 0.4)';
    ctx.fillRect(0, this.y, this.width, this.height);
    
    // 绘制粒子效果
    this.particles.forEach(particle => {
      const alpha = particle.life / particle.maxLife;
      ctx.fillStyle = `rgba(200, 100, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    });
    
    ctx.restore();
  }
  
  checkCollisions(targets) {
    const hits = [];
    
    targets.forEach(target => {
      if (this.hitTargets.has(target)) return;
      
      const targetBounds = target.getBounds();
      if (targetBounds.y < this.y + this.height && 
          targetBounds.y + targetBounds.height > this.y) {
        hits.push({ target, damage: this.damage, weapon: 'plasma', owner: this.owner });
        this.hitTargets.add(target);
      }
    });
    
    return hits;
  }
  
  shouldRemove() {
    return this.y + this.height < 0;
  }
}

// 技能系统类
class SkillSystem {
  constructor() {
    this.skills = {
      timeControl: { unlocked: false, lastUsed: 0, cooldownRemaining: 0 },
      energyShield: { unlocked: false, lastUsed: 0, cooldownRemaining: 0 },
      rapidFire: { unlocked: false, lastUsed: 0, cooldownRemaining: 0 },
      magnetField: { unlocked: false, lastUsed: 0, cooldownRemaining: 0 }
    };
    
    this.skillCooldowns = {
      timeControl: 30000,  // 30秒
      energyShield: 20000, // 20秒
      rapidFire: 15000,    // 15秒
      magnetField: 40000   // 40秒
    };
    
    this.cooldownReduction = 0; // 冷却减少百分比
    
    this.loadSkillData();
  }
  
  // 使用技能
  useSkill(skillName, player) {
    const skill = this.skills[skillName];
    if (!skill || !skill.unlocked || skill.cooldownRemaining > 0) {
      return false;
    }
    
    const now = Date.now();
    skill.lastUsed = now;
    
    const baseCooldown = this.skillCooldowns[skillName];
    const actualCooldown = baseCooldown * (1 - this.cooldownReduction);
    skill.cooldownRemaining = actualCooldown;
    
    switch (skillName) {
      case 'timeControl':
        return this.activateTimeControl();
      case 'energyShield':
        return this.activateEnergyShield(player);
      case 'rapidFire':
        return this.activateRapidFire(player);
      case 'magnetField':
        return this.activateMagnetField(player);
    }
    
    return false;
  }
  
  // 时间操控
  activateTimeControl() {
    if (window.gameSpeed !== undefined) {
      window.gameSpeed = 0.5;
      setTimeout(() => {
        window.gameSpeed = 1;
      }, 5000);
      
      if (window.AudioManager) {
        window.AudioManager.playSound('timeControl');
      }
      
      return true;
    }
    return false;
  }
  
  // 能量护盾
  activateEnergyShield(player) {
    player.shield = true;
    player.shieldTime = 300; // 5秒护盾
    
    if (window.AudioManager) {
      window.AudioManager.playSound('shield');
    }
    
    return true;
  }
  
  // 快速射击
  activateRapidFire(player) {
    player.rapidFire = true;
    player.rapidFireTime = 600; // 10秒快速射击
    
    if (window.AudioManager) {
      window.AudioManager.playSound('rapidFire');
    }
    
    return true;
  }
  
  // 磁场控制
  activateMagnetField(player) {
    player.magnetField = true;
    player.magnetFieldTime = 480; // 8秒磁场
    
    if (window.AudioManager) {
      window.AudioManager.playSound('magnetField');
    }
    
    return true;
  }
  
  // 更新技能冷却
  updateSkillCooldowns() {
    Object.keys(this.skills).forEach(skillName => {
      const skill = this.skills[skillName];
      if (skill.cooldownRemaining > 0) {
        skill.cooldownRemaining = Math.max(0, skill.cooldownRemaining - 16.67); // 假设60FPS
      }
    });
  }
  
  // 获取技能状态
  getSkillStatus() {
    const status = {};
    Object.keys(this.skills).forEach(skillName => {
      const skill = this.skills[skillName];
      const maxCooldown = this.skillCooldowns[skillName] * (1 - this.cooldownReduction);
      status[skillName] = {
        unlocked: skill.unlocked,
        ready: skill.cooldownRemaining <= 0,
        cooldown: skill.cooldownRemaining,
        maxCooldown: maxCooldown,
        percentage: skill.cooldownRemaining > 0 ? (maxCooldown - skill.cooldownRemaining) / maxCooldown : 1
      };
    });
    return status;
  }
  
  // 解锁技能
  unlockSkill(skillName) {
    if (this.skills[skillName]) {
      this.skills[skillName].unlocked = true;
      this.saveSkillData();
    }
  }
  
  // 设置冷却减少
  setCooldownReduction(reduction) {
    this.cooldownReduction = Math.min(reduction, 0.8); // 最大80%减少
  }
  
  // 保存技能数据
  saveSkillData() {
    const skillData = {
      skills: this.skills,
      cooldownReduction: this.cooldownReduction
    };
    localStorage.setItem('planeShooterSkills', JSON.stringify(skillData));
  }
  
  // 加载技能数据
  loadSkillData() {
    const savedData = localStorage.getItem('planeShooterSkills');
    if (savedData) {
      const skillData = JSON.parse(savedData);
      this.skills = { ...this.skills, ...skillData.skills };
      this.cooldownReduction = skillData.cooldownReduction || 0;
    }
  }
  
  // 重置技能数据
  resetSkillData() {
    this.skills = {
      timeControl: { unlocked: false, lastUsed: 0, cooldownRemaining: 0 },
      energyShield: { unlocked: false, lastUsed: 0, cooldownRemaining: 0 },
      rapidFire: { unlocked: false, lastUsed: 0, cooldownRemaining: 0 },
      magnetField: { unlocked: false, lastUsed: 0, cooldownRemaining: 0 }
    };
    this.cooldownReduction = 0;
    this.saveSkillData();
  }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { WeaponSystem, LaserBeam, PlasmaWave, SkillSystem };
} else {
  window.WeaponSystem = WeaponSystem;
  window.LaserBeam = LaserBeam;
  window.PlasmaWave = PlasmaWave;
  window.SkillSystem = SkillSystem;
  
  // 创建全局实例
  window.weaponSystem = new WeaponSystem();
  window.skillSystem = new SkillSystem();
  
  // 将武器和技能数据暴露给全局
  window.weapons = window.weaponSystem.weapons;
  window.skills = window.skillSystem.skills;
}
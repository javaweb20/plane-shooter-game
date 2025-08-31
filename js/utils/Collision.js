// Collision.js - 碰撞检测系统
// 根据技术架构文档设计的碰撞检测算法

class Collision {
  constructor() {
    // 碰撞检测优化设置
    this.enableSpatialPartitioning = true;
    this.gridSize = 64; // 空间分割网格大小
    this.spatialGrid = new Map();
    
    // 碰撞检测统计
    this.collisionChecks = 0;
    this.collisionHits = 0;
    this.lastFrameChecks = 0;
  }
  
  // 基础矩形碰撞检测
  static checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
  }
  
  // 圆形碰撞检测
  static checkCircleCollision(circle1, circle2) {
    const dx = circle1.x - circle2.x;
    const dy = circle1.y - circle2.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance < circle1.radius + circle2.radius;
  }
  
  // 点与矩形碰撞检测
  static checkPointInRect(point, rect) {
    return point.x >= rect.x &&
           point.x <= rect.x + rect.width &&
           point.y >= rect.y &&
           point.y <= rect.y + rect.height;
  }
  
  // 点与圆形碰撞检测
  static checkPointInCircle(point, circle) {
    const dx = point.x - circle.x;
    const dy = point.y - circle.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance <= circle.radius;
  }
  
  // 线段与矩形碰撞检测
  static checkLineRectCollision(line, rect) {
    // 使用Liang-Barsky算法
    const x1 = line.x1, y1 = line.y1;
    const x2 = line.x2, y2 = line.y2;
    const dx = x2 - x1, dy = y2 - y1;
    
    const p = [-dx, dx, -dy, dy];
    const q = [x1 - rect.x, rect.x + rect.width - x1, y1 - rect.y, rect.y + rect.height - y1];
    
    let u1 = 0, u2 = 1;
    
    for (let i = 0; i < 4; i++) {
      if (p[i] === 0) {
        if (q[i] < 0) return false;
      } else {
        const t = q[i] / p[i];
        if (p[i] < 0) {
          if (t > u2) return false;
          if (t > u1) u1 = t;
        } else {
          if (t < u1) return false;
          if (t < u2) u2 = t;
        }
      }
    }
    
    return u1 <= u2;
  }
  
  // 获取对象边界框
  static getBounds(obj) {
    if (obj.getBounds) {
      return obj.getBounds();
    }
    
    return {
      x: obj.x || 0,
      y: obj.y || 0,
      width: obj.width || 0,
      height: obj.height || 0
    };
  }
  
  // 获取对象中心点
  static getCenter(obj) {
    const bounds = this.getBounds(obj);
    return {
      x: bounds.x + bounds.width / 2,
      y: bounds.y + bounds.height / 2
    };
  }
  
  // 计算两点距离
  static getDistance(obj1, obj2) {
    const center1 = this.getCenter(obj1);
    const center2 = this.getCenter(obj2);
    const dx = center1.x - center2.x;
    const dy = center1.y - center2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  
  // 检查对象是否在屏幕内
  static isOnScreen(obj, screenWidth, screenHeight, margin = 50) {
    const bounds = this.getBounds(obj);
    return bounds.x + bounds.width >= -margin &&
           bounds.x <= screenWidth + margin &&
           bounds.y + bounds.height >= -margin &&
           bounds.y <= screenHeight + margin;
  }
  
  // 空间分割 - 获取网格坐标
  getGridCoords(x, y) {
    return {
      gridX: Math.floor(x / this.gridSize),
      gridY: Math.floor(y / this.gridSize)
    };
  }
  
  // 空间分割 - 获取对象所在的网格
  getObjectGrids(obj) {
    const bounds = this.getBounds(obj);
    const topLeft = this.getGridCoords(bounds.x, bounds.y);
    const bottomRight = this.getGridCoords(
      bounds.x + bounds.width,
      bounds.y + bounds.height
    );
    
    const grids = [];
    for (let x = topLeft.gridX; x <= bottomRight.gridX; x++) {
      for (let y = topLeft.gridY; y <= bottomRight.gridY; y++) {
        grids.push(`${x},${y}`);
      }
    }
    return grids;
  }
  
  // 空间分割 - 添加对象到网格
  addToSpatialGrid(obj, type) {
    if (!this.enableSpatialPartitioning) return;
    
    const grids = this.getObjectGrids(obj);
    grids.forEach(gridKey => {
      if (!this.spatialGrid.has(gridKey)) {
        this.spatialGrid.set(gridKey, { enemies: [], bullets: [], players: [] });
      }
      this.spatialGrid.get(gridKey)[type].push(obj);
    });
  }
  
  // 空间分割 - 清空网格
  clearSpatialGrid() {
    this.spatialGrid.clear();
  }
  
  // 空间分割 - 获取附近的对象
  getNearbyObjects(obj, type) {
    if (!this.enableSpatialPartitioning) return [];
    
    const grids = this.getObjectGrids(obj);
    const nearbyObjects = new Set();
    
    grids.forEach(gridKey => {
      const grid = this.spatialGrid.get(gridKey);
      if (grid && grid[type]) {
        grid[type].forEach(nearbyObj => {
          if (nearbyObj !== obj) {
            nearbyObjects.add(nearbyObj);
          }
        });
      }
    });
    
    return Array.from(nearbyObjects);
  }
  
  // 批量碰撞检测 - 子弹与敌机
  checkBulletEnemyCollisions(bullets, enemies) {
    const collisions = [];
    this.collisionChecks = 0;
    
    if (this.enableSpatialPartitioning) {
      // 使用空间分割优化
      this.clearSpatialGrid();
      
      // 将敌机添加到网格
      enemies.forEach(enemy => {
        this.addToSpatialGrid(enemy, 'enemies');
      });
      
      // 检测子弹与附近敌机的碰撞
      bullets.forEach(bullet => {
        const nearbyEnemies = this.getNearbyObjects(bullet, 'enemies');
        nearbyEnemies.forEach(enemy => {
          this.collisionChecks++;
          if (Collision.checkCollision(Collision.getBounds(bullet), Collision.getBounds(enemy))) {
            collisions.push({ bullet, enemy });
            this.collisionHits++;
          }
        });
      });
    } else {
      // 暴力检测
      bullets.forEach(bullet => {
        enemies.forEach(enemy => {
          this.collisionChecks++;
          if (Collision.checkCollision(Collision.getBounds(bullet), Collision.getBounds(enemy))) {
            collisions.push({ bullet, enemy });
            this.collisionHits++;
          }
        });
      });
    }
    
    return collisions;
  }
  
  // 批量碰撞检测 - 玩家与敌机
  checkPlayerEnemyCollisions(players, enemies) {
    const collisions = [];
    
    players.forEach(player => {
      // 跳过无敌状态的玩家
      if (player.invulnerable) return;
      
      if (this.enableSpatialPartitioning) {
        const nearbyEnemies = this.getNearbyObjects(player, 'enemies');
        nearbyEnemies.forEach(enemy => {
          this.collisionChecks++;
          if (Collision.checkCollision(Collision.getBounds(player), Collision.getBounds(enemy))) {
            collisions.push({ player, enemy });
            this.collisionHits++;
          }
        });
      } else {
        enemies.forEach(enemy => {
          this.collisionChecks++;
          if (Collision.checkCollision(Collision.getBounds(player), Collision.getBounds(enemy))) {
            collisions.push({ player, enemy });
            this.collisionHits++;
          }
        });
      }
    });
    
    return collisions;
  }
  
  // 批量碰撞检测 - 玩家与敌机子弹
  checkPlayerBulletCollisions(players, enemyBullets) {
    const collisions = [];
    
    players.forEach(player => {
      // 跳过无敌状态的玩家
      if (player.invulnerable) return;
      
      enemyBullets.forEach(bullet => {
        this.collisionChecks++;
        if (Collision.checkCollision(Collision.getBounds(player), Collision.getBounds(bullet))) {
          collisions.push({ player, bullet });
          this.collisionHits++;
        }
      });
    });
    
    return collisions;
  }
  
  // 批量碰撞检测 - 炮弹爆炸范围
  checkBombExplosionCollisions(explosion, targets) {
    const collisions = [];
    const explosionCircle = {
      x: explosion.x,
      y: explosion.y,
      radius: explosion.radius
    };
    
    targets.forEach(target => {
      const targetCenter = Collision.getCenter(target);
      this.collisionChecks++;
      
      if (Collision.checkPointInCircle(targetCenter, explosionCircle)) {
        // 计算距离衰减
        const distance = Collision.getDistance(explosion, target);
        const damageMultiplier = Math.max(0, 1 - distance / explosion.radius);
        
        collisions.push({ 
          target, 
          damageMultiplier,
          distance 
        });
        this.collisionHits++;
      }
    });
    
    return collisions;
  }
  
  // 检测激光束碰撞
  checkLaserCollisions(laser, targets) {
    const collisions = [];
    const laserLine = {
      x1: laser.x,
      y1: 0,
      x2: laser.x,
      y2: laser.canvas ? laser.canvas.height : 600
    };
    
    targets.forEach(target => {
      const targetBounds = Collision.getBounds(target);
      this.collisionChecks++;
      
      if (Collision.checkLineRectCollision(laserLine, targetBounds)) {
        collisions.push({ target });
        this.collisionHits++;
      }
    });
    
    return collisions;
  }
  
  // 检测等离子波碰撞
  checkPlasmaWaveCollisions(plasmaWave, targets) {
    const collisions = [];
    const waveRect = {
      x: 0,
      y: plasmaWave.y,
      width: plasmaWave.width,
      height: plasmaWave.height
    };
    
    targets.forEach(target => {
      const targetBounds = Collision.getBounds(target);
      this.collisionChecks++;
      
      if (Collision.checkCollision(waveRect, targetBounds)) {
        collisions.push({ target });
        this.collisionHits++;
      }
    });
    
    return collisions;
  }
  
  // 检测磁场效果范围
  checkMagnetFieldCollisions(player, targets, magnetRange = 100) {
    const collisions = [];
    const playerCenter = Collision.getCenter(player);
    const magnetCircle = {
      x: playerCenter.x,
      y: playerCenter.y,
      radius: magnetRange
    };
    
    targets.forEach(target => {
      const targetCenter = Collision.getCenter(target);
      this.collisionChecks++;
      
      if (Collision.checkPointInCircle(targetCenter, magnetCircle)) {
        const distance = Collision.getDistance(player, target);
        const pullStrength = Math.max(0, 1 - distance / magnetRange);
        
        collisions.push({ 
          target, 
          pullStrength,
          distance,
          direction: {
            x: (playerCenter.x - targetCenter.x) / distance,
            y: (playerCenter.y - targetCenter.y) / distance
          }
        });
        this.collisionHits++;
      }
    });
    
    return collisions;
  }
  
  // 检测追踪导弹目标
  findNearestTarget(missile, targets, maxRange = 200) {
    let nearestTarget = null;
    let nearestDistance = maxRange;
    const missileCenter = Collision.getCenter(missile);
    
    targets.forEach(target => {
      const distance = Collision.getDistance(missile, target);
      this.collisionChecks++;
      
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestTarget = target;
      }
    });
    
    return nearestTarget;
  }
  
  // 获取碰撞检测统计信息
  getCollisionStats() {
    const efficiency = this.collisionChecks > 0 ? (this.collisionHits / this.collisionChecks) * 100 : 0;
    
    return {
      totalChecks: this.collisionChecks,
      totalHits: this.collisionHits,
      efficiency: efficiency.toFixed(2) + '%',
      lastFrameChecks: this.lastFrameChecks,
      spatialPartitioning: this.enableSpatialPartitioning,
      gridSize: this.gridSize,
      activeGrids: this.spatialGrid.size
    };
  }
  
  // 重置统计信息
  resetStats() {
    this.lastFrameChecks = this.collisionChecks;
    this.collisionChecks = 0;
    this.collisionHits = 0;
  }
  
  // 设置空间分割开关
  setSpatialPartitioning(enabled) {
    this.enableSpatialPartitioning = enabled;
    if (!enabled) {
      this.clearSpatialGrid();
    }
  }
  
  // 设置网格大小
  setGridSize(size) {
    this.gridSize = Math.max(16, Math.min(128, size));
    this.clearSpatialGrid();
  }
  
  // 优化建议
  getOptimizationSuggestions() {
    const stats = this.getCollisionStats();
    const suggestions = [];
    
    if (stats.lastFrameChecks > 1000) {
      suggestions.push('考虑启用空间分割优化');
    }
    
    if (parseFloat(stats.efficiency) < 5) {
      suggestions.push('碰撞检测效率较低，建议优化对象分布');
    }
    
    if (stats.activeGrids > 100) {
      suggestions.push('活跃网格过多，建议增大网格大小');
    }
    
    return suggestions;
  }
}

// 创建全局碰撞检测实例
const collisionDetector = new Collision();

// 导出类和实例
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Collision, collisionDetector };
} else {
  window.Collision = Collision;
  window.collisionDetector = collisionDetector;
}
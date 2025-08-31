// Shop.js - 商城系统
// 根据产品需求文档设计的完整商城系统

class ShopSystem {
  constructor() {
    this.isOpen = false;
    this.currentCategory = 'life';
    this.coins = 1000; // 初始元宝
    this.ownedItems = {}; // 已拥有的物品
    this.shopElement = null;
    
    this.initializeShop();
    this.loadShopData();
  }
  
  // 商品数据定义
  getShopItems() {
    return {
      life: {
        extraLife: {
          name: '额外生命',
          price: 150,
          description: '增加1点生命值',
          icon: '❤️',
          effect: 'addLife',
          value: 1,
          repeatable: true
        },
        superHealth: {
          name: '超级血量包',
          price: 400,
          description: '增加3点生命值',
          icon: '💖',
          effect: 'addLife',
          value: 3,
          repeatable: true
        },
        revivePotion: {
          name: '复活药水',
          price: 600,
          description: '死亡时自动复活一次',
          icon: '🧪',
          effect: 'revive',
          value: 1,
          repeatable: false
        },
        immortalShield: {
          name: '不朽护盾',
          price: 1200,
          description: '开局获得10秒无敌时间',
          icon: '🛡️',
          effect: 'startInvincible',
          value: 600,
          repeatable: false
        }
      },
      weapons: {
        laserWeapon: {
          name: '激光武器',
          price: 800,
          description: '解锁激光束攻击(Z键)',
          icon: '⚡',
          effect: 'unlockWeapon',
          value: 'laser',
          repeatable: false
        },
        homingMissile: {
          name: '追踪导弹',
          price: 600,
          description: '解锁追踪导弹(C键)',
          icon: '🚀',
          effect: 'unlockWeapon',
          value: 'missile',
          repeatable: false
        },
        plasmaWeapon: {
          name: '等离子炮',
          price: 1000,
          description: '解锁等离子波攻击(V键)',
          icon: '💥',
          effect: 'unlockWeapon',
          value: 'plasma',
          repeatable: false
        },
        weaponUpgrade: {
          name: '武器强化',
          price: 300,
          description: '提升子弹伤害+1',
          icon: '🔧',
          effect: 'upgradeWeapon',
          value: 1,
          repeatable: true,
          maxLevel: 5
        },
        spreadShot: {
          name: '散射强化',
          price: 500,
          description: '增加散射子弹数量',
          icon: '🌟',
          effect: 'upgradeSpread',
          value: 1,
          repeatable: true,
          maxLevel: 3
        },
        penetration: {
          name: '穿透子弹',
          price: 700,
          description: '子弹可穿透敌机',
          icon: '🎯',
          effect: 'unlockPenetration',
          value: true,
          repeatable: false
        }
      },
      skills: {
        timeControl: {
          name: '时间操控',
          price: 500,
          description: '减缓时间流速(1键)',
          icon: '⏰',
          effect: 'unlockSkill',
          value: 'timeControl',
          repeatable: false
        },
        energyShield: {
          name: '能量护盾',
          price: 350,
          description: '临时无敌状态(2键)',
          icon: '🛡️',
          effect: 'unlockSkill',
          value: 'energyShield',
          repeatable: false
        },
        rapidFire: {
          name: '快速射击',
          price: 450,
          description: '提升射击速度(3键)',
          icon: '🔥',
          effect: 'unlockSkill',
          value: 'rapidFire',
          repeatable: false
        },
        magnetField: {
          name: '磁场控制',
          price: 750,
          description: '吸引道具和偏转子弹(4键)',
          icon: '🌪️',
          effect: 'unlockSkill',
          value: 'magnetField',
          repeatable: false
        },
        skillCooldown: {
          name: '技能冷却减少',
          price: 400,
          description: '减少所有技能冷却时间20%',
          icon: '⚡',
          effect: 'reduceCooldown',
          value: 0.2,
          repeatable: true,
          maxLevel: 3
        }
      },
      consumables: {
        bombPack: {
          name: '超级炸弹包',
          price: 200,
          description: '增加3个炸弹',
          icon: '💣',
          effect: 'addBombs',
          value: 3,
          repeatable: true
        },
        bombSupply: {
          name: '炸弹补给包',
          price: 100,
          description: '增加1个炸弹',
          icon: '💥',
          effect: 'addBombs',
          value: 1,
          repeatable: true
        },
        superBomb: {
          name: '终极炸弹',
          price: 800,
          description: '清除屏幕所有敌机的超级炸弹',
          icon: '☢️',
          effect: 'addSuperBomb',
          value: 1,
          repeatable: true
        },
        coinBooster: {
          name: '元宝加成',
          price: 300,
          description: '下局游戏元宝收入+50%',
          icon: '💰',
          effect: 'coinBooster',
          value: 1.5,
          repeatable: true
        },
        scoreMultiplier: {
          name: '分数倍增器',
          price: 400,
          description: '下局游戏分数+25%',
          icon: '🎯',
          effect: 'scoreBooster',
          value: 1.25,
          repeatable: true
        },
        luckyCharm: {
          name: '幸运符',
          price: 250,
          description: '增加道具掉落率',
          icon: '🍀',
          effect: 'luckBooster',
          value: 1.5,
          repeatable: true
        }
      }
    };
  }
  
  // 初始化商城界面
  initializeShop() {
    this.createShopHTML();
    this.bindEvents();
  }
  
  createShopHTML() {
    const shopHTML = `
      <div id="shop-overlay" class="shop-overlay" style="display: none;">
        <div class="shop-container">
          <div class="shop-header">
            <h2>🏪 星际商城</h2>
            <div class="coins-display">
              <span class="coins-icon">💰</span>
              <span id="coins-amount">${this.coins}</span>
            </div>
            <button id="shop-close" class="shop-close">✖</button>
          </div>
          
          <div class="shop-categories">
            <button class="category-btn active" data-category="life">❤️ 生命类</button>
            <button class="category-btn" data-category="weapons">⚔️ 武器类</button>
            <button class="category-btn" data-category="skills">🔮 技能类</button>
            <button class="category-btn" data-category="consumables">📦 消耗品</button>
          </div>
          
          <div class="shop-content">
            <div id="shop-items" class="shop-items"></div>
          </div>
          
          <div class="shop-footer">
            <p class="shop-tip">💡 提示：购买的物品将在下次游戏开始时生效</p>
          </div>
        </div>
      </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', shopHTML);
    this.shopElement = document.getElementById('shop-overlay');
    
    this.addShopStyles();
  }
  
  addShopStyles() {
    const style = document.createElement('style');
    style.textContent = `
      .shop-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.8);
        z-index: 1000;
        display: flex;
        justify-content: center;
        align-items: center;
      }
      
      .shop-container {
        background: linear-gradient(135deg, #001122, #003366);
        border: 3px solid #FFD700;
        border-radius: 15px;
        width: 90%;
        max-width: 800px;
        max-height: 90%;
        overflow: hidden;
        box-shadow: 0 0 30px rgba(255, 215, 0, 0.5);
      }
      
      .shop-header {
        background: linear-gradient(90deg, #FFD700, #FFA500);
        color: #001122;
        padding: 15px 20px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-weight: bold;
      }
      
      .shop-header h2 {
        margin: 0;
        font-size: 24px;
      }
      
      .coins-display {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 18px;
        background: rgba(0, 17, 34, 0.3);
        padding: 5px 15px;
        border-radius: 20px;
      }
      
      .shop-close {
        background: #ff4444;
        color: white;
        border: none;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        cursor: pointer;
        font-size: 16px;
        font-weight: bold;
      }
      
      .shop-close:hover {
        background: #ff6666;
      }
      
      .shop-categories {
        display: flex;
        background: #002244;
        padding: 0;
      }
      
      .category-btn {
        flex: 1;
        background: transparent;
        color: #FFD700;
        border: none;
        padding: 15px 10px;
        cursor: pointer;
        font-size: 14px;
        font-weight: bold;
        transition: all 0.3s;
        border-bottom: 3px solid transparent;
      }
      
      .category-btn:hover {
        background: rgba(255, 215, 0, 0.1);
      }
      
      .category-btn.active {
        background: rgba(255, 215, 0, 0.2);
        border-bottom-color: #FFD700;
      }
      
      .shop-content {
        padding: 20px;
        max-height: 400px;
        overflow-y: auto;
      }
      
      .shop-items {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
        gap: 15px;
      }
      
      .shop-item {
        background: linear-gradient(135deg, #003366, #004488);
        border: 2px solid #FFD700;
        border-radius: 10px;
        padding: 15px;
        transition: all 0.3s;
        position: relative;
      }
      
      .shop-item:hover {
        transform: translateY(-2px);
        box-shadow: 0 5px 15px rgba(255, 215, 0, 0.3);
      }
      
      .shop-item.owned {
        background: linear-gradient(135deg, #004400, #006600);
        border-color: #00ff88;
      }
      
      .shop-item.disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      
      .item-header {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 10px;
      }
      
      .item-icon {
        font-size: 24px;
      }
      
      .item-name {
        color: #FFD700;
        font-weight: bold;
        font-size: 16px;
      }
      
      .item-description {
        color: #cccccc;
        font-size: 14px;
        margin-bottom: 15px;
        line-height: 1.4;
      }
      
      .item-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      
      .item-price {
        color: #FFD700;
        font-weight: bold;
        font-size: 16px;
      }
      
      .buy-btn {
        background: linear-gradient(90deg, #00aa00, #00cc00);
        color: white;
        border: none;
        padding: 8px 16px;
        border-radius: 5px;
        cursor: pointer;
        font-weight: bold;
        transition: all 0.3s;
      }
      
      .buy-btn:hover {
        background: linear-gradient(90deg, #00cc00, #00ee00);
        transform: scale(1.05);
      }
      
      .buy-btn:disabled {
        background: #666;
        cursor: not-allowed;
        transform: none;
      }
      
      .owned-badge {
        position: absolute;
        top: 10px;
        right: 10px;
        background: #00ff88;
        color: #001122;
        padding: 2px 8px;
        border-radius: 10px;
        font-size: 12px;
        font-weight: bold;
      }
      
      .level-badge {
        background: #FFD700;
        color: #001122;
        padding: 2px 6px;
        border-radius: 8px;
        font-size: 11px;
        font-weight: bold;
        margin-left: 5px;
      }
      
      .shop-footer {
        background: #002244;
        padding: 10px 20px;
        text-align: center;
      }
      
      .shop-tip {
        color: #cccccc;
        margin: 0;
        font-size: 14px;
      }
      
      .purchase-animation {
        animation: purchaseSuccess 0.5s ease-out;
      }
      
      @keyframes purchaseSuccess {
        0% { transform: scale(1); }
        50% { transform: scale(1.1); background: #00ff88; }
        100% { transform: scale(1); }
      }
    `;
    document.head.appendChild(style);
  }
  
  bindEvents() {
    // 关闭商城
    document.getElementById('shop-close').addEventListener('click', () => {
      this.close();
    });
    
    // 分类切换
    document.querySelectorAll('.category-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.switchCategory(e.target.dataset.category);
      });
    });
    
    // ESC键关闭
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        this.close();
      }
    });
  }
  
  // 打开商城
  open() {
    this.isOpen = true;
    this.shopElement.style.display = 'flex';
    this.updateCoinsDisplay();
    this.renderItems();
    
    // 暂停游戏
    if (window.gameLoop) {
      window.gamePaused = true;
    }
  }
  
  // 关闭商城
  close() {
    this.isOpen = false;
    this.shopElement.style.display = 'none';
    
    // 恢复游戏
    if (window.gameLoop) {
      window.gamePaused = false;
    }
  }
  
  // 切换分类
  switchCategory(category) {
    this.currentCategory = category;
    
    // 更新分类按钮状态
    document.querySelectorAll('.category-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    document.querySelector(`[data-category="${category}"]`).classList.add('active');
    
    this.renderItems();
  }
  
  // 渲染商品列表
  renderItems() {
    const shopItems = this.getShopItems();
    const categoryItems = shopItems[this.currentCategory];
    const container = document.getElementById('shop-items');
    
    container.innerHTML = '';
    
    Object.entries(categoryItems).forEach(([itemId, item]) => {
      const itemElement = this.createItemElement(itemId, item);
      container.appendChild(itemElement);
    });
  }
  
  // 创建商品元素
  createItemElement(itemId, item) {
    const div = document.createElement('div');
    div.className = 'shop-item';
    
    const isOwned = this.ownedItems[itemId];
    const canAfford = this.coins >= item.price;
    const currentLevel = this.ownedItems[itemId] || 0;
    const maxLevel = item.maxLevel || 1;
    const isMaxLevel = item.repeatable && currentLevel >= maxLevel;
    
    if (isOwned && !item.repeatable) {
      div.classList.add('owned');
    }
    
    if (!canAfford || isMaxLevel) {
      div.classList.add('disabled');
    }
    
    let levelDisplay = '';
    if (item.repeatable && currentLevel > 0) {
      levelDisplay = `<span class="level-badge">Lv.${currentLevel}</span>`;
    }
    
    div.innerHTML = `
      <div class="item-header">
        <span class="item-icon">${item.icon}</span>
        <span class="item-name">${item.name}${levelDisplay}</span>
      </div>
      <div class="item-description">${item.description}</div>
      <div class="item-footer">
        <span class="item-price">💰 ${item.price}</span>
        <button class="buy-btn" ${(!canAfford || isMaxLevel) ? 'disabled' : ''}>
          ${isMaxLevel ? '已满级' : (isOwned && !item.repeatable ? '已拥有' : '购买')}
        </button>
      </div>
      ${(isOwned && !item.repeatable) ? '<div class="owned-badge">已拥有</div>' : ''}
    `;
    
    // 绑定购买事件
    const buyBtn = div.querySelector('.buy-btn');
    buyBtn.addEventListener('click', () => {
      this.purchaseItem(itemId, item, div);
    });
    
    return div;
  }
  
  // 购买商品
  purchaseItem(itemId, item, element) {
    if (this.coins < item.price) {
      this.showMessage('元宝不足！', 'error');
      return;
    }
    
    const currentLevel = this.ownedItems[itemId] || 0;
    const maxLevel = item.maxLevel || 1;
    
    if (!item.repeatable && this.ownedItems[itemId]) {
      this.showMessage('已拥有此物品！', 'warning');
      return;
    }
    
    if (item.repeatable && currentLevel >= maxLevel) {
      this.showMessage('已达到最大等级！', 'warning');
      return;
    }
    
    // 扣除元宝
    this.coins -= item.price;
    
    // 记录购买
    if (item.repeatable) {
      this.ownedItems[itemId] = (this.ownedItems[itemId] || 0) + 1;
    } else {
      this.ownedItems[itemId] = true;
    }
    
    // 应用物品效果
    this.applyItemEffect(item, itemId);
    
    // 更新界面
    this.updateCoinsDisplay();
    this.renderItems();
    
    // 播放购买动画
    element.classList.add('purchase-animation');
    setTimeout(() => {
      element.classList.remove('purchase-animation');
    }, 500);
    
    // 显示购买成功消息
    this.showMessage(`成功购买 ${item.name}！`, 'success');
    
    // 播放购买音效
    if (window.AudioManager) {
      window.AudioManager.playSound('purchase');
    }
    
    // 保存数据
    this.saveShopData();
  }
  
  // 应用物品效果
  applyItemEffect(item, itemId) {
    switch (item.effect) {
      case 'addLife':
        if (window.player1) {
          window.player1.lives += item.value;
        }
        if (window.gameMode === 'multiplayer' && window.player2) {
          window.player2.lives += item.value;
        }
        break;
        
      case 'addBombs':
        if (window.player1) {
          window.player1.bombs += item.value;
          window.player1.bombCount += item.value;
        }
        if (window.gameMode === 'multiplayer' && window.player2) {
          window.player2.bombs += item.value;
          window.player2.bombCount += item.value;
        }
        break;
        
      case 'unlockWeapon':
        if (!window.weapons) window.weapons = {};
        window.weapons[item.value] = true;
        break;
        
      case 'unlockSkill':
        if (!window.skills) window.skills = {};
        window.skills[item.value] = { unlocked: true, lastUsed: 0, cooldownRemaining: 0 };
        break;
        
      case 'upgradeWeapon':
        if (!window.weapons) window.weapons = { damage: 1 };
        window.weapons.damage = (window.weapons.damage || 1) + item.value;
        break;
        
      case 'upgradeSpread':
        if (!window.weapons) window.weapons = { spread: 1 };
        window.weapons.spread = (window.weapons.spread || 1) + item.value;
        break;
        
      case 'unlockPenetration':
        if (!window.weapons) window.weapons = {};
        window.weapons.penetration = true;
        break;
        
      case 'addSuperBomb':
        window.hasSuperBomb = true;
        break;
        
      case 'revive':
        window.hasRevive = true;
        break;
        
      case 'startInvincible':
        window.startInvincibleTime = item.value;
        break;
        
      case 'reduceCooldown':
        if (!window.skillCooldownReduction) window.skillCooldownReduction = 0;
        window.skillCooldownReduction += item.value;
        break;
        
      case 'coinBooster':
      case 'scoreBooster':
      case 'luckBooster':
        // 这些效果在游戏中应用
        break;
    }
  }
  
  // 更新元宝显示
  updateCoinsDisplay() {
    const coinsElement = document.getElementById('coins-amount');
    if (coinsElement) {
      coinsElement.textContent = this.coins;
    }
  }
  
  // 显示消息
  showMessage(message, type = 'info') {
    const messageDiv = document.createElement('div');
    messageDiv.className = `shop-message shop-message-${type}`;
    messageDiv.textContent = message;
    
    const style = {
      position: 'fixed',
      top: '20px',
      right: '20px',
      padding: '10px 20px',
      borderRadius: '5px',
      color: 'white',
      fontWeight: 'bold',
      zIndex: '10000',
      animation: 'slideIn 0.3s ease-out'
    };
    
    const colors = {
      success: '#00aa00',
      error: '#aa0000',
      warning: '#aa6600',
      info: '#0066aa'
    };
    
    Object.assign(messageDiv.style, style);
    messageDiv.style.background = colors[type] || colors.info;
    
    document.body.appendChild(messageDiv);
    
    setTimeout(() => {
      messageDiv.remove();
    }, 3000);
  }
  
  // 添加元宝
  addCoins(amount) {
    this.coins += amount;
    this.updateCoinsDisplay();
    this.saveShopData();
  }
  
  // 保存商城数据
  saveShopData() {
    const shopData = {
      coins: this.coins,
      ownedItems: this.ownedItems
    };
    localStorage.setItem('planeShooterShop', JSON.stringify(shopData));
  }
  
  // 加载商城数据
  loadShopData() {
    const savedData = localStorage.getItem('planeShooterShop');
    if (savedData) {
      const shopData = JSON.parse(savedData);
      this.coins = shopData.coins || 1000;
      this.ownedItems = shopData.ownedItems || {};
    }
  }
  
  // 重置商城数据
  resetShopData() {
    this.coins = 1000;
    this.ownedItems = {};
    this.saveShopData();
    this.updateCoinsDisplay();
    if (this.isOpen) {
      this.renderItems();
    }
  }
  
  // 获取已拥有的物品效果
  getOwnedEffects() {
    const effects = {};
    const shopItems = this.getShopItems();
    
    Object.entries(this.ownedItems).forEach(([itemId, owned]) => {
      if (owned) {
        // 查找物品
        for (const category of Object.values(shopItems)) {
          if (category[itemId]) {
            const item = category[itemId];
            if (!effects[item.effect]) effects[item.effect] = [];
            effects[item.effect].push({ item, level: owned });
            break;
          }
        }
      }
    });
    
    return effects;
  }
}

// 创建全局商城实例
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ShopSystem;
} else {
  window.ShopSystem = ShopSystem;
  window.shopSystem = new ShopSystem();
}
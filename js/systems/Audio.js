// Audio.js - 音频管理系统
// 根据产品需求文档设计的音频管理系统

class AudioManager {
  constructor() {
    this.sounds = {};
    this.music = {};
    this.soundEnabled = true;
    this.musicEnabled = true;
    this.soundVolume = 0.7;
    this.musicVolume = 0.5;
    this.currentMusic = null;
    this.audioContext = null;
    
    this.loadSettings();
    this.initializeAudioContext();
    this.preloadSounds();
  }
  
  // 初始化音频上下文
  initializeAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn('Web Audio API not supported');
    }
  }
  
  // 预加载音效
  preloadSounds() {
    const soundFiles = {
      // 玩家音效
      playerShoot: this.createBeepSound(800, 0.1),
      playerHit: this.createBeepSound(200, 0.3),
      playerDie: this.createBeepSound(150, 0.5),
      
      // 敌机音效
      enemyHit: this.createBeepSound(300, 0.2),
      enemyDie: this.createBeepSound(250, 0.3),
      bossHit: this.createBeepSound(400, 0.2),
      bossDie: this.createBeepSound(100, 1.0),
      
      // 武器音效
      bomb: this.createExplosionSound(),
      laser: this.createLaserSound(),
      missile: this.createMissileSound(),
      plasma: this.createPlasmaSound(),
      
      // 技能音效
      timeControl: this.createTimeControlSound(),
      shield: this.createShieldSound(),
      rapidFire: this.createRapidFireSound(),
      magnetField: this.createMagnetFieldSound(),
      
      // 系统音效
      levelUp: this.createLevelUpSound(),
      achievement: this.createAchievementSound(),
      purchase: this.createPurchaseSound(),
      powerUp: this.createPowerUpSound(),
      
      // UI音效
      buttonClick: this.createBeepSound(600, 0.1),
      menuOpen: this.createBeepSound(700, 0.15),
      menuClose: this.createBeepSound(500, 0.15)
    };
    
    // 创建音频元素
    Object.keys(soundFiles).forEach(soundName => {
      this.sounds[soundName] = soundFiles[soundName];
    });
    
    // 预加载背景音乐
    this.preloadMusic();
  }
  
  // 预加载背景音乐
  preloadMusic() {
    // 由于无法加载外部音频文件，使用程序生成的音乐
    this.music = {
      menu: this.createMenuMusic(),
      game: this.createGameMusic(),
      boss: this.createBossMusic(),
      victory: this.createVictoryMusic(),
      gameOver: this.createGameOverMusic()
    };
  }
  
  // 创建简单的蜂鸣音效
  createBeepSound(frequency, duration) {
    return {
      frequency,
      duration,
      type: 'beep'
    };
  }
  
  // 创建爆炸音效
  createExplosionSound() {
    return {
      type: 'explosion',
      duration: 0.5
    };
  }
  
  // 创建激光音效
  createLaserSound() {
    return {
      type: 'laser',
      duration: 2.0
    };
  }
  
  // 创建导弹音效
  createMissileSound() {
    return {
      type: 'missile',
      duration: 1.0
    };
  }
  
  // 创建等离子音效
  createPlasmaSound() {
    return {
      type: 'plasma',
      duration: 1.5
    };
  }
  
  // 创建时间控制音效
  createTimeControlSound() {
    return {
      type: 'timeControl',
      duration: 2.0
    };
  }
  
  // 创建护盾音效
  createShieldSound() {
    return {
      type: 'shield',
      duration: 0.8
    };
  }
  
  // 创建快速射击音效
  createRapidFireSound() {
    return {
      type: 'rapidFire',
      duration: 1.0
    };
  }
  
  // 创建磁场音效
  createMagnetFieldSound() {
    return {
      type: 'magnetField',
      duration: 1.5
    };
  }
  
  // 创建升级音效
  createLevelUpSound() {
    return {
      type: 'levelUp',
      duration: 1.0
    };
  }
  
  // 创建成就音效
  createAchievementSound() {
    return {
      type: 'achievement',
      duration: 1.5
    };
  }
  
  // 创建购买音效
  createPurchaseSound() {
    return {
      type: 'purchase',
      duration: 0.5
    };
  }
  
  // 创建强化音效
  createPowerUpSound() {
    return {
      type: 'powerUp',
      duration: 0.8
    };
  }
  
  // 创建菜单音乐
  createMenuMusic() {
    return {
      type: 'music',
      name: 'menu',
      tempo: 120,
      loop: true
    };
  }
  
  // 创建游戏音乐
  createGameMusic() {
    return {
      type: 'music',
      name: 'game',
      tempo: 140,
      loop: true
    };
  }
  
  // 创建Boss音乐
  createBossMusic() {
    return {
      type: 'music',
      name: 'boss',
      tempo: 160,
      loop: true
    };
  }
  
  // 创建胜利音乐
  createVictoryMusic() {
    return {
      type: 'music',
      name: 'victory',
      tempo: 100,
      loop: false
    };
  }
  
  // 创建游戏结束音乐
  createGameOverMusic() {
    return {
      type: 'music',
      name: 'gameOver',
      tempo: 80,
      loop: false
    };
  }
  
  // 播放音效
  playSound(soundName, volume = 1.0) {
    if (!this.soundEnabled || !this.sounds[soundName]) {
      return;
    }
    
    const sound = this.sounds[soundName];
    const actualVolume = this.soundVolume * volume;
    
    if (this.audioContext) {
      this.playWebAudioSound(sound, actualVolume);
    } else {
      this.playFallbackSound(sound, actualVolume);
    }
  }
  
  // 使用Web Audio API播放音效
  playWebAudioSound(sound, volume) {
    try {
      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);
      
      switch (sound.type) {
        case 'beep':
          oscillator.frequency.setValueAtTime(sound.frequency, this.audioContext.currentTime);
          oscillator.type = 'square';
          break;
          
        case 'explosion':
          oscillator.frequency.setValueAtTime(100, this.audioContext.currentTime);
          oscillator.frequency.exponentialRampToValueAtTime(50, this.audioContext.currentTime + sound.duration);
          oscillator.type = 'sawtooth';
          break;
          
        case 'laser':
          oscillator.frequency.setValueAtTime(1000, this.audioContext.currentTime);
          oscillator.frequency.linearRampToValueAtTime(500, this.audioContext.currentTime + sound.duration);
          oscillator.type = 'sine';
          break;
          
        case 'missile':
          oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
          oscillator.frequency.linearRampToValueAtTime(800, this.audioContext.currentTime + sound.duration);
          oscillator.type = 'triangle';
          break;
          
        case 'plasma':
          oscillator.frequency.setValueAtTime(300, this.audioContext.currentTime);
          oscillator.frequency.setValueAtTime(600, this.audioContext.currentTime + 0.1);
          oscillator.frequency.setValueAtTime(300, this.audioContext.currentTime + 0.2);
          oscillator.type = 'sine';
          break;
          
        case 'timeControl':
          oscillator.frequency.setValueAtTime(800, this.audioContext.currentTime);
          oscillator.frequency.exponentialRampToValueAtTime(200, this.audioContext.currentTime + sound.duration);
          oscillator.type = 'sine';
          break;
          
        case 'shield':
          oscillator.frequency.setValueAtTime(400, this.audioContext.currentTime);
          oscillator.type = 'triangle';
          break;
          
        case 'rapidFire':
          oscillator.frequency.setValueAtTime(600, this.audioContext.currentTime);
          oscillator.type = 'square';
          break;
          
        case 'magnetField':
          oscillator.frequency.setValueAtTime(300, this.audioContext.currentTime);
          oscillator.frequency.setValueAtTime(500, this.audioContext.currentTime + 0.5);
          oscillator.frequency.setValueAtTime(300, this.audioContext.currentTime + 1.0);
          oscillator.type = 'sine';
          break;
          
        case 'levelUp':
          oscillator.frequency.setValueAtTime(523, this.audioContext.currentTime);
          oscillator.frequency.setValueAtTime(659, this.audioContext.currentTime + 0.2);
          oscillator.frequency.setValueAtTime(784, this.audioContext.currentTime + 0.4);
          oscillator.frequency.setValueAtTime(1047, this.audioContext.currentTime + 0.6);
          oscillator.type = 'sine';
          break;
          
        case 'achievement':
          oscillator.frequency.setValueAtTime(440, this.audioContext.currentTime);
          oscillator.frequency.setValueAtTime(554, this.audioContext.currentTime + 0.3);
          oscillator.frequency.setValueAtTime(659, this.audioContext.currentTime + 0.6);
          oscillator.frequency.setValueAtTime(880, this.audioContext.currentTime + 0.9);
          oscillator.type = 'sine';
          break;
          
        case 'purchase':
          oscillator.frequency.setValueAtTime(800, this.audioContext.currentTime);
          oscillator.frequency.setValueAtTime(1000, this.audioContext.currentTime + 0.1);
          oscillator.type = 'sine';
          break;
          
        case 'powerUp':
          oscillator.frequency.setValueAtTime(400, this.audioContext.currentTime);
          oscillator.frequency.linearRampToValueAtTime(800, this.audioContext.currentTime + sound.duration);
          oscillator.type = 'triangle';
          break;
          
        default:
          oscillator.frequency.setValueAtTime(440, this.audioContext.currentTime);
          oscillator.type = 'sine';
      }
      
      gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + sound.duration);
      
      oscillator.start(this.audioContext.currentTime);
      oscillator.stop(this.audioContext.currentTime + sound.duration);
      
    } catch (e) {
      console.warn('Error playing Web Audio sound:', e);
    }
  }
  
  // 备用音效播放方法
  playFallbackSound(sound, volume) {
    // 简单的控制台提示，实际项目中可以使用HTML5 Audio
    console.log(`Playing sound: ${sound.type || 'beep'} at volume ${volume}`);
  }
  
  // 播放背景音乐
  playMusic(musicName, fadeIn = true) {
    if (!this.musicEnabled || !this.music[musicName]) {
      return;
    }
    
    // 停止当前音乐
    this.stopMusic();
    
    this.currentMusic = musicName;
    
    // 实际项目中这里会播放真实的音乐文件
    console.log(`Playing music: ${musicName}`);
    
    // 模拟音乐播放
    if (this.music[musicName].loop) {
      this.musicLoop = setInterval(() => {
        // 音乐循环逻辑
      }, 1000);
    }
  }
  
  // 停止背景音乐
  stopMusic(fadeOut = true) {
    if (this.currentMusic) {
      console.log(`Stopping music: ${this.currentMusic}`);
      this.currentMusic = null;
    }
    
    if (this.musicLoop) {
      clearInterval(this.musicLoop);
      this.musicLoop = null;
    }
  }
  
  // 暂停背景音乐
  pauseMusic() {
    if (this.currentMusic) {
      console.log(`Pausing music: ${this.currentMusic}`);
      // 实际项目中这里会暂停音乐播放
    }
  }
  
  // 恢复背景音乐
  resumeMusic() {
    if (this.currentMusic) {
      console.log(`Resuming music: ${this.currentMusic}`);
      // 实际项目中这里会恢复音乐播放
    }
  }
  
  // 设置音效音量
  setSoundVolume(volume) {
    this.soundVolume = Math.max(0, Math.min(1, volume));
    this.saveSettings();
  }
  
  // 设置音乐音量
  setMusicVolume(volume) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    this.saveSettings();
  }
  
  // 切换音效开关
  toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    this.saveSettings();
    return this.soundEnabled;
  }
  
  // 切换音乐开关
  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (!this.musicEnabled) {
      this.stopMusic();
    }
    this.saveSettings();
    return this.musicEnabled;
  }
  
  // 获取音频设置
  getSettings() {
    return {
      soundEnabled: this.soundEnabled,
      musicEnabled: this.musicEnabled,
      soundVolume: this.soundVolume,
      musicVolume: this.musicVolume
    };
  }
  
  // 保存设置
  saveSettings() {
    const settings = this.getSettings();
    localStorage.setItem('planeShooterAudioSettings', JSON.stringify(settings));
  }
  
  // 加载设置
  loadSettings() {
    const savedSettings = localStorage.getItem('planeShooterAudioSettings');
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      this.soundEnabled = settings.soundEnabled !== undefined ? settings.soundEnabled : true;
      this.musicEnabled = settings.musicEnabled !== undefined ? settings.musicEnabled : true;
      this.soundVolume = settings.soundVolume !== undefined ? settings.soundVolume : 0.7;
      this.musicVolume = settings.musicVolume !== undefined ? settings.musicVolume : 0.5;
    }
  }
  
  // 重置设置
  resetSettings() {
    this.soundEnabled = true;
    this.musicEnabled = true;
    this.soundVolume = 0.7;
    this.musicVolume = 0.5;
    this.saveSettings();
  }
  
  // 播放随机音效（用于测试）
  playRandomSound() {
    const soundNames = Object.keys(this.sounds);
    const randomSound = soundNames[Math.floor(Math.random() * soundNames.length)];
    this.playSound(randomSound);
  }
  
  // 获取音频状态信息
  getAudioInfo() {
    return {
      audioContextSupported: !!this.audioContext,
      currentMusic: this.currentMusic,
      soundsLoaded: Object.keys(this.sounds).length,
      musicTracksLoaded: Object.keys(this.music).length,
      settings: this.getSettings()
    };
  }
}

// 音频管理器单例
let audioManagerInstance = null;

// 获取音频管理器实例
function getAudioManager() {
  if (!audioManagerInstance) {
    audioManagerInstance = new AudioManager();
  }
  return audioManagerInstance;
}

// 导出类和函数
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { AudioManager, getAudioManager };
} else {
  window.AudioManager = getAudioManager();
  
  // 为了向后兼容，也导出类
  window.AudioManagerClass = AudioManager;
}

// 自动初始化音频管理器
if (typeof window !== 'undefined') {
  // 等待用户交互后初始化音频上下文
  document.addEventListener('click', function initAudio() {
    if (window.AudioManager && window.AudioManager.audioContext) {
      window.AudioManager.audioContext.resume();
    }
    document.removeEventListener('click', initAudio);
  }, { once: true });
}
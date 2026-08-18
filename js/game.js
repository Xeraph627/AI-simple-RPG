/**
 * 简易RPG游戏核心系统
 * 幻想世界 - Fantasy World RPG
 */

// ==================== 游戏配置 ====================
const GAME_CONFIG = {
    maxHealth: 100,
    startingHealth: 70,
    inventorySlots: 12, // 扩展到12格
    startingLevel: 1,
    startingExp: 0,
    levelUpExp: 100,
    expGrowthRate: 1.5
};

// ==================== 角色系统 ====================
class Player {
    constructor() {
        this.reset();
    }
    
    reset() {
        this.name = "勇敢的冒险者";
        this.level = GAME_CONFIG.startingLevel;
        this.exp = GAME_CONFIG.startingExp;
        this.health = GAME_CONFIG.startingHealth;
        this.maxHealth = GAME_CONFIG.maxHealth;
        
        // 基础属性
        this.attributes = {
            strength: 10,    // 力量（影响攻击力）
            agility: 8,      // 敏捷（影响闪避和命中）
            intelligence: 5, // 智力（影响魔法伤害）
            defense: 5,      // 防御力
            luck: 2          // 幸运（影响暴击和掉落）
        };
        
        // 战斗属性（计算得出）
        this.stats = {
            attack: 0,
            magicAttack: 0,
            hitRate: 0,
            dodgeRate: 0,
            critRate: 0,
            critDamage: 0
        };
        
        this.calculateStats();
    }
    
    calculateStats() {
        // 计算战斗属性
        this.stats.attack = this.attributes.strength * 2 + this.level;
        this.stats.magicAttack = this.attributes.intelligence * 2 + this.level;
        this.stats.hitRate = 80 + this.attributes.agility * 2; // 基础80%命中率
        this.stats.dodgeRate = this.attributes.agility * 1.5; // 敏捷影响闪避
        this.stats.critRate = this.attributes.luck * 2 + 5; // 基础5%暴击率
        this.stats.critDamage = 150 + this.attributes.luck * 5; // 150%暴击伤害
    }
    
    gainExp(amount) {
        this.exp += amount;
        let leveledUp = false;
        
        // 支持一次获得大量经验时连续升级，并保留溢出经验
        while (true) {
            const requiredExp = Math.floor(GAME_CONFIG.levelUpExp * Math.pow(GAME_CONFIG.expGrowthRate, this.level - 1));
            if (this.exp >= requiredExp) {
                this.exp -= requiredExp;
                this.applyLevelUp();
                leveledUp = true;
            } else {
                break;
            }
        }
        return leveledUp;
    }
    
    applyLevelUp() {
        this.level++;
        this.maxHealth += 20;
        this.health = this.maxHealth; // 升级回满血量
        
        // 提升属性
        this.attributes.strength += 2;
        this.attributes.agility += 1;
        this.attributes.intelligence += 1;
        this.attributes.defense += 1;
        this.attributes.luck += 0.5;
        
        this.calculateStats();
    }
    
    heal(amount) {
        this.health = Math.min(this.maxHealth, this.health + amount);
        return this.health;
    }
    
    takeDamage(amount) {
        const actualDamage = Math.max(1, amount - this.attributes.defense);
        this.health = Math.max(0, this.health - actualDamage);
        return actualDamage;
    }
    
    isAlive() {
        return this.health > 0;
    }
    
    getHealthPercent() {
        return (this.health / this.maxHealth) * 100;
    }
    
    getExpPercent() {
        const currentLevelExp = Math.floor(GAME_CONFIG.levelUpExp * Math.pow(GAME_CONFIG.expGrowthRate, this.level - 1));
        const nextLevelExp = Math.floor(GAME_CONFIG.levelUpExp * Math.pow(GAME_CONFIG.expGrowthRate, this.level));
        const expInCurrentLevel = this.exp - currentLevelExp;
        const expNeeded = nextLevelExp - currentLevelExp;
        return (expInCurrentLevel / expNeeded) * 100;
    }
}

// ==================== 物品系统 ====================
const ITEM_TYPES = {
    WEAPON: 'weapon',
    ARMOR: 'armor',
    CONSUMABLE: 'consumable',
    MATERIAL: 'material',
    QUEST: 'quest'
};

const ITEM_RARITIES = {
    COMMON: 'common',
    UNCOMMON: 'uncommon',
    RARE: 'rare',
    EPIC: 'epic',
    LEGENDARY: 'legendary'
};

class Item {
    constructor(id, name, type, icon, description = "", rarity = ITEM_RARITIES.COMMON, 
                effects = {}, value = 0, maxStack = 99) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.icon = icon;
        this.description = description;
        this.rarity = rarity;
        this.effects = effects; // 使用效果
        this.value = value; // 价值/效果值
        this.maxStack = maxStack; // 最大叠加数
    }
    
    use(player, target = null) {
        if (this.type === ITEM_TYPES.CONSUMABLE) {
            if (this.effects.heal) {
                const healAmount = this.value;
                player.heal(healAmount);
                return { success: true, message: `使用${this.name}，回复${healAmount}点生命值` };
            }
        }
        return { success: false, message: "无法使用此物品" };
    }
    
    getRarityColor() {
        const colors = {
            [ITEM_RARITIES.COMMON]: '#7f8c8d',
            [ITEM_RARITIES.UNCOMMON]: '#2ecc71',
            [ITEM_RARITIES.RARE]: '#3498db',
            [ITEM_RARITIES.EPIC]: '#9b59b6',
            [ITEM_RARITIES.LEGENDARY]: '#f1c40f'
        };
        return colors[this.rarity] || '#ffffff';
    }
}

// 预设物品
const ITEMS = {
    // 武器
    iron_sword: new Item('iron_sword', '铁剑', ITEM_TYPES.WEAPON, '⚔️', '普通的铁制长剑', ITEM_RARITIES.COMMON, {}, 5),
    steel_sword: new Item('steel_sword', '钢剑', ITEM_TYPES.WEAPON, '🗡️', '锋利的钢制长剑', ITEM_RARITIES.UNCOMMON, {}, 12),
    magic_staff: new Item('magic_staff', '魔法法杖', ITEM_TYPES.WEAPON, '🪄', '散发魔法能量的法杖', ITEM_RARITIES.RARE, {}, 20),
    dragon_slayer: new Item('dragon_slayer', '屠龙圣剑', ITEM_TYPES.WEAPON, '⚔️', '传说中斩杀恶龙的神圣之剑', ITEM_RARITIES.LEGENDARY, {}, 100),
    
    // 防具
    wooden_shield: new Item('wooden_shield', '木盾', ITEM_TYPES.ARMOR, '🛡️', '坚固的木制盾牌', ITEM_RARITIES.COMMON, {}, 3),
    leather_armor: new Item('leather_armor', '皮甲', ITEM_TYPES.ARMOR, '👕', '轻便的皮甲', ITEM_RARITIES.COMMON, {}, 5),
    
    // 消耗品
    health_potion: new Item('health_potion', '生命药水', ITEM_TYPES.CONSUMABLE, '💊', '回复生命值的药水', ITEM_RARITIES.UNCOMMON, { heal: true }, 25, 99),
    greater_health_potion: new Item('greater_health_potion', '高级生命药水', ITEM_TYPES.CONSUMABLE, '🧪', '回复大量生命值', ITEM_RARITIES.RARE, { heal: true }, 50, 99),
    
    // 材料
    stardust: new Item('stardust', '星尘', ITEM_TYPES.MATERIAL, '⭐', '稀有的星尘，用于合成', ITEM_RARITIES.RARE, {}, 1, 99),
    dark_essence: new Item('dark_essence', '黑暗精华', ITEM_TYPES.MATERIAL, '⚫', '黑暗力量的结晶', ITEM_RARITIES.EPIC, {}, 1, 99),
    
    // 任务物品
    ancient_map: new Item('ancient_map', '古代地图', ITEM_TYPES.QUEST, '🗺️', '指向神器的古代地图', ITEM_RARITIES.LEGENDARY, {}, 1, 1)
};

// ==================== 物品栏系统 ====================
class Inventory {
    constructor(slotCount = GAME_CONFIG.inventorySlots) {
        this.slots = [];
        this.slotCount = slotCount;
        
        for (let i = 0; i < slotCount; i++) {
            this.slots.push(null);
        }
    }
    
    addItem(itemId, count = 1) {
        const item = ITEMS[itemId];
        if (!item) return false;
        
        // 检查是否可以叠加
        for (let i = 0; i < this.slots.length; i++) {
            if (this.slots[i] && this.slots[i].item.id === itemId && 
                this.slots[i].count < item.maxStack) {
                this.slots[i].count += count;
                return true;
            }
        }
        
        // 寻找空位
        for (let i = 0; i < this.slots.length; i++) {
            if (!this.slots[i]) {
                this.slots[i] = { item, count: Math.min(count, item.maxStack) };
                return true;
            }
        }
        
        return false; // 物品栏满了
    }
    
    removeItem(slotIndex, count = 1) {
        if (slotIndex < 0 || slotIndex >= this.slots.length) return false;
        
        const slot = this.slots[slotIndex];
        if (!slot) return false;
        
        if (slot.count <= count) {
            this.slots[slotIndex] = null;
        } else {
            slot.count -= count;
        }
        
        return true;
    }
    
    useItem(slotIndex, player, target = null) {
        if (slotIndex < 0 || slotIndex >= this.slots.length) return null;
        
        const slot = this.slots[slotIndex];
        if (!slot || !slot.item) return null;
        
        const result = slot.item.use(player, target);
        if (result.success) {
            this.removeItem(slotIndex, 1);
        }
        
        return result;
    }
    
    getItemCount(itemId) {
        let count = 0;
        for (const slot of this.slots) {
            if (slot && slot.item.id === itemId) {
                count += slot.count;
            }
        }
        return count;
    }
    
    isFull() {
        return this.slots.every(slot => slot !== null);
    }
}

// ==================== 敌人系统 ====================
class Enemy {
    constructor(id, name, icon, baseHealth, baseAttack, baseDefense, expReward, goldReward, 
                description = "", rarity = ITEM_RARITIES.COMMON, level = 1, dropTable = []) {
        this.id = id;
        this.name = name;
        this.icon = icon;
        this.description = description;
        this.rarity = rarity;
        
        this.health = baseHealth;
        this.maxHealth = baseHealth;
        this.attack = baseAttack;
        this.defense = baseDefense;
        this.expReward = expReward;
        this.goldReward = goldReward;
        
        this.baseLevel = level; // 基础等级（用于场景展示与掉落缩放）
        this.level = level;     // 战斗等级（进入战斗后缩放到玩家等级）
        this.dropTable = dropTable; // 专属掉落表 [{ id, chance }]
    }
    
    scaleToLevel(level) {
        this.level = level;
        const scaleFactor = 1 + (level - 1) * 0.3; // 每级提升30%属性
        
        this.maxHealth = Math.floor(this.maxHealth * scaleFactor);
        this.health = this.maxHealth;
        this.attack = Math.floor(this.attack * scaleFactor);
        this.defense = Math.floor(this.defense * scaleFactor);
        this.expReward = Math.floor(this.expReward * scaleFactor);
        this.goldReward = Math.floor(this.goldReward * scaleFactor);
    }
    
    takeDamage(amount) {
        const actualDamage = Math.max(1, amount - this.defense);
        this.health = Math.max(0, this.health - actualDamage);
        return actualDamage;
    }
    
    isAlive() {
        return this.health > 0;
    }
    
    getHealthPercent() {
        return (this.health / this.maxHealth) * 100;
    }
    
    attackPlayer(player) {
        // 命中判定（考虑玩家闪避）
        const hitChance = Math.max(20, 80 + (this.level * 2) - player.stats.dodgeRate);
        const randomHit = Math.random() * 100;
        
        if (randomHit > hitChance) {
            return { hit: false, damage: 0, message: `${this.name}的攻击被${player.name}闪避了！` };
        }
        
        // 计算伤害
        let damage = this.attack;
        
        // 暴击判定
        const critChance = 10 + (this.level * 0.5); // 敌人暴击率
        const randomCrit = Math.random() * 100;
        
        if (randomCrit < critChance) {
            damage = Math.floor(damage * 1.5);
            return { hit: true, damage, crit: true, message: `${this.name}暴击！造成${damage}点伤害！` };
        }
        
        return { hit: true, damage, crit: false, message: `${this.name}造成${damage}点伤害！` };
    }
}

// 预设敌人（含基础等级与专属掉落表）
const ENEMIES = {
    goblin: new Enemy('goblin', '哥布林', '👹', 30, 8, 2, 20, 10, '小型的绿色生物，喜欢偷窃', ITEM_RARITIES.COMMON, 2,
        [{ id: 'health_potion', chance: 0.35 }, { id: 'stardust', chance: 0.1 }]),
    skeleton: new Enemy('skeleton', '骷髅战士', '💀', 40, 12, 4, 30, 15, '复活的骨骼战士', ITEM_RARITIES.COMMON, 5,
        [{ id: 'stardust', chance: 0.25 }, { id: 'iron_sword', chance: 0.15 }]),
    orc: new Enemy('orc', '兽人', '🧌', 60, 15, 6, 40, 20, '强壮的兽人战士', ITEM_RARITIES.UNCOMMON, 8,
        [{ id: 'stardust', chance: 0.3 }, { id: 'steel_sword', chance: 0.15 }]),
    dark_knight: new Enemy('dark_knight', '黑暗骑士', '🏇', 80, 20, 10, 60, 30, '被黑暗力量腐化的骑士', ITEM_RARITIES.RARE, 12,
        [{ id: 'dark_essence', chance: 0.4 }, { id: 'steel_sword', chance: 0.2 }]),
    dragon: new Enemy('dragon', '幼年龙', '🐉', 120, 25, 15, 100, 50, '强大的飞行生物', ITEM_RARITIES.EPIC, 16,
        [{ id: 'dark_essence', chance: 0.6 }, { id: 'magic_staff', chance: 0.3 }]),
    demon: new Enemy('demon', '恶魔', '👿', 150, 30, 20, 150, 100, '黑暗力量的化身', ITEM_RARITIES.LEGENDARY, 22,
        [{ id: 'dark_essence', chance: 0.8 }, { id: 'dragon_slayer', chance: 0.1 }, { id: 'ancient_map', chance: 0.15 }])
};

// ==================== 战斗系统 ====================
class BattleSystem {
    constructor(player, inventory) {
        this.player = player;
        this.inventory = inventory;
        this.enemy = null;
        this.isInBattle = false;
        this.battleLog = [];
        this.turn = 0;
    }
    
    startBattle(enemyId) {
        const enemyTemplate = ENEMIES[enemyId];
        if (!enemyTemplate) return false;
        
        // 根据玩家等级缩放敌人（克隆模板，避免污染预设数据）
        const enemy = new Enemy(
            enemyTemplate.id,
            enemyTemplate.name,
            enemyTemplate.icon,
            enemyTemplate.maxHealth,
            enemyTemplate.attack,
            enemyTemplate.defense,
            enemyTemplate.expReward,
            enemyTemplate.goldReward,
            enemyTemplate.description,
            enemyTemplate.rarity,
            enemyTemplate.baseLevel,
            enemyTemplate.dropTable
        );
        
        // 缩放到玩家等级
        enemy.scaleToLevel(this.player.level);
        
        this.enemy = enemy;
        this.isInBattle = true;
        this.turn = 0;
        this.battleLog = [];
        
        this.addLog(`⚔️ 战斗开始！遇到了Lv.${enemy.baseLevel}的${enemy.name}`);
        this.addLog(`👤 你的生命值：${this.player.health}/${this.player.maxHealth}`);
        this.addLog(`👹 敌人生命值：${enemy.health}/${enemy.maxHealth}`);
        
        return true;
    }
    
    endBattle() {
        this.isInBattle = false;
        this.enemy = null;
    }
    
    playerAttack() {
        if (!this.isInBattle || !this.enemy) return null;
        
        this.turn++;
        
        // ---------- 玩家攻击 ----------
        let playerHit = true;
        const hitRoll = Math.random() * 100;
        
        if (hitRoll > this.player.stats.hitRate) {
            playerHit = false;
            this.addLog(`💨 你的攻击被${this.enemy.name}躲开了！`);
        } else {
            // 暴击判定
            const critRoll = Math.random() * 100;
            const isCrit = critRoll < this.player.stats.critRate;
            
            let damage = this.player.stats.attack + Math.floor(Math.random() * 5);
            if (isCrit) {
                damage = Math.floor(damage * this.player.stats.critDamage / 100);
            }
            
            const actualDamage = this.enemy.takeDamage(damage);
            
            if (isCrit) {
                this.addLog(`💥 暴击！你对${this.enemy.name}造成${actualDamage}点伤害！`);
            } else {
                this.addLog(`💥 你对${this.enemy.name}造成${actualDamage}点伤害！`);
            }
        }
        
        // 检查敌人死亡
        if (!this.enemy.isAlive()) {
            const expGain = this.enemy.expReward;
            const goldGain = this.enemy.goldReward;
            const enemyId = this.enemy.id;
            
            const leveledUp = this.player.gainExp(expGain);
            
            this.addLog(`🎉 你击败了${this.enemy.name}!`);
            this.addLog(`📈 获得${expGain}经验值`);
            this.addLog(`💰 获得${goldGain}金币`);
            
            // 可能掉落物品
            const drops = this.tryDropItems();
            
            this.endBattle();
            return { result: 'win', exp: expGain, gold: goldGain, drops, levelUp: leveledUp, enemyId };
        }
        
        // ---------- 敌人反击 ----------
        const enemyAction = this.enemy.attackPlayer(this.player);
        
        if (enemyAction.hit) {
            const actualDamage = this.player.takeDamage(enemyAction.damage);
            this.addLog(enemyAction.message);
            
            // 检查玩家死亡
            if (!this.player.isAlive()) {
                this.addLog(`☠️ 你被${this.enemy.name}击败了...`);
                this.endBattle();
                return { result: 'lose' };
            }
        } else {
            this.addLog(enemyAction.message);
        }
        
        this.addLog(`👤 你的生命值：${this.player.health}/${this.player.maxHealth}`);
        this.addLog(`👹 敌人生命值：${this.enemy.health}/${this.enemy.maxHealth}`);
        
        return { result: 'continue' };
    }
    
    useItemInBattle(slotIndex) {
        if (!this.isInBattle) return null;
        
        const result = this.inventory.useItem(slotIndex, this.player);
        if (result && result.success) {
            this.addLog(result.message);
            this.addLog(`👤 你的生命值：${this.player.health}/${this.player.maxHealth}`);
            
            // 敌人反击
            if (this.enemy && this.enemy.isAlive()) {
                const enemyAction = this.enemy.attackPlayer(this.player);
                
                if (enemyAction.hit) {
                    const actualDamage = this.player.takeDamage(enemyAction.damage);
                    this.addLog(enemyAction.message);
                    
                    // 检查玩家死亡
                    if (!this.player.isAlive()) {
                        this.addLog(`☠️ 你被${this.enemy.name}击败了...`);
                        this.endBattle();
                        return { ...result, death: true };
                    }
                } else {
                    this.addLog(enemyAction.message);
                }
                
                this.addLog(`👤 你的生命值：${this.player.health}/${this.player.maxHealth}`);
                this.addLog(`👹 敌人生命值：${this.enemy.health}/${this.enemy.maxHealth}`);
            }
        }
        
        return result;
    }
    
    tryDropItems() {
        // 根据敌人专属掉落表判定掉落（幸运影响掉率）
        const drops = [];
        const luckBonus = this.player.attributes.luck * 2;
        
        for (const drop of this.enemy.dropTable || []) {
            const chance = Math.min(0.95, (drop.chance || 0) + luckBonus / 100);
            if (Math.random() < chance) {
                if (this.inventory.addItem(drop.id, 1)) {
                    const item = ITEMS[drop.id];
                    this.addLog(`🎁 敌人掉落了${item.icon}${item.name}`);
                    drops.push(drop.id);
                }
            }
        }
        
        return drops;
    }
    
    addLog(message) {
        this.battleLog.push(message);
        if (this.battleLog.length > 20) {
            this.battleLog.shift();
        }
    }
    
    getBattleLog() {
        return [...this.battleLog];
    }
}

// ==================== 游戏状态管理 ====================
class GameState {
    constructor() {
        this.player = new Player();
        this.inventory = new Inventory();
        this.battleSystem = new BattleSystem(this.player, this.inventory);
        this.gold = 0;
        this.currentScene = 'world'; // world, battle, inventory, etc.
        
        // 任务系统延迟初始化（依赖 quests.js，加载后再创建）
        this.questSystem = null;
        
        // 初始化物品栏
        this.initializeInventory();
    }
    
    initializeInventory() {
        // 添加一些初始物品
        this.inventory.addItem('iron_sword', 1);
        this.inventory.addItem('wooden_shield', 1);
        this.inventory.addItem('health_potion', 3);
        this.inventory.addItem('stardust', 1);
    }
    
    startBattle(enemyId) {
        return this.battleSystem.startBattle(enemyId);
    }
    
    playerAttack() {
        return this.battleSystem.playerAttack();
    }
    
    useItem(slotIndex) {
        if (this.battleSystem.isInBattle) {
            return this.battleSystem.useItemInBattle(slotIndex);
        } else {
            return this.inventory.useItem(slotIndex, this.player);
        }
    }
    
    getPlayer() {
        return this.player;
    }
    
    getInventory() {
        return this.inventory;
    }
    
    getBattleSystem() {
        return this.battleSystem;
    }
    
    getQuestSystem() {
        return this.ensureQuestSystem();
    }
    
    /** 确保任务系统已创建（quests.js 加载完成后才能实例化） */
    ensureQuestSystem() {
        if (!this.questSystem) {
            this.questSystem = new QuestSystem(this.player, this.inventory, (gold) => this.addGold(gold));
        }
        return this.questSystem;
    }
    
    acceptQuest(questId) {
        return this.ensureQuestSystem().acceptQuest(questId);
    }
    
    completeQuest(questId) {
        return this.ensureQuestSystem().completeQuest(questId);
    }
    
    /**
     * 敌人被击败后的任务联动（击杀任务 + 收集掉落任务）
     * @param {string} enemyId 被击败的敌人id
     * @param {string[]} drops 掉落的物品id列表
     * @returns {Array} 完成的任务结果列表
     */
    onEnemyDefeated(enemyId, drops = []) {
        const results = [];
        results.push(...this.ensureQuestSystem().updateQuestProgress({ enemyId }));
        
        for (const itemId of drops) {
            results.push(...this.ensureQuestSystem().updateQuestProgress({ itemId }));
        }
        
        return results.filter(Boolean);
    }
    
    /** 玩家战败处理：复活至30%生命值，并损失10%金币 */
    handleDefeat() {
        this.player.health = Math.max(1, Math.floor(this.player.maxHealth * 0.3));
        const goldLoss = Math.floor(this.gold * 0.1);
        this.gold = Math.max(0, this.gold - goldLoss);
        return goldLoss;
    }
    
    addGold(amount) {
        this.gold += amount;
        return this.gold;
    }
    
    saveGame() {
        return {
            player: {
                name: this.player.name,
                level: this.player.level,
                exp: this.player.exp,
                health: this.player.health,
                maxHealth: this.player.maxHealth,
                attributes: this.player.attributes
            },
            inventory: this.inventory.slots.map(slot => slot ? {
                itemId: slot.item.id,
                count: slot.count
            } : null),
            gold: this.gold,
            quests: this.ensureQuestSystem().saveQuests()
        };
    }
    
    loadGame(saveData) {
        if (!saveData) return false;
        
        this.player.name = saveData.player.name || this.player.name;
        this.player.level = saveData.player.level || this.player.level;
        this.player.exp = saveData.player.exp || this.player.exp;
        this.player.health = saveData.player.health || this.player.health;
        this.player.maxHealth = saveData.player.maxHealth || this.player.maxHealth;
        this.player.attributes = saveData.player.attributes || this.player.attributes;
        this.player.calculateStats();
        
        this.gold = saveData.gold || 0;
        
        // 重建物品栏
        this.inventory = new Inventory();
        if (saveData.inventory) {
            saveData.inventory.forEach((slot, index) => {
                if (slot && ITEMS[slot.itemId]) {
                    this.inventory.slots[index] = {
                        item: ITEMS[slot.itemId],
                        count: slot.count
                    };
                }
            });
        }
        
        this.battleSystem = new BattleSystem(this.player, this.inventory);
        
        // 重建任务系统并恢复任务进度
        this.questSystem = new QuestSystem(this.player, this.inventory, (gold) => this.addGold(gold));
        this.questSystem.loadQuests(saveData.quests);
        
        return true;
    }
}

// ==================== 工具函数 ====================
function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function getRarityName(rarity) {
    const names = {
        [ITEM_RARITIES.COMMON]: '普通',
        [ITEM_RARITIES.UNCOMMON]: '精良',
        [ITEM_RARITIES.RARE]: '稀有',
        [ITEM_RARITIES.EPIC]: '史诗',
        [ITEM_RARITIES.LEGENDARY]: '传奇'
    };
    return names[rarity] || '未知';
}

// 导出游戏状态实例
const gameState = new GameState();

// 为了在HTML中使用，将关键对象暴露到全局
window.RPG = {
    gameState,
    ITEMS,
    ENEMIES,
    ITEM_TYPES,
    ITEM_RARITIES,
    Player,
    Inventory,
    Enemy,
    BattleSystem,
    GameState
};
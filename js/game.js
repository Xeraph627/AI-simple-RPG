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
        
        // 装备栏（武器/护甲/饰品）
        this.equipment = {
            weapon: null,
            armor: null,
            accessory: null
        };
        
        // 战斗属性（计算得出）
        this.stats = {
            attack: 0,
            magicAttack: 0,
            defense: 0,
            hitRate: 0,
            dodgeRate: 0,
            critRate: 0,
            critDamage: 0
        };
        
        this.onLevelUp = null; // 升级回调（由 GameState 注入）
        
        // 战斗临时增益（防御姿态/圣光术等，仅在战斗内有效，不持久化）
        this.defenseBuff = 0;
        this.defenseBuffTurns = 0;
        
        this.calculateStats();
    }
    
    /** 汇总所有已装备物品的属性加成 */
    getEquipmentBonuses() {
        const bonuses = { attack: 0, magicAttack: 0, defense: 0, maxHealth: 0, hitRate: 0, dodgeRate: 0, critRate: 0, critDamage: 0 };
        for (const slot of Object.keys(this.equipment)) {
            const item = this.equipment[slot];
            if (!item) continue;
            for (const [key, value] of Object.entries(item.stats || {})) {
                bonuses[key] = (bonuses[key] || 0) + value;
            }
        }
        return bonuses;
    }
    
    calculateStats() {
        const eq = this.getEquipmentBonuses();
        // 计算战斗属性（含装备加成）
        this.stats.attack = this.attributes.strength * 2 + this.level + (eq.attack || 0);
        this.stats.magicAttack = this.attributes.intelligence * 2 + this.level + (eq.magicAttack || 0);
        this.stats.defense = this.attributes.defense + (eq.defense || 0);
        this.stats.hitRate = 80 + this.attributes.agility * 2 + (eq.hitRate || 0); // 基础80%命中率
        this.stats.dodgeRate = this.attributes.agility * 1.5 + (eq.dodgeRate || 0); // 敏捷影响闪避
        this.stats.critRate = this.attributes.luck * 2 + 5 + (eq.critRate || 0); // 基础5%暴击率
        this.stats.critDamage = 150 + this.attributes.luck * 5 + (eq.critDamage || 0); // 150%暴击伤害
    }
    
    /**
     * 装备物品（返回被替换下来的旧装备，若槽位原本为空返回 null）
     * @param {Item} item 装备类物品实例
     * @returns {Item|null}
     */
    equip(item) {
        const slot = item.getEquipSlot();
        if (!slot) return null;
        
        const old = this.equipment[slot] || null;
        this.equipment[slot] = item;
        
        // 生命值加成调整（新装备加成 - 旧装备加成）
        const hpBonus = (item.stats.maxHealth || 0) - (old ? (old.stats.maxHealth || 0) : 0);
        if (hpBonus) {
            this.maxHealth = Math.max(1, this.maxHealth + hpBonus);
            this.health = Math.min(this.maxHealth, this.health + Math.max(0, hpBonus));
        }
        
        this.calculateStats();
        return old;
    }
    
    /**
     * 卸下装备（返回卸下的物品，槽位为空返回 null）
     * @param {string} slot weapon | armor | accessory
     * @returns {Item|null}
     */
    unequip(slot) {
        const item = this.equipment[slot];
        if (!item) return null;
        
        this.equipment[slot] = null;
        
        // 生命值加成移除
        const hpBonus = item.stats.maxHealth || 0;
        if (hpBonus) {
            this.maxHealth = Math.max(1, this.maxHealth - hpBonus);
            this.health = Math.min(this.health, this.maxHealth);
        }
        
        this.calculateStats();
        return item;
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
        
        // 升级回调（通知任务系统等）
        if (typeof this.onLevelUp === 'function') {
            this.onLevelUp(this.level);
        }
    }
    
    heal(amount) {
        this.health = Math.min(this.maxHealth, this.health + amount);
        return this.health;
    }
    
    takeDamage(amount) {
        const actualDamage = Math.max(1, amount - this.getEffectiveDefense());
        this.health = Math.max(0, this.health - actualDamage);
        return actualDamage;
    }
    
    /** 有效防御（基础防御 + 战斗防御增益） */
    getEffectiveDefense() {
        return this.stats.defense + (this.defenseBuff || 0);
    }
    
    /** 施加防御增益（取较大值，回合数取较大值） */
    applyDefenseBuff(value, turns) {
        this.defenseBuff = Math.max(this.defenseBuff || 0, value);
        this.defenseBuffTurns = Math.max(this.defenseBuffTurns || 0, turns);
    }
    
    /** 回合推进：防御增益倒计时 */
    tickBuffs() {
        if (this.defenseBuffTurns > 0) {
            this.defenseBuffTurns--;
            if (this.defenseBuffTurns === 0) {
                this.defenseBuff = 0;
            }
        }
    }
    
    isAlive() {
        return this.health > 0;
    }
    
    getHealthPercent() {
        return (this.health / this.maxHealth) * 100;
    }
    
    /**
     * 经验百分比（当前等级内已获经验 / 当前等级所需经验）
     * exp 的语义为「当前等级内已获得的经验」，升级时减去所需值
     */
    getExpPercent() {
        const requiredExp = Math.floor(GAME_CONFIG.levelUpExp * Math.pow(GAME_CONFIG.expGrowthRate, this.level - 1));
        return Math.min(100, (this.exp / requiredExp) * 100);
    }
}

// ==================== 物品系统 ====================
const ITEM_TYPES = {
    WEAPON: 'weapon',
    ARMOR: 'armor',
    ACCESSORY: 'accessory',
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

// 各稀有度对应的最大强化等级
const ENHANCE_LIMITS = {
    [ITEM_RARITIES.COMMON]: 5,
    [ITEM_RARITIES.UNCOMMON]: 8,
    [ITEM_RARITIES.RARE]: 10,
    [ITEM_RARITIES.EPIC]: 12,
    [ITEM_RARITIES.LEGENDARY]: 15
};

class Item {
    constructor(id, name, type, icon, description = "", rarity = ITEM_RARITIES.COMMON, 
                effects = {}, value = 0, maxStack = 99, stats = {}, enhancePerLevel = {}) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.icon = icon;
        this.description = description;
        this.rarity = rarity;
        this.effects = effects; // 使用效果
        this.value = value; // 价值/效果值
        this.maxStack = maxStack; // 最大叠加数
        this.stats = stats; // 装备属性加成 { attack, defense, maxHealth, ... }
        this.enhanceLevel = 0; // 强化等级
        this.maxEnhanceLevel = ENHANCE_LIMITS[rarity] || 10; // 最大强化等级
        this.enhancePerLevel = enhancePerLevel; // 每级强化增加的属性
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
    
    /** 克隆一份独立实例（避免污染预设/跨存档共享） */
    clone() {
        const copy = new Item(
            this.id, this.name, this.type, this.icon, this.description, this.rarity,
            { ...this.effects }, this.value, this.maxStack,
            { ...this.stats }, { ...this.enhancePerLevel }
        );
        copy.enhanceLevel = this.enhanceLevel;
        copy.maxEnhanceLevel = this.maxEnhanceLevel;
        return copy;
    }
    
    /** 是否可装备，返回装备槽位（weapon/armor/accessory）或 null */
    getEquipSlot() {
        if (this.type === ITEM_TYPES.WEAPON) return 'weapon';
        if (this.type === ITEM_TYPES.ARMOR) return 'armor';
        if (this.type === ITEM_TYPES.ACCESSORY) return 'accessory';
        return null;
    }
    
    /** 是否可强化（装备类且未达上限） */
    canEnhance() {
        return this.getEquipSlot() !== null && this.enhanceLevel < this.maxEnhanceLevel;
    }
    
    /** 当前强化成功率（百分比） */
    getEnhanceRate() {
        return Math.max(30, 90 - this.enhanceLevel * 5);
    }
    
    /** 本次强化消耗：{ stardust, gold } */
    getEnhanceCost() {
        return {
            stardust: this.enhanceLevel + 1,
            gold: (this.enhanceLevel + 1) * 20
        };
    }
    
    /** 应用一次强化（等级+1，属性提升） */
    applyEnhance() {
        if (!this.canEnhance()) return false;
        this.enhanceLevel++;
        for (const [key, value] of Object.entries(this.enhancePerLevel)) {
            this.stats[key] = (this.stats[key] || 0) + value;
        }
        return true;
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

// 预设物品（装备类物品 maxStack=1，带属性加成 stats 与每级强化加成 enhancePerLevel）
const ITEMS = {
    // 武器
    iron_sword: new Item('iron_sword', '铁剑', ITEM_TYPES.WEAPON, '⚔️', '普通的铁制长剑', ITEM_RARITIES.COMMON, {}, 5, 1, { attack: 5 }, { attack: 2 }),
    steel_sword: new Item('steel_sword', '钢剑', ITEM_TYPES.WEAPON, '🗡️', '锋利的钢制长剑', ITEM_RARITIES.UNCOMMON, {}, 12, 1, { attack: 10 }, { attack: 2 }),
    magic_staff: new Item('magic_staff', '魔法法杖', ITEM_TYPES.WEAPON, '🪄', '散发魔法能量的法杖', ITEM_RARITIES.RARE, {}, 20, 1, { attack: 8, magicAttack: 12 }, { attack: 1, magicAttack: 2 }),
    dragon_slayer: new Item('dragon_slayer', '屠龙圣剑', ITEM_TYPES.WEAPON, '⚔️', '传说中斩杀恶龙的神圣之剑', ITEM_RARITIES.LEGENDARY, {}, 100, 1, { attack: 25, critRate: 10 }, { attack: 3 }),
    
    // 防具
    wooden_shield: new Item('wooden_shield', '木盾', ITEM_TYPES.ARMOR, '🛡️', '坚固的木制盾牌', ITEM_RARITIES.COMMON, {}, 3, 1, { defense: 3 }, { defense: 2 }),
    leather_armor: new Item('leather_armor', '皮甲', ITEM_TYPES.ARMOR, '👕', '轻便的皮甲', ITEM_RARITIES.COMMON, {}, 5, 1, { defense: 5, maxHealth: 10 }, { defense: 2 }),
    
    // 饰品
    luck_amulet: new Item('luck_amulet', '幸运护符', ITEM_TYPES.ACCESSORY, '🍀', '提升暴击与闪避的护符', ITEM_RARITIES.RARE, {}, 15, 1, { critRate: 5, dodgeRate: 3 }, { critRate: 2, dodgeRate: 1 }),
    
    // 消耗品
    health_potion: new Item('health_potion', '生命药水', ITEM_TYPES.CONSUMABLE, '💊', '回复生命值的药水', ITEM_RARITIES.UNCOMMON, { heal: true }, 25, 99),
    greater_health_potion: new Item('greater_health_potion', '高级生命药水', ITEM_TYPES.CONSUMABLE, '🧪', '回复大量生命值', ITEM_RARITIES.RARE, { heal: true }, 50, 99),
    
    // 材料
    stardust: new Item('stardust', '星尘', ITEM_TYPES.MATERIAL, '⭐', '稀有的星尘，用于制作装备与强化', ITEM_RARITIES.RARE, {}, 1, 99),
    dark_essence: new Item('dark_essence', '黑暗精华', ITEM_TYPES.MATERIAL, '⚫', '黑暗力量的结晶', ITEM_RARITIES.EPIC, {}, 1, 99),
    
    // 任务物品
    ancient_map: new Item('ancient_map', '古代地图', ITEM_TYPES.QUEST, '🗺️', '指向神器的古代地图', ITEM_RARITIES.LEGENDARY, {}, 1, 1),
    
    // ==================== 高等级扩展装备与材料 ====================
    // 武器
    frost_sword: new Item('frost_sword', '冰霜之剑', ITEM_TYPES.WEAPON, '❄️', '蕴含寒冰之力的长剑', ITEM_RARITIES.RARE, {}, 30, 1, { attack: 15, magicAttack: 5 }, { attack: 2, magicAttack: 1 }),
    flame_staff: new Item('flame_staff', '火焰法杖', ITEM_TYPES.WEAPON, '🔥', '燃烧着烈焰的法杖', ITEM_RARITIES.EPIC, {}, 45, 1, { attack: 5, magicAttack: 20 }, { attack: 1, magicAttack: 3 }),
    void_hammer: new Item('void_hammer', '虚空之锤', ITEM_TYPES.WEAPON, '🔨', '能撕裂空间的传说之锤', ITEM_RARITIES.LEGENDARY, {}, 80, 1, { attack: 35, critRate: 10, critDamage: 20 }, { attack: 4, critRate: 1, critDamage: 2 }),
    elven_bow: new Item('elven_bow', '精灵长弓', ITEM_TYPES.WEAPON, '🏹', '精灵族传承的神弓', ITEM_RARITIES.RARE, {}, 25, 1, { attack: 18, hitRate: 10 }, { attack: 3, hitRate: 1 }),
    
    // 防具
    chain_mail: new Item('chain_mail', '锁子甲', ITEM_TYPES.ARMOR, '🛡️', '轻便坚固的锁甲', ITEM_RARITIES.UNCOMMON, {}, 8, 1, { defense: 8, maxHealth: 15 }, { defense: 2, maxHealth: 3 }),
    plate_armor: new Item('plate_armor', '板甲', ITEM_TYPES.ARMOR, '🛡️', '厚重的全身板甲', ITEM_RARITIES.RARE, {}, 20, 1, { defense: 15, maxHealth: 30 }, { defense: 3, maxHealth: 5 }),
    dragon_scale_armor: new Item('dragon_scale_armor', '龙鳞甲', ITEM_TYPES.ARMOR, '🛡️', '用龙鳞编织的传说之甲', ITEM_RARITIES.LEGENDARY, {}, 60, 1, { defense: 25, maxHealth: 50, dodgeRate: 5 }, { defense: 4, maxHealth: 8, dodgeRate: 1 }),
    
    // 饰品
    defense_ring: new Item('defense_ring', '防御戒指', ITEM_TYPES.ACCESSORY, '💍', '提升防御的戒指', ITEM_RARITIES.RARE, {}, 15, 1, { defense: 8, maxHealth: 10 }, { defense: 2, maxHealth: 2 }),
    power_amulet: new Item('power_amulet', '力量护符', ITEM_TYPES.ACCESSORY, '🔮', '大幅提升攻击力', ITEM_RARITIES.EPIC, {}, 30, 1, { attack: 10, critRate: 5 }, { attack: 2, critRate: 1 }),
    
    // 消耗品
    magic_potion: new Item('magic_potion', '魔法药水', ITEM_TYPES.CONSUMABLE, '🧪', '回复大量生命值（80点）', ITEM_RARITIES.RARE, { heal: true }, 80, 99),
    
    // 材料
    dragon_scale: new Item('dragon_scale', '龙鳞', ITEM_TYPES.MATERIAL, '🐉', '巨龙身上的坚硬鳞片', ITEM_RARITIES.EPIC, {}, 5, 99),
    elven_tear: new Item('elven_tear', '精灵之泪', ITEM_TYPES.MATERIAL, '💧', '蕴含纯净魔力', ITEM_RARITIES.RARE, {}, 3, 99),
    void_shard: new Item('void_shard', '虚空碎片', ITEM_TYPES.MATERIAL, '🌀', '来自深渊的碎片', ITEM_RARITIES.LEGENDARY, {}, 10, 99)
};

// ==================== 制作配方（星尘为核心材料） ====================
const RECIPES = {
    steel_sword: { id: 'steel_sword', name: '钢剑', icon: '🗡️', description: '锋利的钢制长剑（攻击+10）', resultItemId: 'steel_sword', materials: { stardust: 3 }, goldCost: 30 },
    leather_armor: { id: 'leather_armor', name: '皮甲', icon: '👕', description: '轻便的皮甲（防御+5，生命+10）', resultItemId: 'leather_armor', materials: { stardust: 2 }, goldCost: 20 },
    luck_amulet: { id: 'luck_amulet', name: '幸运护符', icon: '🍀', description: '提升暴击与闪避的护符', resultItemId: 'luck_amulet', materials: { stardust: 3 }, goldCost: 25 },
    magic_staff: { id: 'magic_staff', name: '魔法法杖', icon: '🪄', description: '散发魔法能量的法杖', resultItemId: 'magic_staff', materials: { stardust: 5, dark_essence: 1 }, goldCost: 80 },
    dragon_slayer: { id: 'dragon_slayer', name: '屠龙圣剑', icon: '⚔️', description: '传说中斩杀恶龙的神圣之剑', resultItemId: 'dragon_slayer', materials: { stardust: 10, dark_essence: 5 }, goldCost: 300 },
    
    // ==================== 高等级扩展配方 ====================
    chain_mail: { id: 'chain_mail', name: '锁子甲', icon: '🛡️', description: '轻便坚固的锁甲（防御+8，生命+15）', resultItemId: 'chain_mail', materials: { stardust: 4 }, goldCost: 40 },
    frost_sword: { id: 'frost_sword', name: '冰霜之剑', icon: '❄️', description: '蕴含寒冰之力的长剑（攻击+15，魔攻+5）', resultItemId: 'frost_sword', materials: { stardust: 5, elven_tear: 2 }, goldCost: 50 },
    defense_ring: { id: 'defense_ring', name: '防御戒指', icon: '💍', description: '提升防御的戒指（防御+8，生命+10）', resultItemId: 'defense_ring', materials: { stardust: 3, elven_tear: 1 }, goldCost: 45 },
    flame_staff: { id: 'flame_staff', name: '火焰法杖', icon: '🔥', description: '燃烧着烈焰的法杖（攻击+5，魔攻+20）', resultItemId: 'flame_staff', materials: { stardust: 8, dark_essence: 2 }, goldCost: 80 },
    plate_armor: { id: 'plate_armor', name: '板甲', icon: '🛡️', description: '厚重的全身板甲（防御+15，生命+30）', resultItemId: 'plate_armor', materials: { stardust: 6, dragon_scale: 1 }, goldCost: 100 }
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
    
    /**
     * 添加物品（存入独立克隆实例，避免污染预设；支持传入实例保留强化等级）
     * @param {string} itemId 物品id
     * @param {number} count 数量
     * @param {Item|null} instance 可选，指定物品实例（如卸下的装备）
     */
    addItem(itemId, count = 1, instance = null) {
        const template = ITEMS[itemId];
        if (!template) return false;
        
        const targetLevel = instance ? instance.enhanceLevel : 0;
        let remaining = count;
        
        // 先尝试叠加到已有槽位（同 id、同强化等级）
        for (let i = 0; i < this.slots.length && remaining > 0; i++) {
            const slot = this.slots[i];
            if (slot && slot.item.id === itemId && slot.item.enhanceLevel === targetLevel && slot.count < slot.item.maxStack) {
                const add = Math.min(remaining, slot.item.maxStack - slot.count);
                slot.count += add;
                remaining -= add;
            }
        }
        
        // 再放入空槽位（放入独立实例）
        for (let i = 0; i < this.slots.length && remaining > 0; i++) {
            if (!this.slots[i]) {
                const item = instance ? instance : template.clone();
                const put = Math.min(remaining, item.maxStack);
                this.slots[i] = { item, count: put };
                remaining -= put;
            }
        }
        
        return remaining === 0;
    }
    
    /** 按物品id扣除指定数量（跨槽位），全部扣除成功返回 true */
    removeItems(itemId, count = 1) {
        let remaining = count;
        for (let i = 0; i < this.slots.length && remaining > 0; i++) {
            const slot = this.slots[i];
            if (slot && slot.item.id === itemId) {
                if (slot.count <= remaining) {
                    remaining -= slot.count;
                    this.slots[i] = null;
                } else {
                    slot.count -= remaining;
                    remaining = 0;
                }
            }
        }
        return remaining === 0;
    }
    
    /** 是否有空间放入指定物品（可叠加槽位或空槽位） */
    hasSpaceFor(itemId) {
        const template = ITEMS[itemId];
        if (!template) return false;
        for (const slot of this.slots) {
            if (slot && slot.item.id === itemId && slot.count < slot.item.maxStack) return true;
        }
        return this.slots.some(slot => slot === null);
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
        [{ id: 'dark_essence', chance: 0.8 }, { id: 'dragon_slayer', chance: 0.1 }, { id: 'ancient_map', chance: 0.15 }]),
    
    // ==================== 高等级扩展敌人 ====================
    yeti: new Enemy('yeti', '雪人', '❄️', 70, 18, 8, 50, 25, '冰封北境的巨型雪怪', ITEM_RARITIES.UNCOMMON, 14,
        [{ id: 'frost_sword', chance: 0.1 }, { id: 'stardust', chance: 0.3 }]),
    troll: new Enemy('troll', '巨魔', '🧟', 90, 22, 12, 60, 30, '皮糙肉厚的巨魔', ITEM_RARITIES.RARE, 18,
        [{ id: 'chain_mail', chance: 0.15 }, { id: 'stardust', chance: 0.4 }]),
    necromancer: new Enemy('necromancer', '亡灵法师', '🧙', 60, 20, 5, 70, 35, '操控亡灵的邪恶法师', ITEM_RARITIES.RARE, 22,
        [{ id: 'dark_essence', chance: 0.5 }, { id: 'magic_staff', chance: 0.15 }]),
    shadow_assassin: new Enemy('shadow_assassin', '暗影刺客', '🗡️', 50, 28, 6, 80, 40, '从暗影中突袭的刺客', ITEM_RARITIES.EPIC, 26,
        [{ id: 'elven_tear', chance: 0.2 }, { id: 'power_amulet', chance: 0.1 }]),
    dragon_lord: new Enemy('dragon_lord', '龙裔', '🐉', 150, 32, 20, 120, 60, '拥有巨龙血脉的战士', ITEM_RARITIES.EPIC, 30,
        [{ id: 'dragon_scale', chance: 0.6 }, { id: 'dragon_slayer', chance: 0.05 }]),
    dark_god: new Enemy('dark_god', '暗黑神', '🌑', 200, 40, 25, 200, 100, '深渊之主，终极Boss', ITEM_RARITIES.LEGENDARY, 40,
        [{ id: 'void_shard', chance: 0.8 }, { id: 'void_hammer', chance: 0.08 }])
};

// ==================== 战斗系统 ====================
// ==================== 技能系统 ====================
// type: attack(物理倍率) / magic(魔法伤害,无视防御) / combo(多次攻击) / heal(治疗)
const SKILLS = {
    power_strike: {
        id: 'power_strike', name: '重击', icon: '⚡', unlockLevel: 2, cooldown: 2,
        type: 'attack', multiplier: 1.6,
        description: '凝聚力量的重击，造成 160% 攻击伤害（可暴击）'
    },
    heal: {
        id: 'heal', name: '治疗术', icon: '💚', unlockLevel: 3, cooldown: 4,
        type: 'heal', baseHeal: 30, intelligenceFactor: 3,
        description: '回复生命值（受智力加成）'
    },
    fireball: {
        id: 'fireball', name: '火球术', icon: '🔥', unlockLevel: 4, cooldown: 3,
        type: 'magic', multiplier: 1.2,
        description: '魔法火焰攻击，造成魔法伤害并无视防御（可暴击）'
    },
    combo: {
        id: 'combo', name: '连击', icon: '🗡️', unlockLevel: 5, cooldown: 3,
        type: 'combo', multiplier: 0.6, hits: 2,
        description: '快速连击 2 次，每次造成 60% 攻击伤害（每击可暴击）'
    },
    
    // ==================== 高等级扩展技能 ====================
    defense_stance: {
        id: 'defense_stance', name: '防御姿态', icon: '🛡️', unlockLevel: 6, cooldown: 5,
        type: 'buff', defenseBoost: 10, duration: 2,
        description: '提升防御力 10 点，持续 2 回合'
    },
    heavy_blow: {
        id: 'heavy_blow', name: '猛击', icon: '💥', unlockLevel: 8, cooldown: 4,
        type: 'attack', multiplier: 2.5,
        description: '致命一击，造成 250% 攻击伤害（可暴击）'
    },
    holy_light: {
        id: 'holy_light', name: '圣光术', icon: '✨', unlockLevel: 10, cooldown: 4,
        type: 'heal', baseHeal: 50, intelligenceFactor: 5, defenseBoost: 5, duration: 2,
        description: '回复大量生命值，并提升防御 5 点持续 2 回合'
    },
    flame_storm: {
        id: 'flame_storm', name: '火焰风暴', icon: '🔥', unlockLevel: 12, cooldown: 6,
        type: 'magic', multiplier: 0.8,
        description: '召唤火焰风暴，造成 80% 魔法攻击伤害（可暴击）'
    }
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
        this.skillCooldowns = {}; // { skillId: 剩余冷却回合 }
        this.onEnemyDefeated = null; // 敌人被击败回调（由GameState注入，用于剧情触发）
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
        this.skillCooldowns = {};
        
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
        const hitRoll = Math.random() * 100;
        
        if (hitRoll > this.player.stats.hitRate) {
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
        
        this.tickCooldowns();
        
        if (!this.enemy.isAlive()) return this._resolveWin();
        return this._enemyCounterAttack();
    }
    
    /**
     * 使用技能（每回合行动一次，技能消耗回合并进入冷却）
     * @param {string} skillId 技能id
     * @returns {Object} 与 playerAttack 相同结构的结果
     */
    useSkill(skillId) {
        if (!this.isInBattle || !this.enemy) return null;
        
        const skill = SKILLS[skillId];
        if (!skill) return { result: 'error', message: '未知技能' };
        if (this.player.level < skill.unlockLevel) {
            return { result: 'error', message: `等级不足，需要 Lv.${skill.unlockLevel}` };
        }
        if ((this.skillCooldowns[skillId] || 0) > 0) {
            return { result: 'error', message: `技能冷却中，还需 ${this.skillCooldowns[skillId]} 回合` };
        }
        
        this.turn++;
        this.skillCooldowns[skillId] = skill.cooldown;
        
        // ---------- 执行技能效果 ----------
        // 伤害型技能支持命中与暴击判定（attack/combo 需命中，magic 必中；三者均可暴击）
        const rollHit = () => Math.random() * 100 <= this.player.stats.hitRate;
        const rollCrit = () => Math.random() * 100 < this.player.stats.critRate;
        const applyCrit = (damage, isCrit) => isCrit ? Math.floor(damage * this.player.stats.critDamage / 100) : damage;
        
        if (skill.type === 'attack') {
            if (!rollHit()) {
                this.addLog(`💨 ${skill.name}落空了！`);
            } else {
                const isCrit = rollCrit();
                let damage = Math.floor(this.player.stats.attack * skill.multiplier);
                damage = applyCrit(damage, isCrit);
                const actualDamage = this.enemy.takeDamage(damage);
                this.addLog(isCrit
                    ? `💥 暴击！${skill.name}对${this.enemy.name}造成${actualDamage}点伤害！`
                    : `⚡ ${skill.name}对${this.enemy.name}造成${actualDamage}点伤害！`);
            }
        } else if (skill.type === 'magic') {
            const isCrit = rollCrit();
            let damage = Math.floor(this.player.stats.magicAttack * skill.multiplier);
            damage = applyCrit(damage, isCrit);
            this.enemy.health = Math.max(0, this.enemy.health - damage); // 魔法无视防御
            this.addLog(isCrit
                ? `💥 暴击！${skill.name}造成${damage}点魔法伤害！`
                : `🔥 ${skill.name}造成${damage}点魔法伤害！`);
        } else if (skill.type === 'combo') {
            const hits = skill.hits || 2;
            let total = 0;
            for (let i = 0; i < hits; i++) {
                if (!rollHit()) {
                    this.addLog(`💨 ${skill.name}第${i + 1}击落空了！`);
                    continue;
                }
                const isCrit = rollCrit();
                let damage = Math.floor(this.player.stats.attack * skill.multiplier);
                damage = applyCrit(damage, isCrit);
                const actualDamage = this.enemy.takeDamage(damage);
                total += actualDamage;
                this.addLog(isCrit
                    ? `💥 暴击！${skill.name}第${i + 1}击造成${actualDamage}点伤害！`
                    : `🗡️ ${skill.name}第${i + 1}击造成${actualDamage}点伤害！`);
            }
            if (hits > 1) {
                this.addLog(`📊 ${skill.name}共造成${total}点伤害`);
            }
        } else if (skill.type === 'heal') {
            const healAmount = skill.baseHeal + Math.floor(this.player.attributes.intelligence * (skill.intelligenceFactor || 3));
            this.player.heal(healAmount);
            this.addLog(`💚 ${skill.name}！回复${healAmount}点生命值`);
            // 附带防御增益（如圣光术）
            if (skill.defenseBoost) {
                this.player.applyDefenseBuff(skill.defenseBoost, skill.duration || 2);
                this.addLog(`🛡️ 防御提升 ${skill.defenseBoost} 点，持续 ${skill.duration || 2} 回合`);
            }
        } else if (skill.type === 'buff') {
            // 防御增益类技能（如防御姿态）
            const boost = skill.defenseBoost || 0;
            const duration = skill.duration || 2;
            this.player.applyDefenseBuff(boost, duration);
            this.addLog(`🛡️ ${skill.name}！防御提升 ${boost} 点，持续 ${duration} 回合`);
        }
        
        this.tickCooldowns();
        
        if (!this.enemy.isAlive()) return this._resolveWin();
        return this._enemyCounterAttack();
    }
    
    /** 获取当前可用的技能（已解锁且不在冷却中） */
    getAvailableSkills() {
        const available = [];
        for (const [id, skill] of Object.entries(SKILLS)) {
            if (this.player.level >= skill.unlockLevel && (this.skillCooldowns[id] || 0) <= 0) {
                available.push(skill);
            }
        }
        return available;
    }
    
    /** 获取技能剩余冷却回合 */
    getSkillCooldown(skillId) {
        return this.skillCooldowns[skillId] || 0;
    }
    
    /** 回合结束，所有技能冷却-1，战斗增益倒计时 */
    tickCooldowns() {
        for (const id of Object.keys(this.skillCooldowns)) {
            if (this.skillCooldowns[id] > 0) {
                this.skillCooldowns[id]--;
            }
        }
        if (this.player && typeof this.player.tickBuffs === 'function') {
            this.player.tickBuffs();
        }
    }
    
    /** 敌人被击败：发经验/金币/掉落，结束战斗（共用逻辑） */
    _resolveWin() {
        const expGain = this.enemy.expReward;
        const goldGain = this.enemy.goldReward;
        const enemyId = this.enemy.id;
        
        const leveledUp = this.player.gainExp(expGain);
        
        this.addLog(`🎉 你击败了${this.enemy.name}!`);
        this.addLog(`📈 获得${expGain}经验值`);
        this.addLog(`💰 获得${goldGain}金币`);
        
        // 可能掉落物品
        const drops = this.tryDropItems();
        
        // 通知GameState检查剧情触发（首次击败恶魔播放结局）
        if (typeof this.onEnemyDefeated === 'function') {
            this.onEnemyDefeated(enemyId);
        }
        
        this.endBattle();
        return { result: 'win', exp: expGain, gold: goldGain, drops, levelUp: leveledUp, enemyId };
    }
    
    /** 敌人反击回合（共用逻辑） */
    _enemyCounterAttack() {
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
            
            this.tickCooldowns();
            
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
        // 敌人被击败时检查剧情触发（首次击败恶魔播放结局）
        this.battleSystem.onEnemyDefeated = (enemyId) => this._checkStoryTriggers('enemy', { enemyId });
        this.gold = 0;
        this.currentScene = 'world'; // world, battle, inventory, etc.
        
        // 任务系统延迟初始化（依赖 quests.js，加载后再创建）
        this.questSystem = null;
        // 升级时完成的任务结果暂存（由 onEnemyDefeated 统一返回给UI）
        this.pendingQuestResults = [];
        
        // 剧情系统状态（已播放场景，持久化到存档）
        this.playedStoryScenes = [];
        // 已触发过但尚未观看的剧情（防止每次升级重复触发；不持久化）
        this.storyTriggeredScenes = [];
        // 剧情触发回调（由UI注入，收到场景id后播放剧情）
        this.onStoryTrigger = null;
        
        // 成就系统（延迟初始化，依赖 achievements.js）
        this.achievementSystem = null;
        // 新解锁成就暂存（由UI统一展示）
        this.pendingAchievements = [];
        
        // 升级回调：推进等级类任务进度 + 检查剧情触发
        this.player.onLevelUp = (level) => this._handleLevelUp(level);
        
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
    
    // ==================== 装备系统 ====================
    
    /** 装备库存槽位中的物品（自动替换旧装备并放回背包） */
    equipItem(slotIndex) {
        const slot = this.inventory.slots[slotIndex];
        if (!slot || !slot.item) return { success: false, message: '无效的物品' };
        
        const item = slot.item;
        const equipSlot = item.getEquipSlot();
        if (!equipSlot) return { success: false, message: '该物品无法装备' };
        
        const old = this.player.equip(item);
        
        // 从库存移除该物品（装备为单件，直接清空槽位）
        this.inventory.slots[slotIndex] = null;
        
        // 旧装备放回背包（保留实例与强化等级）
        if (old) {
            if (!this.inventory.addItem(old.id, 1, old)) {
                // 背包满，回滚
                this.player.unequip(equipSlot);
                this.inventory.slots[slotIndex] = { item, count: 1 };
                this.player.equip(old);
                return { success: false, message: '物品栏已满，无法更换装备' };
            }
        }
        
        return { success: true, message: `已装备 ${item.name}${item.enhanceLevel ? ` +${item.enhanceLevel}` : ''}` };
    }
    
    /** 卸下指定槽位的装备（放回背包） */
    unequipItem(equipSlot) {
        const item = this.player.unequip(equipSlot);
        if (!item) return { success: false, message: '该槽位没有装备' };
        
        if (!this.inventory.addItem(item.id, 1, item)) {
            // 背包满，装回
            this.player.equip(item);
            return { success: false, message: '物品栏已满，无法卸下' };
        }
        
        return { success: true, message: `已卸下 ${item.name}` };
    }
    
    // ==================== 强化系统 ====================
    
    /** 强化库存中的装备（消耗星尘与金币，成功率受强化等级影响） */
    enhanceItem(slotIndex) {
        const slot = this.inventory.slots[slotIndex];
        if (!slot || !slot.item) return { success: false, message: '无效的物品' };
        return this._doEnhance(slot.item);
    }
    
    /** 强化已装备的物品 */
    enhanceEquippedItem(equipSlot) {
        const item = this.player.equipment[equipSlot];
        if (!item) return { success: false, message: '该槽位没有装备' };
        return this._doEnhance(item);
    }
    
    _doEnhance(item) {
        if (!item.canEnhance()) {
            return { success: false, message: item.getEquipSlot() ? `已达最大强化等级 +${item.maxEnhanceLevel}` : '该物品无法强化' };
        }
        
        const cost = item.getEnhanceCost();
        
        if (this.inventory.getItemCount('stardust') < cost.stardust) {
            return { success: false, message: `星尘不足（需要 ${cost.stardust} 个）` };
        }
        if (this.gold < cost.gold) {
            return { success: false, message: `金币不足（需要 ${cost.gold} 金币）` };
        }
        
        // 扣除材料
        this.inventory.removeItems('stardust', cost.stardust);
        this.gold -= cost.gold;
        
        // 成功率判定（失败不降级，仅损失材料）
        const rate = item.getEnhanceRate();
        const ok = Math.random() * 100 < rate;
        
        let message;
        if (ok) {
            item.applyEnhance();
            // 若强化的是已装备物品，立即刷新角色属性
            this.player.calculateStats();
            message = `✨ 强化成功！${item.name} 提升至 +${item.enhanceLevel}`;
            
            // 强化成就检查（如强化至+5）
            this._queueAchievementResults(this.ensureAchievementSystem().notifyGeneral());
        } else {
            message = `💔 强化失败！${item.name} 保持 +${item.enhanceLevel}（损失 ${cost.stardust} 星尘、${cost.gold} 金币）`;
        }
        
        return { success: ok, message, rate, item, cost };
    }
    
    // ==================== 制作系统 ====================
    
    /** 使用材料制作装备 */
    craftItem(recipeId) {
        const recipe = RECIPES[recipeId];
        if (!recipe) return { success: false, message: '配方不存在' };
        
        // 检查材料
        for (const [materialId, need] of Object.entries(recipe.materials)) {
            if (this.inventory.getItemCount(materialId) < need) {
                const material = ITEMS[materialId];
                return { success: false, message: `${material ? material.name : materialId}不足（需要 ${need} 个）` };
            }
        }
        if (this.gold < recipe.goldCost) {
            return { success: false, message: `金币不足（需要 ${recipe.goldCost} 金币）` };
        }
        
        // 检查背包空间
        if (!this.inventory.hasSpaceFor(recipe.resultItemId)) {
            return { success: false, message: '物品栏已满' };
        }
        
        // 扣除材料与金币
        for (const [materialId, need] of Object.entries(recipe.materials)) {
            this.inventory.removeItems(materialId, need);
        }
        this.gold -= recipe.goldCost;
        
        this.inventory.addItem(recipe.resultItemId, 1);
        
        // 制作成就检查（制作件数 + 物品成就）
        this._queueAchievementResults(this.ensureAchievementSystem().notifyCraft());
        this._queueAchievementResults(this.ensureAchievementSystem().notifyItem());
        
        return { success: true, message: `⚒️ 制作成功：${recipe.name}` };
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
            this.questSystem.autoAcceptLevelQuests();
        }
        return this.questSystem;
    }
    
    // ==================== 成就系统 ====================
    
    /** 确保成就系统已创建（achievements.js 加载完成后才能实例化） */
    ensureAchievementSystem() {
        if (!this.achievementSystem) {
            this.achievementSystem = new AchievementSystem(
                this.player,
                this.inventory,
                (gold) => this.addGold(gold),
                () => this.gold
            );
        }
        return this.achievementSystem;
    }
    
    getAchievementSystem() {
        return this.ensureAchievementSystem();
    }
    
    /** 成就检查结果入队（供UI统一展示解锁通知） */
    _queueAchievementResults(results) {
        if (results && results.length) {
            this.pendingAchievements.push(...results);
        }
    }
    
    /** 获取并清空待通知的成就 */
    getPendingAchievements() {
        const pending = [...this.pendingAchievements];
        this.pendingAchievements = [];
        return pending;
    }
    
    acceptQuest(questId) {
        return this.ensureQuestSystem().acceptQuest(questId);
    }
    
    completeQuest(questId) {
        return this.ensureQuestSystem().completeQuest(questId);
    }
    
    /**
     * 敌人被击败后的任务联动（击杀任务 + 收集掉落任务 + 暂存的升级任务结果）
     * @param {string} enemyId 被击败的敌人id
     * @param {string[]} drops 掉落的物品id列表
     * @returns {Array} 完成的任务结果列表
     */
    onEnemyDefeated(enemyId, drops = []) {
        const results = [...this.pendingQuestResults];
        this.pendingQuestResults = [];
        
        // 记录一场战斗完成（推进日常任务的 battles 冷却）
        this.ensureQuestSystem().notifyBattleFought();
        
        results.push(...this.ensureQuestSystem().updateQuestProgress({ enemyId }));
        
        for (const itemId of drops) {
            results.push(...this.ensureQuestSystem().updateQuestProgress({ itemId }));
        }
        
        // 成就检查：战斗场次/击败敌人/掉落物品/掉落星尘/掉落黑暗精华/完成任务
        this._queueAchievementResults(this.ensureAchievementSystem().notifyBattle(enemyId));
        const stardustDropped = drops.filter(id => id === 'stardust').length;
        if (stardustDropped > 0) {
            this._queueAchievementResults(this.ensureAchievementSystem().notifyStardust(stardustDropped));
        }
        const darkEssenceDropped = drops.filter(id => id === 'dark_essence').length;
        if (darkEssenceDropped > 0) {
            this._queueAchievementResults(this.ensureAchievementSystem().notifyDarkEssence(darkEssenceDropped));
        }
        this._queueAchievementResults(this.ensureAchievementSystem().notifyItem());
        // 本次完成的任务计入任务成就
        for (const r of results) {
            if (r && r.quest) {
                this._queueAchievementResults(this.ensureAchievementSystem().notifyQuestComplete());
            }
        }
        
        return results.filter(Boolean);
    }
    
    /** 玩家升级回调：推进任务进度、成就与剧情检查 */
    _handleLevelUp(level) {
        const qs = this.ensureQuestSystem();
        qs.autoAcceptLevelQuests();
        const results = qs.updateQuestProgress({ level });
        this.pendingQuestResults.push(...results.filter(Boolean));
        
        // 等级成就检查
        this._queueAchievementResults(this.ensureAchievementSystem().notifyGeneral());
        
        // 检查剧情触发（等级达10/20播放对应章节）
        this._checkStoryTriggers('level', { level });
    }
    
    // ==================== 剧情系统 ====================
    
    /** 是否已播放过某剧情场景 */
    hasPlayedStory(sceneId) {
        return this.playedStoryScenes.includes(sceneId);
    }
    
    /** 标记剧情已播放 */
    markStoryPlayed(sceneId) {
        if (!this.hasPlayedStory(sceneId)) {
            this.playedStoryScenes.push(sceneId);
        }
    }
    
    /**
     * 剧情完成：标记已播放并发放奖励
     * 已播放过的场景（回顾重播）不重复发放奖励
     * @param {string} sceneId 剧情场景id
     * @returns {{scene: Object|null, levelUp: boolean, replayed: boolean}}
     */
    completeStory(sceneId) {
        const alreadyPlayed = this.hasPlayedStory(sceneId);
        this.markStoryPlayed(sceneId);
        
        // 剧情数据在 story.js 中定义（延迟引用，避免加载顺序问题）
        const scene = (typeof STORY_SCENES !== 'undefined') ? STORY_SCENES[sceneId] : null;
        let levelUp = false;
        
        // 仅首次完成时发放奖励，回顾重播不重复发放
        if (!alreadyPlayed && scene && scene.rewards) {
            if (scene.rewards.exp) {
                levelUp = this.player.gainExp(scene.rewards.exp) || levelUp;
            }
            if (scene.rewards.gold) {
                this.addGold(scene.rewards.gold);
            }
            if (scene.rewards.items) {
                for (const reward of scene.rewards.items) {
                    this.inventory.addItem(reward.id, reward.count);
                }
            }
        }
        
        // 剧情成就检查（完成章节 + 剧情奖励物品）
        this._queueAchievementResults(this.ensureAchievementSystem().notifyStory(sceneId));
        this._queueAchievementResults(this.ensureAchievementSystem().notifyItem());
        
        return { scene, levelUp, replayed: alreadyPlayed };
    }
    
    /**
     * 检查剧情触发条件（通过 onStoryTrigger 回调通知UI播放）
     * 每个场景只在未播放且未触发过时触发一次，防止升级时重复触发
     * @param {string} reason 'level' | 'enemy'
     * @param {Object} data { level } 或 { enemyId }
     */
    _checkStoryTriggers(reason, data) {
        if (!this.onStoryTrigger) return;
        
        const tryTrigger = (sceneId) => {
            if (!this.hasPlayedStory(sceneId) && !this.storyTriggeredScenes.includes(sceneId)) {
                this.storyTriggeredScenes.push(sceneId);
                this.onStoryTrigger(sceneId);
            }
        };
        
        if (reason === 'level') {
            if (data.level >= 10) tryTrigger('journey');
            if (data.level >= 15) tryTrigger('frost');
            if (data.level >= 20) tryTrigger('awakening');
            if (data.level >= 25) tryTrigger('forest');
            if (data.level >= 35) tryTrigger('abyss');
        } else if (reason === 'enemy' && data.enemyId === 'demon') {
            tryTrigger('epilogue');
        }
    }
    
    /** 玩家战败处理：复活至30%生命值，并损失10%金币 */
    handleDefeat() {
        this.player.health = Math.max(1, Math.floor(this.player.maxHealth * 0.3));
        const goldLoss = Math.floor(this.gold * 0.1);
        this.gold = Math.max(0, this.gold - goldLoss);
        return goldLoss;
    }
    
    // ==================== 拆解系统 ====================
    
    /**
     * 拆解背包中的装备类物品（消耗金币，获得星尘；强化等级折算额外星尘）
     * @param {number} slotIndex 背包槽位
     */
    dismantleItem(slotIndex) {
        const slot = this.inventory.slots[slotIndex];
        if (!slot || !slot.item) return { success: false, message: '无效的物品' };
        
        const item = slot.item;
        if (!item.getEquipSlot()) {
            return { success: false, message: '只能拆解装备类物品' };
        }
        
        const goldCost = getDismantleGoldCost(item);
        if (this.gold < goldCost) {
            return { success: false, message: `金币不足（拆解需要 ${goldCost} 金币）` };
        }
        
        const stardustGain = getItemStardustValue(item);
        
        this.gold -= goldCost;
        this.inventory.removeItem(slotIndex, 1);
        this.inventory.addItem('stardust', stardustGain);
        
        // 拆解星尘计入累计（星尘成就）
        this._queueAchievementResults(this.ensureAchievementSystem().notifyStardust(stardustGain));
        
        return {
            success: true,
            message: `🔨 已拆解${item.name}，获得 ${stardustGain} 星尘（消耗 ${goldCost} 金币）`,
            stardust: stardustGain,
            goldCost
        };
    }
    
    addGold(amount) {
        this.gold += amount;
        // 金币成就检查（解锁奖励可能再次加金币，成就系统幂等，安全）
        this._queueAchievementResults(this.ensureAchievementSystem().notifyGeneral());
        return this.gold;
    }
    
    saveGame() {
        const serializeItem = (item) => item ? {
            itemId: item.id,
            enhanceLevel: item.enhanceLevel,
            stats: { ...item.stats }
        } : null;
        
        return {
            player: {
                name: this.player.name,
                level: this.player.level,
                exp: this.player.exp,
                health: this.player.health,
                maxHealth: this.player.maxHealth,
                attributes: this.player.attributes,
                equipment: {
                    weapon: serializeItem(this.player.equipment.weapon),
                    armor: serializeItem(this.player.equipment.armor),
                    accessory: serializeItem(this.player.equipment.accessory)
                }
            },
            inventory: this.inventory.slots.map(slot => slot ? {
                itemId: slot.item.id,
                count: slot.count,
                enhanceLevel: slot.item.enhanceLevel,
                stats: { ...slot.item.stats }
            } : null),
            gold: this.gold,
            quests: this.ensureQuestSystem().saveQuests(),
            story: this.playedStoryScenes,
            achievements: this.ensureAchievementSystem().saveAchievements()
        };
    }
    
    loadGame(saveData) {
        if (!saveData) return false;
        
        const playerData = saveData.player || {};
        
        this.player.name = playerData.name || this.player.name;
        this.player.level = playerData.level || this.player.level;
        this.player.exp = playerData.exp || this.player.exp;
        this.player.health = playerData.health || this.player.health;
        this.player.maxHealth = playerData.maxHealth || this.player.maxHealth;
        this.player.attributes = playerData.attributes || this.player.attributes;
        
        // 规范化经验：兼容旧存档的「累计经验」语义（升级时禁用回调，避免任务系统未重建时误触发）
        this.player.onLevelUp = null;
        while (true) {
            const requiredExp = Math.floor(GAME_CONFIG.levelUpExp * Math.pow(GAME_CONFIG.expGrowthRate, this.player.level - 1));
            if (this.player.exp >= requiredExp) {
                this.player.exp -= requiredExp;
                this.player.applyLevelUp();
            } else {
                break;
            }
        }
        this.player.onLevelUp = (level) => this._handleLevelUp(level);
        this.pendingQuestResults = [];
        
        // 重建装备栏（恢复强化等级与属性）
        this.player.equipment = { weapon: null, armor: null, accessory: null };
        if (playerData.equipment) {
            for (const slot of ['weapon', 'armor', 'accessory']) {
                const data = playerData.equipment[slot];
                if (data && ITEMS[data.itemId]) {
                    const item = ITEMS[data.itemId].clone();
                    item.enhanceLevel = data.enhanceLevel || 0;
                    if (data.stats) item.stats = { ...data.stats };
                    this.player.equipment[slot] = item;
                    // 装备生命加成计入最大生命
                    if (item.stats.maxHealth) {
                        this.player.maxHealth += item.stats.maxHealth;
                    }
                }
            }
        }
        this.player.health = Math.min(this.player.health, this.player.maxHealth);
        this.player.calculateStats();
        
        this.gold = saveData.gold || 0;
        
        // 重建物品栏（独立实例 + 恢复强化等级与属性）
        this.inventory = new Inventory();
        if (saveData.inventory) {
            saveData.inventory.forEach((slot, index) => {
                if (slot && ITEMS[slot.itemId]) {
                    const item = ITEMS[slot.itemId].clone();
                    item.enhanceLevel = slot.enhanceLevel || 0;
                    if (slot.stats) item.stats = { ...slot.stats };
                    this.inventory.slots[index] = {
                        item,
                        count: slot.count
                    };
                }
            });
        }
        
        this.battleSystem = new BattleSystem(this.player, this.inventory);
        this.battleSystem.onEnemyDefeated = (enemyId) => this._checkStoryTriggers('enemy', { enemyId });
        
        // 恢复剧情播放记录（旧存档无该字段时默认为空）；触发标记为瞬态，重置
        this.playedStoryScenes = Array.isArray(saveData.story) ? saveData.story : [];
        this.storyTriggeredScenes = [];
        
        // 重建任务系统并恢复任务进度
        this.questSystem = new QuestSystem(this.player, this.inventory, (gold) => this.addGold(gold));
        this.questSystem.loadQuests(saveData.quests);
        this.questSystem.autoAcceptLevelQuests();
        
        // 重建成就系统并恢复解锁状态
        this.achievementSystem = new AchievementSystem(
            this.player, this.inventory,
            (gold) => this.addGold(gold),
            () => this.gold
        );
        this.achievementSystem.loadAchievements(saveData.achievements);
        // 检查当前状态是否满足未解锁成就（如读档时等级已达标）
        this.pendingAchievements = [];
        this._queueAchievementResults(this.achievementSystem.checkAll());
        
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

/** 拆解装备可获得的星尘数量（按稀有度，强化等级每级+1） */
function getItemStardustValue(item) {
    if (!item || !item.getEquipSlot()) return 0;
    const base = {
        [ITEM_RARITIES.COMMON]: 1,
        [ITEM_RARITIES.UNCOMMON]: 2,
        [ITEM_RARITIES.RARE]: 4,
        [ITEM_RARITIES.EPIC]: 6,
        [ITEM_RARITIES.LEGENDARY]: 10
    }[item.rarity] || 1;
    return base + (item.enhanceLevel || 0);
}

/** 拆解装备所需金币（按物品价值，最少10金币） */
function getDismantleGoldCost(item) {
    return Math.max(10, Math.floor((item.value || 0) * 1.5));
}

// 导出游戏状态实例
const gameState = new GameState();

// 为了在HTML中使用，将关键对象暴露到全局
window.RPG = {
    gameState,
    ITEMS,
    RECIPES,
    ENEMIES,
    SKILLS,
    ITEM_TYPES,
    ITEM_RARITIES,
    Player,
    Inventory,
    Enemy,
    BattleSystem,
    GameState,
    getItemStardustValue,
    getDismantleGoldCost
};
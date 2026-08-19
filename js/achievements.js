/**
 * 成就系统 - 幻想世界 RPG
 * 成就定义与判定逻辑，替代原等级任务，覆盖剧情/装备/战斗等事件
 */

// 成就定义
// type: level(达到等级) / story(完成剧情) / item(获得物品) / item_rarity(获得某稀有度装备)
//       battles(完成战斗场次) / defeat(击败敌人) / gold(拥有金币) / enhance(强化至+级)
//       craft(制作装备件数) / stardust(累计获得星尘)
const ACHIEVEMENTS = {
    level_5: { id: 'level_5', name: '崭露头角', icon: '⭐', desc: '达到 5 级', type: 'level', target: 5, rewards: { gold: 50, exp: 50 } },
    level_10: { id: 'level_10', name: '初露锋芒', icon: '🌟', desc: '达到 10 级', type: 'level', target: 10, rewards: { gold: 100, exp: 100 } },
    level_20: { id: 'level_20', name: '威震大陆', icon: '💫', desc: '达到 20 级', type: 'level', target: 20, rewards: { gold: 300, exp: 300 } },

    story_prologue: { id: 'story_prologue', name: '命运的开端', icon: '📖', desc: '完成序章剧情', type: 'story', target: 'prologue', rewards: { gold: 30 } },
    story_journey: { id: 'story_journey', name: '踏上旅途', icon: '🗺️', desc: '完成第一章剧情', type: 'story', target: 'journey', rewards: { gold: 60 } },
    story_awakening: { id: 'story_awakening', name: '觉醒之力', icon: '⚔️', desc: '完成第二章剧情', type: 'story', target: 'awakening', rewards: { gold: 100 } },
    story_epilogue: { id: 'story_epilogue', name: '光明的胜利', icon: '🌅', desc: '完成终章剧情', type: 'story', target: 'epilogue', rewards: { gold: 200, exp: 200 } },

    get_dragon_slayer: { id: 'get_dragon_slayer', name: '屠龙者', icon: '🗡️', desc: '获得屠龙圣剑', type: 'item', target: 'dragon_slayer', rewards: { gold: 150 } },
    get_legendary: { id: 'get_legendary', name: '传奇收藏家', icon: '💎', desc: '获得一件传奇装备', type: 'item_rarity', target: 'legendary', rewards: { gold: 100 } },

    battle_10: { id: 'battle_10', name: '身经百战', icon: '⚔️', desc: '完成 10 场战斗', type: 'battles', target: 10, rewards: { gold: 80 } },
    defeat_demon: { id: 'defeat_demon', name: '屠魔英雄', icon: '👿', desc: '击败黑暗统治者（恶魔）', type: 'defeat', target: 'demon', rewards: { gold: 200, exp: 200 } },
    defeat_dragon: { id: 'defeat_dragon', name: '猎龙者', icon: '🐉', desc: '击败幼年龙', type: 'defeat', target: 'dragon', rewards: { gold: 120 } },

    gold_500: { id: 'gold_500', name: '富甲一方', icon: '💰', desc: '拥有 500 金币', type: 'gold', target: 500, rewards: { exp: 100 } },
    enhance_5: { id: 'enhance_5', name: '精益求精', icon: '🔨', desc: '将任意装备强化至 +5', type: 'enhance', target: 5, rewards: { gold: 100 } },
    craft_3: { id: 'craft_3', name: '能工巧匠', icon: '⚒️', desc: '制作 3 件装备', type: 'craft', target: 3, rewards: { gold: 80 } },
    stardust_20: { id: 'stardust_20', name: '星辰之子', icon: '⭐', desc: '累计获得 20 个星尘', type: 'stardust', target: 20, rewards: { exp: 120 } },

    // ==================== 扩展成就 ====================
    // 战斗类
    battle_50: { id: 'battle_50', name: '百战勇士', icon: '⚔️', desc: '完成 50 场战斗', type: 'battles', target: 50, rewards: { gold: 300, exp: 200 } },
    battle_100: { id: 'battle_100', name: '战神降临', icon: '🏆', desc: '完成 100 场战斗', type: 'battles', target: 100, rewards: { gold: 500, exp: 500 } },

    // 击杀特定敌人（defeat 类型：enemy 指定敌人，count 指定数量）
    kill_goblin_10: { id: 'kill_goblin_10', name: '哥布林猎手', icon: '👹', desc: '击杀 10 只哥布林', type: 'defeat', enemy: 'goblin', count: 10, rewards: { gold: 50 } },
    kill_skeleton_10: { id: 'kill_skeleton_10', name: '骷髅克星', icon: '💀', desc: '击杀 10 只骷髅战士', type: 'defeat', enemy: 'skeleton', count: 10, rewards: { gold: 80 } },
    kill_orc_10: { id: 'kill_orc_10', name: '兽人屠夫', icon: '🧌', desc: '击杀 10 只兽人', type: 'defeat', enemy: 'orc', count: 10, rewards: { gold: 120 } },
    kill_dragon_5: { id: 'kill_dragon_5', name: '龙之杀手', icon: '🐉', desc: '击杀 5 条幼年龙', type: 'defeat', enemy: 'dragon', count: 5, rewards: { gold: 300, exp: 200 } },
    kill_demon_3: { id: 'kill_demon_3', name: '恶魔终结者', icon: '👿', desc: '击杀 3 只恶魔', type: 'defeat', enemy: 'demon', count: 3, rewards: { gold: 500, exp: 300 } },

    // 收集类
    stardust_100: { id: 'stardust_100', name: '星尘大师', icon: '⭐', desc: '累计获得 100 个星尘', type: 'stardust', target: 100, rewards: { gold: 200, exp: 200 } },
    dark_essence_20: { id: 'dark_essence_20', name: '暗影收集者', icon: '⚫', desc: '累计获得 20 个黑暗精华', type: 'dark_essence', target: 20, rewards: { gold: 250, exp: 150 } },

    // 强化与制作
    enhance_10: { id: 'enhance_10', name: '极致强化', icon: '🔨', desc: '将任意装备强化至 +10', type: 'enhance', target: 10, rewards: { gold: 300 } },
    craft_10: { id: 'craft_10', name: '大师工匠', icon: '⚒️', desc: '制作 10 件装备', type: 'craft', target: 10, rewards: { gold: 400, exp: 200 } },

    // 金币与任务
    gold_2000: { id: 'gold_2000', name: '富可敌国', icon: '💰', desc: '拥有 2000 金币', type: 'gold', target: 2000, rewards: { exp: 400 } },
    quest_10: { id: 'quest_10', name: '任务达人', icon: '📜', desc: '完成 10 个任务（含重复）', type: 'quests', target: 10, rewards: { gold: 200, exp: 200 } },
    quest_30: { id: 'quest_30', name: '冒险传奇', icon: '👑', desc: '完成 30 个任务（含重复）', type: 'quests', target: 30, rewards: { gold: 500, exp: 500 } }
};

class AchievementSystem {
    constructor(player, inventory, goldRewardFn = null, getGoldFn = null) {
        this.player = player;
        this.inventory = inventory;
        this.goldRewardFn = goldRewardFn; // 发放金币 (gold) => void
        this.getGoldFn = getGoldFn;       // 获取当前金币 () => number
        this.unlocked = {};               // 已解锁成就 id -> true
        this.achievements = {};           // 成就实例 { id: {...def} }
        this.stats = {                    // 统计（持久化）
            battles: 0,                   // 完成战斗场次
            crafted: 0,                   // 制作装备件数
            stardustEarned: 0,            // 累计获得星尘
            darkEssenceEarned: 0,         // 累计获得黑暗精华
            questsCompleted: 0,           // 完成任务数（含重复）
            defeatedEnemies: {},          // 击败敌人计数 { enemyId: count }
            stories: {}                   // 完成剧情 { sceneId: true }
        };
        this.initialize();
    }
    
    initialize() {
        for (const [id, def] of Object.entries(ACHIEVEMENTS)) {
            this.achievements[id] = { ...def };
        }
    }
    
    isUnlocked(id) {
        return !!this.unlocked[id];
    }
    
    getUnlocked() {
        return Object.values(this.achievements).filter(a => this.unlocked[a.id]);
    }
    
    getLocked() {
        return Object.values(this.achievements).filter(a => !this.unlocked[a.id]);
    }
    
    getAll() {
        return Object.values(this.achievements);
    }
    
    /** 成就进度文本 */
    getProgressText(ach) {
        switch (ach.type) {
            case 'level': return `当前等级 ${this.player.level} / ${ach.target}`;
            case 'battles': return `${this.stats.battles} / ${ach.target} 场战斗`;
            case 'gold': return `${this.getGoldFn ? this.getGoldFn() : 0} / ${ach.target} 金币`;
            case 'enhance': return `最高强化 +${this.maxEnhance()} / +${ach.target}`;
            case 'craft': return `已制作 ${this.stats.crafted} / ${ach.target} 件`;
            case 'stardust': return `累计获得 ${this.stats.stardustEarned} / ${ach.target} 个`;
            case 'dark_essence': return `累计获得 ${this.stats.darkEssenceEarned} / ${ach.target} 个`;
            case 'quests': return `已完成 ${this.stats.questsCompleted} / ${ach.target} 个任务`;
            case 'defeat': {
                const enemyId = ach.enemy || ach.target;
                const need = ach.count || 1;
                return `已击败 ${(this.stats.defeatedEnemies[enemyId] || 0)} / ${need}`;
            }
            case 'item':
            case 'item_rarity':
            case 'story':
                return '';
            default: return '';
        }
    }
    
    /** 检查并尝试解锁单个成就；成功返回成就实例，否则 null */
    _tryUnlock(id) {
        if (this.unlocked[id]) return null;
        const ach = this.achievements[id];
        if (!ach) return null;
        
        let ok = false;
        switch (ach.type) {
            case 'level': ok = this.player.level >= ach.target; break;
            case 'story': ok = !!this.stats.stories[ach.target]; break;
            case 'item': ok = this.hasItem(ach.target); break;
            case 'item_rarity': ok = this.hasItemOfRarity(ach.target); break;
            case 'battles': ok = this.stats.battles >= ach.target; break;
            case 'defeat': {
                const enemyId = ach.enemy || ach.target;
                const need = ach.count || 1;
                ok = (this.stats.defeatedEnemies[enemyId] || 0) >= need;
                break;
            }
            case 'gold': ok = (this.getGoldFn ? this.getGoldFn() : 0) >= ach.target; break;
            case 'enhance': ok = this.maxEnhance() >= ach.target; break;
            case 'craft': ok = this.stats.crafted >= ach.target; break;
            case 'stardust': ok = this.stats.stardustEarned >= ach.target; break;
            case 'dark_essence': ok = this.stats.darkEssenceEarned >= ach.target; break;
            case 'quests': ok = this.stats.questsCompleted >= ach.target; break;
        }
        
        if (!ok) return null;
        
        this.unlocked[id] = true;
        
        // 发放成就奖励
        if (ach.rewards) {
            if (ach.rewards.exp) this.player.gainExp(ach.rewards.exp);
            if (ach.rewards.gold && this.goldRewardFn) this.goldRewardFn(ach.rewards.gold);
            if (ach.rewards.items) {
                for (const r of ach.rewards.items) {
                    this.inventory.addItem(r.id, r.count);
                }
            }
        }
        
        return ach;
    }
    
    /** 全量检查所有成就，返回本次新解锁的成就数组 */
    checkAll() {
        const unlocked = [];
        for (const id of Object.keys(this.achievements)) {
            const r = this._tryUnlock(id);
            if (r) unlocked.push(r);
        }
        return unlocked;
    }
    
    // ==================== 事件通知 ====================
    
    /** 一场战斗胜利（enemyId 为被击败的敌人） */
    notifyBattle(enemyId) {
        this.stats.battles++;
        this.stats.defeatedEnemies[enemyId] = (this.stats.defeatedEnemies[enemyId] || 0) + 1;
        return this.checkAll();
    }
    
    /** 完成一段剧情 */
    notifyStory(sceneId) {
        this.stats.stories[sceneId] = true;
        return this.checkAll();
    }
    
    /** 获得星尘（掉落/奖励/拆解等） */
    notifyStardust(amount) {
        this.stats.stardustEarned += amount;
        return this.checkAll();
    }
    
    /** 获得黑暗精华（掉落/奖励等） */
    notifyDarkEssence(amount) {
        this.stats.darkEssenceEarned += amount;
        return this.checkAll();
    }
    
    /** 完成一个任务（含重复完成） */
    notifyQuestComplete() {
        this.stats.questsCompleted++;
        return this.checkAll();
    }
    
    /** 制作一件装备 */
    notifyCraft() {
        this.stats.crafted++;
        return this.checkAll();
    }
    
    /** 物品/装备变化（背包或装备栏） */
    notifyItem() {
        return this.checkAll();
    }
    
    /** 强化/升级/金币等任意数值变化 */
    notifyGeneral() {
        return this.checkAll();
    }
    
    hasItem(itemId) {
        return this.inventory.getItemCount(itemId) > 0;
    }
    
    hasItemOfRarity(rarity) {
        for (const slot of this.inventory.slots) {
            if (slot && slot.item && slot.item.rarity === rarity) return true;
        }
        for (const slot of Object.values(this.player.equipment)) {
            if (slot && slot.rarity === rarity) return true;
        }
        return false;
    }
    
    /** 背包与装备栏中最高强化等级 */
    maxEnhance() {
        let max = 0;
        for (const slot of this.inventory.slots) {
            if (slot && slot.item && slot.item.enhanceLevel > max) max = slot.item.enhanceLevel;
        }
        for (const slot of Object.values(this.player.equipment)) {
            if (slot && slot.enhanceLevel > max) max = slot.enhanceLevel;
        }
        return max;
    }
    
    // ==================== 存档 ====================
    
    saveAchievements() {
        return {
            unlocked: Object.keys(this.unlocked),
            stats: this.stats
        };
    }
    
    loadAchievements(data) {
        if (!data) return;
        if (Array.isArray(data.unlocked)) {
            for (const id of data.unlocked) {
                if (this.achievements[id]) this.unlocked[id] = true;
            }
        }
        if (data.stats) {
            this.stats = {
                battles: data.stats.battles || 0,
                crafted: data.stats.crafted || 0,
                stardustEarned: data.stats.stardustEarned || 0,
                darkEssenceEarned: data.stats.darkEssenceEarned || 0,
                questsCompleted: data.stats.questsCompleted || 0,
                defeatedEnemies: data.stats.defeatedEnemies || {},
                stories: data.stats.stories || {}
            };
        }
    }
}

// 暴露到全局
window.RPG = window.RPG || {};
window.RPG.AchievementSystem = AchievementSystem;
window.RPG.ACHIEVEMENTS = ACHIEVEMENTS;

/**
 * 任务系统 - Fantasy World RPG
 */

// 任务状态
const QUEST_STATUS = {
    NOT_STARTED: 'not_started',
    IN_PROGRESS: 'in_progress',
    COMPLETED: 'completed',
    FAILED: 'failed'
};

// 任务类型
const QUEST_TYPES = {
    KILL: 'kill',           // 击杀任务
    COLLECT: 'collect',     // 收集任务
    DELIVER: 'deliver',     // 送货任务
    EXPLORE: 'explore',     // 探索任务
    TALK: 'talk',           // 对话任务
    LEVEL: 'level'          // 等级任务
};

class Quest {
    constructor(id, name, description, type, requirements, rewards, 
                acceptDialog = "", completeDialog = "", failDialog = "") {
        this.id = id;
        this.name = name;
        this.description = description;
        this.type = type;
        this.requirements = requirements; // 任务要求
        this.rewards = rewards; // 任务奖励
        this.status = QUEST_STATUS.NOT_STARTED;
        this.progress = {}; // 任务进度
        this.acceptDialog = acceptDialog;
        this.completeDialog = completeDialog;
        this.failDialog = failDialog;
        this.acceptedAt = null;
        this.completedAt = null;
    }
    
    accept() {
        if (this.status === QUEST_STATUS.NOT_STARTED) {
            this.status = QUEST_STATUS.IN_PROGRESS;
            this.acceptedAt = new Date().getTime();
            this.initializeProgress();
            return true;
        }
        return false;
    }
    
    initializeProgress() {
        switch (this.type) {
            case QUEST_TYPES.KILL:
                this.progress.kills = 0;
                this.progress.requiredKills = this.requirements.targetCount || 0;
                this.progress.targetId = this.requirements.targetId || '';
                break;
            case QUEST_TYPES.COLLECT:
                this.progress.collected = 0;
                this.progress.requiredCount = this.requirements.targetCount || 0;
                this.progress.targetId = this.requirements.targetId || '';
                break;
            case QUEST_TYPES.LEVEL:
                this.progress.currentLevel = 0;
                this.progress.requiredLevel = this.requirements.targetLevel || 0;
                break;
            default:
                this.progress = {};
        }
    }
    
    updateProgress(data) {
        if (this.status !== QUEST_STATUS.IN_PROGRESS) return false;
        
        switch (this.type) {
            case QUEST_TYPES.KILL:
                if (data.enemyId === this.progress.targetId) {
                    this.progress.kills = (this.progress.kills || 0) + 1;
                    return this.checkRequirements();
                }
                break;
            case QUEST_TYPES.COLLECT:
                if (data.itemId === this.progress.targetId) {
                    this.progress.collected = (this.progress.collected || 0) + 1;
                    return this.checkRequirements();
                }
                break;
            case QUEST_TYPES.LEVEL:
                if (data.level) {
                    // 无论是否达标都记录当前等级（进度实时更新）
                    this.progress.currentLevel = data.level;
                    return this.checkRequirements();
                }
                break;
        }
        return false;
    }
    
    // 仅判断是否达标（不修改状态，由任务系统统一完成+发奖）
    checkRequirements() {
        switch (this.type) {
            case QUEST_TYPES.KILL:
                return (this.progress.kills || 0) >= (this.progress.requiredKills || 0);
            case QUEST_TYPES.COLLECT:
                return (this.progress.collected || 0) >= (this.progress.requiredCount || 0);
            case QUEST_TYPES.LEVEL:
                return (this.progress.currentLevel || 0) >= (this.progress.requiredLevel || 0);
        }
        return false;
    }
    
    complete() {
        if (this.status === QUEST_STATUS.IN_PROGRESS) {
            this.status = QUEST_STATUS.COMPLETED;
            this.completedAt = new Date().getTime();
            return true;
        }
        return false;
    }
    
    fail() {
        if (this.status === QUEST_STATUS.IN_PROGRESS) {
            this.status = QUEST_STATUS.FAILED;
            return true;
        }
        return false;
    }
    
    getProgressText() {
        switch (this.type) {
            case QUEST_TYPES.KILL:
                return `已击杀 ${this.progress.kills || 0} / ${this.progress.requiredKills || 0}`;
            case QUEST_TYPES.COLLECT:
                return `已收集 ${this.progress.collected || 0} / ${this.progress.requiredCount || 0}`;
            case QUEST_TYPES.LEVEL:
                return `当前等级 ${this.progress.currentLevel || 0} / 需要等级 ${this.progress.requiredLevel || 0}`;
            default:
                return '';
        }
    }
    
    getStatusText() {
        const statusTexts = {
            [QUEST_STATUS.NOT_STARTED]: '未开始',
            [QUEST_STATUS.IN_PROGRESS]: '进行中',
            [QUEST_STATUS.COMPLETED]: '已完成',
            [QUEST_STATUS.FAILED]: '已失败'
        };
        return statusTexts[this.status] || '未知';
    }
    
    getStatusColor() {
        const colors = {
            [QUEST_STATUS.NOT_STARTED]: '#666',
            [QUEST_STATUS.IN_PROGRESS]: '#3498db',
            [QUEST_STATUS.COMPLETED]: '#2ecc71',
            [QUEST_STATUS.FAILED]: '#e74c3c'
        };
        return colors[this.status] || '#fff';
    }
    
    canAccept(level) {
        // 检查是否满足接取条件
        if (this.requirements.minLevel && level < this.requirements.minLevel) {
            return false;
        }
        if (this.requirements.maxLevel && level > this.requirements.maxLevel) {
            return false;
        }
        return true;
    }
    
    getRewardText() {
        const rewards = [];
        if (this.rewards.exp) {
            rewards.push(`经验值 +${this.rewards.exp}`);
        }
        if (this.rewards.gold) {
            rewards.push(`金币 +${this.rewards.gold}`);
        }
        if (this.rewards.items) {
            this.rewards.items.forEach(item => {
                rewards.push(`${item.icon}${item.name} x${item.count}`);
            });
        }
        return rewards.join('\n');
    }
}

// 预设任务
const QUESTS = {
    // 新手任务
    tutorial_kill_goblin: new Quest(
        'tutorial_kill_goblin',
        '清除哥布林威胁',
        '在哥布林营地击杀3只哥布林，证明你的战斗能力。',
        QUEST_TYPES.KILL,
        { targetId: 'goblin', targetCount: 3 },
        { exp: 50, gold: 20, items: [{ id: 'health_potion', count: 2 }] },
        "村长：年轻的冒险者，帮我们清除附近的哥布林威胁吧！",
        "村长：太棒了！你证明了自己的实力。",
        "村长：看来你还需要更多的训练..."
    ),
    
    tutorial_collect_stardust: new Quest(
        'tutorial_collect_stardust',
        '收集星尘',
        '收集5个星尘，这些稀有材料可以用来强化装备。',
        QUEST_TYPES.COLLECT,
        { targetId: 'stardust', targetCount: 5 },
        { exp: 80, gold: 30, items: [{ id: 'steel_sword', count: 1 }] },
        "铁匠：我需要星尘来锻造更好的装备，能帮我收集一些吗？",
        "铁匠：完美！这些星尘可以锻造出优秀的装备。",
        "铁匠：没有星尘我无法继续工作..."
    ),
    
    // 中级任务
    hunt_orcs: new Quest(
        'hunt_orcs',
        '狩猎兽人',
        '在兽人村落击杀5只兽人，保护村庄的安全。',
        QUEST_TYPES.KILL,
        { targetId: 'orc', targetCount: 5, minLevel: 5 },
        { exp: 120, gold: 50, items: [{ id: 'leather_armor', count: 1 }] },
        "卫兵队长：兽人越来越猖狂，请帮我们狩猎5只兽人。",
        "卫兵队长：多亏了你，村庄又恢复了平静。",
        "卫兵队长：任务失败了，兽人仍然在威胁我们..."
    ),
    
    collect_dark_essence: new Quest(
        'collect_dark_essence',
        '收集黑暗精华',
        '从黑暗生物身上收集3个黑暗精华，用于研究黑暗魔法。',
        QUEST_TYPES.COLLECT,
        { targetId: 'dark_essence', targetCount: 3, minLevel: 8 },
        { exp: 150, gold: 60, items: [{ id: 'magic_staff', count: 1 }] },
        "法师：我需要黑暗精华来研究反黑暗魔法的方法。",
        "法师：太棒了！这些精华对研究非常有帮助。",
        "法师：没有黑暗精华，研究无法继续..."
    ),
    
    // 高级任务
    slay_dragon: new Quest(
        'slay_dragon',
        '屠龙任务',
        '击败幼年龙，这是只有最强战士才能完成的任务。',
        QUEST_TYPES.KILL,
        { targetId: 'dragon', targetCount: 1, minLevel: 15 },
        { exp: 300, gold: 200, items: [{ id: 'ancient_map', count: 1 }] },
        "国王：传说中的幼年龙出现在我们的领地，请击败它！",
        "国王：你是真正的英雄！王国将永远记住你的功绩。",
        "国王：幼年龙仍然在威胁着我们的王国..."
    ),
    
    // 等级任务
    reach_level_10: new Quest(
        'reach_level_10',
        '达到10级',
        '将你的等级提升到10级，证明你的实力。',
        QUEST_TYPES.LEVEL,
        { targetLevel: 10 },
        { exp: 200, gold: 100, items: [{ id: 'greater_health_potion', count: 3 }] },
        "导师：继续努力修炼，达到10级后来找我。",
        "导师：你已经成长为一名优秀的冒险者！",
        "导师：你还需要更多的修炼..."
    ),
    
    reach_level_20: new Quest(
        'reach_level_20',
        '达到20级',
        '将你的等级提升到20级，成为真正的强者。',
        QUEST_TYPES.LEVEL,
        { targetLevel: 20 },
        { exp: 500, gold: 300, items: [{ id: 'dragon_slayer', count: 1 }] },
        "大师：只有最强的战士才能达到20级，加油！",
        "大师：你已经超越了我，成为真正的强者！",
        "大师：你的修炼之路还很漫长..."
    )
};

class QuestSystem {
    constructor(player, inventory, goldRewardFn = null) {
        this.player = player;
        this.inventory = inventory;
        this.goldRewardFn = goldRewardFn; // 金币奖励回调 (gold) => void
        this.quests = {};
        this.activeQuests = [];
        this.completedQuests = [];
        
        // 初始化所有任务
        this.initializeQuests();
    }
    
    initializeQuests() {
        for (const [id, quest] of Object.entries(QUESTS)) {
            this.quests[id] = new Quest(
                quest.id, quest.name, quest.description, quest.type, 
                quest.requirements, quest.rewards, quest.acceptDialog, 
                quest.completeDialog, quest.failDialog
            );
        }
    }
    
    getAvailableQuests() {
        const available = [];
        const playerLevel = this.player.level;
        
        for (const [id, quest] of Object.entries(this.quests)) {
            // 还没有接取，并且满足条件
            if (quest.status === QUEST_STATUS.NOT_STARTED && 
                quest.canAccept(playerLevel)) {
                available.push(quest);
            }
        }
        
        return available;
    }
    
    getActiveQuests() {
        return this.quests ? Object.values(this.quests).filter(q => q.status === QUEST_STATUS.IN_PROGRESS) : [];
    }
    
    getCompletedQuests() {
        return this.quests ? Object.values(this.quests).filter(q => q.status === QUEST_STATUS.COMPLETED) : [];
    }
    
    acceptQuest(questId) {
        const quest = this.quests[questId];
        if (quest && quest.accept()) {
            // 等级任务：初始进度设为玩家当前等级，已达标则立即完成
            if (quest.type === QUEST_TYPES.LEVEL) {
                quest.progress.currentLevel = this.player.level;
                quest.updateProgress({ level: this.player.level });
            }
            return true;
        }
        return false;
    }
    
    updateQuestProgress(data) {
        const activeQuests = this.getActiveQuests();
        const results = [];
        
        for (const quest of activeQuests) {
            if (quest.updateProgress(data)) {
                // 自动完成并发放奖励
                const result = this.completeQuest(quest.id);
                if (result) {
                    results.push(result);
                }
            }
        }
        
        return results;
    }
    
    completeQuest(questId) {
        const quest = this.quests[questId];
        if (quest && quest.status === QUEST_STATUS.IN_PROGRESS) {
            quest.complete();
            
            // 给予奖励
            const levelUp = this.giveQuestRewards(quest);
            
            return { quest, levelUp, rewards: quest.rewards };
        }
        return null;
    }
    
    giveQuestRewards(quest) {
        let levelUp = false;
        
        if (quest.rewards.exp) {
            levelUp = this.player.gainExp(quest.rewards.exp) || levelUp;
        }
        
        if (quest.rewards.gold && this.goldRewardFn) {
            this.goldRewardFn(quest.rewards.gold);
        }
        
        if (quest.rewards.items) {
            for (const itemReward of quest.rewards.items) {
                this.inventory.addItem(itemReward.id, itemReward.count);
            }
        }
        
        return levelUp;
    }
    
    getQuestById(questId) {
        return this.quests[questId];
    }
    
    saveQuests() {
        return Object.fromEntries(
            Object.entries(this.quests).map(([id, quest]) => [
                id, {
                    status: quest.status,
                    progress: quest.progress,
                    acceptedAt: quest.acceptedAt,
                    completedAt: quest.completedAt
                }
            ])
        );
    }
    
    loadQuests(saveData) {
        if (!saveData) return;
        
        for (const [id, questData] of Object.entries(saveData)) {
            if (this.quests[id]) {
                this.quests[id].status = questData.status || QUEST_STATUS.NOT_STARTED;
                this.quests[id].progress = questData.progress || {};
                this.quests[id].acceptedAt = questData.acceptedAt || null;
                this.quests[id].completedAt = questData.completedAt || null;
            }
        }
    }
}

// 导出任务系统
window.RPG = window.RPG || {};
window.RPG.Quest = Quest;
window.RPG.QuestSystem = QuestSystem;
window.RPG.QUEST_STATUS = QUEST_STATUS;
window.RPG.QUEST_TYPES = QUEST_TYPES;
window.RPG.QUESTS = QUESTS;
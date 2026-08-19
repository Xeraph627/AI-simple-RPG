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
                acceptDialog = "", completeDialog = "", failDialog = "",
                repeatable = false, cooldown = null, rewardRange = null) {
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
        
        // 日常任务扩展
        this.repeatable = repeatable;    // 是否可重复完成
        this.cooldown = cooldown;        // 冷却 { type: 'time'|'battles', value: 毫秒/场次 }
        this.rewardRange = rewardRange;  // 奖励物品数量随机范围 { min, max }
        this.lastCompletedAt = null;     // 上次完成时间（time 冷却）
        this.lastCompletedBattle = null; // 上次完成时的战斗场次（battles 冷却）
        this.totalCompletions = 0;       // 累计完成次数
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
    
    /**
     * 奖励文本列表（含随机范围信息；图标/名称从 ITEMS 查询）
     * @returns {string[]}
     */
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
                const def = (typeof ITEMS !== 'undefined') ? ITEMS[item.id] : null;
                const icon = def ? def.icon : '🎁';
                const name = def ? def.name : item.id;
                if (this.rewardRange) {
                    const min = this.rewardRange.min || 1;
                    const max = this.rewardRange.max || min;
                    rewards.push(`${icon}${name} ×${min}-${max}（随机）`);
                } else {
                    rewards.push(`${icon}${name} ×${item.count}`);
                }
            });
        }
        return rewards;
    }
    
    /**
     * 任务目标文本（未接取时展示，从 requirements 生成）
     * @returns {string}
     */
    getObjectiveText() {
        switch (this.type) {
            case QUEST_TYPES.KILL: {
                const enemy = (typeof ENEMIES !== 'undefined') ? ENEMIES[this.requirements.targetId] : null;
                return `目标：击杀 ${this.requirements.targetCount || 0} 只${enemy ? enemy.name : (this.requirements.targetId || '敌人')}`;
            }
            case QUEST_TYPES.COLLECT: {
                const item = (typeof ITEMS !== 'undefined') ? ITEMS[this.requirements.targetId] : null;
                return `目标：收集 ${this.requirements.targetCount || 0} 个${item ? item.name : (this.requirements.targetId || '物品')}`;
            }
            case QUEST_TYPES.LEVEL:
                return `目标：达到 ${this.requirements.targetLevel || 0} 级`;
            default:
                return this.description;
        }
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
    
    // ==================== 日常任务（可重复完成 + 冷却 + 随机奖励） ====================
    // cooldown.type: 'time' 按系统时间冷却(毫秒) | 'battles' 按完成战斗场次冷却
    // rewardRange: 奖励物品数量随机范围 { min, max }
    
    daily_goblin: new Quest(
        'daily_goblin',
        '日常 · 清除哥布林',
        '击败 3 只哥布林，维护村庄周边安全。',
        QUEST_TYPES.KILL,
        { targetId: 'goblin', targetCount: 3 },
        { exp: 30, gold: 25, items: [{ id: 'health_potion', count: 2 }] },
        "村民：哥布林又来骚扰村庄了，能帮忙赶走它们吗？",
        "村民：太感谢了！这是给你的谢礼，明天也欢迎再来帮忙。",
        "村民：它们还在附近徘徊……",
        true,
        { type: 'time', value: 24 * 3600 * 1000 },
        { min: 1, max: 3 }
    ),
    
    daily_skeleton: new Quest(
        'daily_skeleton',
        '日常 · 净化墓地',
        '击败 3 只骷髅战士，净化被污染的墓地。',
        QUEST_TYPES.KILL,
        { targetId: 'skeleton', targetCount: 3 },
        { exp: 40, gold: 30, items: [{ id: 'stardust', count: 2 }] },
        "守墓人：墓地里的骷髅最近活动频繁，请帮忙净化它们。",
        "守墓人：墓地震静了，感谢你的帮助。",
        "守墓人：骷髅还没有被完全消灭……",
        true,
        { type: 'time', value: 24 * 3600 * 1000 },
        { min: 2, max: 4 }
    ),
    
    daily_orc: new Quest(
        'daily_orc',
        '日常 · 狩猎兽人',
        '击败 3 只兽人，保护边境村庄。',
        QUEST_TYPES.KILL,
        { targetId: 'orc', targetCount: 3, minLevel: 5 },
        { exp: 60, gold: 40, items: [{ id: 'greater_health_potion', count: 1 }] },
        "边境守卫：兽人正在集结，请给他们一点教训！",
        "边境守卫：兽人退散了，你真是我们的英雄！",
        "边境守卫：兽人的威胁还在……",
        true,
        { type: 'battles', value: 10 },
        { min: 1, max: 2 }
    ),
    
    daily_stardust: new Quest(
        'daily_stardust',
        '日常 · 收集星尘',
        '收集 3 个星尘，供铁匠铺使用。',
        QUEST_TYPES.COLLECT,
        { targetId: 'stardust', targetCount: 3 },
        { exp: 35, gold: 20, items: [{ id: 'iron_sword', count: 1 }] },
        "铁匠：今天需要一些星尘来锻造，能帮我收集吗？",
        "铁匠：有了这批星尘，今天的锻造就有着落了。",
        "铁匠：星尘还不够，明天再来吧。",
        true,
        { type: 'time', value: 24 * 3600 * 1000 },
        { min: 1, max: 2 }
    ),
    
    // ==================== 高等级扩展任务 ====================
    // 主线任务（对应新章节剧情，奖励与剧情错开为材料/药剂）
    slay_yeti: new Quest(
        'slay_yeti',
        '冰冻之心',
        '击败雪人，取回它的冰冻之心。',
        QUEST_TYPES.KILL,
        { targetId: 'yeti', targetCount: 1, minLevel: 14 },
        { exp: 200, gold: 150, items: [{ id: 'elven_tear', count: 3 }] },
        "雪原长老：击败雪人，取回它的心脏，我们才能举行净化仪式。",
        "雪原长老：太好了！村庄得救了。",
        "雪原长老：雪人还在肆虐……"
    ),
    
    purge_forest: new Quest(
        'purge_forest',
        '森林净化',
        '击杀 5 只亡灵法师，净化精灵森林。',
        QUEST_TYPES.KILL,
        { targetId: 'necromancer', targetCount: 5, minLevel: 22 },
        { exp: 300, gold: 250, items: [{ id: 'dragon_scale', count: 2 }] },
        "精灵女王：去消灭那些亡灵法师，让森林重获生机。",
        "精灵女王：森林恢复了生机，感谢你。",
        "精灵女王：黑暗尚未祛除……"
    ),
    
    collect_void_shard: new Quest(
        'collect_void_shard',
        '虚空碎片',
        '收集 3 个虚空碎片，用于封印裂隙。',
        QUEST_TYPES.COLLECT,
        { targetId: 'void_shard', targetCount: 3, minLevel: 35 },
        { exp: 400, gold: 300, items: [{ id: 'magic_potion', count: 3 }] },
        "先知：收集虚空碎片，这是封印深渊的关键。",
        "先知：成功了！裂隙正在关闭。",
        "先知：碎片不够……"
    ),
    
    // 日常任务扩展：收集黑暗精华（完成6场战斗后可再接取）
    daily_essence: new Quest(
        'daily_essence',
        '日常 · 收集黑暗精华',
        '收集 2 个黑暗精华，供炼金师研究药剂。',
        QUEST_TYPES.COLLECT,
        { targetId: 'dark_essence', targetCount: 2 },
        { exp: 40, gold: 30, items: [{ id: 'greater_health_potion', count: 1 }] },
        "炼金师：我需要黑暗精华研究药剂，能帮我收集一些吗？",
        "炼金师：谢谢，有了这些我可以继续研究了。",
        "炼金师：还缺一些……",
        true,
        { type: 'battles', value: 10 },
        { min: 1, max: 2 }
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
        this.battlesFought = 0; // 累计完成的战斗场次（用于 battles 冷却）
        
        // 初始化所有任务
        this.initializeQuests();
    }
    
    initializeQuests() {
        for (const [id, quest] of Object.entries(QUESTS)) {
            this.quests[id] = new Quest(
                quest.id, quest.name, quest.description, quest.type, 
                quest.requirements, quest.rewards, quest.acceptDialog, 
                quest.completeDialog, quest.failDialog,
                quest.repeatable, quest.cooldown, quest.rewardRange
            );
        }
    }
    
    /** 同时接取任务上限：初始2个，每升5级+1 */
    getActiveQuestLimit() {
        return 2 + Math.floor(this.player.level / 5);
    }
    
    /** 任务是否处于冷却中 */
    isQuestOnCooldown(quest) {
        if (!quest || !quest.cooldown) return false;
        if (quest.cooldown.type === 'time') {
            return !!quest.lastCompletedAt && (Date.now() - quest.lastCompletedAt) < quest.cooldown.value;
        }
        if (quest.cooldown.type === 'battles') {
            return quest.lastCompletedBattle !== null &&
                (this.battlesFought - quest.lastCompletedBattle) < quest.cooldown.value;
        }
        return false;
    }
    
    /** 冷却信息：{ active: boolean, text: string } */
    getCooldownInfo(quest) {
        if (!quest || !quest.cooldown) return { active: false, text: '' };
        
        if (quest.cooldown.type === 'time') {
            if (!quest.lastCompletedAt) return { active: false, text: '' };
            const remain = quest.cooldown.value - (Date.now() - quest.lastCompletedAt);
            if (remain <= 0) return { active: false, text: '' };
            const hours = Math.floor(remain / 3600000);
            const mins = Math.floor((remain % 3600000) / 60000);
            return { active: true, text: hours > 0 ? `冷却中：${hours}小时${mins}分后可再接取` : `冷却中：${mins}分后可再接取` };
        }
        
        if (quest.cooldown.type === 'battles') {
            if (quest.lastCompletedBattle === null) return { active: false, text: '' };
            const remain = quest.cooldown.value - (this.battlesFought - quest.lastCompletedBattle);
            if (remain <= 0) return { active: false, text: '' };
            return { active: true, text: `冷却中：再完成 ${remain} 场战斗后可再接取` };
        }
        
        return { active: false, text: '' };
    }
    
    /** 可接取的任务（未接取、满足等级条件、不在冷却中） */
    getAvailableQuests() {
        const available = [];
        const playerLevel = this.player.level;
        
        for (const [id, quest] of Object.entries(this.quests)) {
            if (quest.status === QUEST_STATUS.NOT_STARTED && 
                quest.canAccept(playerLevel) &&
                !this.isQuestOnCooldown(quest)) {
                available.push(quest);
            }
        }
        
        return available;
    }
    
    /** 冷却中的任务（未接取但暂不可接，等待冷却结束） */
    getCoolingDownQuests() {
        const cooling = [];
        for (const [id, quest] of Object.entries(this.quests)) {
            if (quest.status === QUEST_STATUS.NOT_STARTED && 
                quest.canAccept(this.player.level) &&
                this.isQuestOnCooldown(quest)) {
                cooling.push(quest);
            }
        }
        return cooling;
    }
    
    getActiveQuests() {
        return this.quests ? Object.values(this.quests).filter(q => q.status === QUEST_STATUS.IN_PROGRESS) : [];
    }
    
    getCompletedQuests() {
        return this.quests ? Object.values(this.quests).filter(q => q.status === QUEST_STATUS.COMPLETED) : [];
    }
    
    acceptQuest(questId) {
        const quest = this.quests[questId];
        if (!quest) return false;
        
        // 等级条件
        if (!quest.canAccept(this.player.level)) return false;
        
        // 冷却中的任务不可接取
        if (this.isQuestOnCooldown(quest)) return false;
        
        // 同时接取上限（仅限日常/支线任务；等级任务自动接取不受上限约束，也不占名额）
        if (quest.type !== QUEST_TYPES.LEVEL) {
            const activeCount = this.getActiveQuests().filter(q => q.type !== QUEST_TYPES.LEVEL).length;
            if (activeCount >= this.getActiveQuestLimit()) {
                return false;
            }
        }
        
        if (quest.accept()) {
            // 等级任务：初始进度设为玩家当前等级，已达标则立即完成
            if (quest.type === QUEST_TYPES.LEVEL) {
                quest.progress.currentLevel = this.player.level;
                quest.updateProgress({ level: this.player.level });
            }
            return true;
        }
        return false;
    }
    
    /** 自动接取等级任务（等级任务已由成就系统替代，此方法保留兼容） */
    autoAcceptLevelQuests() {
        // 等级任务已移除，保留空实现以兼容旧存档/旧调用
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
            
            // 可重复任务：记录冷却信息并回到未接取状态
            if (quest.repeatable) {
                quest.status = QUEST_STATUS.NOT_STARTED;
                quest.lastCompletedAt = Date.now();
                quest.lastCompletedBattle = this.battlesFought;
            }
            quest.totalCompletions = (quest.totalCompletions || 0) + 1;
            
            // 给予奖励（物品数量按范围随机）
            const { levelUp, granted } = this.giveQuestRewards(quest);
            
            return { quest, levelUp, rewards: quest.rewards, granted };
        }
        return null;
    }
    
    /**
     * 发放任务奖励（日常任务物品数量按 rewardRange 随机）
     * @returns {{levelUp: boolean, granted: {exp, gold, items: [{id, count}]}}}
     */
    giveQuestRewards(quest) {
        let levelUp = false;
        const granted = {
            exp: quest.rewards.exp || 0,
            gold: quest.rewards.gold || 0,
            items: []
        };
        
        if (quest.rewards.exp) {
            levelUp = this.player.gainExp(quest.rewards.exp) || levelUp;
        }
        
        if (quest.rewards.gold && this.goldRewardFn) {
            this.goldRewardFn(quest.rewards.gold);
        }
        
        if (quest.rewards.items) {
            for (const itemReward of quest.rewards.items) {
                let count = itemReward.count || 1;
                if (quest.rewardRange) {
                    const min = quest.rewardRange.min || 1;
                    const max = quest.rewardRange.max || min;
                    count = min + Math.floor(Math.random() * (max - min + 1));
                }
                this.inventory.addItem(itemReward.id, count);
                granted.items.push({ id: itemReward.id, count });
            }
        }
        
        return { levelUp, granted };
    }
    
    /** 记录一场战斗完成（推进 battles 冷却） */
    notifyBattleFought() {
        this.battlesFought++;
    }
    
    getQuestById(questId) {
        return this.quests[questId];
    }
    
    saveQuests() {
        return {
            quests: Object.fromEntries(
                Object.entries(this.quests).map(([id, quest]) => [
                    id, {
                        status: quest.status,
                        progress: quest.progress,
                        acceptedAt: quest.acceptedAt,
                        completedAt: quest.completedAt,
                        lastCompletedAt: quest.lastCompletedAt,
                        lastCompletedBattle: quest.lastCompletedBattle,
                        totalCompletions: quest.totalCompletions
                    }
                ])
            ),
            battlesFought: this.battlesFought
        };
    }
    
    loadQuests(saveData) {
        if (!saveData) return;
        
        // 兼容旧存档格式：旧格式直接是 {id: data}，新格式为 {quests: {...}, battlesFought}
        const questData = saveData.quests || saveData;
        
        for (const [id, questDataEntry] of Object.entries(questData)) {
            if (this.quests[id]) {
                this.quests[id].status = questDataEntry.status || QUEST_STATUS.NOT_STARTED;
                this.quests[id].progress = questDataEntry.progress || {};
                this.quests[id].acceptedAt = questDataEntry.acceptedAt || null;
                this.quests[id].completedAt = questDataEntry.completedAt || null;
                this.quests[id].lastCompletedAt = questDataEntry.lastCompletedAt || null;
                this.quests[id].lastCompletedBattle = (questDataEntry.lastCompletedBattle !== undefined) ? questDataEntry.lastCompletedBattle : null;
                this.quests[id].totalCompletions = questDataEntry.totalCompletions || 0;
            }
        }
        
        if (typeof saveData.battlesFought === 'number') {
            this.battlesFought = saveData.battlesFought;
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
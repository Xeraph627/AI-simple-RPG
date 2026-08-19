/**
 * 剧情系统 - 幻想世界 RPG
 * 剧情场景定义：对话序列（speaker/icon/text）与完成奖励
 * 触发方式：首次进入播放序章；等级达10/20触发旅程/觉醒；首次击败恶魔触发结局
 */

const STORY_SCENES = {
    // 序章：黑暗的觉醒（初次进入游戏自动播放）
    prologue: {
        id: 'prologue',
        title: '序章 · 黑暗的觉醒',
        description: '黑暗力量崛起，你被召唤为救世主。',
        icon: '🌑',
        rewards: { gold: 50, exp: 30, items: [{ id: 'health_potion', count: 2 }] },
        lines: [
            { speaker: '旁白', icon: '📖', text: '在幻想世界的大陆上，古老的预言正在应验。黑暗力量从深渊中苏醒，吞噬着一个又一个王国。' },
            { speaker: '旁白', icon: '📖', text: '你在宁静的村庄中醒来，窗外传来急促的钟声——那是召集英雄的信号。' },
            { speaker: '村长', icon: '👴', text: '年轻的冒险者，你终于醒了！黑暗力量正在侵蚀我们的大陆，预言中说，只有你能找到传说中的神器，拯救这片土地。' },
            { speaker: '你', icon: '🧑', text: '神器？我……只是一个普通人，为什么是我？' },
            { speaker: '村长', icon: '👴', text: '预言不会说谎。你的命运与这片大陆紧紧相连。出发吧，先清除附近的哥布林，证明你的勇气！' },
            { speaker: '旁白', icon: '📖', text: '你接过了村长递来的铁剑与药水，踏上了寻找神器的冒险之旅。' }
        ]
    },

    // 第一章：冒险的旅程（等级达到10级触发）
    journey: {
        id: 'journey',
        title: '第一章 · 冒险的旅程',
        description: '等级达到10级，你已成长为一个可靠的冒险者。',
        icon: '🗺️',
        rewards: { gold: 100, exp: 100, items: [{ id: 'stardust', count: 3 }] },
        lines: [
            { speaker: '旁白', icon: '📖', text: '数月的冒险让你声名远扬。你击败了兽人部落，解救了边境的村庄。' },
            { speaker: '旅店老板娘', icon: '👩', text: '英雄大人！听说您在寻找神器？我曾听旅行者提起，黑暗城堡的深处藏着古代地图的线索……' },
            { speaker: '你', icon: '🧑', text: '古代地图？那正是通往神器所在地的关键。' },
            { speaker: '神秘法师', icon: '🧙', text: '年轻的英雄，黑暗的力量在不断增强。带上这些星尘，它们能助你强化装备。记住，真正的战斗才刚刚开始。' },
            { speaker: '旁白', icon: '📖', text: '你握紧手中的武器，目光望向远方的黑暗城堡。' }
        ]
    },

    // 第二章：力量的觉醒（等级达到20级触发）
    awakening: {
        id: 'awakening',
        title: '第二章 · 力量的觉醒',
        description: '等级达到20级，你已成为大陆最强大的战士之一。',
        icon: '⚔️',
        rewards: { gold: 200, exp: 200, items: [{ id: 'greater_health_potion', count: 3 }] },
        lines: [
            { speaker: '旁白', icon: '📖', text: '你一路披荆斩棘，穿过黑暗城堡，斩杀了无数黑暗生物。' },
            { speaker: '古代贤者', icon: '👴', text: '终于等到你了，被选中的英雄。神器就沉睡在恶魔领域的最深处，但黑暗统治者绝不会轻易放手。' },
            { speaker: '你', icon: '🧑', text: '无论它有多强大，我都不会退缩。这片大陆是我的家园！' },
            { speaker: '古代贤者', icon: '👴', text: '你的信念将成为最强大的武器。去吧，完成你的使命！' },
            { speaker: '旁白', icon: '📖', text: '黑暗笼罩着恶魔领域，决战一触即发。' }
        ]
    },

    // 终章：光明的胜利（首次击败恶魔触发）
    epilogue: {
        id: 'epilogue',
        title: '终章 · 光明的胜利',
        description: '击败黑暗统治者，拯救大陆。',
        icon: '🌅',
        rewards: { gold: 500, exp: 500, items: [{ id: 'dragon_slayer', count: 1 }] },
        lines: [
            { speaker: '旁白', icon: '📖', text: '恶魔领域的深渊中，黑暗统治者发出了最后的咆哮。' },
            { speaker: '黑暗统治者', icon: '👿', text: '愚蠢的英雄！你以为你能阻止我吗？！' },
            { speaker: '你', icon: '🧑', text: '你的时代结束了。这片大陆，将由光明守护！' },
            { speaker: '旁白', icon: '📖', text: '你挥舞着神器，一道耀眼的光芒划破黑暗。黑暗统治者化为尘埃消散。' },
            { speaker: '旁白', icon: '📖', text: '大陆重获光明，人们为英雄欢呼。你站在山巅，望着这片被你拯救的土地，微笑着接受了新的冒险。' },
            { speaker: '你', icon: '🧑', text: '……不过，也许还有更多的冒险在等着我。' }
        ]
    }
};

// 暴露到全局（供UI与GameState使用）
window.RPG = window.RPG || {};
window.RPG.STORY_SCENES = STORY_SCENES;

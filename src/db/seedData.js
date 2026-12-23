'use strict';

/**
 * Verbatim seed data strictly aligned with the PRD.
 * Do not alter or invent lore descriptions outside the provided specification.
 */

const PERSONALITY_TYPES = [
  // Alpha (4)
  {
    code: 'male_male_alpha',
    name: '男·男Alpha',
    main_type: 'Alpha',
    pheromone: '恒星核心等离子体',
    traits: '主权意识 / 扩张欲 / 高压存在感',
    description: '你的人格像一颗正在燃烧的恒星，自带中心引力。你习惯站在决策位，也默认世界应该围绕「更强者」的逻辑运转。你对失控、拖延和无效沟通有极低耐心，一旦察觉局势不利，会迅速接管而不是等待共识。在关系中，你的爱带着强烈的占有与守护属性。你并不擅长温柔试探，而是用「我在，我扛」来表达在乎。你不怕付出，但前提是对方不能背叛你的核心秩序。',
    life_lesson: '学会让权力不只用于统治，也用于滋养。',
    sort_order: 1
  },
  {
    code: 'female_female_alpha',
    name: '女·女Alpha',
    main_type: 'Alpha',
    pheromone: '量子刀锋金属',
    traits: '极致理性 / 高控制欲 / 决策型人格',
    description: '你是那种「冷静到锋利」的存在。你不靠情绪推进关系，而靠判断和结果。你讨厌不确定性，也不喜欢把选择权交到别人手里。比起被理解，你更在意是否有效。在亲密关系中，你习惯站在上位，给规则、给方向、给底线。你不是不需要爱，而是很难接受「模糊的爱」。你真正渴望的是能与你并肩、而不是拖你后腿的关系。',
    life_lesson: '允许自己在安全的关系中卸下武装。',
    sort_order: 2
  },
  {
    code: 'female_male_alpha',
    name: '女·男Alpha',
    main_type: 'Alpha',
    pheromone: '反物质风暴',
    traits: '高能量 / 强烈情绪 / 不稳定吸引力',
    description: '你像一场随时可能爆发的风暴。你对世界的感知是高频的，情绪、欲望、野心都来得又快又猛。你无法忍受平庸，也拒绝被框进「合适」的模板。在关系里，你要的是被回应、被选择、被全力以赴。你很容易一见钟情，也很容易在感受到冷却时迅速抽离。你不怕重来，但怕被敷衍。',
    life_lesson: '让激情有容器，而不是靠燃烧证明存在。',
    sort_order: 3
  },
  {
    code: 'male_female_alpha',
    name: '男·女Alpha',
    main_type: 'Alpha',
    pheromone: '黑洞引力波',
    traits: '隐秘强者 / 克制主导 / 高维视角',
    description: '你并不张扬，但你掌控全局。你擅长在沉默中观察，在别人争夺注意力时，你已经完成布局。你不需要被所有人看见，只在意是否走向最终结果。在情感中，你慢热、谨慎，很少轻易交出信任。一旦认定，就会以极其稳定而深沉的方式守护对方。你不爱表达，但你的在场本身就是承诺。',
    life_lesson: '让重要的人知道，你的沉默不是冷漠。',
    sort_order: 4
  },

  // Beta (4)
  {
    code: 'male_male_beta',
    name: '男·男Beta',
    main_type: 'Beta',
    pheromone: '冷态计算云',
    traits: '系统思维 / 情绪隔离 / 理性优先',
    description: '你更像文明的后台，而不是前台英雄。你习惯拆解问题、搭建逻辑、优化流程。情绪对你来说是需要管理的变量，而不是行动的驱动力。在关系里，你并非没有感情，而是不太会表达。你习惯用「解决问题」来代替安慰。真正懂你的人，会在你安静的陪伴中感到踏实。',
    life_lesson: '承认情绪不是漏洞，而是信号。',
    sort_order: 5
  },
  {
    code: 'female_female_beta',
    name: '女·女Beta',
    main_type: 'Beta',
    pheromone: '星际基础物质',
    traits: '稳定输出 / 抗波动 / 长期主义',
    description: '你是那种「哪怕世界动荡，也能维持日常运转」的人。你不追逐极端体验，而是相信持续投入的力量。你的人生看似平静，但极难被取代。在关系中，你不黏人、不作妖，也不制造戏剧冲突。你更像一道地基，能承载他人的起伏。你可能被低估，但离开你，很多东西会立刻塌。',
    life_lesson: '别把所有稳定，都当成理所当然。',
    sort_order: 6
  },
  {
    code: 'female_male_beta',
    name: '女·男Beta',
    main_type: 'Beta',
    pheromone: '行星生态森林',
    traits: '温和守序 / 情绪缓冲 / 隐性支柱',
    description: '你是环境型人格，擅长让周围变得舒服。你不抢话语权，但会默默补位。你不制造焦点，却总在关键时刻出现。在关系中，你更愿意照顾对方的节奏，而不是坚持自己的需求。这让你可靠，也让你容易被忽视。',
    life_lesson: '学会让世界也照顾你一次。',
    sort_order: 7
  },
  {
    code: 'male_female_beta',
    name: '男·女Beta',
    main_type: 'Beta',
    pheromone: '深空黑咖啡星云',
    traits: '清醒疏离 / 高自我意识 / 精准选择',
    description: '你看问题很透，也很少被情绪带跑。你不追求「大家都懂我」，只在意「我有没有看清自己」。在关系中，你需要空间和尊重。一旦被控制或消耗，你会迅速撤退。你不怕孤独，但讨厌无意义的陪伴。',
    life_lesson: '允许别人靠近，而不是先过滤一切可能。',
    sort_order: 8
  },

  // Omega (4)
  {
    code: 'female_female_omega',
    name: '女·女Omega',
    main_type: 'Omega',
    pheromone: '恒星温室光',
    traits: '高共情 / 情绪连接核心 / 治愈型存在',
    description: '你很容易感知他人的情绪变化，哪怕对方没有开口。你擅长照亮环境，却常常忘记自己也需要被照亮。在关系中，你渴望稳定而确定的回应。一旦长期得不到确认，你会开始自我怀疑。',
    life_lesson: '把温柔先留给自己。',
    sort_order: 9
  },
  {
    code: 'female_male_omega',
    name: '女·男Omega',
    main_type: 'Omega',
    pheromone: '星际蜜糖气态云',
    traits: '纯粹信任 / 情绪外放 / 理想主义',
    description: '你相信世界是可以被善意回应的。你不太设防，这让你可爱，也让你容易受伤。在关系里，你需要的是安全感而不是刺激。你一旦被认真对待，会付出极大的忠诚。',
    life_lesson: '区分「值得信任」和「看起来温柔」。',
    sort_order: 10
  },
  {
    code: 'male_female_omega',
    name: '男·女Omega',
    main_type: 'Omega',
    pheromone: '星海潮汐酒',
    traits: '情绪内敛 / 深度链接 / 克制浪漫',
    description: '你不轻易动心，但一旦进入关系，就非常深。你习惯隐藏需求，害怕打扰别人。你需要被真正看见，而不是被简单照顾。',
    life_lesson: '让需求被说出口，而不是被猜到。',
    sort_order: 11
  },
  {
    code: 'male_male_omega',
    name: '男·男Omega',
    main_type: 'Omega',
    pheromone: '星际棉花糖彗尾',
    traits: '情绪感染力 / 高依赖 / 快乐放大器',
    description: '你是氛围制造者，很容易让环境变轻松。你需要回应，也需要确认自己被喜欢。',
    life_lesson: '学会在被爱之前，先站稳自己。',
    sort_order: 12
  }
];

const QUESTIONS = [
  {
    sort_order: 1,
    prompt: '如果你是星际文明的居民，你最想成为',
    option_a: '星系统治者',
    option_b: '星际探险者',
    option_c: '星际工程师',
    option_d: '星际疗愈师'
  },
  {
    sort_order: 2,
    prompt: '面对未知星球，你会先',
    option_a: '建立统治结构',
    option_b: '直接登陆探索',
    option_c: '分析数据再行动',
    option_d: '建立人类基地社区'
  },
  {
    sort_order: 3,
    prompt: '在宇宙社会中，你最重要的资源是',
    option_a: '权力',
    option_b: '自由',
    option_c: '稳定系统',
    option_d: '情感连接'
  },
  {
    sort_order: 4,
    prompt: '遭遇外星威胁时，你倾向',
    option_a: '主动攻击',
    option_b: '研究对方文化',
    option_c: '建立防御系统',
    option_d: '寻求联盟'
  },
  {
    sort_order: 5,
    prompt: '你更愿意成为',
    option_a: '决策者',
    option_b: '冒险者',
    option_c: '执行者',
    option_d: '协调者'
  },
  {
    sort_order: 6,
    prompt: '星际任务失败时，你会',
    option_a: '重新制定战略',
    option_b: '再试一次更疯狂的方案',
    option_c: '优化流程避免错误',
    option_d: '安抚团队情绪'
  },
  {
    sort_order: 7,
    prompt: '你认为文明发展的关键是',
    option_a: '领导力',
    option_b: '创新',
    option_c: '技术',
    option_d: '社群'
  },
  {
    sort_order: 8,
    prompt: '如果必须牺牲一项，你会放弃',
    option_a: '情感',
    option_b: '安全',
    option_c: '随机性',
    option_d: '独立性'
  },
  {
    sort_order: 9,
    prompt: '你最无法忍受宇宙中的',
    option_a: '无秩序',
    option_b: '无趣',
    option_c: '不稳定',
    option_d: '冷漠'
  },
  {
    sort_order: 10,
    prompt: '你的宇宙座驾更像',
    option_a: '战舰',
    option_b: '探险船',
    option_c: '自动化母舰',
    option_d: '移动社区舰'
  },
  {
    sort_order: 11,
    prompt: '在宇宙会议中，你通常',
    option_a: '发号施令',
    option_b: '提出奇怪大胆想法',
    option_c: '做数据分析报告',
    option_d: '负责调和矛盾'
  },
  {
    sort_order: 12,
    prompt: '你更相信',
    option_a: '强者制定规则',
    option_b: '命运和机会',
    option_c: '系统与逻辑',
    option_d: '情感与共鉴'
  },
  {
    sort_order: 13,
    prompt: '你希望被宇宙史记住为',
    option_a: '帝王',
    option_b: '探索者',
    option_c: '架构师',
    option_d: '守护者'
  },
  {
    sort_order: 14,
    prompt: '当资源有限时，你会优先',
    option_a: '提升战斗力',
    option_b: '投入探索',
    option_c: '投入系统建设',
    option_d: '投入民生'
  },
  {
    sort_order: 15,
    prompt: '你更喜欢哪种宇宙环境',
    option_a: '权力中心',
    option_b: '边境未知区域',
    option_c: '中央控制系统',
    option_d: '文明聚居地'
  },
  {
    sort_order: 16,
    prompt: '如果遇到强大文明，你会',
    option_a: '谈判或对抗',
    option_b: '学习并模仿',
    option_c: '分析其系统结构',
    option_d: '建立文化交流'
  },
  {
    sort_order: 17,
    prompt: '你认为文明崩塌的根源是',
    option_a: '领导失误',
    option_b: '创新枯竭',
    option_c: '系统失效',
    option_d: '社群瓦解'
  },
  {
    sort_order: 18,
    prompt: '你对「进化」的态度',
    option_a: '必须主导',
    option_b: '顺其自然',
    option_c: '持续优化',
    option_d: '集体成长'
  },
  {
    sort_order: 19,
    prompt: '在宇宙社会中，你最想拥有',
    option_a: '绝对控制权',
    option_b: '无限可能',
    option_c: '稳定秩序',
    option_d: '深度关系'
  },
  {
    sort_order: 20,
    prompt: '如果宇宙只剩你一个人，你会',
    option_a: '重建文明',
    option_b: '继续探索',
    option_c: '构建自动系统',
    option_d: '寻找其他生命'
  }
];

const PAIRINGS = [
  {
    code: 'emperor_homeworld',
    title: '配对一：帝王×母星',
    combination: '男·男Alpha（恒星核心）× 女·女Omega（恒星温室光）',
    type_a_code: 'male_male_alpha',
    type_b_code: 'female_female_omega',
    logic: '这是典型的「中心文明结构」。Alpha是扩张与秩序的源头，Omega是文明情绪与生命力的载体。Alpha提供绝对安全感与边界，Omega提供情绪稳定与意义感。一个向外征服，一个向内滋养。信息素层面是高能与温和的共振，不会互相压制，只会增强存在感。',
    stability_points: 'Alpha明确、坚定、不摇摆；Omega被持续确认价值',
    risks: 'Alpha长期忽视情绪反馈；Omega过度自我牺牲',
    suitable_for: '长期关系 / 家庭型 / 共建型人生',
    sort_order: 1
  },
  {
    code: 'flame_deepsea',
    title: '配对二：烈焰×深海',
    combination: '女·男Alpha（反物质风暴）× 男·女Omega（星海潮汐酒）',
    type_a_code: 'female_male_alpha',
    type_b_code: 'male_female_omega',
    logic: '这是「高燃激情×深度承接」组合。Alpha情绪能量极高，需要一个不会被冲垮的容器，Omega正好是深海型人格。Alpha提供热度、推动、突破，Omega提供理解、沉淀、方向修正。信息素是烈性与回甘，越相处越有层次。',
    stability_points: 'Omega能接住Alpha的情绪峰值；Alpha愿意为Omega放慢节奏',
    risks: 'Alpha情绪过载、反复横跳；Omega长期压抑需求',
    suitable_for: '高情感浓度 / 深度亲密 / 灵魂伴侣型',
    sort_order: 2
  },
  {
    code: 'system_system',
    title: '配对三：系统×系统',
    combination: '女·女Beta（基础物质）× 男·男Beta（冷态计算云）',
    type_a_code: 'female_female_beta',
    type_b_code: 'male_male_beta',
    logic: '这是「文明后台双核」。两人都不靠情绪推进关系，而靠稳定协作与价值共识。一个负责现实落地，一个负责逻辑优化，没有控制与依附，只有互相尊重。信息素层面是低刺激高兼容，几乎零内耗。',
    stability_points: '高度尊重彼此边界；不需要频繁情绪确认',
    risks: '关系过于「像合伙人」；情感表达不足',
    suitable_for: '长期稳定 / 搭伙过日子 / 抗风险组合',
    sort_order: 3
  },
  {
    code: 'cornerstone_healer',
    title: '配对四：基石×治愈',
    combination: '女·男Beta（生态森林）× 女·女Omega（恒星温室光）',
    type_a_code: 'female_male_beta',
    type_b_code: 'female_female_omega',
    logic: '这是「安全感闭环」组合。Beta提供稳定节奏，Omega提供情绪温度。Beta不抢控制权，但永远在；Omega不制造混乱，只需要回应。信息素是环境型互补，像家园而不是战场。',
    stability_points: 'Beta的持续在场；Omega的情绪反馈明确',
    risks: 'Beta长期忽视自身需求；Omega容易依赖过度',
    suitable_for: '生活型伴侣 / 情绪修复型关系',
    sort_order: 4
  },
  {
    code: 'blackhole_honey',
    title: '配对五：黑洞×蜜糖',
    combination: '男·女Alpha（黑洞引力波）× 女·男Omega（星际蜜糖）',
    type_a_code: 'male_female_alpha',
    type_b_code: 'female_male_omega',
    logic: '这是「冷核强者×纯粹信任体」。Alpha冷静、疏离、强边界；Omega天真、外放、高信任。Omega负责照亮，Alpha负责守护。信息素形成强引力差，彼此极具吸引力。',
    stability_points: 'Alpha愿意给确定承诺；Omega不被忽冷忽热消耗',
    risks: 'Alpha情绪表达过少；Omega安全感不足',
    suitable_for: '强吸引力 / 守护型亲密关系',
    sort_order: 5
  },
  {
    code: 'clear_clear',
    title: '配对六：清醒×清醒',
    combination: '男·女Beta（黑咖啡星云）× 女·女Beta（基础物质）',
    type_a_code: 'male_female_beta',
    type_b_code: 'female_female_beta',
    logic: '这是「低情绪噪音关系」。两人都清醒、自持、不依赖关系证明价值。不黏、不作、不内耗，各自完整，但愿意同行。信息素是功能互补但不纠缠。',
    stability_points: '极强的个人边界；对关系无幻想滤镜',
    risks: '容易被误解为「冷淡」；需要主动维护情感连接',
    suitable_for: '成熟关系 / 清醒伴侣 / 成年人专用',
    sort_order: 6
  }
];

const KNOWLEDGE_ARTICLES = [
  {
    slug: 'worldview-intro',
    category: 'worldview',
    title: 'ABO宇宙基本世界观',
    summary: '多文明并存的宇宙社会与核心生存策略映射',
    content: '假设你生活在一个多文明并存的宇宙社会，你在资源分配、未知探索、危机应对与社群协作中的选择，会暴露你的核心生存策略人格，并映射成ABO信息素类型。\n\n本平台定位为类似MBTI的趣味与科普性质人格测试，所有内容保持健康、文明、适合大众，聚焦人格特质、性格倾向、社交风格、领导力、决策方式、情感表达等维度。',
    sort_order: 1
  },
  {
    slug: 'theory-framework',
    category: 'worldview',
    title: '人格理论框架与判定维度',
    summary: '20道星际情境题、四大核心倾向与12种子类型体系',
    content: '本测试以「你在宇宙文明中的生存策略人格」为主题，包含20道星际情境选择题，每题提供A/B/C/D四个选项，分别对应四种核心倾向：\n\n• A选项：Alpha倾向（秩序、主导、决策与控制）\n• B选项：Exploratory Alpha倾向（探索、创新、冒险与高能量，归入Alpha大类）\n• C选项：Beta倾向（系统、逻辑、稳定与长期输出）\n• D选项：Omega倾向（共情、社群、情感连接与守护）\n\n系统根据20题作答分布判定主类型（Alpha / Beta / Omega），并结合性别选择映射为12种具体人格子类型及其对应的星际信息素。',
    sort_order: 2
  },
  {
    slug: 'main-types-definition',
    category: 'worldview',
    title: 'Alpha、Beta、Omega三大主类型核心定义',
    summary: '三种核心生存策略人格的定位与代表特征',
    content: '• Alpha（主导与探索型）：自带中心引力与强行动力，在决策位、秩序建立或未知突破中展现高存在感。包含A选项对应Dominant Alpha与B选项对应Exploratory Alpha（归入Alpha大类）。子类型涵盖：男·男Alpha（恒星核心等离子体）、女·女Alpha（量子刀锋金属）、女·男Alpha（反物质风暴）、男·女Alpha（黑洞引力波）。\n\n• Beta（系统与稳定型）：像文明的后台与地基，重视系统思维、持续投入、环境缓冲或清醒边界，是长期主义与抗波动的核心力量。子类型涵盖：男·男Beta（冷态计算云）、女·女Beta（星际基础物质）、女·男Beta（行星生态森林）、男·女Beta（深空黑咖啡星云）。\n\n• Omega（连接与共情型）：聚焦情绪连接、社群协作、纯粹信任与深度链接，擅长提供温度、疗愈与意义感。子类型涵盖：女·女Omega（恒星温室光）、女·男Omega（星际蜜糖气态云）、男·女Omega（星海潮汐酒）、男·男Omega（星际棉花糖彗尾）。',
    sort_order: 3
  },
  {
    slug: 'science-and-value',
    category: 'worldview',
    title: '测试的科学性与参考价值',
    summary: '如何正确看待测试结果与自我认知',
    content: '本测试通过一致的情境选择题框架，将用户在权力、自由、系统与情感四个维度上的偏好进行结构化呈现，定位为趣味与科普性质的自我探索工具。\n\n结果报告提供人格特征标签、鉴定详情、人生课题与适配配对建议，旨在帮助你从社交风格、决策方式与情感表达等角度获得自我认知与人际关系的参考。测试结果不构成医学或心理诊断，也不应成为限制个人发展的固定标签。',
    sort_order: 4
  },
  {
    slug: 'pairing-principles',
    category: 'pairing_principles',
    title: '宇宙级配对底层原则',
    summary: '从6组官方配对公式提炼的关系稳定与互补逻辑',
    content: '本平台收录的6组宇宙级配对公式，围绕以下底层原则构建：\n\n1. 高能与温和共振：当一方倾向向外扩张、建立秩序或释放高情绪能量时，另一方的稳定承接、温和滋养或深度理解能够形成互补而不互相压制。\n2. 边界尊重与低内耗：在系统协作型与清醒自持型关系中，尊重彼此边界、保持低情绪噪音与价值共识是长期稳定的关键。\n3. 持续确认与情绪可见：每段关系都有各自的稳定点，也伴随翻车风险——如过度压抑需求、忽视情绪反馈、表达过少或过度牺牲。\n4. 觉察风险而非迷信标签：配对公式用于帮助理解不同人格特质在关系中的互动模式，真正的长久关系依然需要双方的沟通与共同维护。',
    sort_order: 1
  }
];

module.exports = {
  PERSONALITY_TYPES,
  QUESTIONS,
  PAIRINGS,
  KNOWLEDGE_ARTICLES
};

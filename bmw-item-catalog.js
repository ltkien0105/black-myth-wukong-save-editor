// Item names for Black Myth: Wukong inventory records (bag field 2, {1: item id, 2: quantity}).
// Names are community data, not read from the game:
//   https://github.com/MSCMonster/Black-Myth-Wukong-Item-Id-List/blob/main/item.md
//   https://github.com/nitingururajk/black-myth-wukong-achievement-tracker
//   https://github.com/STDquantum/heishenhua_jiebao/blob/main/protodata/ItemDesc.data.json
// as compiled by the "Wukong Save Workshop v2" editor. They give each item its category and Chinese name;
// the displayed English and Vietnamese names come from the game text in bmw-item-names.js when it has them.
// IDs missing from both are shown by number.
// Original Chinese names come from the game data in bmw-names-zh.js; the catalog's own Chinese column is the fallback.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const load = file => { try { return require(file); } catch { return {}; } }; // not generated yet
    module.exports = factory(load('./bmw-item-names.js'), load('./bmw-names-zh.js'));
  } else root.BmwItemCatalog = factory(root.BmwItemNames || {}, root.BmwNamesZh || {});
})(typeof self !== 'undefined' ? self : this, function (NAMES, ZH) {
  'use strict';

  // id: [English name, category, original Chinese name]
  const ITEMS = {
    1104: ["Body-Warming Powder — Formula", "Formulas", "温里散"],
    1105: ["Antimiasma Powder — Formula", "Formulas", "度瘴散"],
    1106: ["Shock-Quelling Powder — Formula", "Formulas", "神霄散"],
    1107: ["Body-Fleeting Powder — Formula", "Formulas", "轻身散"],
    1108: ["Body-Cooling Powder — Formula", "Formulas", "清凉散"],
    1110: ["Septenary Heartfire Pill — Formula", "Formulas", "七返火丹"],
    1111: ["Life-Saving Pill — Formula", "Formulas", "保命丹"],
    1113: ["Ascension Powder — Formula", "Formulas", "登仙散"],
    1115: ["Soul Remigration Pill — Formula", "Formulas", "九转还魂丹"],
    1118: ["Essence Decoction — Formula", "Formulas", "朝元膏"],
    1121: ["Tonifying Decoction — Formula", "Formulas", "益气膏"],
    1124: ["Amplification Pellets — Formula", "Formulas", "倍力丸"],
    1127: ["Tiger Subduing Pellets — Formula", "Formulas", "伏虎丸"],
    1130: ["Longevity Decoction — Formula", "Formulas", "延寿膏"],
    1134: ["Fortifying Medicament — Formula", "Formulas", "坚骨药"],
    1136: ["Mirage Pill — Formula", "Formulas", "镜中丹"],
    1142: ["Loong Aura Amplification Pellets — Formula", "Formulas", "龙光倍力丸"],
    1144: ["Evil Repelling Medicament — Formula", "Formulas", "避凶药"],
    1147: ["Celestial Nonary Pill — Formula", "Formulas", "九转小还丹"],
    1148: ["Celestial Taiyi Pill — Formula", "Formulas", "太乙小还丹"],
    1149: ["Celestial Jade Lotus Pill — Formula", "Formulas", "碧藕小还丹"],
    1150: ["Mindfree Pill — Formula", "Formulas", "无心药"],
    1151: ["Iron Bull Pill — Formula", "Formulas", "铁牛丹"],
    1152: ["Yang-Supplementing Pill — Formula", "Formulas", "补阳丹"],
    1153: ["Three-Flower Nine-Seed Paste — Formula", "Formulas", "三花九子膏"],
    1154: ["Water Jade Pill — Formula", "Formulas", "水玉丹"],
    1155: ["Black Gold Pill — Formula", "Formulas", "乌金丹"],
    1166: ["Enhanced Ginseng Pellets — Formula", "Formulas", "加味参势丸"],
    1167: ["Ginseng Pellets — Formula", "Formulas", "参势丸"],
    1168: ["Enhanced Tiger Subduing Pellets — Formula", "Formulas", "聚珍伏虎丸"],
    1170: ["Glimmering Scale Pellets — Formula", "Formulas", ""], // added from game text; brews 2254
    1998: ["Awaken Wine Worm", "Materials", "三冬虫"],
    1999: ["Luojia Fragrant Vine", "Materials", "落伽香藤"],
    2204: ["Body-Warming Powder", "Medicines", "温里散"],
    2205: ["Antimiasma Powder", "Medicines", "度瘴散"],
    2206: ["Shock-Quelling Powder", "Medicines", "神霄散"],
    2207: ["Body-Fleeting Powder", "Medicines", "轻身散"],
    2208: ["Body-Cooling Powder", "Medicines", "清凉散"],
    2210: ["Septenary Heartfire Pill", "Medicines", "七返火丹"],
    2211: ["Life-Saving Pill", "Medicines", "保命丹"],
    2213: ["Ascension Powder", "Medicines", "登仙散"],
    2215: ["Soul Remigration Pill", "Medicines", "九转还魂丹"],
    2218: ["Essence Decoction", "Medicines", "朝元膏"],
    2221: ["Tonifying Decoction", "Medicines", "益气膏"],
    2224: ["Amplification Pellets", "Medicines", "倍力丸"],
    2227: ["Tiger Subduing Pellets", "Medicines", "伏虎丸"],
    2230: ["Longevity Decoction", "Medicines", "延寿膏"],
    2234: ["Fortifying Medicament", "Medicines", "坚骨药"],
    2236: ["Mirage Pill", "Medicines", "镜中丹"],
    2245: ["Loong Aura Amplification Pellets", "Medicines", "龙光倍力丸"],
    2247: ["Evil Repelling Medicament", "Medicines", "避凶药"],
    2251: ["Enhanced Ginseng Pellets", "Medicines", "加味参势丸"],
    2252: ["Ginseng Pellets", "Medicines", "参势丸"],
    2253: ["Enhanced Tiger Subduing Pellets", "Medicines", "聚珍伏虎丸"],
    2301: ["Guanyin's Willow Leaf", "Soaks", "净瓶柳叶"],
    2302: ["Flower Primes", "Soaks", "百花蕤"],
    2303: ["Turtle Tear", "Soaks", "龟泪"],
    2304: ["Stranded Loong's Whisker", "Soaks", "困龙须"],
    2305: ["Mount Lingtai Seedlings", "Soaks", "灵台药苗"],
    2306: ["Breath of Fire", "Soaks", "十二重楼胶"],
    2307: ["Celestial Lotus Seeds", "Soaks", "瑶池莲子"],
    2308: ["Undying Vine", "Soaks", "不老藤"],
    2309: ["Tiger Relic", "Soaks", "虎舍利"],
    2310: ["Laurel Buds", "Soaks", "梭罗琼芽"],
    2311: ["Sweet Ice", "Soaks", "甜雪"],
    2312: ["Thunderbolt Horn", "Soaks", "霹雳角"],
    2313: ["Deathstinger", "Soaks", "倒马毒钩"],
    2314: ["Purple-Veined Peach Pit", "Soaks", "紫纹缃核"],
    2315: ["Bee Mountain Stone", "Soaks", "蜂山石髓"],
    2316: ["Iron Pellet", "Soaks", "铁弹"],
    2317: ["Slumbering Beetle Husk", "Soaks", "瞌睡虫蜕"],
    2318: ["Copper Pill", "Soaks", "铜丸"],
    2319: ["Goji Shoots", "Soaks", "血杞子"],
    2320: ["Fruit of Dao", "Soaks", "清虚道果"],
    2321: ["Flame Mediator", "Soaks", "火焰丹头"],
    2322: ["Double-Combed Rooster Blood", "Soaks", "双冠血"],
    2323: ["Gall Gem", "Soaks", "胆中珠"],
    2324: ["Graceful Orchid", "Soaks", "蕙性兰"],
    2325: ["Tender Jade Lotus", "Soaks", "嫩玉藕"],
    2326: ["Steel Ginseng", "Soaks", "铁骨银参"],
    2327: ["Goat Skull", "Soaks", "青山骨"],
    2402: ["Incense Trail Talisman", "Key items", "缩地青符"],
    3003: ["Mind Core", "Materials", "玲珑内丹"],
    3201: ["Licorice", "Ingredients", "甘草"],
    3202: ["Aged Ginseng", "Ingredients", "老山参"],
    3203: ["Fragrant Jade Flower", "Ingredients", "漱玉花"],
    3204: ["Purple Lingzhi", "Ingredients", "紫芝"],
    3205: ["Fire Bellflower", "Ingredients", "火铃草"],
    3206: ["Gentian", "Ingredients", "龙胆"],
    3207: ["Tree Pearl", "Ingredients", "树珍珠"],
    3208: ["Celestial Pear", "Ingredients", "交梨"],
    3211: ["Millennium Ginseng", "Ingredients", "千年人参"],
    3212: ["Monkey-Head Fungus", "Ingredients", "猴头菌"],
    3214: ["Nine-Capped Lingzhi", "Ingredients", "九叶灵芝草"],
    3216: ["Jade Lotus", "Ingredients", "碧藕"],
    3217: ["Snake-Head Mushroom", "Ingredients", "葛蕈"],
    3218: ["Fire Date", "Ingredients", "火枣"],
    3301: ["Tadpole", "Materials", "小活师"],
    3302: ["Gold Ridge Beast", "Materials", "金稳兽"],
    3305: ["Buddha’s Right Hand", "Materials", "佛手·右"],
    3306: ["Tiny Piece of Gold", "Materials", "碎金片"],
    3307: ["Small Piece of Gold", "Materials", "小金片"],
    3308: ["Large Piece of Gold", "Materials", "大金片"],
    3309: ["Blood of the Iron Bull", "Materials", "铁中血"],
    3310: ["Knot of Voidness", "Materials", "虚空结"],
    3901: ["Jade Fang", "Materials", "玉垂牙"],
    3902: ["Flame Ebongold", "Materials", "烈火乌金"],
    3903: ["Stone Heart", "Materials", "铁石心"],
    3904: ["Samadhi Wind Agate", "Materials", "神风玛瑙"],
    3906: ["Knotted Twin Limbs", "Materials", "连理肢"],
    3921: ["Loong Pearl", "Materials", "龙珠"],
    3923: ["Cosmic Radiance", "Materials", "万象圆光"],
    3925: ["Sky-Piercing Horn", "Materials", "通天角"],
    3950: ["Yarn", "Materials", "绵纱"],
    3951: ["Silk", "Materials", "蚕丝"],
    3952: ["Cold Iron Leaves", "Materials", "寒铁叶"],
    3953: ["Fine Gold Thread", "Materials", "细金线"],
    3954: ["Celestial Ribbon", "Materials", "虹霓云绦"],
    3958: ["Stone Spirit", "Materials", "精石"],
    3959: ["Yaoguai Core", "Materials", "妖核"],
    3960: ["Refined Iron Sand", "Materials", "镔铁砂"],
    3961: ["Gold Tree Core", "Materials", "金趁心"],
    3962: ["Kun Steel", "Materials", "先天锟钢"],
    3963: ["Skandha of Form", "Key items", "色蕴"],
    3964: ["Skandha of Feeling", "Key items", "受蕴"],
    4001: ["Sterness of Stone", "Key items", "石之厉"],
    4002: ["Keenness of Tiger", "Key items", "虎之锋"],
    4003: ["Sobering Stone", "Key items", "醒酒石"],
    4006: ["Arhat Gold Piece", "Key items", "阿罗金片"],
    4007: ["Buddha’s Eyeball", "Key items", "佛目珠"],
    4008: ["Stone Essence", "Key items", "石之精魄"],
    4009: ["Old Rattle-Drum", "Key items", "旧拨浪鼓"],
    4011: ["Loong Scales", "Key items", "飞龙鳞片"],
    4014: ["A Bit of Flesh", "Key items", "一块血肉"],
    4025: ["Soul Jar", "Key items", "魂瓶"],
    6001: ["Jade Lotus Seed", "Seeds", "碧藕种子"],
    6002: ["Nine-Capped Lingzhi Seed", "Seeds", "九叶灵芝草种子"],
    6003: ["Monkey-Head Fungus Seed", "Seeds", "猴头菌种子"],
    6004: ["Fragrant Jade Flower Seed", "Seeds", "漱玉花种子"],
    6005: ["Fire Bellflower Seed", "Seeds", "火铃草种子"],
    6006: ["Tree Pearl Seed", "Seeds", "珠树种子"],
    6007: ["Celestial Pear Seed", "Seeds", "交梨种子"],
    6012: ["Licorice Seed", "Seeds", "甘草种子"],
    6015: ["Fire Date Seed", "Seeds", "火枣种子"],
  };

  // Crafting materials that may be added when the save has no record for them yet.
  // Items that may be added when the save has no record for them yet: the categories the game keeps only in the bag
  // (a scan of a late-game save found their ids nowhere else, apart from garden plots for ingredients).
  // Verified in game: a new soak (2324) could be soaked into wine and a new seed (6007 x3) could be planted.
  // Medicines and key items are left out: their ids also appear in quick slots, quest data or brewing history.
  // Formulas showed no outside reference but have not been tried in game, so they stay blocked too.
  const ADDABLE_CATEGORIES = ['Materials', 'Ingredients', 'Seeds', 'Soaks'];
  const ADDABLE_ITEMS = Object.keys(ITEMS).map(Number).filter(id => ADDABLE_CATEGORIES.includes(ITEMS[id][1]));
  const ADD_MAX = 999;
  // Soaks can be held in several copies: the game shows each as a separate piece and copies soaked into
  // different slots stack (verified in game with 5 x 2324).

  // Stat pills (bag field 4): [stat (en), stat (vi), amount per pill, stat (zh)]. Stat names follow the game's EffectDesc text.
  // Amounts were measured in-game by raising each count by 2 and reading the stat screen (null = not measured).
  const STAT_PILLS = {
    1003: ['Max Health', 'Sinh Lực Tối Đa', 60, '生命上限'],
    1004: ['Max Mana', 'Pháp Lực Tối Đa', 20, '法力上限'],
    1005: ['Max Stamina', 'Khí Lực Tối Đa', 20, '气力上限'],
    1156: ['Max Stamina', 'Khí Lực Tối Đa', 10, '气力上限'],
    1157: ['Max Mana', 'Pháp Lực Tối Đa', 10, '法力上限'],
    1158: ['Max Health', 'Sinh Lực Tối Đa', 15, '生命上限'],
    1159: ['Defense', 'Phòng Ngự', 5, '防御'],
    1160: ['Stamina recovery rate', 'Tỷ Lệ Hồi Phục Khí Lực', 3, '气力恢复'],
    1161: ['Chill Resistance', 'Kháng Hàn', 2, '寒冻耐性'],
    1162: ['Poison Resistance', 'Kháng Độc', 2, '毒伤耐性'],
    1163: ['Burn Resistance', 'Kháng Hỏa', 2, '火焚耐性'],
    1164: ['Shock Resistance', 'Kháng Lôi', 2, '雷蛰耐性'],
    1169: ['Multiple attributes', 'Nhiều chỉ số', null, '多项属性'],
  };
  // Relic upgrade nodes (growth field 8): talent id -> [English, Vietnamese], from the game text
  // (FUStTalentDisplayDesc, see reference/bmw-terms-en-vi.csv). Relic slot names come from the item names (4091..4096).
  const RELIC_NODES = {
    200101: ['Opportune Watcher', 'Tuỳ Cơ Tiến Công'], 200102: ['Eagle Eye', 'Nhãn Quai Thủ Tật'], 200103: ['Keen Insight', 'Tuệ Nhãn Viên Tĩnh'],
    200201: ['All Ears', 'Nhĩ Thính Bát Phương'], 200202: ['Sound as A Bell', 'Như Tràng Kim Chung'], 200203: ['Whistling Wind', 'Gió Thổi Bên Tai'],
    200301: ['Lingering Aroma', 'Khí Vị Tương Đầu'], 200302: ['In One Breath', 'Nhất Cổ Tá Khí'], 200303: ['Hold Breath', 'Bính Khí Liễm Tức'],
    200401: ['Refreshing Taste', 'Đan Mãn Lực Túc'], 200402: ['Spread the Word', 'Đáp Ứng Hoàn Hảo'], 200403: ['Tongue of A Connoisseur', 'Biến Thường Bách Thảo'],
    200501: ['Nimble Body', 'Thân Thể Linh Hoạt'], 200502: ['Everlasting Vitality', 'Phúc Thọ Trường Trân'], 200503: ['Divine Safeguard', 'Tai Hoạ Bất Xâm'],
    200601: ['Elegance in Simplicity', 'Vạn Tướng Quy Chân'], 200602: ['Unified Minds', 'Hợp Ý Đồng Tâm'], 200603: ['Unbegotten, Undying', 'Bất Sinh Bất Diệt'],
  };
  // Spirits by base id (level 0): [spirit (en), spirit (vi), skill (en), skill (vi)], from the game text:
  // the spirit is the yaoguai it comes from (ItemDesc.Name), the skill is SoulSkillDesc.SkillName.
  // Each spirit exists at levels 0..5 as id + 100 * level, all with the same names.
  const SPIRITS = {
    8011: ["Guangmou", "Quảng Mưu", "Veiled Vipers", "Tụ Xà"],
    8012: ["Baw-Li-Guhh-Lang", "Ba Lý Cá Lang", "Tongue Whip", "Xảo Thiệt"],
    8013: ["Wandering Wight", "Thiền Sư Lang Thang", "Faithful Kowtow", "Thiền Kích"],
    8014: ["Rat Governor", "Thử Tư Không", "Tribute", "Phụng Tế"],
    8015: ["Gore-Eye Daoist", "Bách Mục Chân Nhân", "Raging Blood", "Phí Huyết"],
    8017: ["Tiger's Acolyte", "Hổ Tràng", "Sharp Edge", "Khoái Đao"],
    8020: ["Non-Void", "Bất Không", "Flash Step", "Thuấn Thân"],
    8022: ["Apramāṇa Bat", "Vô Lượng Bức", "Frost Blade", "Sương Đao"],
    8024: ["Non-Pure", "Bất Tịnh", "Precept Upholder", "Trì Giới"],
    8025: ["Non-White", "Bất Bạch", "Bone Spikes", "Ngạnh Cốt"],
    8026: ["Non-Able", "Bất Năng", "Seasoned Punch", "Lão Quyền"],
    8027: ["Beetle Commander", "Trùng Tổng Binh", "Blade Flurry", "Đồ Bạo"],
    8028: ["Puppet Tick", "Lỗi Tỳ Sĩ", "Bursting Spiders", "Minh Trùng"],
    8029: ["Verdant Glow", "Thanh Nhiễm Nhiễm", "Verdant Arbor", "Thuý Lập"],
    8030: ["Scorpion Prince", "Yết Thái Tử", "Deathsting", "Đáo Mã Độc"],
    8031: ["Centipede Guai", "Bách Túc Trùng", "Rolling Ball", "Quyền Thân"],
    8032: ["Top Takes Bottom, Bottom Takes Top", "Hưng Hồng Hiên - Hiên Hồng Hưng", "Two in One", "Hợp Thể"],
    8033: ["Father of Stones", "Thạch Phụ", "Brute Force", "Kháng Lực"],
    8034: ["Earth Rakshasa", "Địa La Sát", "Bulwark Shield", "Trùng My"],
    8035: ["Turtle Treasure", "Biết Bảo", "Skyward", "Xung Thiên"],
    8036: ["Flint Chief", "Toại Thống Lĩnh", "Solid Stance", "Bàn Lập"],
    8037: ["Flint Vanguard", "Toại Tiên Phong", "Flaming Flint", "Phong Toại"],
    8038: ["Elder Amourworm", "Cầm Lang Tiên", "Foul Spray", "Tiên Uế"],
    8039: ["Mother of Flamlings", "Hoả Linh Nguyên Mẫu", "Flamling Queen", "Trùng Hậu"],
    8040: ["Old Ginseng Guai", "Lão Nhân Sâm Tinh", "Ginseng Roots", "Căn Sinh"],
    8041: ["Fungiwoman", "Ma Nữ", "Aloft", "Phiêu Bồng"],
    8042: ["Fungiman", "Cô Nam", "Whirl", "Chuyển Đoàn"],
    8061: ["Wolf Assassin", "Lang Thích Khách", "Soul Reaper", "Truy Hồn"],
    8062: ["Mad Tiger", "Phong Hổ", "Boulder Smash", "Bạt Sơn"],
    8063: ["Second Rat Prince", "Sa Nhị Lang", "Boulder Crush", "Xao Sơn"],
    8064: ["Rat Imperial Guard", "Thử Cấm Vệ", "Meat Cleaver", "Quả Nhục"],
    8065: ["Spearbone", "Cốt Tủng Nhiên", "Evil Banisher", "Thoái Quỷ"],
    8066: ["Civet Sergeant", "Ly Thị Trưởng", "Heart Ripper", "Phẫu Tâm"],
    8067: ["Swift Bat", "Tật Bức", "Wing Flapper", "Đẩu Sí"],
    8068: ["Poisestone", "Thạch Song Song", "Strike at Heart", "Oa Tâm Cước"],
    8069: ["Rat Archer", "Thử Nỗ Thủ", "Mighty Release", "Cường Nỗ"],
    8070: ["Earth Wolf", "Địa Lang", "Wild Rapture", "Khoái Ý"],
    8071: ["Falcon Hermit", "Chuẩn Cư Sĩ", "Frosty Wind", "Phiến Âm Phong"],
    8072: ["Red-Haired Yaksha", "Xích Phát Quỷ", "Punishing Arrow", "Âm Tiễn"],
    8073: ["Blade Monk", "Giới Đao Tăng", "Slaughter", "Khai Đao"],
    8074: ["Clay Vajra", "Nê Tố Kim Cang", "Flames of Doom", "Kiếp Hoả"],
    8075: ["Enslaved Yaksha", "Dạ Xoa Nô", "Mutilate", "Thôi Thương"],
    8076: ["Mountain Patroller", "Tuần Sơn Quỷ", "Swift Leap", "Tấn Dược"],
    8077: ["Crow Diviner", "Nha Hương Khách", "Frigid Fragrance", "Hàn Hương"],
    8078: ["Beetle Captain", "Trùng Hiệu Uý", "Airborne Sting", "Phi Chập"],
    8079: ["Dragonfly Guai", "Yêu Chuồn Chuồn", "Rain of Arrows", "Loạn Tiễn"],
    8081: ["Puppet Spider", "Khổi Thù Sĩ", "Venom Claw", "Độc Tao"],
    8083: ["Snake Sheriff", "Xà Bộ Đầu", "Tiger Roar", "Hổ Khiếu"],
    8084: ["Snake Herbalist", "Xà Ty Dược", "Venom Spray", "Sái Dược"],
    8085: ["Lantern Holder", "U Đăng Quỷ", "Will-o'-the-Wisps", "Điểm Quỷ Hoả"],
    8086: ["Charface", "Hắc Thiểm Quỷ", "Magma Forged", "Luyện Nhận"],
    8087: ["Bull Governor", "Cổ Đô Đốc", "Bull Strength", "Bôn Bôn"],
    8088: ["Misty Cloud, Cloudy Mist", "Vụ Lý Vân - Vân Lý Vụ", "Torch Aloft", "Cử Hoả"],
    8092: ["Nine-Capped Lingzhi Guai", "Cửu Diệp Linh Chi Tinh", "Emergence", "Quần Sinh"],
  };
  // Curios (equipment 160xx): id -> [English, Vietnamese], from the game text (EquipDesc.EquipName).
  const CURIOS = {
    16001: ["Fine China Tea Bowl", "Chén Trà Sứ Tinh Xảo"],
    16002: ["Cat Eye Beads", "Tràng Hạt Mắt Mèo"],
    16003: ["Agate Jar", "Mã Não Quán"],
    16004: ["Tiger Tally", "Thẻ Đầu Hổ"],
    16005: ["Tridacna Pendant", "Xa Cừ Bội"],
    16006: ["Goldflora Hairpin", "Kim Hoa Ngọc Ngạc"],
    16007: ["Glazed Reliquary", "Lưu Ly Xá Lợi Bình"],
    16008: ["Wind Chime", "Chuông Gió"],
    16009: ["Thunderstone", "Lôi Tiết"],
    16010: ["Frostsprout Twig", "Năng Tuyết Kỳ"],
    16011: ["Snow Fox Brush", "Lông Cáo Trắng"],
    16012: ["Maitreya's Orb", "Vị Lai Châu"],
    16013: ["Golden Carp", "Cá Chép Vàng"],
    16014: ["Jade Moon Rabbit", "Thỏ Nguyệt Ngọc"],
    16015: ["Tablet of the Three Supreme", "Tam Thanh Lệnh"],
    16016: ["Preservation Orb", "Định Nhan Châu"],
    16017: ["Gold Sun Crow", "Nhật Kim Ô"],
    16018: ["Cuo Jin-Yin Belt Hook", "Thác Kim Ngân Đới Câu"],
    16019: ["Gold Button", "Cúc Áo Vàng"],
    16020: ["Flame Orb", "Dương Toại Châu"],
    16021: ["Daoist's Basket of Fire and Water", "Thủy Hỏa Lam"],
    16022: ["Waterward Orb", "Tịch Thủy Châu"],
    16023: ["Amber Prayer Beads", "Chuỗi Hạt Hổ Phách"],
    16024: ["Celestial Registry Tablet", "Tiên Lục"],
    16025: ["Tiger Tendon Belt", "Đai Lưng Gân Hổ"],
    16026: ["Celestial Birthstone Fragment", "Tiên Bào Thạch Phiến"],
    16027: ["Mani Bead", "Ma Ni Châu"],
    16028: ["Boshan Censer", "Lò Bác Sơn"],
    16029: ["Back Scratcher", "Gậy Gãi Lưng"],
    16030: ["Auspicious Lantern", "Đèn Cát Tường"],
    16031: ["Gold Spikeplate", "Áo Cọ Vàng"],
    16032: ["Beast Buddha", "Thú Dữ Phật"],
    16033: ["Bronze Buddha Pendant", "Đồng Phật Trụy"],
    16034: ["Thunderflame Seal", "Lôi Hỏa Ấn"],
    16035: ["Virtuous Bamboo Engraving", "Quân Tử Bài"],
    16036: ["Spine in the Sack", "Noãn Trung Cốt"],
    16037: ["White Seashell Waist Chain", "Bạch Bối Yêu Liên"],
    16038: ["Stone Tiger Tally", "Thạch Hổ Tiết"],
    16039: ["Ever-Burning Palace Lantern", "Mãn Đường Hồng"],
    16040: ["Fragment of the Ocean-Settling Pillar", "Thần Thiết Toái Phiến"],
  };
  const CATEGORIES = ["Materials","Ingredients","Medicines","Soaks","Formulas","Seeds","Key items"];

  const zhOf = (kind, id) => (ZH[kind] && ZH[kind][id]) || '';

  // "Spirit - Skill" label, e.g. "Vô Lượng Bức - Sương Đao" (lang 'vi'), "无量蝠 - 霜刀" ('zh') or "… - Frost Blade" ('en').
  const spiritLabel = (base, lang) => {
    const [en, vi, skillEn, skillVi] = SPIRITS[base] || [];
    if (lang === 'zh' && zhOf('items', base) && zhOf('skills', base)) return `${zhOf('items', base)} - ${zhOf('skills', base)}`;
    return lang === 'vi' ? `${vi || en} - ${skillVi || skillEn}` : `${en || vi} - ${skillEn || skillVi}`;
  };
  // Relic upgrade node and curio names as { en, vi, zh }.
  const relicNodeNames = id => { const [en = '', vi = ''] = RELIC_NODES[id] || []; return { en, vi, zh: zhOf('talents', id) }; };
  const curioNames = id => { const [en = '', vi = ''] = CURIOS[id] || []; return { en, vi, zh: zhOf('curios', id) }; };

  const info = id => {
    const v = ITEMS[id];
    const [en, vi = ''] = NAMES[id] || [];
    const name = en || (v ? v[0] : `Item ${id}`);
    const category = v ? v[1] : 'Unknown';
    // Formula items share their medicine's Chinese name; mark them like the Vietnamese "Công Thức: …".
    const zhBase = zhOf('items', id) || (v ? v[2] : '');
    const zh = zhBase && category === 'Formulas' && !zhBase.startsWith('丹方') ? `丹方：${zhBase}` : zhBase;
    return { id, name, category, zh, vi };
  };

  return { ITEMS, ADDABLE_ITEMS, ADD_MAX, STAT_PILLS, RELIC_NODES, SPIRITS, CURIOS, CATEGORIES, info, spiritLabel, relicNodeNames, curioNames };
});

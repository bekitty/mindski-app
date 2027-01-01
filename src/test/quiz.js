// 你是哪种滑手：题目和结果。每个选项写明加给谁、加几分；中英文成对写在一起，改中文时要改英文
// 结果里的“为什么”和“怎么改”对应课程里的同名错误，lesson 对应 src/urls.js，点进去就是它的 3D 对比
const L = (zh, en) => ({ zh, en });
const QUIZ = [
  { q: L('滑完一天，哪儿最酸？', 'End of the day. What hurts?'), a: [
    [L('大腿，下楼得扶墙', 'My thighs. Stairs are a problem'), { back: 2 }],
    [L('膝盖内侧', 'Inside of my knees'), { aframe: 2 }],
    [L('腰和肩膀，像搬了一天家', 'Back and shoulders, like I moved house'), { rotate: 2 }],
    [L('屁股，摔的', 'My backside. I fell on it'), { torpedo: 1, bank: 1 }],
    [L('不酸，是缆车先停的', 'Nothing. The lifts closed first'), { good: 1 }]] },
  { q: L('站在陡坡顶上，你会？', 'Top of a steep run. You…'), a: [
    [L('摆好八字，慢慢挪', 'Make a pizza and inch down'), { wedge: 2 }],
    [L('不想了，直接冲', 'Send it'), { torpedo: 2 }],
    [L('板一横，刮到底', 'Go sideways and scrape down'), { pivot: 1, flat: 1 }],
    [L('先看第一个弯在哪', 'Pick the first turn'), { good: 1 }]] },
  { q: L('看自己的视频，先看见什么？', 'Watching yourself on video, you notice…'), a: [
    [L('屁股快坐板尾上了', 'I\'m sitting on my tails'), { back: 2 }],
    [L('两个膝盖快亲上了', 'My knees are about to kiss'), { aframe: 2 }],
    [L('人没拍着，全是雪雾', 'Can\'t find me. Just spray'), { good: 1 }],
    [L('胳膊比腿还忙', 'My arms work harder than my legs'), { rotate: 2 }],
    [L('以为贴地了，其实是歪了', 'I thought I was laid over. I was tipping'), { bank: 2 }]] },
  { q: L('回头看雪痕，像什么？', 'Your tracks look like…'), a: [
    [L('两道细线', 'Two thin lines'), { good: 1 }],
    [L('刚铺的路', 'A freshly paved road'), { flat: 2 }],
    [L('一串 Z', 'A row of Zs'), { pivot: 2 }],
    [L('一个大大的“八”', 'One long pizza slice'), { wedge: 2 }]] },
  { q: L('突然快起来，第一反应？', 'You suddenly speed up. You…'), a: [
    [L('往后坐', 'Lean back'), { back: 2 }],
    [L('撑开八字', 'Make a pizza'), { wedge: 2 }],
    [L('正好，把弯做圆', 'Good. Round out the turn'), { good: 1 }],
    [L('把板甩横', 'Throw the skis sideways'), { pivot: 2 }],
    [L('大喊“让一让”', 'Yell "coming through!"'), { torpedo: 2 }]] },
  { q: L('卡宾，你最在意什么？', 'Carving. What matters most?'), a: [
    [L('手有没有摸到雪', 'Did my hand touch the snow'), { bank: 2 }],
    [L('肩膀带过去，板会跟上', 'Shoulders first, skis follow'), { rotate: 2 }],
    [L('立没立刃不管，够快就行', 'Speed. Edges are optional'), { flat: 2 }],
    [L('外侧脚踩住没有', 'Did my outside foot hold'), { good: 1 }]] },
  { q: L('教练最常喊你什么？', 'What does your instructor yell?'), a: [
    [L('“小腿往前！”', '"Shins forward!"'), { back: 2 }],
    [L('“膝盖别夹！”', '"Knees apart!"'), { aframe: 2 }],
    [L('“立刃！立刃！”', '"Edges! Edges!"'), { flat: 2 }],
    [L('“你来，给大家示范一个”', '"You. Show them how."'), { good: 1 }],
    [L('“慢——点——”', '"Slow… down…"'), { torpedo: 2 }]] },
  { q: L('朋友圈发哪张？', 'Which photo do you post?'), a: [
    [L('手贴雪面，后来摔没摔别问', 'Hand on the snow. Don\'t ask what came next'), { bank: 2 }],
    [L('只拍上半身，八字不能露', 'Waist up. Nobody sees the pizza'), { wedge: 2 }],
    [L('甩肩，衣服飞起来', 'Big shoulder swing, jacket flying'), { rotate: 2 }],
    [L('不发人，发那两道线', 'Just my two lines in the snow'), { good: 1 }]] },
];
// 分数一样时，排在前面的优先
const TYPES = {
  aframe: { name: L('磁铁膝盖', 'Magnet Knees'), line: L('两条腿没商量好，膝盖先抱上了', 'Your legs disagree. Your knees made up'), why: L('外侧膝盖往里扣，内侧小腿还立着，两块板立刃角不一样。这叫 A 字腿。', 'The outside knee tucks in, the inside shin stays upright, and the skis sit at different angles. That\'s an A-frame.'), fix: L('内侧膝盖指向弯内，给外侧膝盖让位置。', 'Point the inside knee into the turn to make room for the outside one.'), pal: 'wedge', bond: L('都往里拐，有共同语言', 'Knees in, tips in. Lots in common'), lesson: '/parallel/mistakes/a-frame' },
  flat: { name: L('人形压雪车', 'Human Groomer'), line: L('你滑过的地方，不用压雪了', 'You ski it, the resort skips grooming it'), why: L('板刃没立起来，边走边横滑，留下一条宽带。', 'Your edges never tip up, so the skis slide and leave a wide band.'), fix: L('先滚脚踝和膝盖，再慢慢收短内侧腿，一直踩住外侧板。', 'Roll the ankles and knees, then slowly shorten the inside leg. Keep pressing the outside ski.'), pal: 'bank', bond: L('你铺雪，对方贴地', 'You flatten it, they lie on it'), lesson: '/carving/mistakes/low-edge' },
  pivot: { name: L('雪道漂移手', 'Piste Drifter'), line: L('别人转弯，你急刹', 'Others turn. You handbrake'), why: L('刚换刃就把板拧横，刃还没咬住雪，力气全挤在下半个弯。', 'You twist the skis before the edge bites, so the bottom of the turn takes all the load.'), fix: L('先滚脚踝，等新刃咬住，再跟着弧线走。', 'Roll the ankles, wait for the edge to bite, then follow the arc.'), pal: 'wedge', bond: L('你停得急，对方停得稳', 'You stop hard, they stop steady'), lesson: '/carving/mistakes/twisting' },
  rotate: { name: L('抢跑肩王', 'Shoulder First'), line: L('弯还没到，肩膀已经转完了', 'The turn hasn\'t started. Your shoulders are done'), why: L('胸口和外侧手抢先进弯，板被拽着走，板尾容易甩开。', 'Chest and outside hand go first and drag the skis, so the tails wash out.'), fix: L('胸口朝山下，只转大腿。', 'Chest downhill. Turn only the thighs.'), pal: 'aframe', bond: L('一个管上身，一个管下身', 'One top half, one bottom half'), lesson: '/parallel/mistakes/shoulders-first' },
  bank: { name: L('贴地幻想家', 'Snow Toucher'), line: L('手快摸到雪了，刃还没咬住', 'Hand on the snow. Edge isn\'t'), why: L('肩膀和髋一起倒，体重落到内侧板，外侧板在打滑。', 'Shoulders and hips tip in together, your weight lands on the inside ski, and the outside one slips.'), fix: L('肩膀接近水平，外侧手去够外侧靴。', 'Keep the shoulders near level and reach the outside hand toward the outside boot.'), pal: 'good', bond: L('贴地那一下，得有人拍', 'Someone has to get the shot'), lesson: '/carving/mistakes/banking' },
  back: { name: L('后座老板', 'Back Seat Boss'), line: L('板在前面跑，你在后面坐', 'The skis drive. You ride in back'), why: L('屁股往后坐，小腿离开靴舌，板头变轻，抓不住雪。大腿硬撑，当然酸。', 'Hips back, shins off the boots, tips too light to grip. Your thighs do the rest, so they burn.'), fix: L('弯脚踝，小腿轻压靴舌，双手放身前。', 'Bend the ankles, press the shins lightly forward, hands in front.'), pal: 'flat', bond: L('有人铺路，你坐着', 'They pave, you sit'), lesson: '/parallel/mistakes/back-seat' },
  torpedo: { name: L('人形鱼雷', 'Human Torpedo'), line: L('不是不想停，是还没学到', 'You\'d love to stop. That lesson is next week'), why: L('腿绷得太直，雪面一颠人就晃，越快越停不住。', 'Locked legs pass on every bump, and the faster you go the harder it is to stop.'), fix: L('先回缓坡练犁式刹车，能随时停下再去陡的。让前面的人先走。', 'Practise the wedge stop on a gentle slope until you can stop anywhere. People ahead have right of way.'), pal: 'pivot', bond: L('你负责冲，对方负责刹', 'You go, they brake'), lesson: '/straight-run/mistakes/stiff-legs' },
  wedge: { name: L('八字钉子户', 'Pizza Forever'), line: L('坡换了好几条，八字没换过', 'New slopes, same old pizza'), why: L('腿撑太开，两边内刃都咬死了，体重移不到外侧脚，只能扭上身。', 'Too wide, and both inside edges lock. Your weight can\'t reach the outside foot, so your body twists.'), fix: L('犁角收小，站高，让板滑起来，再移体重。', 'Smaller wedge, stand taller, let the skis glide, then shift your weight.'), pal: 'torpedo', bond: L('你教停，对方教冲', 'You teach stopping, they teach going'), lesson: '/wedge-turn/mistakes/wedge-too-wide' },
  good: { name: L('别人家的滑手', 'The Good Example'), line: L('朋友拍你，是拿来当教材的', 'Your friends film you for homework'), why: L('先看线路，知道踩住外侧脚。偶尔有点小毛病，不碍事。', 'You pick a line and stand on the outside foot. A small slip here and there, nothing serious.'), fix: L('弯做小一点，两道细线还在吗？', 'Make smaller turns. Still two thin lines?'), pal: 'back', bond: L('你示范，对方坐后面看', 'You demo, they watch from the back seat'), lesson: '/carving-short', see: L('看卡宾小弯', 'Short carved turns') },
  legend: { name: L('雪场扫地僧', 'Local Legend'), line: L('平时不吭声，一滑，缆车上全在拍', 'Says nothing. The whole chairlift is filming'), why: L('速度靠弯形管，力顺着骨头走，大腿不用硬扛。', 'You control speed with turn shape. Your bones carry the load, so your thighs don\'t have to.'), fix: L('去蘑菇里滑一趟，头还能不颠吗？', 'Take it into the moguls. Does your head stay level?'), pal: 'torpedo', bond: L('只有对方追得上你，因为停不下来', 'The only one who keeps up. Can\'t stop'), lesson: '/moguls', see: L('看蘑菇', 'Moguls') },
};
const SKILLED = ['good', 'legend']; // 这两种没有毛病要改
function judge(picks) { // picks：每题选了第几个。每题都有一个“会滑”的答案：选中 6 次以上是 legend；4、5 次，又没有哪种毛病选过 3 次，是 good；其余看哪种毛病分最高
  const sum = {}; picks.forEach((p, i) => Object.entries(QUIZ[i].a[p][1]).forEach(([k, n]) => sum[k] = (sum[k] || 0) + n));
  if (sum.good >= 6) return 'legend';
  const worst = Object.keys(TYPES).filter(k => !SKILLED.includes(k)).reduce((a, b) => (sum[b] || 0) > (sum[a] || 0) ? b : a);
  return sum.good >= 4 && (sum[worst] || 0) < 6 ? 'good' : worst;
}
if (typeof module !== 'undefined') module.exports = { QUIZ, TYPES, SKILLED, judge };

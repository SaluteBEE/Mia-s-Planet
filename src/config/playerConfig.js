import playerPng from '../assets/player.png';

// 玩家配置，方便后续修改贴图、尺寸、偏移和动画等
export default {
  textureKey: 'player',
  texture: playerPng,
  scale: 0.35,
  yOffset: -30, // 相对地表顶部的偏移（负值向上）
  depth: 1,
};

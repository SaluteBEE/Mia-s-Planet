// 配置化的场景物体；后续新增物体时只需在此追加条目。
// 字段说明：
// id: 唯一 id
// name: 显示名称/标签
// angle: 角度坐标（弧度，0 为正上方，顺时针为正）
// textureKey: 纹理 key
// texture: 纹理资源（直接 import）
// texturePath: 纹理路径（可选，用于未 import 的资源）
// scale: 缩放
// yOffset: 相对地表的额外偏移（正值向下）
// depth: 层级
// interactive: 是否可点击
// action: 点击后触发的动作标识（sleep/eat/...）
export default [
  {
    id: 'bed',
    name: '睡觉',
    angle: -0.45,
    textureKey: 'bed',
    texture: bedPng,
    scale: 0.5,
    yOffset: 8,
    depth: 0.4,
    interactive: true,
    action: 'sleep',
  },
  {
    id: 'table',
    name: '桌子',
    angle: 0.2,
    textureKey: 'table',
    texture: tablePng,
    scale: 0.4,
    yOffset: 6,
    depth: 0.45,
    interactive: false,
  },
];
import bedPng from '../assets/bed.png';
import tablePng from '../assets/table.png';

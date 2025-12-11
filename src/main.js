import Phaser from "phaser";
import HomeScene from "./scenes/HomeScene.js";

// 竖屏基础分辨率，接近 iPhone 16 Pro，结合 FIT 缩放可自适应手机屏
const designWidth = 430;
const designHeight = 900;

const config = {
  type: Phaser.AUTO,
  backgroundColor: "#87cefa",
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: designWidth,
    height: designHeight,
  },
  physics: {
    default: "arcade",
    arcade: {
      gravity: { y: 0 },
    },
  },
  scene: [HomeScene],
};

new Phaser.Game(config);

import Phaser from "phaser";
import HomeScene from "./scenes/HomeScene.js";

const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  backgroundColor: "#87cefa",   // 天空蓝
  pixelArt: true,                // 让像素风不被模糊
  physics: {
    default: "arcade",
    arcade: {
      gravity: { y: 0 },
    },
  },
  scene: [HomeScene],
};

new Phaser.Game(config);

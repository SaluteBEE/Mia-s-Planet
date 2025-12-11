export default class HomeScene extends Phaser.Scene {
    constructor() {
        super('HomeScene');
    }

    preload() {
        // 使用一个简单的像素方块作角色（未来换你女朋友的像素形象）
        this.load.image('player', 'https://labs.phaser.io/assets/sprites/phaser-dude.png');

        // 家背景颜色，之后你可以换成 AI 生成的房间图
        this.load.image('homeBg', 'https://labs.phaser.io/assets/skies/deepblue.png');
    }

    create() {
        // 背景
        this.add.image(400, 300, 'homeBg').setDisplaySize(800, 600);

        // 行星参数（仅显示顶部）
        this.planetCenter = { x: 400, y: 900 };
        this.planetRadius = 720;
        this.planetAngle = 0; // 当前旋转弧度，0 表示玩家正上方
        this.targetRotation = null;
        this.pendingStatusLabel = null;

        // 星球遮罩，仅显示顶部区域
        this.planetMaskGraphics = this.add.graphics();
        this.planetMaskGraphics.fillRect(0, 0, 800, 320);
        this.planetMaskGraphics.setVisible(false);
        const planetMask = this.planetMaskGraphics.createGeometryMask();

        // 星球圆面
        this.planetShape = this.add.circle(
            this.planetCenter.x,
            this.planetCenter.y,
            this.planetRadius,
            0x2b8ac6,
        )
            .setStrokeStyle(4, 0xffffff, 0.6)
            .setMask(planetMask);

        // 顶部实时时间显示（跟随当前系统时区）
        this.timeText = this.add.text(16, 16, this.getLocalTimeString(), {
            font: '18px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3,
        });
        this.timeAccumulator = 0;

        // 顶部状态提示（用于显示我在睡觉 / 我在吃饭）
        this.statusText = this.add.text(16, 44, '闲逛中...', {
            font: '18px Arial',
            fill: '#ffeb3b',
            stroke: '#000000',
            strokeThickness: 3,
        });

        // 日志系统：内存记录 + 右上角滚动字幕
        this.logs = [];
        this.moveState = 'idle';
        this.marqueeY = 16;

        // 玩家
        const playerTopY = this.planetCenter.y - this.planetRadius - 30;
        this.player = this.physics.add.sprite(400, playerTopY, 'player');
        this.player.setScale(1.2);
        this.player.setCollideWorldBounds(true);
        this.player.body.setAllowGravity(false);

        // 创建键盘输入
        this.cursors = this.input.keyboard.createCursorKeys();

        // 定义事件点（位置 + 触发后显示的文字）
        this.actionPoints = [
            { key: 'sleep', label: '我在睡觉', baseAngle: -0.45, color: 0x4caf50 },
            { key: 'eat', label: '我在吃饭', baseAngle: 0.45, color: 0xff5722 },
        ];

        this.pointObjects = [];

        // 绘制事件点并绑定点击
        this.actionPoints.forEach((point) => {
            const marker = this.add.circle(0, 0, 14, point.color)
                .setStrokeStyle(2, 0xffffff)
                .setInteractive({ useHandCursor: true })
                .setMask(planetMask);

            marker.on('pointerdown', () => {
                // 阻止冒泡到全局点击
                if (this.input && this.input.manager && this.input.manager.pointers[0].event) {
                    this.input.manager.pointers[0].event.stopPropagation();
                }
                this.statusText.setText('前往事件点...');
                this.pendingStatusLabel = point.label;
                this.targetRotation = Phaser.Math.Angle.Wrap(-point.baseAngle);
                this.logAction(`前往${point.label}`);
            });

            const label = this.add.text(0, 0, point.label, {
                font: '14px Arial',
                fill: '#ffffff',
                stroke: '#000000',
                strokeThickness: 3,
            })
                .setOrigin(0.5, 1)
                .setMask(planetMask);

            this.pointObjects.push({ point, marker, label });
        });

        // 初始位置计算
        this.updateActionPointPositions();

        // 底部左右按钮
        this.leftButtonDown = false;
        this.rightButtonDown = false;
        this.createButton(200, 560, '← 左', () => { this.leftButtonDown = true; }, () => { this.leftButtonDown = false; });
        this.createButton(600, 560, '右 →', () => { this.rightButtonDown = true; }, () => { this.rightButtonDown = false; });

        // 记录初始化
        this.logAction('进入家场景');
    }

    update(time, delta) {
        const rotationSpeed = 0.0018 * delta; // 每帧旋转速度（弧度）

        let currentMoveState = 'idle';

        // 自动朝向事件点旋转
        if (this.targetRotation !== null) {
            const diff = Phaser.Math.Angle.Wrap(this.targetRotation - this.planetAngle);
            const step = Math.sign(diff) * rotationSpeed;
            if (Math.abs(diff) <= Math.abs(step)) {
                this.planetAngle = this.targetRotation;
                this.targetRotation = null;
                if (this.pendingStatusLabel) {
                    this.statusText.setText(this.pendingStatusLabel);
                    this.logAction(this.pendingStatusLabel);
                    this.pendingStatusLabel = null;
                }
            } else {
                this.planetAngle += step;
            }
        } else {
            // 手动左右旋转星球，营造玩家在顶部移动的感觉
            let moved = false;
            if (this.cursors.left.isDown || this.leftButtonDown) {
                this.planetAngle += rotationSpeed;
                moved = true;
                currentMoveState = 'left';
            } else if (this.cursors.right.isDown || this.rightButtonDown) {
                this.planetAngle -= rotationSpeed;
                moved = true;
                currentMoveState = 'right';
            }
            if (moved) {
                this.statusText.setText('闲逛中...');
            }
        }

        // 移动状态变化记录
        if (currentMoveState !== this.moveState) {
            if (currentMoveState === 'left') {
                this.logAction('左移');
            } else if (currentMoveState === 'right') {
                this.logAction('右移');
            } else if (this.moveState !== 'idle') {
                this.logAction('停止移动');
            }
            this.moveState = currentMoveState;
        }

        // 玩家固定在顶部，保持朝向随星球旋转
        const playerTopY = this.planetCenter.y - this.planetRadius - 30;
        this.player.setPosition(400, playerTopY);
        this.player.flipX = false;

        // 事件点位置更新
        this.updateActionPointPositions();

        // 每隔 ~0.5 秒刷新一次顶部时间文本
        this.timeAccumulator += delta;
        if (this.timeAccumulator >= 500) {
            this.timeText.setText(this.getLocalTimeString());
            this.timeAccumulator = 0;
        }
    }

    updateActionPointPositions() {
        this.pointObjects.forEach(({ point, marker, label }) => {
            const angle = point.baseAngle + this.planetAngle;
            const pos = this.getPointOnPlanet(angle);
            marker.setPosition(pos.x, pos.y);
            label.setPosition(pos.x, pos.y - 20);
            label.setRotation(0); // 文本保持正向
        });
    }

    getPointOnPlanet(angle) {
        const x = this.planetCenter.x + Math.sin(angle) * this.planetRadius;
        const y = this.planetCenter.y - Math.cos(angle) * this.planetRadius;
        return { x, y };
    }

    createButton(x, y, label, onDown, onUp) {
        const width = 120;
        const height = 50;
        const bg = this.add.rectangle(x, y, width, height, 0x1a1a1a, 0.7)
            .setStrokeStyle(2, 0xffffff)
            .setInteractive({ useHandCursor: true });
        const txt = this.add.text(x, y, label, {
            font: '18px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 2,
        }).setOrigin(0.5);

        bg.on('pointerdown', () => {
            bg.setFillStyle(0x333333, 0.9);
            onDown();
        });
        bg.on('pointerup', () => {
            bg.setFillStyle(0x1a1a1a, 0.7);
            onUp();
        });
        bg.on('pointerout', () => {
            bg.setFillStyle(0x1a1a1a, 0.7);
            onUp();
        });

        // 让文字也响应点击
        txt.setInteractive({ useHandCursor: true });
        txt.on('pointerdown', () => bg.emit('pointerdown'));
        txt.on('pointerup', () => bg.emit('pointerup'));
        txt.on('pointerout', () => bg.emit('pointerout'));

        return { bg, txt };
    }

    logAction(desc) {
        const timestamp = new Date().toLocaleTimeString();
        const entry = `[${timestamp}] ${desc}`;
        this.logs.push(entry);
        console.log(entry);

        // 右上角滚动字幕
        const startX = 820;
        const y = this.marqueeY;
        const txt = this.add.text(startX, y, desc, {
            font: '16px Arial',
            fill: '#fffbe6',
            stroke: '#000000',
            strokeThickness: 3,
        }).setDepth(10);

        const distance = startX + txt.width + 40;
        const duration = Phaser.Math.Clamp(distance * 8, 3500, 7000);

        this.tweens.add({
            targets: txt,
            x: startX - distance,
            duration,
            ease: 'Linear',
            onComplete: () => {
                txt.destroy();
            },
        });
    }

    getLocalTimeString() {
        const now = new Date();
        return now.toLocaleString(undefined, {
            hour12: false,
            timeZoneName: 'short',
        });
    }
}

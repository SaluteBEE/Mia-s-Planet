export default class HomeScene extends Phaser.Scene {
    constructor() {
        super('HomeScene');
    }

    preload() {
        // 使用一个简单的像素方块作角色（未来可替换成自定义像素形象）
        this.load.image('player', 'https://labs.phaser.io/assets/sprites/phaser-dude.png');
        // 背景图（可换成房间图）
        this.load.image('homeBg', 'https://labs.phaser.io/assets/skies/deepblue.png');
    }

    create() {
        const w = this.scale.width;
        const h = this.scale.height;
        this.viewWidth = w;
        this.viewHeight = h;

        // 背景
        this.add.image(w / 2, h / 2, 'homeBg').setDisplaySize(w, h);

        // 行星参数（仅显示顶部）
        this.planetCenter = { x: w / 2, y: h + h * 0.8 };
        this.planetRadius = h * 1.25;
        this.planetAngle = 0; // 0 表示玩家处于行星正上方
        this.targetRotation = null;
        this.pendingStatusLabel = null;

        // 星球圆面
        this.planetShape = this.add.circle(
            this.planetCenter.x,
            this.planetCenter.y,
            this.planetRadius,
            0x2b8ac6,
        ).setStrokeStyle(4, 0xffffff, 0.6);

        // 顶部实时时间
        this.timeText = this.add.text(12, 12, this.getLocalTimeString(), {
            font: '18px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3,
        });
        this.timeAccumulator = 0;

        // 顶部状态提示
        this.statusText = this.add.text(12, 40, '闲逛中...', {
            font: '18px Arial',
            fill: '#ffeb3b',
            stroke: '#000000',
            strokeThickness: 3,
        });

        // 日志系统（内存存储 + 右上角纵向滚动字幕）
        this.logs = [];
        this.moveState = 'idle';
        this.marqueeStartY = 12;
        this.marqueeSpacing = 22;
        this.marqueeMax = 4;
        this.marqueeX = w - 12;
        this.marqueeEntries = [];

        // 睡觉弹窗
        this.sleepOverlay = this.add.container(0, 0).setDepth(50).setVisible(false);
        this.sleepBg = this.add.rectangle(0, 0, w, h, 0x000000, 0.55).setOrigin(0);
        const panel = this.add.rectangle(w / 2, h / 2, w * 0.85, h * 0.6, 0x0e1a2b, 0.95)
            .setStrokeStyle(3, 0xffffff, 0.8);
        this.sleepTitle = this.add.text(w / 2, h / 2 - 120, '睡觉中...', {
            font: '28px Arial',
            fill: '#ffeb3b',
            stroke: '#000000',
            strokeThickness: 4,
        }).setOrigin(0.5);
        this.sleepTimerText = this.add.text(w / 2, h / 2 - 60, '00:00:00', {
            font: '24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3,
        }).setOrigin(0.5);
        this.sleepInfoText = this.add.text(w / 2, h / 2 + 20, '好好休息，恢复能量', {
            font: '20px Arial',
            fill: '#d1e8ff',
            stroke: '#000000',
            strokeThickness: 3,
        }).setOrigin(0.5);
        this.sleepZ = this.add.text(w / 2, h / 2 - 10, 'Z z z', {
            font: '26px Arial',
            fill: '#a2d2ff',
            stroke: '#000000',
            strokeThickness: 3,
        }).setOrigin(0.5);
        this.sleepZTween = this.tweens.add({
            targets: this.sleepZ,
            y: '-=12',
            alpha: 0.3,
            duration: 1200,
            yoyo: true,
            repeat: -1,
            paused: true,
        });

        // 弹窗按钮
        const btnY1 = h / 2 + 80;
        const btnY2 = h / 2 + 140;
        this.wakeButton = this.createOverlayButton(w / 2, btnY1, 180, 48, '起床', () => {
            this.finishSleep();
        });
        this.backButton = this.createOverlayButton(w / 2, btnY2, 180, 48, '返回星球', () => {
            this.hideSleepOverlay();
        });
        this.backButton.setVisible(false);

        this.sleepOverlay.add([this.sleepBg, panel, this.sleepTitle, this.sleepTimerText, this.sleepInfoText, this.sleepZ, this.wakeButton, this.backButton]);
        this.isSleeping = false;
        this.sleepStartTime = 0;

        // 玩家（固定在行星顶部）
        const playerTopY = this.planetCenter.y - this.planetRadius - h * 0.04;
        this.player = this.physics.add.sprite(w / 2, playerTopY, 'player');
        this.player.setScale(1.2);
        this.player.setCollideWorldBounds(true);
        this.player.body.setAllowGravity(false);

        // 键盘输入
        this.cursors = this.input.keyboard.createCursorKeys();

        // 事件点
        this.actionPoints = [
            { key: 'sleep', label: '我在睡觉', baseAngle: -0.45, color: 0x4caf50 },
            { key: 'eat', label: '我在吃饭', baseAngle: 0.45, color: 0xff5722 },
        ];
        this.pointObjects = [];

        this.actionPoints.forEach((point) => {
            const marker = this.add.circle(0, 0, 14, point.color)
                .setStrokeStyle(2, 0xffffff)
                .setInteractive({ useHandCursor: true });

            marker.on('pointerdown', () => {
                if (point.key === 'sleep') {
                    this.startSleep();
                } else {
                    this.statusText.setText('前往事件点...');
                    this.pendingStatusLabel = point.label;
                    this.targetRotation = Phaser.Math.Angle.Wrap(-point.baseAngle);
                    this.logAction(`前往${point.label}`);
                }
            });

            const label = this.add.text(0, 0, point.label, {
                font: '14px Arial',
                fill: '#ffffff',
                stroke: '#000000',
                strokeThickness: 3,
            }).setOrigin(0.5, 1);

            this.pointObjects.push({ point, marker, label });
        });

        // 初始化位置
        this.updateActionPointPositions();

        // 底部左右按钮
        this.leftButtonDown = false;
        this.rightButtonDown = false;
        const buttonY = h - 70;
        this.createButton(w * 0.3, buttonY, '< 左', () => { this.leftButtonDown = true; }, () => { this.leftButtonDown = false; });
        this.createButton(w * 0.7, buttonY, '右 >', () => { this.rightButtonDown = true; }, () => { this.rightButtonDown = false; });

        // 记录初始进入
        this.logAction('进入家场景');
    }

    update(time, delta) {
        const rotationSpeed = 0.0018 * delta; // 每帧旋转速度（弧度）
        let currentMoveState = 'idle';

        // 睡觉计时更新
        if (this.isSleeping) {
            const elapsedMs = this.time.now - this.sleepStartTime;
            this.sleepTimerText.setText(this.formatDuration(elapsedMs));
        }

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
            // 手动左右旋转星球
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

        // 移动状态变化记录（防重复）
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

        // 玩家固定在顶部
        const playerTopY = this.planetCenter.y - this.planetRadius - this.viewHeight * 0.04;
        this.player.setPosition(this.viewWidth / 2, playerTopY);
        this.player.flipX = false;

        // 事件点位置更新
        this.updateActionPointPositions();

        // 刷新顶部时间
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
            label.setRotation(0);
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

        txt.setInteractive({ useHandCursor: true });
        txt.on('pointerdown', () => bg.emit('pointerdown'));
        txt.on('pointerup', () => bg.emit('pointerup'));
        txt.on('pointerout', () => bg.emit('pointerout'));

        return { bg, txt };
    }

    createOverlayButton(x, y, width, height, label, onClick) {
        const container = this.add.container(x, y);
        const bg = this.add.rectangle(0, 0, width, height, 0x23354a, 0.9)
            .setStrokeStyle(2, 0xffffff)
            .setInteractive({ useHandCursor: true })
            .setOrigin(0.5);
        const txt = this.add.text(0, 0, label, {
            font: '20px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3,
        }).setOrigin(0.5);

        container.add([bg, txt]);

        bg.on('pointerdown', () => {
            bg.setFillStyle(0x2d4a6a, 1);
        });
        bg.on('pointerup', () => {
            bg.setFillStyle(0x23354a, 0.9);
            onClick();
        });
        bg.on('pointerout', () => {
            bg.setFillStyle(0x23354a, 0.9);
        });

        txt.setInteractive({ useHandCursor: true });
        txt.on('pointerdown', () => bg.emit('pointerdown'));
        txt.on('pointerup', () => bg.emit('pointerup'));
        txt.on('pointerout', () => bg.emit('pointerout'));

        return container; // return container so it can be added/hidden together
    }

    startSleep() {
        // 打开睡觉弹窗并开始计时
        this.sleepStartTime = this.time.now;
        this.isSleeping = true;
        this.sleepOverlay.setVisible(true);
        this.sleepTitle.setText('睡觉中...');
        this.sleepInfoText.setText('好好休息，恢复能量');
        this.sleepTimerText.setText('00:00:00');
        this.wakeButton.setVisible(true);
        this.backButton.setVisible(false);
        this.sleepZTween.resume();
        this.logAction('开始睡觉');
    }

    finishSleep() {
        if (!this.isSleeping) return;
        this.isSleeping = false;
        const elapsedMs = this.time.now - this.sleepStartTime;
        const durationStr = this.formatDuration(elapsedMs);
        this.sleepTitle.setText('已醒来');
        this.sleepInfoText.setText(`本次睡眠时长：${durationStr}`);
        this.sleepZTween.pause();
        this.sleepZ.setAlpha(0.3);
        this.wakeButton.setVisible(false);
        this.backButton.setVisible(true);
        this.logAction(`结束睡觉，睡了 ${durationStr}`);
    }

    hideSleepOverlay() {
        this.sleepOverlay.setVisible(false);
        this.sleepZTween.pause();
        this.sleepZ.setAlpha(1);
        this.statusText.setText('闲逛中...');
    }

    formatDuration(ms) {
        const totalSeconds = Math.floor(ms / 1000);
        const h = Math.floor(totalSeconds / 3600);
        const m = Math.floor((totalSeconds % 3600) / 60);
        const s = totalSeconds % 60;
        const pad = (v) => String(v).padStart(2, '0');
        return `${pad(h)}:${pad(m)}:${pad(s)}`;
    }

    logAction(desc) {
        const timestamp = new Date().toLocaleTimeString();
        const entry = `[${timestamp}] ${desc}`;
        this.logs.push(entry);
        console.log(entry); // 后续可替换为持久化

        // 右上角纵向滚动字幕
        const txt = this.add.text(this.marqueeX, this.marqueeStartY, desc, {
            font: '16px Arial',
            fill: '#fffbe6',
            stroke: '#000000',
            strokeThickness: 3,
        }).setOrigin(1, 0).setDepth(20);

        // 旧字幕下移
        this.marqueeEntries.forEach(({ text }) => {
            this.tweens.add({
                targets: text,
                y: text.y + this.marqueeSpacing,
                duration: 150,
                ease: 'Quad.easeOut',
            });
        });

        // 新字幕入队
        this.marqueeEntries.unshift({ text: txt });

        // 超出上限移除最旧
        if (this.marqueeEntries.length > this.marqueeMax) {
            const removed = this.marqueeEntries.pop();
            if (removed && removed.text) {
                this.tweens.add({
                    targets: removed.text,
                    alpha: 0,
                    duration: 200,
                    onComplete: () => removed.text.destroy(),
                });
            }
        }

        // 自动淡出并收紧队列
        this.time.delayedCall(4000, () => {
            const idx = this.marqueeEntries.findIndex(e => e.text === txt);
            if (idx === -1) return;
            this.marqueeEntries.splice(idx, 1);
            this.tweens.add({
                targets: txt,
                alpha: 0,
                duration: 250,
                onComplete: () => {
                    txt.destroy();
                    this.compactMarquee();
                },
            });
        });
    }

    compactMarquee() {
        this.marqueeEntries.forEach(({ text }, index) => {
            this.tweens.add({
                targets: text,
                y: this.marqueeStartY + index * this.marqueeSpacing,
                duration: 150,
                ease: 'Quad.easeOut',
            });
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

export default class ActivitiesOverlay {
    constructor(scene) {
        this.scene = scene;
        this.isSleeping = false;
        this.sleepStartTime = 0;
        this.isEating = false;
        this.eatStartTime = 0;
        this.selectedFood = null;

        this.createSleepUI();
        this.createEatMenuUI();
        this.createEatingUI();
    }

    createSleepUI() {
        const { width: w, height: h } = this.scene.scale;
        this.sleepOverlay = this.scene.add.container(0, 0).setDepth(50).setVisible(false);
        const bg = this.scene.add.rectangle(0, 0, w, h, 0x000000, 0.55).setOrigin(0);
        const panel = this.scene.add.rectangle(w / 2, h / 2, w * 0.85, h * 0.6, 0x0e1a2b, 0.95)
            .setStrokeStyle(3, 0xffffff, 0.8);
        this.sleepTitle = this.scene.add.text(w / 2, h / 2 - 120, '睡觉中...', {
            font: '28px Arial',
            fill: '#ffeb3b',
            stroke: '#000000',
            strokeThickness: 4,
        }).setOrigin(0.5);
        this.sleepTimerText = this.scene.add.text(w / 2, h / 2 - 60, '00:00:00', {
            font: '24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3,
        }).setOrigin(0.5);
        this.sleepInfoText = this.scene.add.text(w / 2, h / 2 + 20, '好好休息，恢复能量', {
            font: '20px Arial',
            fill: '#d1e8ff',
            stroke: '#000000',
            strokeThickness: 3,
        }).setOrigin(0.5);
        this.sleepZ = this.scene.add.text(w / 2, h / 2 - 10, 'Z z z', {
            font: '26px Arial',
            fill: '#a2d2ff',
            stroke: '#000000',
            strokeThickness: 3,
        }).setOrigin(0.5);
        this.sleepZTween = this.scene.tweens.add({
            targets: this.sleepZ,
            y: '-=12',
            alpha: 0.3,
            duration: 1200,
            yoyo: true,
            repeat: -1,
            paused: true,
        });

        const btnY1 = h / 2 + 80;
        const btnY2 = h / 2 + 140;
        this.wakeButton = this.createOverlayButton(w / 2, btnY1, 180, 48, '起床', () => {
            this.finishSleep();
        });
        this.backButton = this.createOverlayButton(w / 2, btnY2, 180, 48, '返回星球', () => {
            this.hideSleepOverlay();
        });
        this.backButton.setVisible(false);

        this.sleepOverlay.add([bg, panel, this.sleepTitle, this.sleepTimerText, this.sleepInfoText, this.sleepZ, this.wakeButton, this.backButton]);
    }

    createEatMenuUI() {
        const { width: w, height: h } = this.scene.scale;
        this.eatMenuOverlay = this.scene.add.container(0, 0).setDepth(50).setVisible(false);
        const bg = this.scene.add.rectangle(0, 0, w, h, 0x000000, 0.55).setOrigin(0);
        const panel = this.scene.add.rectangle(w / 2, h / 2, w * 0.9, h * 0.7, 0x12253a, 0.96)
            .setStrokeStyle(3, 0xffffff, 0.8);
        const title = this.scene.add.text(w / 2, h / 2 - h * 0.28, '点美团外卖', {
            font: '26px Arial',
            fill: '#ffeb3b',
            stroke: '#000000',
            strokeThickness: 4,
        }).setOrigin(0.5);

        // 菜单列表
        const listWidth = w * 0.75;
        const listHeight = h * 0.35;
        const listX = w / 2;
        const listY = h / 2 - 20;
        const listBg = this.scene.add.rectangle(listX, listY, listWidth, listHeight, 0x0c1a29, 0.8)
            .setStrokeStyle(2, 0xffffff, 0.5);

        const maskRect = this.scene.add.rectangle(listX, listY, listWidth - 12, listHeight - 12, 0xffffff, 0).setVisible(false);
        const listMask = maskRect.createGeometryMask();

        this.foodListContainer = this.scene.add.container(listX - listWidth / 2 + 12, listY - listHeight / 2 + 12);
        this.foodListContainer.setMask(listMask);

        this.foodItems = [
            '潮汕牛肉火锅',
            '烤冷面',
            '烤串',
            '寿司拼盘',
            '酸辣粉',
            '羊肉汤',
            '煎饼果子',
            '东北铁锅炖',
            '牛肉面',
            '烧仙草',
            '扬州炒饭',
        ];
        this.foodButtons = [];
        let offsetY = 0;
        this.foodItems.forEach((name) => {
            const btn = this.createOverlayButton(listWidth / 2 - 12, offsetY + 20, listWidth - 40, 44, name, () => {
                this.selectFood(btn, name);
            });
            btn.setData('label', name);
            btn.listBg = btn.listBg || btn.getAt?.(0) || null;
            this.foodButtons.push(btn);
            this.foodListContainer.add(btn);
            offsetY += 52;
        });

        // 滚动
        this.scrollPos = 0;
        this.eatMenuOverlay.setInteractive(new Phaser.Geom.Rectangle(0, 0, w, h), Phaser.Geom.Rectangle.Contains);
        this.eatMenuOverlay.on('wheel', (_p, _dx, dy) => {
            this.scrollPos = Phaser.Math.Clamp(this.scrollPos + dy * 0.5, 0, Math.max(0, offsetY - listHeight));
            this.foodListContainer.y = (listY - listHeight / 2 + 12) - this.scrollPos;
        });

        // 支付按钮
        this.payButton = this.createOverlayButton(w / 2, h / 2 + h * 0.22, 200, 52, '付款', () => {
            this.payForFood();
        });
        this.payHint = this.scene.add.text(w / 2, this.payButton.y + 40, '选好喜欢的，再点付款', {
            font: '18px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3,
        }).setOrigin(0.5);

        this.eatMenuOverlay.add([bg, panel, title, listBg, maskRect, this.foodListContainer, this.payButton, this.payHint]);
    }

    createEatingUI() {
        const { width: w, height: h } = this.scene.scale;
        this.eatingOverlay = this.scene.add.container(0, 0).setDepth(50).setVisible(false);
        const bg = this.scene.add.rectangle(0, 0, w, h, 0x000000, 0.55).setOrigin(0);
        const panel = this.scene.add.rectangle(w / 2, h / 2, w * 0.85, h * 0.5, 0x14283c, 0.96)
            .setStrokeStyle(3, 0xffffff, 0.8);
        this.eatingTitle = this.scene.add.text(w / 2, h / 2 - 100, '开吃啦', {
            font: '26px Arial',
            fill: '#ffeb3b',
            stroke: '#000000',
            strokeThickness: 4,
        }).setOrigin(0.5);
        this.eatingInfo = this.scene.add.text(w / 2, h / 2 - 40, '', {
            font: '20px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3,
        }).setOrigin(0.5);
        this.eatingTimerText = this.scene.add.text(w / 2, h / 2 + 10, '00:00', {
            font: '22px Arial',
            fill: '#d1e8ff',
            stroke: '#000000',
            strokeThickness: 3,
        }).setOrigin(0.5);

        this.finishEatButton = this.createOverlayButton(w / 2, h / 2 + 80, 200, 52, '吃完啦', () => {
            this.finishEating();
        });

        this.eatingOverlay.add([bg, panel, this.eatingTitle, this.eatingInfo, this.eatingTimerText, this.finishEatButton]);
    }

    createOverlayButton(x, y, width, height, label, onClick) {
        const container = this.scene.add.container(x, y);
        const bg = this.scene.add.rectangle(0, 0, width, height, 0x23354a, 0.9)
            .setStrokeStyle(2, 0xffffff)
            .setInteractive({ useHandCursor: true })
            .setOrigin(0.5);
        const txt = this.scene.add.text(0, 0, label, {
            font: '20px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3,
        }).setOrigin(0.5);

        container.add([bg, txt]);
        container.bg = bg;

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

        return container;
    }

    // ---------- 睡觉 ----------
    startSleep() {
        this.sleepStartTime = this.scene.time.now;
        this.isSleeping = true;
        this.sleepOverlay.setVisible(true);
        this.sleepTitle.setText('睡觉中...');
        this.sleepInfoText.setText('好好休息，恢复能量');
        this.sleepTimerText.setText('00:00:00');
        this.wakeButton.setVisible(true);
        this.backButton.setVisible(false);
        this.sleepZTween.resume();
        this.scene.logAction('开始睡觉');
    }

    finishSleep() {
        if (!this.isSleeping) return;
        this.isSleeping = false;
        const elapsedMs = this.scene.time.now - this.sleepStartTime;
        const durationStr = this.formatDuration(elapsedMs);
        this.sleepTitle.setText('已醒来');
        this.sleepInfoText.setText(`本次睡眠时长：${durationStr}`);
        this.sleepZTween.pause();
        this.sleepZ.setAlpha(0.3);
        this.wakeButton.setVisible(false);
        this.backButton.setVisible(true);
        this.scene.logAction(`结束睡觉，睡了 ${durationStr}`);
    }

    hideSleepOverlay() {
        this.sleepOverlay.setVisible(false);
        this.sleepZTween.pause();
        this.sleepZ.setAlpha(1);
        this.scene.statusText.setText('闲逛中...');
    }

    // ---------- 吃饭 ----------
    startEatMenu() {
        this.selectedFood = null;
        this.foodButtons.forEach((btn) => this.setButtonHighlight(btn, false));
        this.payHint.setText('选好喜欢的，再点付款');
        this.eatMenuOverlay.setVisible(true);
        this.scene.logAction('打开外卖菜单');
    }

    selectFood(btn, name) {
        this.selectedFood = name;
        this.foodButtons.forEach((b) => this.setButtonHighlight(b, b === btn));
        this.payHint.setText(`已选择：${name}`);
    }

    setButtonHighlight(btn, active) {
        const bg = btn.bg;
        if (!bg) return;
        bg.setFillStyle(active ? 0x2d4a6a : 0x23354a, active ? 1 : 0.9);
    }

    payForFood() {
        if (!this.selectedFood) {
            this.payHint.setText('请先选择喜欢的美食');
            return;
        }
        this.eatMenuOverlay.setVisible(false);
        this.startEating(this.selectedFood);
    }

    startEating(foodName) {
        this.isEating = true;
        this.eatStartTime = this.scene.time.now;
        this.eatingOverlay.setVisible(true);
        this.eatingTitle.setText('开吃啦');
        this.eatingInfo.setText(`美食：${foodName}`);
        this.eatingTimerText.setText('00:00');
        this.scene.logAction(`开始吃饭：${foodName}`);
    }

    finishEating() {
        if (!this.isEating) return;
        this.isEating = false;
        const elapsedMs = this.scene.time.now - this.eatStartTime;
        const durationStr = this.formatDuration(elapsedMs);
        this.eatingOverlay.setVisible(false);
        this.scene.statusText.setText('闲逛中...');
        this.scene.logAction(`吃完啦（用时 ${durationStr}）`);
    }

    // ---------- 公共 ----------
    update(time, delta) {
        if (this.isSleeping) {
            const elapsedMs = this.scene.time.now - this.sleepStartTime;
            this.sleepTimerText.setText(this.formatDuration(elapsedMs));
        }
        if (this.isEating) {
            const elapsedMs = this.scene.time.now - this.eatStartTime;
            this.eatingTimerText.setText(this.formatDuration(elapsedMs, true));
        }
    }

    formatDuration(ms, mmssOnly = false) {
        const totalSeconds = Math.floor(ms / 1000);
        const h = Math.floor(totalSeconds / 3600);
        const m = Math.floor((totalSeconds % 3600) / 60);
        const s = totalSeconds % 60;
        const pad = (v) => String(v).padStart(2, '0');
        if (mmssOnly) return `${pad(m)}:${pad(s)}`;
        return `${pad(h)}:${pad(m)}:${pad(s)}`;
    }
}
import Phaser from 'phaser';

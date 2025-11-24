// ==UserScript==
// @name         选出不同色 - 自动点击
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  自动检测并点击背景颜色不同的色块
// @author       Se@n
// @match        https://thebottleneck.game.elysia.h-e.top/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    console.log('🎨 选出不同色自动脚本已加载');

    /**
     * 检测所有色块并找出颜色不同的那个
     */
    function findDifferentColorCell() {
        const cells = document.querySelectorAll('.grid-cell');

        if (cells.length === 0) {
            console.log('⚠️ 未找到色块');
            return null;
        }

        console.log(`📊 找到 ${cells.length} 个色块`);

        // 统计每种颜色出现的次数
        const colorMap = new Map();
        const cellColorMap = new Map(); // 记录每个颜色对应的元素

        cells.forEach((cell, index) => {
            const bgColor = window.getComputedStyle(cell).backgroundColor;

            // 统计颜色
            if (colorMap.has(bgColor)) {
                colorMap.set(bgColor, colorMap.get(bgColor) + 1);
                cellColorMap.get(bgColor).push({ cell, index });
            } else {
                colorMap.set(bgColor, 1);
                cellColorMap.set(bgColor, [{ cell, index }]);
            }
        });

        console.log('🎨 颜色统计:', colorMap);

        // 找出只出现1次的颜色(即不同的那个)
        let targetColor = null;
        let targetCell = null;

        for (let [color, count] of colorMap.entries()) {
            if (count === 1) {
                targetColor = color;
                targetCell = cellColorMap.get(color)[0];
                break;
            }
        }

        if (targetCell) {
            console.log(`✅ 找到不同颜色的色块: 索引 ${targetCell.index}, 颜色 ${targetColor}`);
            return targetCell;
        } else {
            console.log('❌ 未找到唯一不同的色块');
            return null;
        }
    }

    /**
     * 点击不同颜色的色块
     */
    function clickDifferentCell() {
        const target = findDifferentColorCell();

        if (target) {
            console.log(`🎯 准备点击索引为 ${target.index} 的色块`);

            // 添加视觉提示(可选,帮助调试)
            target.cell.style.border = '3px solid red';

            // 模拟点击
            setTimeout(() => {
                target.cell.click();
                console.log('✅ 已点击不同颜色的色块');
            }, 100);
        }
    }

    /**
     * 创建自动点击按钮
     */
    function createAutoClickButton() {
        const button = document.createElement('button');
        button.textContent = '🤖 自动检测并点击';
        button.style.cssText = `
            position: fixed;
            top: 100px;
            right: 20px;
            padding: 12px 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            border-radius: 8px;
            cursor: pointer;
            font-weight: bold;
            font-size: 14px;
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
            z-index: 10001;
            transition: all 0.3s;
        `;

        // 悬停效果
        button.onmouseover = () => {
            button.style.transform = 'translateY(-2px)';
            button.style.boxShadow = '0 6px 16px rgba(102, 126, 234, 0.5)';
        };
        button.onmouseout = () => {
            button.style.transform = 'translateY(0)';
            button.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
        };

        // 点击事件
        button.onclick = () => {
            clickDifferentCell();
        };

        document.body.appendChild(button);
        console.log('✅ 自动点击按钮已创建');
    }

    /**
     * 监听游戏界面的变化
     */
    function observeGameArea() {
        const gamePlayArea = document.querySelector('#gamePlayArea');

        if (!gamePlayArea) {
            console.log('⚠️ 游戏区域未找到,稍后重试');
            setTimeout(observeGameArea, 1000);
            return;
        }

        console.log('📡 开始监听游戏区域');

        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                // 检测是否有新的色块生成
                if (mutation.addedNodes.length > 0 || mutation.type === 'childList') {
                    const cells = document.querySelectorAll('.grid-cell');
                    if (cells.length > 0) {
                        console.log('🔄 检测到色块已生成');
                    }
                }
            });
        });

        observer.observe(gamePlayArea, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style']
        });
    }

    // 等待页面加载完成
    window.addEventListener('load', () => {
        setTimeout(() => {
            createAutoClickButton();
            observeGameArea();
        }, 1500);
    });

    // 添加快捷键支持(按 'A' 键自动点击)
    document.addEventListener('keydown', (e) => {
        if (e.key === 'a' || e.key === 'A') {
            console.log('⌨️ 快捷键触发');
            clickDifferentCell();
        }
    });

    console.log('💡 提示: 点击右侧按钮或按 A 键自动检测并点击不同颜色的色块');
})();

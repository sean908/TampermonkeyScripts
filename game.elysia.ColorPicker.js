// ==UserScript==
// @name         颜色选择器自动填充
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  根据输入的十六进制颜色值自动移动颜色选择器光标到对应位置
// @author       Se@n
// @match        https://thebottleneck.game.elysia.h-e.top/*
// @grant        none
// ==/UserScript==

(function () {
  "use strict";

  /**
   * 将十六进制颜色转换为 RGB
   * @param {string} hex - 十六进制颜色值,如 "#7637F5"
   * @returns {object} {r: 0-255, g: 0-255, b: 0-255}
   */
  function hexToRGB(hex) {
    hex = hex.replace("#", "");
    return {
      r: parseInt(hex.substring(0, 2), 16),
      g: parseInt(hex.substring(2, 4), 16),
      b: parseInt(hex.substring(4, 6), 16),
    };
  }

  /**
   * 将 RGB 转换为 HSV
   * @param {number} r - 红色 (0-255)
   * @param {number} g - 绿色 (0-255)
   * @param {number} b - 蓝色 (0-255)
   * @returns {object} {h: 0-360, s: 0-1, v: 0-1}
   */
  function rgbToHSV(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;

    // 计算 V (明度)
    const v = max;

    // 计算 S (饱和度)
    const s = max === 0 ? 0 : delta / max;

    // 计算 H (色相)
    let h = 0;
    if (delta !== 0) {
      if (max === r) {
        h = ((g - b) / delta + (g < b ? 6 : 0)) / 6;
      } else if (max === g) {
        h = ((b - r) / delta + 2) / 6;
      } else {
        h = ((r - g) / delta + 4) / 6;
      }
    }

    return {
      h: h * 360, // 0-360 度
      s: s, // 0-1
      v: v, // 0-1
    };
  }

  /**
   * 将 RGB 转换为 HSL
   * @param {number} r - 红色 (0-255)
   * @param {number} g - 绿色 (0-255)
   * @param {number} b - 蓝色 (0-255)
   * @returns {object} {h: 0-360, s: 0-1, l: 0-1}
   */
  function rgbToHSL(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;

    // 计算 L (亮度)
    const l = (max + min) / 2;

    // 计算 S (饱和度)
    let s = 0;
    if (delta !== 0) {
      s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    }

    // 计算 H (色相)
    let h = 0;
    if (delta !== 0) {
      if (max === r) {
        h = ((g - b) / delta + (g < b ? 6 : 0)) / 6;
      } else if (max === g) {
        h = ((b - r) / delta + 2) / 6;
      } else {
        h = ((r - g) / delta + 4) / 6;
      }
    }

    return {
      h: h * 360, // 0-360 度
      s: s, // 0-1
      l: l, // 0-1
    };
  }

  /**
   * 将 HSV 坐标转换为 Canvas 上的像素坐标
   * @param {number} h - 色相 (0-360)
   * @param {number} s - 饱和度 (0-1)
   * @param {number} v - 明度 (0-1)
   * @param {number} canvasSize - Canvas 的尺寸
   * @returns {object} {x, y}
   */
  function hsvToCanvasPosition(h, s, v, canvasSize) {
    const centerX = canvasSize / 2;
    const centerY = canvasSize / 2;
    const radius = canvasSize / 2;

    // 色相决定角度 (0度在右侧,逆时针旋转)
    const angle = (h - 90) * (Math.PI / 180);

    // 饱和度决定距离中心的距离
    // 明度影响最终位置 (V越小越接近中心)
    const distance = s * v * radius;

    const x = centerX + distance * Math.cos(angle);
    const y = centerY + distance * Math.sin(angle);

    return { x, y };
  }

  /**
   * 移动光标到指定位置 (支持多种调试模式)
   * @param {string} hexColor - 十六进制颜色值
   * @param {string} colorMode - 色彩模式: 'hsv' 或 'hsl' (默认 'hsv')
   * @param {number} angleOffset - 角度偏移调试 (默认 0, 红色在3点钟位置)
   */
  function moveColorCursor(hexColor, colorMode = "hsv", angleOffset = 0) {
    // 查找 canvas 和光标元素
    const canvas = document.querySelector("canvas[data-wheel-canvas]");
    const cursor = document.querySelector(".color-wheel-cursor");

    if (!canvas || !cursor) {
      console.error("找不到 Canvas 或光标元素");
      return;
    }

    // 获取 Canvas 的实际渲染尺寸
    const canvasRect = canvas.getBoundingClientRect();
    const canvasSize = canvasRect.width; // 假设是正方形

    console.log("========== 颜色转换调试 ==========");
    console.log("输入颜色:", hexColor);
    console.log("Canvas 尺寸:", canvasSize);

    // 转换为 RGB
    const rgb = hexToRGB(hexColor);
    console.log("RGB:", rgb);

    // 转换为 HSV 和 HSL
    const hsv = rgbToHSV(rgb.r, rgb.g, rgb.b);
    const hsl = rgbToHSL(rgb.r, rgb.g, rgb.b);
    console.log("HSV:", hsv);
    console.log("HSL:", hsl);

    // 选择色彩模式
    const colorData = colorMode === "hsl" ? hsl : hsv;
    const saturation = colorMode === "hsl" ? hsl.s : hsv.s;
    const brightness = colorMode === "hsl" ? hsl.l : hsv.v;

    console.log("使用模式:", colorMode.toUpperCase());
    console.log("色相:", colorData.h);
    console.log("饱和度:", saturation);
    console.log("亮度/明度:", brightness);

    // 计算坐标 (提供多种方案)
    const centerX = canvasSize / 2;
    const centerY = canvasSize / 2;
    const radius = canvasSize / 2;

    // 方案1: 基础极坐标
    const angle1 = (colorData.h + angleOffset) * (Math.PI / 180);
    const distance1 = saturation * radius;
    const pos1 = {
      x: centerX + distance1 * Math.cos(angle1),
      y: centerY + distance1 * Math.sin(angle1),
    };
    console.log("方案1 (饱和度):", pos1);

    // 方案2: 饱和度 * 亮度
    const distance2 = saturation * brightness * radius;
    const pos2 = {
      x: centerX + distance2 * Math.cos(angle1),
      y: centerY + distance2 * Math.sin(angle1),
    };
    console.log("方案2 (饱和度*亮度):", pos2);

    // 方案3: 调整后的饱和度映射
    const adjustedS = Math.pow(saturation, 0.5); // 平方根调整
    const distance3 = adjustedS * radius;
    const pos3 = {
      x: centerX + distance3 * Math.cos(angle1),
      y: centerY + distance3 * Math.sin(angle1),
    };
    console.log("方案3 (平方根调整):", pos3);

    // 默认使用方案2
    const position = pos2;
    console.log("最终位置:", position);
    console.log("=====================================");

    // 设置光标位置
    cursor.style.left = `${position.x}px`;
    cursor.style.top = `${position.y}px`;

    // 触发多种可能的事件
    ["input", "change", "mouseup", "click"].forEach((eventType) => {
      const event = new Event(eventType, { bubbles: true });
      cursor.dispatchEvent(event);
    });

    console.log(
      `✅ 颜色 ${hexColor} 已设置到位置 (${position.x.toFixed(
        2
      )}, ${position.y.toFixed(2)})`
    );
  }

  /**
   * 创建输入界面 (增强版)
   */
  function createInputUI() {
    // 创建容器
    const container = document.createElement("div");
    container.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: white;
            padding: 15px;
            border-radius: 10px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            font-family: Arial, sans-serif;
            min-width: 280px;
        `;

    // 创建标题
    const title = document.createElement("div");
    title.textContent = "🎨 颜色自动填充";
    title.style.cssText = `
            font-weight: bold;
            margin-bottom: 12px;
            color: #333;
            font-size: 16px;
        `;

    // 创建输入框容器（包含输入框和色块预览）
    const inputContainer = document.createElement("div");
    inputContainer.style.cssText = `
            display: flex;
            gap: 8px;
            margin-bottom: 10px;
            align-items: center;
        `;

    // 创建输入框
    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "#7637F5";
    input.style.cssText = `
            flex: 1;
            padding: 8px;
            border: 2px solid #ddd;
            border-radius: 5px;
            font-size: 14px;
            box-sizing: border-box;
        `;

    // 创建颜色预览方块
    const colorPreview = document.createElement("div");
    colorPreview.style.cssText = `
            width: 36px;
            height: 36px;
            border: 2px solid #ddd;
            border-radius: 5px;
            background: #ffffff;
            flex-shrink: 0;
            transition: background-color 0.2s ease;
        `;

    // 实时更新颜色预览
    const updateColorPreview = () => {
      const color = input.value.trim();
      if (/^#[0-9A-Fa-f]{6}$/i.test(color)) {
        colorPreview.style.background = color;
        colorPreview.style.borderColor = "#999";
      } else {
        colorPreview.style.background = "#ffffff";
        colorPreview.style.borderColor = "#ddd";
      }
    };

    // 监听输入变化
    input.addEventListener("input", updateColorPreview);

    inputContainer.appendChild(input);
    inputContainer.appendChild(colorPreview);

    // 创建模式选择
    const modeContainer = document.createElement("div");
    modeContainer.style.cssText = `
            display: flex;
            gap: 8px;
            margin-bottom: 10px;
            align-items: center;
        `;

    const modeLabel = document.createElement("span");
    modeLabel.textContent = "模式:";
    modeLabel.style.cssText = "font-size: 12px; color: #666;";

    const hsvRadio = document.createElement("input");
    hsvRadio.type = "radio";
    hsvRadio.name = "colorMode";
    hsvRadio.value = "hsv";
    hsvRadio.checked = true;
    hsvRadio.id = "mode-hsv";

    const hsvLabel = document.createElement("label");
    hsvLabel.htmlFor = "mode-hsv";
    hsvLabel.textContent = "HSV";
    hsvLabel.style.cssText = "font-size: 12px; cursor: pointer;";

    const hslRadio = document.createElement("input");
    hslRadio.type = "radio";
    hslRadio.name = "colorMode";
    hslRadio.value = "hsl";
    hslRadio.id = "mode-hsl";

    const hslLabel = document.createElement("label");
    hslLabel.htmlFor = "mode-hsl";
    hslLabel.textContent = "HSL";
    hslLabel.style.cssText = "font-size: 12px; cursor: pointer;";

    modeContainer.appendChild(modeLabel);
    modeContainer.appendChild(hsvRadio);
    modeContainer.appendChild(hsvLabel);
    modeContainer.appendChild(hslRadio);
    modeContainer.appendChild(hslLabel);

    // 创建角度调整容器
    const angleContainer = document.createElement("div");
    angleContainer.style.cssText = `
            display: flex;
            gap: 8px;
            margin-bottom: 10px;
            align-items: center;
        `;

    const angleLabel = document.createElement("span");
    angleLabel.textContent = "角度偏移:";
    angleLabel.style.cssText = "font-size: 12px; color: #666;";

    const angleSlider = document.createElement("input");
    angleSlider.type = "range";
    angleSlider.min = "-180";
    angleSlider.max = "180";
    angleSlider.value = "0";
    angleSlider.step = "15";
    angleSlider.style.cssText = "flex: 1;";

    const angleValue = document.createElement("span");
    angleValue.textContent = "0°";
    angleValue.style.cssText =
      "font-size: 12px; color: #333; min-width: 40px; text-align: right;";

    // 滑块变化时更新显示
    angleSlider.addEventListener("input", () => {
      angleValue.textContent = `${angleSlider.value}°`;
    });

    angleContainer.appendChild(angleLabel);
    angleContainer.appendChild(angleSlider);
    angleContainer.appendChild(angleValue);

    // 创建按钮容器
    const buttonContainer = document.createElement("div");
    buttonContainer.style.cssText = "display: flex; gap: 8px;";

    // 创建应用按钮
    const applyButton = document.createElement("button");
    applyButton.textContent = "应用";
    applyButton.style.cssText = `
            flex: 1;
            padding: 8px 16px;
            background: #0d9488;
            color: white;
            border: none;
            border-radius: 5px;
            cursor: pointer;
            font-weight: bold;
        `;

    // 创建测试按钮
    const testButton = document.createElement("button");
    testButton.textContent = "测试";
    testButton.style.cssText = `
            padding: 8px 16px;
            background: #6366f1;
            color: white;
            border: none;
            border-radius: 5px;
            cursor: pointer;
            font-weight: bold;
        `;

    // 按钮悬停效果
    applyButton.onmouseover = () => (applyButton.style.background = "#0f766e");
    applyButton.onmouseout = () => (applyButton.style.background = "#0d9488");
    testButton.onmouseover = () => (testButton.style.background = "#4f46e5");
    testButton.onmouseout = () => (testButton.style.background = "#6366f1");

    // 应用颜色功能
    const applyColor = () => {
      const color = input.value.trim();
      if (/^#[0-9A-Fa-f]{6}$/.test(color)) {
        const mode = hslRadio.checked ? "hsl" : "hsv";
        const angle = parseInt(angleSlider.value);
        moveColorCursor(color, mode, angle);
      } else {
        alert("请输入有效的十六进制颜色值,格式如: #7637F5");
      }
    };

    // 测试模式 (显示所有方案)
    testButton.onclick = () => {
      const color = input.value.trim();
      if (/^#[0-9A-Fa-f]{6}$/.test(color)) {
        console.log("\n🧪 ========== 测试模式 ==========");
        console.log("测试颜色:", color);
        console.log("角度偏移:", angleSlider.value + "°");
        const mode = hslRadio.checked ? "hsl" : "hsv";
        const angle = parseInt(angleSlider.value);
        moveColorCursor(color, mode, angle);
        console.log("请在控制台查看三种方案的坐标");
        console.log("====================================\n");
      } else {
        alert("请输入有效的十六进制颜色值,格式如: #7637F5");
      }
    };

    // 点击应用
    applyButton.onclick = applyColor;

    // 回车键触发
    input.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        applyColor();
      }
    });

    // 组装界面
    buttonContainer.appendChild(applyButton);
    buttonContainer.appendChild(testButton);

    container.appendChild(title);
    container.appendChild(inputContainer);
    container.appendChild(modeContainer);
    container.appendChild(angleContainer);
    container.appendChild(buttonContainer);
    document.body.appendChild(container);

    console.log("✅ 颜色自动填充脚本已加载");
    console.log("💡 提示: 使用'测试'按钮查看详细的坐标计算过程");
  }

  // 等待页面加载完成
  window.addEventListener("load", () => {
    setTimeout(() => {
      createInputUI();
    }, 1000);
  });
})();

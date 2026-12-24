import { useRef, type MouseEvent } from "react";

interface MagnetOptions {
  /** 最大磁吸位移（px） */
  max?: number;
  /** 跟随系数（越低移动越慢） */
  factor?: number;
  /** 内层位移元素跟随鼠标时的过渡样式 */
  transition?: string;
  /** 移出监听区后回弹回原位的过渡样式（带缓冲，避免突然断开） */
  returnTransition?: string;
}

/**
 * 鼠标磁吸：监听区（父容器）内，元素朝鼠标方向偏移；越靠近边缘吸力越弱，移出后平滑回弹回原位。
 * 位移作用在返回的 ref 内层元素上，避免覆盖父级自身的动画（如漂浮动效）。
 */
export function useMagnet({
  max = 128,
  factor = 1.2,
  transition = "transform 5s cubic-bezier(0.22, 1, 0.36, 1)",
  returnTransition = "transform 2s cubic-bezier(0.16, 1, 0.3, 1)",
}: MagnetOptions = {}) {
  const ref = useRef<HTMLDivElement>(null);

  const onMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    // 监听区 = 绑定事件的外层容器（可覆盖大片区域，不限于元素自身宽度）
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const halfW = rect.width / 2;
    const halfH = rect.height / 2;

    // 归一化坐标（中心为 0，边缘为 ±1）
    const nx = (e.clientX - cx) / halfW;
    const ny = (e.clientY - cy) / halfH;
    const r = Math.min(1, Math.hypot(nx, ny));

    // 边缘吸力递减：中心最强（1），边缘趋近 0；平方曲线让边缘衰减更快
    const falloff = Math.pow(1 - r * r, 2);

    let dx = (e.clientX - cx) * factor * falloff;
    let dy = (e.clientY - cy) * factor * falloff;
    dx = Math.max(-max, Math.min(max, dx));
    dy = Math.max(-max, Math.min(max, dy));

    el.style.transition = transition;
    el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
  };

  const onMouseLeave = () => {
    const el = ref.current;
    if (!el) return;
    // 切换到回弹曲线，缓出收尾，避免突兀地直接断开
    el.style.transition = returnTransition;
    el.style.transform = "translate3d(0px, 0px, 0)";
  };

  return { ref, onMouseMove, onMouseLeave, transition };
}

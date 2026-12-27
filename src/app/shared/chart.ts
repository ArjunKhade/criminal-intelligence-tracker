import { Component, ChangeDetectionStrategy, computed, input, inject } from '@angular/core';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';
import * as echarts from 'echarts/core';
import { PieChart, LineChart, BarChart, GraphChart } from 'echarts/charts';
import { TooltipComponent, GridComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { ThemeService } from './ui';
echarts.use([
  PieChart,
  LineChart,
  BarChart,
  GraphChart,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  CanvasRenderer,
]);
export const palette = [
  '#2877ed',
  '#11b6b2',
  '#ff9f39',
  '#9771ef',
  '#e85975',
  '#37a6df',
  '#7996bc',
  '#64c584',
];
export function count<T>(arr: T[], fn: (v: T) => string) {
  const counts: Record<string, number> = {};
  for (const x of arr) {
    const k = fn(x);
    counts[k] = (counts[k] || 0) + 1;
  }
  return counts;
}
@Component({
  selector: 'chart-view',
  imports: [NgxEchartsDirective],
  providers: [provideEchartsCore({ echarts })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<div echarts [options]="options()" [style.height.px]="height()"></div>',
})
export class Chart {
  data = input<Record<string, number>>({});
  kind = input('bar');
  height = input(220);
  custom = input<echarts.EChartsCoreOption>();
  theme = inject(ThemeService);
  options = computed(() => {
    const color = this.theme.dark() ? '#c4d5e8' : '#4b607a',
      type = this.kind(),
      values = Object.values(this.data()),
      names = Object.keys(this.data()),
      horizontal = type === 'horizontal';
    const axis = {
        type: 'category',
        data: names,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: { fontSize: 10, color },
      },
      numeric = {
        type: 'value',
        minInterval: 1,
        axisLabel: { color },
        splitLine: { lineStyle: { color: '#8a9bb32b' } },
      };
    const base = {
      color: palette,
      textStyle: { color, fontFamily: 'Inter' },
      tooltip: { renderMode: 'richText', trigger: 'item' },
      grid: { left: 12, right: 16, top: 16, bottom: 14, containLabel: true },
    };
    if (this.custom()) return { ...base, ...this.custom() };
    if (type === 'pie')
      return {
        ...base,
        legend: { bottom: 0, type: 'scroll', textStyle: { color, fontSize: 10 } },
        series: [
          {
            type: 'pie',
            center: ['50%', '42%'],
            radius: ['45%', '72%'],
            label: { show: false },
            data: names.map((name, i) => ({ name, value: values[i] })),
          },
        ],
      };
    return {
      ...base,
      xAxis: horizontal ? numeric : axis,
      yAxis: horizontal ? axis : numeric,
      series: [
        {
          type: type === 'line' ? 'line' : 'bar',
          smooth: true,
          barMaxWidth: 38,
          areaStyle: type === 'line' ? { opacity: 0.13 } : undefined,
          itemStyle: { borderRadius: 5 },
          data:
            type === 'threat'
              ? values.map((value, i) => ({
                  value,
                  itemStyle: { color: ['#0dad97', '#418bf5', '#ef962b', '#ee5169'][i] },
                }))
              : values,
        },
      ],
    };
  });
}

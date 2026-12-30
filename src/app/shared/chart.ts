import { Language } from '../core/language';
import { Component, ChangeDetectionStrategy, computed, input, inject, output } from '@angular/core';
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
  template:
    '<div echarts (chartClick)="selectPoint($event.dataIndex)" [options]="options()" [style.height.px]="height()"></div>',
})
export class Chart {
  private language = inject(Language);
  select = output<string>();
  data = input<Record<string, number>>({});
  kind = input('bar');
  height = input(220);
  custom = input<echarts.EChartsCoreOption>();
  theme = inject(ThemeService);
  // Drill-down filters use the original key even when ECharts displays a translated label.
  selectPoint(index: number) {
    const key = Object.keys(this.data())[index];
    if (key !== undefined) this.select.emit(key);
  }
  options = computed(() => {
    const color = this.theme.dark() ? '#c4d5e8' : '#4b607a',
      type = this.kind(),
      values = Object.values(this.data()),
      names = Object.keys(this.data()).map((key) => this.language.text(key)),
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
      animation: this.theme.motion(),
      animationDuration: 600,
      animationDurationUpdate: 380,
      color: palette,
      textStyle: { color, fontFamily: 'Roboto Condensed, sans-serif' },
      tooltip: { renderMode: 'richText', trigger: 'item' },
      grid: { left: 12, right: 16, top: 16, bottom: 14, containLabel: true },
    };
    if (this.custom()) return { ...base, ...this.custom() };
    if (type === 'pie')
      return {
        ...base,
        tooltip: { renderMode: 'richText', trigger: 'item', formatter: '{b}: {c} ({d}%)' },
        legend: { bottom: 0, type: 'scroll', textStyle: { color, fontSize: 10 } },
        series: [
          {
            type: 'pie',
            center: ['50%', '42%'],
            radius: ['46%', '74%'],
            label: { show: false },
            emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.2)' } },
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
          symbolSize: type === 'line' ? 6 : undefined,
          lineStyle: type === 'line' ? { width: 2.5 } : undefined,
          areaStyle:
            type === 'line'
              ? {
                  color: {
                    type: 'linear',
                    x: 0,
                    y: 0,
                    x2: 0,
                    y2: 1,
                    colorStops: [
                      { offset: 0, color: 'rgba(21,102,237,0.32)' },
                      { offset: 1, color: 'rgba(21,102,237,0.02)' },
                    ],
                  },
                }
              : undefined,
          itemStyle: { borderRadius: type === 'line' ? 0 : 5 },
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

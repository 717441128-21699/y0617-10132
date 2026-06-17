import { useState, useMemo } from 'react';
import {
  Card,
  Typography,
  Row,
  Col,
  Statistic,
  Select,
  Button,
  Space,
  Tag,
  Table,
  DatePicker,
  Divider,
} from 'antd';
import {
  ArrowUpOutlined,
  ArrowDownOutlined,
  ExportOutlined,
  DollarOutlined,
  UserOutlined,
  TeamOutlined,
  LineChartOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';

const { Title, Paragraph } = Typography;
const { RangePicker } = DatePicker;

const PRIMARY = '#1e3a5f';
const ACCENT = '#c9a961';
const COLORS = ['#1e3a5f', '#c9a961', '#4073b4', '#d6b266', '#335c90', '#8a6b36', '#668fc3', '#b08c47'];

const DEPARTMENTS = ['技术部', '产品部', '市场部', '销售部', '人力资源部', '财务部', '行政部', '运营部'];

const TIME_OPTIONS = [
  { label: '近6个月', value: '6m' },
  { label: '近12个月', value: '12m' },
  { label: '自定义', value: 'custom' },
];

const DIMENSION_OPTIONS = [
  { label: '按部门', value: 'dept' },
  { label: '按职级', value: 'level' },
  { label: '按成本构成', value: 'cost' },
];

interface DeptDetailRow {
  key: string;
  department: string;
  headcount: number;
  baseSalary: number;
  allowance: number;
  social: number;
  housingFund: number;
  tax: number;
  total: number;
  perCapita: number;
  yoy: number;
  mom: number;
}

function genCostData(months: string[]) {
  return months.map((m, i) => {
    const base = 1500000 + Math.sin(i / 2) * 120000 + i * 25000;
    const hc = 180 + Math.floor(i * 2.3) + Math.floor(Math.random() * 6);
    return {
      month: m,
      totalCost: Math.round(base),
      headcount: hc,
      perCapita: Math.round(base / hc),
      baseSalaryCost: Math.round(base * 0.56),
      allowanceCost: Math.round(base * 0.14),
      socialCost: Math.round(base * 0.16),
      housingFundCost: Math.round(base * 0.08),
      taxCost: Math.round(base * 0.06),
    };
  });
}

function genDeptBreakdown() {
  return DEPARTMENTS.map((d, i) => {
    const base = 80000 + (DEPARTMENTS.length - i) * 28000 + Math.random() * 40000;
    return {
      department: d,
      baseSalary: Math.round(base * 0.58),
      allowance: Math.round(base * 0.15),
      social: Math.round(base * 0.15),
      housingFund: Math.round(base * 0.07),
      tax: Math.round(base * 0.04),
      other: Math.round(base * 0.01),
      total: Math.round(base),
      current: Math.round(base),
      previous: Math.round(base * (0.92 + Math.random() * 0.1)),
      headcount: 10 + Math.floor(Math.random() * 35),
      yoy: Number((-4 + Math.random() * 14).toFixed(1)),
      mom: Number((-3 + Math.random() * 9).toFixed(1)),
    };
  });
}

export default function CostAnalysis() {
  const [timeRange, setTimeRange] = useState('6m');
  const [deptFilter, setDeptFilter] = useState<string[]>([]);
  const [dimension, setDimension] = useState('dept');
  const [customRange, setCustomRange] = useState<[Dayjs, Dayjs] | null>(null);

  const months = useMemo(() => {
    const base = dayjs('2026-06');
    const count = timeRange === '12m' ? 12 : 6;
    const arr: string[] = [];
    for (let i = count - 1; i >= 0; i--) {
      arr.push(base.subtract(i, 'month').format('YYYY-MM'));
    }
    if (timeRange === 'custom' && customRange) {
      const start = customRange[0];
      const end = customRange[1];
      const customArr: string[] = [];
      let cur = start;
      while (cur.isBefore(end) || cur.isSame(end, 'month')) {
        customArr.push(cur.format('YYYY-MM'));
        cur = cur.add(1, 'month');
      }
      return customArr.length > 0 ? customArr : arr;
    }
    return arr;
  }, [timeRange, customRange]);

  const costData = useMemo(() => genCostData(months), [months]);
  const deptData = useMemo(() => genDeptBreakdown(), []);
  const filteredDepts = deptFilter.length > 0 ? deptData.filter((d) => deptFilter.includes(d.department)) : deptData;

  const latest = costData[costData.length - 1] || costData[0];
  const previous = costData[costData.length - 2] || latest;
  const yoyData = costData[0] || latest;

  const yoy = previous.totalCost > 0 ? ((latest.totalCost - yoyData.totalCost) / yoyData.totalCost * 100) : 0;
  const mom = previous.totalCost > 0 ? ((latest.totalCost - previous.totalCost) / previous.totalCost * 100) : 0;

  // 趋势图
  const trendOption = useMemo(() => ({
    tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
    legend: { data: ['总成本', '人数'], top: 0, right: 10 },
    grid: { left: 60, right: 60, top: 40, bottom: 40 },
    xAxis: {
      type: 'category',
      data: costData.map((d) => d.month.slice(5)),
      axisLine: { lineStyle: { color: '#dde1ea' } },
      axisLabel: { color: '#6c7688' },
    },
    yAxis: [
      {
        type: 'value',
        name: '金额(元)',
        nameTextStyle: { color: '#6c7688' },
        axisLabel: {
          color: '#6c7688',
          formatter: (v: number) => (v >= 10000 ? `${(v / 10000).toFixed(0)}万` : v),
        },
        splitLine: { lineStyle: { color: '#f0f4fa' } },
      },
      {
        type: 'value',
        name: '人数',
        nameTextStyle: { color: '#6c7688' },
        axisLabel: { color: ACCENT },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '总成本',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 9,
        data: costData.map((d) => d.totalCost),
        itemStyle: { color: PRIMARY },
        lineStyle: { width: 3, color: PRIMARY },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(30, 58, 95, 0.35)' },
              { offset: 1, color: 'rgba(30, 58, 95, 0.02)' },
            ],
          },
        },
        label: {
          show: true,
          position: 'top',
          color: PRIMARY,
          formatter: ({ value }: { value: number }) => `${(value / 10000).toFixed(1)}万`,
          fontSize: 11,
        },
      },
      {
        name: '人数',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbol: 'diamond',
        symbolSize: 8,
        data: costData.map((d) => d.headcount),
        itemStyle: { color: ACCENT },
        lineStyle: { width: 2.5, type: 'dashed', color: ACCENT },
      },
    ],
  }), [costData]);

  // 堆叠柱状图 - 部门成本构成
  const stackOption = useMemo(() => ({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { data: ['底薪', '津贴', '社保', '公积金', '个税', '其他'], top: 0, right: 10 },
    grid: { left: 50, right: 20, top: 40, bottom: 40 },
    xAxis: {
      type: 'category',
      data: filteredDepts.map((d) => d.department),
      axisLabel: { color: '#6c7688', interval: 0, rotate: 0, fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        color: '#6c7688',
        formatter: (v: number) => (v >= 10000 ? `${(v / 10000).toFixed(0)}万` : v),
      },
      splitLine: { lineStyle: { color: '#f0f4fa' } },
    },
    series: [
      { name: '底薪', type: 'bar', stack: 'total', data: filteredDepts.map((d) => d.baseSalary), itemStyle: { color: COLORS[0] }, barWidth: 22 },
      { name: '津贴', type: 'bar', stack: 'total', data: filteredDepts.map((d) => d.allowance), itemStyle: { color: COLORS[1] } },
      { name: '社保', type: 'bar', stack: 'total', data: filteredDepts.map((d) => d.social), itemStyle: { color: COLORS[2] } },
      { name: '公积金', type: 'bar', stack: 'total', data: filteredDepts.map((d) => d.housingFund), itemStyle: { color: COLORS[3] } },
      { name: '个税', type: 'bar', stack: 'total', data: filteredDepts.map((d) => d.tax), itemStyle: { color: COLORS[4] } },
      { name: '其他', type: 'bar', stack: 'total', data: filteredDepts.map((d) => d.other), itemStyle: { color: COLORS[6] } },
    ],
  }), [filteredDepts]);

  // 环形饼图
  const pieOption = useMemo(() => {
    const total = filteredDepts.reduce(
      (s, d) => s + d.baseSalary + d.allowance + d.social + d.housingFund + d.tax + d.other,
      0
    );
    return {
      tooltip: { trigger: 'item', formatter: '{b}: ¥{c} ({d}%)' },
      legend: { orient: 'vertical', right: 10, top: 'center', itemGap: 12, textStyle: { color: '#3a3e47' } },
      series: [
        {
          type: 'pie',
          radius: ['48%', '72%'],
          center: ['38%', '50%'],
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
          label: {
            show: true,
            position: 'center',
            formatter: [
              '{a|总金额}',
              `{b|¥${(total / 10000).toFixed(1)}万}`,
            ].join('\n'),
            rich: {
              a: { fontSize: 13, color: '#6c7688', padding: [0, 0, 6, 0] },
              b: { fontSize: 22, fontWeight: 'bold', color: PRIMARY },
            },
          },
          labelLine: { show: false },
          data: [
            { value: filteredDepts.reduce((s, d) => s + d.baseSalary, 0), name: '底薪', itemStyle: { color: COLORS[0] } },
            { value: filteredDepts.reduce((s, d) => s + d.allowance, 0), name: '津贴', itemStyle: { color: COLORS[1] } },
            { value: filteredDepts.reduce((s, d) => s + d.social, 0), name: '社保', itemStyle: { color: COLORS[2] } },
            { value: filteredDepts.reduce((s, d) => s + d.housingFund, 0), name: '公积金', itemStyle: { color: COLORS[3] } },
            { value: filteredDepts.reduce((s, d) => s + d.tax, 0), name: '个税', itemStyle: { color: COLORS[4] } },
            { value: filteredDepts.reduce((s, d) => s + d.other, 0), name: '其他', itemStyle: { color: COLORS[6] } },
          ],
        },
      ],
    };
  }, [filteredDepts]);

  // 同比环比对比柱状图
  const compareOption = useMemo(() => ({
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: any) => {
        let s = `<div style="font-weight:600;margin-bottom:6px">${params[0].name}</div>`;
        params.forEach((p: any) => {
          s += `<div style="display:flex;justify-content:space-between;gap:16px"><span>${p.marker}${p.seriesName}</span><span style="font-weight:600">¥${p.value.toLocaleString()}</span></div>`;
        });
        const cur = params.find((p) => p.seriesName === '本月')?.value ?? 0;
        const prev = params.find((p) => p.seriesName === '上月')?.value ?? 0;
        if (prev > 0) {
          const rate = ((cur - prev) / prev * 100).toFixed(1);
          s += `<div style="margin-top:6px;padding-top:6px;border-top:1px solid #eee">环比：<b style="color:${Number(rate) >= 0 ? '#c0392b' : '#27ae60'}">${Number(rate) >= 0 ? '+' : ''}${rate}%</b></div>`;
        }
        return s;
      },
    },
    legend: { data: ['本月', '上月'], top: 0, right: 10 },
    grid: { left: 50, right: 20, top: 40, bottom: 40 },
    xAxis: {
      type: 'category',
      data: filteredDepts.map((d) => d.department),
      axisLabel: { color: '#6c7688', interval: 0, fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#6c7688', formatter: (v: number) => (v >= 10000 ? `${(v / 10000).toFixed(0)}万` : v) },
      splitLine: { lineStyle: { color: '#f0f4fa' } },
    },
    series: [
      {
        name: '本月',
        type: 'bar',
        data: filteredDepts.map((d) => d.current),
        itemStyle: { color: PRIMARY, borderRadius: [4, 4, 0, 0] },
        barWidth: 16,
        label: {
          show: true,
          position: 'top',
          formatter: (p: any) => {
            const d = filteredDepts[p.dataIndex];
            const rate = ((d.current - d.previous) / d.previous * 100).toFixed(1);
            return `${Number(rate) >= 0 ? '↑' : '↓'}${Math.abs(Number(rate))}%`;
          },
          color: ({ dataIndex }: any) => {
            const d = filteredDepts[dataIndex];
            return d.current >= d.previous ? '#c0392b' : '#27ae60';
          },
          fontSize: 11,
          fontWeight: 600,
        },
      },
      {
        name: '上月',
        type: 'bar',
        data: filteredDepts.map((d) => d.previous),
        itemStyle: { color: '#ccd2df', borderRadius: [4, 4, 0, 0] },
        barWidth: 16,
      },
    ],
  }), [filteredDepts]);

  // 排名条形图
  const rankOption = useMemo(() => {
    const sorted = [...filteredDepts].sort((a, b) => b.total - a.total);
    const max = sorted[0]?.total || 1;
    return {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (p: Array<{ name: string; value: number }>) => `${p[0].name}<br/>总金额：¥${p[0].value.toLocaleString()}` },
      grid: { left: 80, right: 50, top: 10, bottom: 20 },
      xAxis: {
        type: 'value',
        show: false,
        max: max * 1.1,
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: sorted.map((d) => d.department),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#3a3e47', fontWeight: 500 },
      },
      series: [
        {
          type: 'bar',
          data: sorted.map((d) => ({
            value: d.total,
            itemStyle: {
              color: {
                type: 'linear',
                x: 0, y: 0, x2: 1, y2: 0,
                colorStops: [
                  { offset: 0, color: '#1e3a5f' },
                  { offset: 1, color: '#4073b4' },
                ],
              },
              borderRadius: [0, 6, 6, 0],
            },
          })),
          barWidth: 18,
          label: {
            show: true,
            position: 'right',
            formatter: ({ value }: { value: number }) => `¥${(value / 10000).toFixed(1)}万`,
            color: PRIMARY,
            fontWeight: 600,
            fontSize: 12,
          },
          showBackground: true,
          backgroundStyle: {
            color: '#f0f4fa',
            borderRadius: [0, 6, 6, 0],
          },
        },
      ],
    };
  }, [filteredDepts]);

  // 明细表
  const detailColumns: ColumnsType<DeptDetailRow> = [
    { title: '部门', dataIndex: 'department', fixed: 'left', width: 110, render: (v) => <span className="font-medium">{v}</span> },
    { title: '人数', dataIndex: 'headcount', width: 80, align: 'right', render: (v) => `${v}人` },
    { title: '底薪合计', dataIndex: 'baseSalary', width: 110, align: 'right', render: (v) => `¥${v.toLocaleString()}` },
    { title: '津贴', dataIndex: 'allowance', width: 100, align: 'right', render: (v) => `¥${v.toLocaleString()}` },
    { title: '社保', dataIndex: 'social', width: 100, align: 'right', render: (v) => `¥${v.toLocaleString()}` },
    { title: '公积金', dataIndex: 'housingFund', width: 100, align: 'right', render: (v) => `¥${v.toLocaleString()}` },
    { title: '个税', dataIndex: 'tax', width: 100, align: 'right', render: (v) => `¥${v.toLocaleString()}` },
    { title: '合计', dataIndex: 'total', width: 120, align: 'right', render: (v) => <b>¥{v.toLocaleString()}</b> },
    { title: '人均', dataIndex: 'perCapita', width: 110, align: 'right', render: (v) => `¥${v.toLocaleString()}` },
    {
      title: '同比',
      dataIndex: 'yoy',
      width: 90,
      align: 'right',
      render: (v: number) => (
        <Tag color={v >= 0 ? 'red' : 'green'} icon={v >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}>
          {v >= 0 ? '+' : ''}{v}%
        </Tag>
      ),
    },
    {
      title: '环比',
      dataIndex: 'mom',
      width: 90,
      align: 'right',
      render: (v: number) => (
        <Tag color={v >= 0 ? 'red' : 'green'} icon={v >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}>
          {v >= 0 ? '+' : ''}{v}%
        </Tag>
      ),
    },
  ];

  const detailData: DeptDetailRow[] = filteredDepts.map((d, i) => ({
    key: `d-${i}`,
    department: d.department,
    headcount: d.headcount,
    baseSalary: d.baseSalary,
    allowance: d.allowance,
    social: d.social,
    housingFund: d.housingFund,
    tax: d.tax,
    total: d.total,
    perCapita: Math.round(d.total / d.headcount),
    yoy: d.yoy,
    mom: d.mom,
  }));

  const summaryTotal = detailData.reduce(
    (s, r) => ({
      headcount: s.headcount + r.headcount,
      baseSalary: s.baseSalary + r.baseSalary,
      allowance: s.allowance + r.allowance,
      social: s.social + r.social,
      housingFund: s.housingFund + r.housingFund,
      tax: s.tax + r.tax,
      total: s.total + r.total,
    }),
    { headcount: 0, baseSalary: 0, allowance: 0, social: 0, housingFund: 0, tax: 0, total: 0 }
  );

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <Title level={3} className="!mb-1">人力成本趋势分析</Title>
          <Paragraph type="secondary" className="!mb-0">
            多维度分析人力成本构成、趋势变化、部门对比及同比环比
          </Paragraph>
        </div>
        <Space>
          <Tag color="primary">
            <LineChartOutlined /> 分析维度：{DIMENSION_OPTIONS.find((d) => d.value === dimension)?.label}
          </Tag>
          <Button type="primary" icon={<ExportOutlined />}>
            导出报告
          </Button>
        </Space>
      </div>

      <Card className="!rounded-xl !shadow-card">
        <Row gutter={[16, 12]} align="middle">
          <Col xs={24} sm={12} md={6}>
            <div className="text-sm text-neutral-600 mb-2">时间范围</div>
            <Select
              className="!w-full"
              value={timeRange}
              onChange={(v) => {
                setTimeRange(v);
                if (v !== 'custom') setCustomRange(null);
              }}
              options={TIME_OPTIONS}
            />
            {timeRange === 'custom' && (
              <RangePicker
                className="!w-full !mt-2"
                picker="month"
                value={customRange}
                onChange={(v) => setCustomRange(v as [Dayjs, Dayjs])}
              />
            )}
          </Col>
          <Col xs={24} sm={12} md={8}>
            <div className="text-sm text-neutral-600 mb-2">部门筛选</div>
            <Select
              mode="multiple"
              className="!w-full"
              placeholder="全部部门"
              allowClear
              maxTagCount={3}
              value={deptFilter}
              onChange={setDeptFilter}
              options={DEPARTMENTS.map((d) => ({ label: d, value: d }))}
            />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <div className="text-sm text-neutral-600 mb-2">分析维度</div>
            <Select
              className="!w-full"
              value={dimension}
              onChange={setDimension}
              options={DIMENSION_OPTIONS}
            />
          </Col>
          <Col xs={24} sm={12} md={4} className="!text-right">
            <div className="text-sm text-neutral-600 mb-2">&nbsp;</div>
            <Button icon={<ExportOutlined />}>导出Excel</Button>
          </Col>
        </Row>
      </Card>

      {/* KPI卡片 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={24 / 5}>
          <Card className="!rounded-xl !shadow-card hover:!shadow-card-hover transition-shadow">
            <Statistic
              title={<span className="text-neutral-600">总人力成本(同比)</span>}
              value={latest.totalCost}
              precision={0}
              prefix={<DollarOutlined />}
              formatter={(v) => `¥${Number(v).toLocaleString()}`}
              valueStyle={{ color: PRIMARY, fontSize: 26 }}
              suffix={
                <span className={`text-sm font-normal ml-2 ${yoy >= 0 ? 'text-danger-600' : 'text-success-600'}`}>
                  {yoy >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />} {yoy >= 0 ? '+' : ''}{yoy.toFixed(1)}%
                </span>
              }
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={24 / 5}>
          <Card className="!rounded-xl !shadow-card hover:!shadow-card-hover transition-shadow">
            <Statistic
              title={<span className="text-neutral-600">平均月薪</span>}
              value={latest.perCapita}
              precision={0}
              prefix={<BankChartOutlinedFallback />}
              formatter={(v) => `¥${Number(v).toLocaleString()}`}
              valueStyle={{ color: ACCENT, fontSize: 26 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={24 / 5}>
          <Card className="!rounded-xl !shadow-card hover:!shadow-card-hover transition-shadow">
            <Statistic
              title={<span className="text-neutral-600">人均成本(含社保)</span>}
              value={Math.round(latest.totalCost / latest.headcount * 1.4)}
              precision={0}
              formatter={(v) => `¥${Number(v).toLocaleString()}`}
              valueStyle={{ color: '#335c90', fontSize: 26 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={24 / 5}>
          <Card className="!rounded-xl !shadow-card hover:!shadow-card-hover transition-shadow">
            <Statistic
              title={<span className="text-neutral-600">总成本环比</span>}
              value={mom}
              precision={1}
              prefix={<BarChartOutlined />}
              suffix="%"
              valueStyle={{ color: mom >= 0 ? '#c0392b' : '#27ae60', fontSize: 26 }}
              formatter={(v) => `${Number(v) >= 0 ? '+' : ''}${v}`}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={24 / 5}>
          <Card className="!rounded-xl !shadow-card hover:!shadow-card-hover transition-shadow">
            <Statistic
              title={<span className="text-neutral-600">员工总人数</span>}
              value={latest.headcount}
              suffix="人"
              prefix={<TeamOutlined />}
              valueStyle={{ color: '#4073b4', fontSize: 26 }}
            />
          </Card>
        </Col>
      </Row>

      {/* 趋势图 */}
      <Card
        title={<span className="flex items-center gap-2"><LineChartOutlined style={{ color: PRIMARY }} /> 月度人力成本趋势</span>}
        className="!rounded-xl !shadow-card"
        extra={<Tag color="blue">{months.length} 个月数据</Tag>}
      >
        <ReactECharts option={trendOption} style={{ height: 360 }} notMerge lazyUpdate />
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card
            title={<span className="flex items-center gap-2"><BarChartOutlined style={{ color: PRIMARY }} /> 部门成本构成(堆叠)</span>}
            className="!rounded-xl !shadow-card h-full"
          >
            <ReactECharts option={stackOption} style={{ height: 340 }} notMerge lazyUpdate />
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card
            title={<span className="flex items-center gap-2"><PieIconFallback /> 成本结构占比</span>}
            className="!rounded-xl !shadow-card h-full"
          >
            <ReactECharts option={pieOption} style={{ height: 340 }} notMerge lazyUpdate />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card
            title={<span className="flex items-center gap-2"><BarChartOutlined style={{ color: ACCENT }} /> 同比环比对比</span>}
            className="!rounded-xl !shadow-card h-full"
          >
            <ReactECharts option={compareOption} style={{ height: 340 }} notMerge lazyUpdate />
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card
            title={<span className="flex items-center gap-2"><RankIconFallback /> 部门成本排名</span>}
            className="!rounded-xl !shadow-card h-full"
          >
            <ReactECharts option={rankOption} style={{ height: 340 }} notMerge lazyUpdate />
          </Card>
        </Col>
      </Row>

      <Divider />

      <Card
        title={<span className="flex items-center gap-2"><UserOutlined style={{ color: PRIMARY }} /> 部门明细</span>}
        className="!rounded-xl !shadow-card"
        extra={
          <Space>
            <Tag color="primary">合计 ¥{summaryTotal.total.toLocaleString()}</Tag>
            <Tag color="gold">{summaryTotal.headcount} 人</Tag>
          </Space>
        }
      >
        <Table<DeptDetailRow>
          size="middle"
          columns={detailColumns}
          dataSource={detailData}
          scroll={{ x: 1300 }}
          pagination={false}
          bordered
        />
      </Card>
    </div>
  );
}

function BankChartOutlinedFallback() {
  return <DollarOutlined style={{ opacity: 0.6 }} />;
}

function PieIconFallback() {
  return <span style={{ color: ACCENT }}>◔</span>;
}

function RankIconFallback() {
  return <span style={{ color: PRIMARY }}>🏆</span>;
}
